"""Importera hela ECB:s guide v4.1 med en sektion per fysisk PDF-sida.

Kör python ecb_import.py i en arbetskatalog med originalfilen. Hämtar filen
från ECB om den saknas. Provat med PyMuPDF 1.27.2.3 och pdfplumber 0.11.9.
Originalet, © European Central Bank 2026, får återges för utbildningsändamål
och icke-kommersiellt med angivande av källa. Se sista sidan i originalet.
"""

import argparse
import hashlib
import io
import json
import re
from collections import Counter
from functools import lru_cache
from html import escape, unescape
from itertools import groupby
from pathlib import Path
from urllib.request import urlopen

import pdfplumber
import pymupdf

__version__ = "2026.12.20"
URL = (
    "https://www.bankingsupervision.europa.eu/ecb/pub/pdf/"
    "ssm.supervisory_guide_egim_202606.en.pdf"
)
DIGEST = "e2df64d9ceac698131e9c77f8914217b2b6853bb73c8a9f60695ae0a5fc5a3b5"
PAGES = 374
HEADING = {"Title", "H1", "H2", "H3", "H4", "H5", "H6"}
BLOCK = HEADING | {"P", "TOCI", "LI"}
CUSTOM = {1: "Cover", 2: "Document releases", 374: "Copyright and publication data"}


def original(path):
    if path.exists():
        payload = path.read_bytes()
    else:
        with urlopen(URL, timeout=60) as response:
            payload = response.read()
    if hashlib.sha256(payload).hexdigest() != DIGEST:
        raise ValueError("Avvikande original. Kontrollera utgåvan innan ny import.")
    if not path.exists():
        path.write_bytes(payload)
    return payload


def structure(document):
    """Matcha sidans lokala MCID mot dess stycke och eventuella tabellcell."""

    def value(xref, name):
        return document.xref_get_key(xref, name)[1]

    def ref(xref, name):
        return int(value(xref, name).split()[0])

    root = ref(document.pdf_catalog(), "StructTreeRoot")
    tree = value(ref(root, "ParentTree"), "Nums")
    parents = {int(x): int(y) for x, y in re.findall(r"(\d+) (\d+) 0 R", tree)}

    @lru_cache(maxsize=4096)
    def ancestors(xref):
        kind = value(xref, "S").removeprefix("/")
        if kind == "Document":
            return ()
        return ((kind, xref),) + ancestors(ref(xref, "P"))

    def lookup(page):
        parent = parents[ref(page.xref, "StructParents")]
        return [
            ancestors(int(x))
            for x in re.findall(r"(\d+) 0 R", document.xref_object(parent))
        ]

    return lookup


def page_runs(chars):
    """Samla ihop enskilda tecken som delar struktur och typografi."""
    result = []
    for c in chars:
        key = c["mcid"], c["fontname"], c["size"], c["matrix"][5]
        if result and result[-1][0] == key and c["x0"] - result[-1][1] <= 1:
            result[-1][1] = c["x1"]
            result[-1][2] += c["text"]
        else:
            result.append([key, c["x1"], c["text"]])
    return result


def semantic_path(path):
    """Noter i tabeller kan ha tabellens hela sökväg efter notstycket."""
    for idx, (tag, ref) in enumerate(path):
        if tag in BLOCK:
            if len(path) > idx + 1 and path[idx + 1][0] in {"TH", "TD"}:
                return tuple(reversed(path[idx + 1 : idx + 5]))
            return ((tag, ref),)
    return (next(pair for pair in path if pair[0] in {"Figure", "Formula"}),)


def text_run(font, size, text, path, table):
    # Symbol MT:s α på den tryckta sidan 347 saknar publik Unicode-kod i PDF:en.
    if "SymbolMT" in font:
        text = text.replace("\uf061", "α")
    safe = escape(text, quote=False)
    if not text.strip():
        return safe
    if "Arial" in font:
        heading_note = (
            size < 14 and HEADING.intersection(dict(path)) and ("Link" in dict(path))
        )
        marker = size < (5 if table else 7) or heading_note
        if text.isdigit() and marker:
            return f"<sup>{safe}</sup>"
        if "Italic" in font:
            return f"<em>{safe}</em>"
        if "Bold" in font and not table:
            return f"<strong>{safe}</strong>"
    if path[0][0] == "Lbl":
        return f"<strong>{safe}</strong>"
    return safe


def paragraph(runs):
    output = []
    for path, (mcid, font, size, baseline), value in runs:
        table = semantic_path(path)[0][0] == "Table"
        output.append(text_run(font, size, value, path, table))
    return " ".join("".join(output).split())


