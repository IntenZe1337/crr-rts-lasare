"""Bygg sökbara originalutdrag ur EBA:s PDF-filer med PyMuPDF.

Kör python tools/eba_pages.py MAPP där MAPP innehåller PDF-originalen
och manifest.json med URL och SHA-256 per fil. Utan --write kontrolleras
det tidigare utdraget. Ändringar av original kräver särskild granskning.
"""

import argparse
import base64
import gzip
import json
import re
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlparse

import pymupdf

__version__ = "2026.12.19"
target = Path(__file__).resolve().parents[1] / "data/eba-sidor.json"
# Originalfil, första och sista PDF-sida. Två engelska riktlinjer
# utgör delar av slutrapporter med åtföljande konsekvensanalys.
sources = {
    "hval-en": ("hval-en", 1, 96),
    "gdod2016-sv": ("gdod-2016-sv", 1, 30),
    "gdod2016-en": ("gdod-engelsk-en", 1, 29),
    "gdod2026-sv": ("gdod-2026-sv", 1, 7),
    "gdod2026-en": ("gdod-2026-en", 24, 30),
    "gpd-sv": ("gpd-sv", 1, 58),
    "gpd-en": ("gpd-en", 1, 57),
    "gdt-sv": ("gdt-sv", 1, 14),
    "gdt-en": ("gdt-en", 38, 50),
}
digests = {
    "hval-en": "d8dedcab6ab8573bbb2298bb8db8f348830943a7222631c9df644131610cbea7",
    "gdod2016-sv": "5ca8d8456f6a2c546db77743e4159b1adce3916a2adbe8925d267a312a944976",
    "gdod2016-en": "8840d45b9867b731a8399ab1fbe3aa51aa2817962d034c6edfde71f5c2e5af93",
    "gdod2026-sv": "1486ac221a5f4f898f581ae94e73d14b21592b22b95419a8eba1921691c7c0a7",
    "gdod2026-en": "055912cee229b98c0f07681186cbae180f497720c6bddbe25586af473ef84adf",
    "gpd-sv": "c970aa6988e729e245b68ee76c0e041863dd3ff03caf06b7b0b10cc094a62d83",
    "gpd-en": "9f0e0e1d60fd93ed7a43f57c5a81be22a4281d22a421006524411d3d6b6e01c4",
    "gdt-sv": "b1174a55a6aa13deda1b02e2eefca1d68d11bc76442ea5fb8bde313734babd69",
    "gdt-en": "2cb600d1ddfa4ad1cb6819b49a8bf16905c1d4faceb0bf8058fed59dc58444fd",
}
glyphs = str.maketrans(
    {
        "\uf0b7": "•",
        "\uf0a7": "▪",
        "\uf0da": "▸",
        "ﬁ": "fi",
        "ﬀ": "ff",
        "ﬂ": "fl",
        "ﬃ": "ffi",
        "ﬄ": "ffl",
    }
)
formulas = {
    "𝐿𝐿= 𝐸𝐸−𝑃𝑃": "L = (E − P) / E",
    "𝐸𝐸": "",
    "𝐷𝐷𝐷𝐷= 𝑁𝑁𝑁𝑁𝑁𝑁0 −𝑁𝑁𝑁𝑁𝑁𝑁1": "DO = (NPV₀ − NPV₁) / NPV₀",
    "𝑁𝑁𝑁𝑁𝑁𝑁0": "",
}


def rows(page, name):
    n = page.number + 1
    groups = []
    abbreviations = name == "hval-en" and n in (6, 7)
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 0:
            continue
        lines = []
        for row in block["lines"]:
            x, y = row["bbox"][:2]
            spans = row["spans"]
            text = " ".join("".join(s["text"] for s in spans).split())
            if not text or y < 83 or (y >= 783 and text.isnumeric()):
                continue
            size = max(s["size"] for s in spans)
            if name.startswith("gdod2016-") and n in (12, 13):
                text = formulas.get(text, text)
            text = text.translate(glyphs)
            if not text:
                continue
            if re.search(r"[\ue000-\uf8ff\U0001d400-\U0001d7ff]", text):
                raise ValueError(f"Oväntat tecken i {name} s. {n} {text}")
            if abbreviations and size < 18:
                # Högra kolumnen kan ha flera rader. Följ textobjektens
                # ordning för att behålla uppslagsord och rätt förklaring.
                if x < 200:
                    if groups and groups[-1][0] == "term" and not groups[-1][2]:
                        groups[-1][1] += " " + text
                    else:
                        groups.append(["term", text, ""])
                else:
                    if not groups or groups[-1][0] != "term":
                        raise ValueError(f"Förkortning saknas för {text}")
                    groups[-1][2] = (groups[-1][2] + " " + text).strip()
                continue
            kind = "h" if size > 11.05 else "note" if size < 10 else "p"
            if abbreviations:
                groups.append([kind, text])
            else:
                lines.append([kind, text])
        if lines:
            kind = lines[0][0]
            sep = "\n" if name == "hval-en" and n in (2, 3, 5) else " "
            groups.append([kind, sep.join(t for _, t in lines)])
    if not groups or any(r[0] == "term" and not r[2] for r in groups):
        raise ValueError(f"Tom text i {name} s. {n}")
    return groups


def build(folder):
    manifest = json.loads((folder / "manifest.json").read_bytes())
    documents = {}
    for name, (stem, first, last) in sources.items():
        filename = stem + ".pdf"
        meta = manifest[filename]
        sha = sha256((folder / filename).read_bytes()).hexdigest()
        if sha != meta["sha256"] or sha != digests[name]:
            raise ValueError(f"Fel original för {name}")
        url = urlparse(meta["url"])
        if url.scheme != "https" or url.hostname not in {
            "eba.europa.eu",
            "www.eba.europa.eu",
        }:
            raise ValueError(f"Fel källadress för {name}")
        with pymupdf.open(folder / filename) as pdf:
            pages = {n: rows(pdf[n - 1], name) for n in range(first, last + 1)}
        documents[name] = dict(url=meta["url"], sha256=sha, pages=pages)
        print(name, len(pages))
    return documents


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    docs = build(args.folder)
    raw = json.dumps(docs, ensure_ascii=False, separators=(",", ":")).encode()
    if args.write:
        body = base64.b64encode(gzip.compress(raw, mtime=0)).decode()
        target.write_bytes((json.dumps({"body": body}) + "\n").encode())
    data = target.read_bytes()
    if gzip.decompress(base64.b64decode(json.loads(data)["body"])) != raw:
        raise SystemExit("Skillnad mot tidigare PDF-text")
    print(sum(len(v["pages"]) for v in docs.values()), "PDF-sidor")
    print(sha256(data).hexdigest())


if __name__ == "__main__":
    main()
