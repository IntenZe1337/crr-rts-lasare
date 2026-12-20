"""Build the dated IRB supplement from the three independently checked imports."""

import base64
import gzip
import hashlib
from html import escape
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

__version__ = "2026.12.20"
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "irk-2026-12-20"
ECB_PDF = "ssm.supervisory_guide_egim_202606.en.pdf"

# Title for the tab, reference, edition, from, CELEX identities, legal status.
META = {
    "d598": (
        "Specialutlåning",
        "2021/598",
        "Grundakt · tillämpas från 2022-04-14",
        "2022-04-14",
        "32021R0598",
        "",
        "Delegerad förordning (RTS)",
        "Bindande. Kriterier för specialutlåning.",
    ),
    "d183": (
        "Kreditriskjusteringar",
        "183/2014",
        "Konsoliderad 2022-07-11 · ändrad genom 2022/954",
        "2022-07-11",
        "32014R0183",
        "02014R0183-20220711",
        "Delegerad förordning (RTS)",
        "Bindande. Allmänna och specifika kreditriskjusteringar.",
    ),
    "i100": (
        "Gemensamma beslut",
        "2016/100",
        "Konsoliderad 2025-12-11 · ändrad genom 2025/2338",
        "2025-12-11",
        "32016R0100",
        "02016R0100-20251211",
        "Genomförandeförordning (ITS)",
        "Bindande. Gemensam prövning av vissa tillstånd.",
    ),
    "gcrm": (
        "Kreditriskreducering",
        "EBA/GL/2020/05",
        "Rättad utgåva · tillämpas från 2022-01-01",
        "2022-01-01",
        "",
        "",
        "EBA-riktlinjer",
        "Myndigheter och institut ska med alla tillgängliga medel söka följa "
        "riktlinjerna enligt artikel 16 i EBA-förordningen. "
        "De är inte bindande på samma sätt som en "
        "EU-förordning.",
    ),
    "ecb": (
        "ECB · interna modeller",
        "ECB",
        "Version 4.1 · juni 2026 · engelska",
        "2026-06-26",
        "",
        "",
        "ECB:s tillsynsvägledning",
        "ECB beskriver hur den bedömer interna modeller inom den gemensamma "
        "tillsynsmekanismen. Vägledningen är jämförelsematerial för svensk tillsyn "
        "och skapar inga egna bindande krav.",
    ),
}
RELATED = {
    "d598": ["crr-147", "crr-153", "crr-158"],
    "d183": ["crr-159", "crr-166", "crr-178"],
    "i100": ["crr-20", "crr-143", "crr-151", "d529-4"],
    "gcrm": ["crr-161", "crr-181", "crr-183", "gpd-top"],
    "ecb": ["crr-143", "crr-283", "d439-top", "hval-top"],
}
ALLOWED = re.compile(
    r"</?(?:p|em|strong|sup|sub|small|h[456]|table|tbody|thead|tr|th|td|ol|ul|li|br|i|b)>"
    r'|<t[dh](?: (?:rowspan|colspan)="[1-9]\d*")+>'
)


def packed(obj):
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()
    return gzip.compress(raw, mtime=0)


def external(url, label):
    address = urlparse(url)
    assert address.scheme == "https" and address.hostname in {
        "eur-lex.europa.eu",
        "www.eba.europa.eu",
        "eba.europa.eu",
        "www.bankingsupervision.europa.eu",
    }, url
    return (
        f'<a target="_blank" rel="noopener noreferrer" href="{escape(url)}">'
        f"{escape(label)} ↗</a>"
    )


