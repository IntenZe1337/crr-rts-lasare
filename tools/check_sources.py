"""Jämför officiella källsidor. Kör utan nycklar eller skrivåtkomst i CI."""

from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from datetime import datetime, timezone
from urllib.request import Request, urlopen
import json
import re
import hashlib
import sys
import os
import ssl

from ecb_watch import BASE, EU, TOPICS, check, impact

__version__ = "2026.12.20"

try:
    import certifi

    context = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    context = ssl.create_default_context()

root = Path(__file__).resolve().parents[1]
base = root / "data" / "kontroll-2026-12-12.json"


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.out = []
        self.links = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip += 1
        if tag == "a":
            self.links.append(dict(attrs).get("href", "") or "")

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.skip = max(0, self.skip - 1)

    def handle_data(self, d):
        if not self.skip:
            self.out.append(d)


def extract(kind, d):
    t = " ".join(" ".join(d.out).split())
    if kind == "eur":
        # Versionsdatum, ändringsakter och rättelser. Ingen tolkning av tillämplighet.
        nums = sorted(
            set(
                re.findall(
                    r"(?:0\d{4}[LR]\d{4}-\d{8}|3\d{4}[LR]\d{4}(?:R\(\d{2}\))?)",
                    t + " " + " ".join(d.links),
                )
            )
        )
        dates = sorted(set(re.findall(r"\b\d{2}/\d{2}/\d{4}\b", t)))
        if not nums or len(t) < 1500:
            raise ValueError("ingen dokumentinformation")
        return dict(akter=nums, datum=dates)
    if kind == "eba":
        links = sorted(
            set(
                h.split("?")[0]
                for h in d.links
                if ".pdf" in h.lower() and "/default/files/" in h
            )
        )
        states = sorted(
            set(
                re.findall(
                    r"(?:Status|Application date|Compliance deadline): .{1,68}", t
                )
            )
        )
        if not links or not states:
            raise ValueError("dokument eller status saknas")
        return dict(pdf=links, status=states)
    if kind == "ecb":
        r = re.search("early implementation", t, re.I)
        if not r:
            raise ValueError("avsnittet har flyttats eller ersatts")
        content = t[r.start() : r.start() + 1900]
    else:
        loc = t.lower().find("interna metoder för kapitaltäckning")
        if loc < 0:
            raise ValueError("rubriken saknas")
        content = (
            " ".join(
                sorted(
                    set(
                        x
                        for x in d.links
                        if "internmetod" in x or "irk" in x or ".pdf" in x
                    )
                )
            )
            + " "
            + " ".join(
                re.findall("(?:[Aa]nsök|[Tt]illstånd|internmetod).{0,85}", t[loc:])
            )
        )
    return dict(sha256=hashlib.sha256(content.encode()).hexdigest())


def fetch(pair):
    key, record = pair
    try:
        req = Request(
            record["url"],
            headers={
                "User-Agent": "Mozilla/5.0 (IRK source comparison)",
                "Accept-Language": "en,sv;q=0.8",
            },
        )
        with urlopen(req, timeout=32, context=context) as r:
            s = r.read(32000000).decode("utf-8", "replace")
        d = Text()
        d.feed(s)
        return key, extract(record["kind"], d), None
    except Exception as e:
        return key, None, str(e)[:120]


def main():
    spec = json.loads(base.read_text(encoding="utf-8"))
    rows = []
    bad = 0
    update = sys.argv[1:] == ["--ny-referens"]
    watch, errors, changed, index = check(BASE)
    bad += int(bool(errors or changed))
    with ThreadPoolExecutor(3) as pool:
        for key, value, err in pool.map(fetch, spec.items()):
            row = spec[key]
            if err and not update and key in EU and key not in errors:
                status = "EUR-Lex otillgängligt. EU:s publikationsbyrå · " + (
                    "ändring att granska"
                    if key in changed
                    else "artikeltexter och metadata oförändrade"
                )
            elif err:
                status = "Kontroll misslyckades • " + err
                bad += 1
            elif update:
                row["value"] = value
                status = "Hämtad"
            elif value != row.get("value"):
                status = "Ändring att granska"
                bad += 1
                targets = TOPICS.get(key, [EU.get(key, key)])
                if key == "32018R0171":
                    targets = ["crr-178", "ecbr", "gdod"]
                watch.append(
                    f"\n{key} · signal på dokumentnivå. " + impact(index, targets)
                )
                old = row.get("value", {})
                for k, v in value.items():
                    if v != old.get(k):
                        print(
                            key,
                            k,
                            "tillkom",
                            sorted(set(v) - set(old.get(k, [])))[:16]
                            if isinstance(v, list)
                            else v,
                        )
                        if isinstance(v, list):
                            print("bort", sorted(set(old.get(k, [])) - set(v))[:16])
            else:
                status = "Oförändrat"
            rows.append("| [" + key + "](" + row["url"] + ") | " + status + " |")
    if update and not bad:
        base.write_text(
            json.dumps(spec, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
            newline="\n",
        )
    report = "\n".join(
        [
            "## Källkontroll "
            + datetime.now(timezone.utc).isoformat(timespec="minutes"),
            "",
            "| Källa | Resultat |",
            "|---|---|",
            *rows,
            "",
            "Kontrollera EUT, rättelser och tillämpningsdatum vid avvikelse. "
            "Inga ändringar publiceras automatiskt.",
            "",
            *watch,
        ]
    )
    print(report)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(report + "\n")
    return int(bool(bad))


if __name__ == "__main__":
    sys.exit(main())
