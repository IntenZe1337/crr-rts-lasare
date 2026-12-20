"""Jämför källor och redovisa berörda ECB-punkter. Skrivskyddad i CI."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import sys
import time
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

__version__ = "2026.12.20"
ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "data/ecb-kontroll-2026-12-20.json"
EU = {
    "32013R0575": "crr",
    "32013L0036": "dcrd",
    "32014R0529": "d529",
    "32018R0171": "d171",
    "32021R0930": "d930",
    "32022R0439": "d439",
}
TOPICS = {
    "EBA 529/2014": ["d529"],
    "EBA fallissemang": ["gdod"],
    "FI": ["crr-143", "crr-144", "crr-148", "crr-149", "crr-150", "d529"],
    "ECB": ["ecb"],
}
SITE = "https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#"
ARTICLE = re.compile(
    r'<p\b[^>]*class="(?:title-article-norm|oj-ti-art)"[^>]*>\s*'
    r"Artikel\s+(\d+\s*[a-z]{0,3})\s*</p>",
    re.I,
)


def digest(value):
    return sha256(value if isinstance(value, bytes) else value.encode()).hexdigest()


class SecureRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        url = urljoin(req.full_url, newurl).replace("http://", "https://", 1)
        if urlsplit(url).hostname != urlsplit(req.full_url).hostname:
            raise ValueError("Oväntat värdbyte")
        return super().redirect_request(req, fp, code, msg, headers, url)


def request(url, kind):
    headers = {"User-Agent": "Mozilla/5.0 (IRK source comparison)"}
    if kind == "rdf":
        headers["Accept"] = "application/rdf+xml"
    elif kind == "html":
        headers.update(
            {"Accept": "application/xhtml+xml,text/html;q=0.9", "Accept-Language": "sv"}
        )
    for turn in range(3):
        try:
            with build_opener(SecureRedirect).open(
                Request(url, headers=headers), timeout=22
            ) as r:
                body = r.read(72_000_001)
                if r.status != 200 or not 1000 < len(body) <= 72_000_000:
                    raise ValueError(f"Oväntat svar {r.status} ({len(body)} byte)")
                return body
        except (OSError, ValueError):
            if turn == 2:
                raise
            time.sleep(2**turn)


def revisions(key, raw):
    text = raw.decode("utf8")
    # Only the act itself. Full RDF also contains metadata on *other* acts.
    match = re.search(
        r'<rdf:Description rdf:about="https?://publications.europa.eu/resource/celex/'
        + re.escape(key)
        + r'">(.*?)</rdf:Description>',
        text,
        re.S,
    )
    if not match or "resource_legal" not in match[1]:
        raise ValueError("CELLAR saknar rättsaktens metadata")
    relationships = re.findall(
        r"<[\w.]+:resource_legal_((?:implicitly_)?(?:amended|corrected|repealed)_by_resource_legal"
        r'|consolidated_by_act_consolidated)\s+rdf:resource="https?://[^/]+/resource/([^"]+)"',
        match[1],
    )
    dates = sorted(
        set(
            re.findall(
                r"(?:consolidation/"
                + key[1:]
                + r"(?:%2F|/)|celex/0"
                + key[1:]
                + r"-)(\d{8})",
                " ".join(path for _, path in relationships),
            )
        )
    )
    if key in ("32013R0575", "32013L0036", "32014R0529") and not dates:
        raise ValueError("Konsolideringshistoriken saknas")
    return dates, digest(json.dumps(sorted(set(relationships))))


def article_hashes(doc, raw):
    text = unescape(raw.decode("utf8"))
    split = list(ARTICLE.finditer(text))
    if not split or split[0][1].strip() != "1":
        raise ValueError("Artiklarna kan inte avgränsas")

    def fingerprint(part):
        return digest(" ".join(re.sub(r"<[^>]*>", " ", part).split()))

    result = {doc + "-pre": fingerprint(text[: split[0].start()])}
    for i, m in enumerate(split):
        ident = doc + "-" + m[1].replace(" ", "").strip().lower()
        end = split[i + 1].start() if i + 1 < len(split) else len(text)
        if ident in result:
            raise ValueError("Tvetydig artikel " + ident)
        result[ident] = fingerprint(text[m.start() : end])
    return result


def snapshot(key, spec, download=request, today=None):
    if key in EU:
        prefix = "https://publications.europa.eu/resource/celex/"
        days, links = revisions(key, download(prefix + key, "rdf"))
        today = today or date.today().strftime("%Y%m%d")
        day = max((d for d in days if d <= today), default=None)
        edition = "0" + key[1:] + "-" + day if day else key
        body = download(prefix + edition, "html")
        return {
            "edition": edition,
            "versions": days,
            "relations": links,
            "articles": article_hashes(EU[key], body),
        }
    body = download(spec["url"], spec["kind"])
    if spec["kind"] == "pdf":
        if not body.startswith(b"%PDF-"):
            raise ValueError("PDF saknas")
        return {"pdf": digest(body)}
    text = " ".join(unescape(re.sub(r"<[^>]*>", " ", body.decode("utf8"))).split())
    if spec["kind"] == "eba":
        states = re.findall(
            r"(?:Status|Application date|Compliance deadline): .{1,62}", text
        )
        if not states:
            raise ValueError("EBA:s status saknas")
        return {"status": sorted(set(states))}
    links = sorted(
        set(
            re.findall(
                r'href="([^"]*supervisory_guide_egim[^"]*\.pdf)"',
                body.decode("utf8"),
                re.I,
            )
        )
    )
    if not links:
        raise ValueError("ECB-guidens länk saknas")
    return {"pdf": links}


def affected(index, changed):
    hits = {}
    for point, refs in index.items():
        matches = []
        for change in changed:
            if change == "ecb" or change == point:
                matches.append(change)
            for ref in refs:
                # A child affects its parent and vice versa, never a sibling.
                if (
                    ref == change
                    or ref.startswith(change + "-")
                    or change.startswith(ref + "-")
                    or change.endswith("-s")
                    and re.match(re.escape(change) + r"\d+$", ref)
                    or ref == change.split("-")[0] + "-top"
                ):
                    matches.append(ref)
        if matches:
            hits[point] = sorted(set(matches))
    return hits


def differences(key, spec, new):
    old = spec["value"]
    if old == new:
        return [], ""
    if key not in EU:
        return spec["targets"], "Ändring på dokumentnivå"
    doc = EU[key]
    a, b = old["articles"], new["articles"]
    changed = sorted(i for i in a.keys() | b.keys() if a.get(i) != b.get(i))
    if doc + "-pre" in changed:
        changed = [i for i in changed if i != doc + "-pre"] + [doc + "-s"]
    if doc == "d529" and changed:
        changed += ["d529-bI", "d529-bIII"]
    if "crr-520a" in changed:
        changed.extend(
            ident for ident in a.keys() | b.keys() if ident.startswith("crr-325")
        )
        changed += ["crr-" + str(n) for n in (367, 368, 369, 370, 376)]
    if not changed or doc == "d171":
        return spec["targets"], "Ändrad version eller metadata · granska källan"
    return changed, "Ändrad artikeltext"


def impact(index, targets):
    hits = affected(index, targets)
    labels = []
    for point, ids in sorted(hits.items()):
        title = point.replace("ecb-credit-", "K ").replace("ecb-principles-", "P ")
        labels.append(f"[{title}]({SITE}{point})")
        print(point, "→", ", ".join(ids))
    return f"{len(hits)} träffar. " + ", ".join(labels)


def check(base, download=request):
    data = json.loads(base.read_text("utf8"))
    index = data["points"]
    if (
        len(index) != 421
        or not all(index.values())
        or not set(EU) <= data["sources"].keys()
        or sum(map(len, index.values())) != 1266
        or len(data["sources"]) < 16
    ):
        raise ValueError("Ofullständigt ECB-register")
    lines = [
        "### ECB · omprövning av samband",
        "K = kreditrisk, P = principer. Träffar behöver granskas.",
        "Exakta mål skrivs i körloggen. Källfel redovisas separat från ändringar.",
        "",
    ]
    errors = set()
    changed_keys = set()
    for path, sha in data["files"].items():
        if digest((ROOT / path).read_text("utf8")) != sha:
            errors.add(path)
            lines.append("- Uppdatera kopplingsregistret efter kontroll av " + path)

    def observe(item):
        key, spec = item
        try:
            value = snapshot(key, spec, download)
            if value.get("versions") is not None:
                old = set(spec["value"]["versions"])
                if old and not old.intersection(value["versions"]):
                    raise ValueError("Konsolideringsserien har försvunnit")
            return key, differences(key, spec, value), None
        except Exception as error:
            return key, None, str(error)[:150]

    with ThreadPoolExecutor(3) as pool:
        for key, result, error in pool.map(observe, data["sources"].items()):
            if error:
                errors.add(key)
                lines.append(f"- {key} · kontroll misslyckades · {error}")
                continue
            targets, reason = result
            if reason:
                changed_keys.add(key)
                lines.append(f"- {key} · {reason} · " + ", ".join(targets))
                lines.append(impact(index, targets))
    lines.append(
        f"\n{len(data['sources'])} källor · {len(changed_keys)} ändrade · "
        f"{len(errors)} kontrollfel · {len(index)} punkter och avsnitt."
    )
    return lines, errors, changed_keys, index


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--target", nargs="+", help="Lokalt urval, t.ex. crr-178-1-b gdod-54"
    )
    args = parser.parse_args()
    if args.target:
        print(impact(json.loads(BASE.read_text("utf8"))["points"], args.target))
        return 0
    lines, errors, changed, _ = check(BASE)
    print("\n".join(lines))
    return int(bool(errors or changed))


if __name__ == "__main__":
    sys.exit(main())