def header(doc, meta):
    k = doc["key"]
    links = external(doc["url"], "ECB · original (PDF)" if k == "ecb" else "Svenska")
    if k != "ecb":
        links += " · " + external(doc["enUrl"], "English")
    if k == "ecb":
        note = (
            "© European Central Bank, 2026. Hela guiden i engelsk originaltext, "
            "omflödad per PDF-sida. Sidfötterna har ersatts med sidnummer. "
            "Se figurer, formler och layout på motsvarande sida i originalet. "
            "Återgiven för utbildning och icke-kommersiellt bruk."
        )
        links += (
            f' · <a href="data/irk-2026-12-20/{ECB_PDF}" download '
            'class="ecb-download">Hämta hela originalet (PDF)</a>'
        )
    elif k == "gcrm":
        note = (
            "Källa och upphovsrätt © Europeiska bankmyndigheten (EBA), 2020. "
            "Svenska och engelska punkter visas med anpassad typografi. "
            "Kontrollera äldre artikelhänvisningar mot vald CRR-lydelse."
        )
    else:
        note = (
            "Källa © Europeiska unionen, EUR-Lex. De autentiska texterna finns i "
            "EU:s officiella tidning. Ingress och skäl återges från grundakten."
        )
        if meta["cons"]:
            for lang in ("SV", "EN"):
                u = (
                    "https://eur-lex.europa.eu/legal-content/"
                    + lang
                    + "/TXT/?uri=CELEX:"
                )
                links += " · " + external(u + meta["celex"], "Grundakt " + lang)
    refs = []
    for target in RELATED[k]:
        key, unit = target.split("-")
        name = {
            "crr": "CRR",
            "d529": "529/2014",
            "gpd": "EBA om PD och LGD",
            "d439": "2022/439",
            "hval": "Valideringshandboken",
        }[key]
        text = name + (" art. " + unit if unit != "top" else "")
        refs.append(f'<a href="#{target}">{text}</a>')
    return (
        f'<header class="dochead" id="{k}-top"><div class="dk">{meta["tag"]}</div>'
        f'<h1>{escape(doc["full"])}</h1><p class="ver"><span class="vtxt">'
        f'{meta["version"]}</span></p><p>{meta["status"]}</p><p class="note">{note}</p>'
        f'<p class="irk-sources">{links}</p>'
        '<p class="note">Länkarna i texten visar ett urval av hänvisningar på '
        'artikelnivå. Kontrollera punkt och lydelse i den citerade rättsakten.</p>'
        f'<p class="irk-sources"><b>Läs tillsammans med</b> {" · ".join(refs)}</p>'
        "</header>"
    )


def caption(k, s, en=False):
    nr = s["id"]
    title = s.get("enTitle" if en else "title") or ""
    if k == "ecb":
        page = int(nr[1:])
        name = f"PDF-sida {page}"
        if 1 < page < 374:
            title = f"Tryckt sida {page - 1}" + (" · " + title if title else "")
        return name, title
    if nr.isdigit():
        prefix = (
            ("Paragraph" if en else "Punkt")
            if k == "gcrm"
            else ("Article" if en else "Artikel")
        )
        return f"{prefix} {nr}", title
    if re.fullmatch(r"s\d+", nr):
        return ("Recital " if en else "Skäl ") + nr[1:], ""
    return title or nr, ""


# Link the article, not potentially renumbered paragraphs in an older text.
# Require a named source. Leave ambiguous shorthand and lists for manual review.
ARTICLE_REF = re.compile(
    r"\b(?:artikel|Article)\s+(\d{1,3}[a-z]{0,2})"
    r"(?=(?:\.\d+| ?\(\w+\)| [a-z]\))*(?: [a-z])?"
    r"(?: (?:första|andra|tredje|fjärde) stycket)?\s+"
    r"(?:(?:i )?förordning \(EU\) nr 575/2013"
    r"|of (?:Regulation \(EU\) No 575/2013|the (CRR|CRD)(?!\s*[23])"
    r"|Commission Delegated Regulation \(EU\) (?:No )?"
    r"(2022/439|529/2014|2021/930)))\b)",
    re.I,
)
ACT = {"crd": "dcrd", "2022/439": "d439", "529/2014": "d529", "2021/930": "d930"}


def reference(match):
    source = (match[2] or match[3] or "CRR").lower()
    target = ACT.get(source, "crr") + "-" + match[1].lower()
    return f'<a class="x" href="#{target}">{match[0]}</a>'


def section(doc, s, en=False):
    k, nr = doc["key"], s["id"]
    anchor = k + "-" + nr
    uid = ("en_" if en else "") + anchor
    name, title = caption(k, s, en)
    body = s["en" if en else "html"]
    if "<" in ALLOWED.sub("", body):
        raise ValueError(f"{uid}: okänd HTML-tagg")
    body = body.replace("<table>", '<div class="irk-grid" tabindex="0"><table>')
    body = body.replace("</table>", "</table></div>")
    body = ARTICLE_REF.sub(reference, body)
    css = (
        "art"
        if k == "ecb" or nr.isdigit()
        else ("rct" if re.fullmatch(r"s\d+", nr) else "art anx")
    )
    if en and s.get("enGroup") and s.get("groupStart"):
        body = f"<h4>{escape(s['enGroup'])}</h4>" + body
    if k == "ecb":
        label = (
            "Kontrollera layouten i originalet"
            if s.get("original")
            else "Visa originalsidan"
        )
        body += (
            '<div class="ecb-page">'
            + external(doc["url"] + "#page=" + nr[1:], label)
            + "</div>"
        )
    return (
        f'<article class="{css} irk-unit" id="{uid}" data-doc="{k}" data-n="{nr}">'
        f'<h3 class="at"><a class="an" href="#{anchor}">{escape(name)}</a>'
        f'<span class="ast">{escape(title)}</span></h3>{body}</article>'
    )