def table_markup(data):
    """I referenstabellerna löper namn och datum över flera artikelrader."""
    rows = []
    for _, row_items in groupby(data, key=lambda a: a[0][2]):
        row = []
        for cell, items in groupby(row_items, key=lambda a: a[0][3]):
            tag = cell[0].lower()
            content = " ".join(s for _, s in items)
            row.append((tag, content))
        rows.append(row)
    result = ["<table>"]
    columns = len(rows[0])
    for n, row in enumerate(rows):
        result.append("<tr>")
        span = 1
        if columns == 4 and len(row) == 4:
            while n + span < len(rows) and len(rows[n + span]) == 2:
                span += 1
        for col, (tag, content) in enumerate(row):
            attrs = ""
            if col < 2 and span > 1:
                attrs = f' rowspan="{span}"'
            if columns == 4 and len(row) == 3 and col == 2:
                attrs = ' colspan="2"'
            result.append(f"<{tag}{attrs}>{content}</{tag}>")
        result.append("</tr>")
    result.append("</table>")
    return "".join(result)


def render(runs, paths):
    pieces = []
    has_math = False
    expected = []
    for key, _, content in runs:
        mcid, font, size, baseline = key
        if mcid is None:
            if content.strip() and baseline > 45:
                raise ValueError("Oväntad text utanför den taggade strukturen")
            continue
        path = paths[mcid]
        if "Math" in font or any(t in {"Formula", "Figure"} for t, _ in path):
            has_math = True
        pieces.append((path, key, content))
        expected.append(content)
    groups = []
    for key, block in groupby(pieces, key=lambda r: semantic_path(r[0])):
        content = paragraph(block)
        if key[0][0] == "Table" or content:
            groups.append((key, content))
    markup = []
    for (tag, ref), items in groupby(groups, key=lambda part: part[0][0]):
        if tag == "Table":
            markup.append(table_markup(items))
        else:
            name = "h4" if tag in HEADING else "p"
            markup.extend(f"<{name}>{s}</{name}>" for _, s in items)
    return "\n".join(markup), "".join(expected), has_math


def compact(s):
    return "".join(s.split())


def verify(number, markup, expected, raw, original_text):
    if compact(raw) != compact(original_text):
        raise ValueError(f"Sida {number}: PDF-läsarnas teckenföljd skiljer sig")
    plain = unescape(re.sub(r"<[^>]*>", "", markup))
    if number == 348:
        expected = expected.replace("\uf061", "α")
    if not plain.strip() or compact(plain) != compact(expected):
        raise ValueError(f"Sida {number}: textbortfall eller ändrad ordning")
    if re.search(r"[\ue000-\uf8ff\ufffd]", plain) or "(cid:" in plain:
        raise ValueError(f"Sida {number}: otolkade tecken")


def convert(payload):
    sections = []
    with (
        pymupdf.open(stream=payload, filetype="pdf") as doc,
        pdfplumber.open(io.BytesIO(payload)) as pdf,
    ):
        if len(doc) != PAGES or len(pdf.pages) != PAGES:
            raise ValueError("Avvikande antal sidor")
        toc = doc.get_toc()
        groups = {p: text for level, text, p in toc if level == 2}
        titles = {}
        for level, text, number in toc:
            if level > 2:
                titles.setdefault(number, text)
        lookup = structure(doc)
        title = doc.metadata["title"]
        group = title
        topic = ""
        for n, (page, source) in enumerate(zip(doc, pdf.pages, strict=True), 1):
            if n in groups:
                group, topic = groups[n], groups[n]
            if n == PAGES:
                group = title
            topic = CUSTOM.get(n, titles.get(n, topic))
            runs = page_runs(source.chars)
            source.close()
            markup, expected, special = render(runs, lookup(page))
            raw = "".join(s for _, _, s in runs)
            verify(n, markup, expected, raw, page.get_text())
            section = {"id": f"p{n}", "title": topic, "group": group, "html": markup}
            if special or page.get_images():
                section["original"] = True
            sections.append(section)
            for level, text, page_number in toc:
                if level > 2 and page_number == n:
                    topic = text
    return {
        "key": "ecb",
        "full": title,
        "url": URL,
        "sha256": DIGEST,
        "sources": [{"url": URL, "sha256": DIGEST}],
        "sections": sections,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", type=Path, default=Path(URL.split("/")[-1]))
    parser.add_argument("--output", type=Path, default=Path("ecb.json"))
    args = parser.parse_args()
    guide = convert(original(args.pdf))
    result = json.dumps([guide], ensure_ascii=False, indent=2) + "\n"
    if result.count("<table>") != 48:
        raise ValueError("Avvikande antal tabeller")
    args.output.write_bytes(result.encode("utf-8"))
    sections = guide["sections"]
    print(Counter(section["group"] for section in sections))
    print(len(sections), "sidor,", result.count("<table>"), "tabeller")
    print(hashlib.sha256(result.encode("utf-8")).hexdigest())


if __name__ == "__main__":
    main()
