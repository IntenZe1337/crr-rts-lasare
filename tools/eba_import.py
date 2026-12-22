"""Bygg EBA/GL/2020/05 från EBA:s båda rättade språkversioner.

Kör python eba_import.py KATALOG med PyMuPDF 1.27.2.3. Katalogen tar emot
sv.pdf, en.pdf och eba.json. Befintliga PDF-filer används efter hashkontroll.
"""

import argparse
import hashlib
import json
import re
import time
import urllib.error
import urllib.request
from html import escape, unescape
from pathlib import Path

import pymupdf

__version__ = "2026.12.22"

BASE = (
    "https://www.eba.europa.eu/sites/default/files/document_library/"
    "Publications/Guidelines/2020/Guidelines%20on%20Credit%20Risk%20Mitigation"
    "%20for%20institutions%20applying%20the%20IRB%20approach%20with%20own"
    "%20estimates%20of%20LGDs/"
)
EDITION = {
    "sv": (
        "924297",
        "6550e844a4a11792d30704bffc68a96631d632543df0be553fdc49fde9b1c12e",
    ),
    "en": (
        "924280",
        "a2c0318e081da96970726c9266bd8b53f6d32d8871bc48edd5ee17817e3b995f",
    ),
}
LABEL = re.compile(r"-|\(?[a-e]\)|i*v?\.|\(i*v?\)")
NUMBER = re.compile(r"\d+\.")


def original(folder, lang):
    number, checksum = EDITION[lang]
    url = (
        f"{BASE}{number}/Guidelines%20on%20CRM%20for%20A-IRB%20institutions"
        f"_COR_{lang.upper()}.pdf"
    )
    path = folder / f"{lang}.pdf"
    if path.exists():
        data = path.read_bytes()
    else:
        request = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Bankratt/1.0 (+https://intenze1337.github.io/bankrattsportalen/)",
                "Accept": "application/pdf",
            },
        )
        for attempt in range(3):
            try:
                with urllib.request.urlopen(request, timeout=30) as response:
                    data = response.read()
                break
            except (TimeoutError, urllib.error.URLError):
                if attempt == 2:
                    raise
                time.sleep(2**attempt)
    if hashlib.sha256(data).hexdigest() != checksum:
        raise ValueError(f"{lang}: kontrollera ändrad eller skadad EBA-utgåva")
    if not path.exists():
        path.write_bytes(data)
    return data, {"url": url, "sha256": checksum}


def blocks(page):
    for block in page.get_text("dict")["blocks"]:
        spans = [
            s
            for line in block.get("lines", [])
            for s in line["spans"]
            if s["text"].strip()
        ]
        if spans and 60 < spans[0]["bbox"][1] < 790:
            yield spans


def markup(spans):
    """Behåll hänvisningar, index i ELBE och sammansättningar över radskiften."""
    out = ""
    for span in spans:
        text = escape(span["text"].strip())
        if span["size"] < 8:
            tag = "sub" if text == "BE" else "sup"
            out += f"<{tag}>{text}</{tag}>"
        else:
            if out and not (out.endswith(("PD-", "LGD-")) or text[0] in ".,)"):
                out += " "
            out += text
    return " ".join(out.split())


def plain(text):
    return unescape(re.sub(r"<[^>]*>", "", text))


def compact(text):
    return "".join(text.split())


def page_text(page):
    lines = [line.strip() for line in page.get_text().splitlines() if line.strip()]
    if lines[1] != str(page.number + 1):
        raise ValueError("Avvikande sidnumrering i originalet")
    return lines[2:]


def check_text(doc, rows, notes):
    """Jämför samtliga tecken mot en separat textutläsning i PDF:ens ordning."""
    original_text = "".join("".join(page_text(p)) for p in list(doc)[1:])
    generated = []
    previous = None
    for number, row in enumerate(rows, 1):
        if row["group"] != previous:
            generated.append(row["group"])
            previous = row["group"]
        generated.extend((row["title"], f"{number}.", plain(row["html"])))
        # PDF:ens noter står nederst på första respektive andra textsidan.
        if number in (4, 9):
            generated.append(plain(notes[1 if number == 4 else 5]))
    if compact("".join(generated)) != compact(original_text):
        raise ValueError("Texten avviker från EBA:s PDF")
    print(f"{len(doc)} sidor, {len(compact(original_text))} tecken utan blanksteg")


def extract(data):
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        cover = page_text(doc[0])
        if cover[0] != "EBA/GL/2020/05":
            raise ValueError("Fel EBA-riktlinjer")
        rows, notes = [], {}
        group, title = "", ""
        for page in list(doc)[1:]:
            for spans in blocks(page):
                first = spans[0]
                size, token = first["size"], first["text"].strip()
                if size > 20:
                    group = plain(markup(spans))
                elif size > 14:
                    title = plain(markup(spans))
                elif size < 8:
                    notes[{"1": 1, "2": 5}[token]] = markup(spans)
                elif NUMBER.fullmatch(token):
                    if token != f"{len(rows) + 1}.":
                        raise ValueError("Fel punktföljd")
                    rows.append(
                        {
                            "id": token[:-1],
                            "title": title,
                            "group": group,
                            "parts": [markup(spans[1:])],
                        }
                    )
                    title = ""
                else:
                    parts = rows[-1]["parts"]
                    if LABEL.fullmatch(token):
                        parts.append(f"<strong>{token}</strong> " + markup(spans[1:]))
                    elif token.startswith(
                        (
                            "Vid värdering av en säkerhet",
                            "For the purposes of valuing",
                            "Att endast justera PD-skattningarna",
                            "The sole adjustment of the PD",
                        )
                    ):
                        parts.append(markup(spans))
                    else:
                        parts[-1] += " " + markup(spans)
        if len(rows) != 47 or set(notes) != {1, 5}:
            raise ValueError("Förväntade 47 punkter och två fotnoter")
        for row in rows:
            row["html"] = "".join(f"<p>{x}</p>" for x in row.pop("parts"))
        check_text(doc, rows, notes)
        for num, note in notes.items():
            rows[num - 1]["html"] += f"<p>{note}</p>"
        return cover, rows


def build(folder):
    folder.mkdir(exist_ok=True, parents=True)
    data, sv = original(folder, "sv")
    cover, rows = extract(data)
    data, en = original(folder, "en")
    en_cover, en_rows = extract(data)
    for row, other in zip(rows, en_rows, strict=True):
        if (
            row["group"][0] != other["group"][0]
            or bool(row["title"]) != bool(other["title"])
            or row["html"].count("<p>") != other["html"].count("<p>")
        ):
            raise ValueError("Språkversionerna skiljer sig i punkt " + row["id"])
        row["en"] = other["html"]
        row["enTitle"] = other["title"]
        row["enGroup"] = other["group"]
    result = {
        "key": "gcrm",
        "full": " ".join(cover[2:]),
        **sv,
        "enUrl": en["url"],
        "enFull": " ".join(en_cover[2:]),
        "date": "2020-05-06",
        "sources": [sv, en],
        "sections": rows,
    }
    output = json.dumps([result], ensure_ascii=False, indent=2)
    (folder / "eba.json").write_text(output + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, nargs="?", default=Path.cwd())
    build(parser.parse_args().folder)