def build(doc):
    k = doc["key"]
    tab, code, edition, start, celex, cons, tag, status = META[k]
    items = doc["sections"]
    ids = [row["id"] for row in items]
    assert len(set(ids)) == len(ids) and all(re.fullmatch(r"[a-z0-9]+", i) for i in ids)
    count = {"gcrm": 47, "d183": 7, "d598": 7, "i100": 14, "ecb": 374}[k]
    prefix = "p" if k == "ecb" else ""
    assert [i for i in ids if re.fullmatch(prefix + r"\d+", i)] == [
        prefix + str(n) for n in range(1, count + 1)
    ]
    if k == "d598":
        assert ids[-4:] == ["bil1", "bil2", "bil3", "bil4"]
    meta = dict(
        key=k,
        short=code,
        tab=tab,
        card=tab,
        full=doc["full"],
        version=edition,
        alias=[code, tab],
        unit={"ecb": "Sida", "gcrm": "Punkt"}.get(k, "Art."),
        lang="en" if k == "ecb" else "sv",
        celex=celex,
        cons=cons,
        tag=tag,
        status=status,
        period=[start, "", code + " · " + edition + ". " + status],
        unitLabels={},
        related=RELATED[k],
    )
    chunks = [
        f'<div class="doc irk-supplement" id="doc-{k}" data-doc="{k}" hidden>',
        header(doc, meta),
    ]
    toc = [f'<nav class="toc" id="toc-{k}" data-doc="{k}" hidden><ul>']
    english = {}
    group = None
    for s in items:
        uid = k + "-" + s["id"]
        name, title = caption(k, s)
        if not s["id"].isdigit():
            meta["unitLabels"][s["id"]] = name
        new = s.get("group") or tab
        if uid == "ecb-p374":
            new = "Publication details"
        if new != group:
            if group:
                toc.append("</ul></li>")
            group = new
            h = k + "-h-" + s["id"]
            chunks.append(f'<h2 class="hd l1" id="{h}">{escape(group)}</h2>')
            toc.append(
                f'<li class="tg lv1"><a href="#{h}"><b>{escape(group)}</b></a><ul>'
            )
            s["groupStart"] = True
        toc.append(
            f'<li class="ta lv2"><a href="#{uid}"><b>{escape(name)}</b> '
            f"{escape(title)}</a></li>"
        )
        chunks.append(section(doc, s))
        if k != "ecb":
            english[uid] = section(doc, s, True)
    chunks.append("</div>")
    toc.append("</ul></li></ul></nav>")
    return dict(
        meta=meta,
        doc="".join(chunks),
        toc="".join(toc),
        en=base64.b64encode(packed(english)).decode() if english else "",
    )


def main(work):
    docs = []
    for task in ("eu", "eba", "ecb"):
        docs.extend(json.loads((work / task / (task + ".json")).read_bytes()))
    assert [m["key"] for m in docs] == list(META)
    bundle = packed([build(doc) for doc in docs])
    pdf = (work / "ecb" / ECB_PDF).read_bytes()
    assert hashlib.sha256(pdf).hexdigest() == docs[-1]["sha256"]
    OUT.mkdir(exist_ok=True)
    (OUT / ECB_PDF).write_bytes(pdf)
    (OUT / "fulltext.gz").write_bytes(bundle)
    manifest = {
        "date": "2026-12-20",
        "sha256": hashlib.sha256(bundle).hexdigest(),
        "documents": {
            d["key"]: {"sources": d["sources"], "units": len(d["sections"])}
            for d in docs
        },
    }
    (OUT / "sources.json").write_text(json.dumps(manifest, indent=2) + "\n", "utf-8")
    print(manifest["sha256"])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
