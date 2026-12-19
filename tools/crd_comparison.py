"""Bygg CRD-jämförelsen från fyra HTML-original från CELLAR.

Kör med en mapp med dcrd-{sv,en}.html och dcrd_20270111-{sv,en}.html.
De två konsolideringarnas CELEX-nummer kontrolleras i respektive fil.
Behöver lxml. --write krävs för att uppdatera en tidigare verifierad fil.
"""

import argparse
import hashlib
import json
import re
from pathlib import Path

import lxml.html as lh

__version__ = "2026.12.19.post3"
NEW = "02013L0036-20270111"
OLD = "02013L0036-20260711"
TARGET = Path(__file__).resolve().parents[1] / "data/crd-2027-01-11.json"


def space(text):
    return " ".join((text or "").split())


def normalized(text):
    return re.sub(r"\s+", "", text)


def parts(node, path, result):
    """Spara varje text en gång i dokumentordning med aktuell punkt och led."""

    def add(text):
        if line := space(text):
            result.append([path, line])

    add(node.text)
    for child in node:
        kind = child.get("class")
        if kind == "grid-container grid-list":
            token = space(child[0].text_content()).strip("().")
            if token == "—":
                parts(child, path, result)
            elif not re.fullmatch(r"[a-z0-9]+", token):
                raise ValueError(f"Oväntat led {token}")
            else:
                parts(child, path + "-" + token, result)
        elif kind == "norm" and child.tag == "div":
            no = space(child[0].text_content()).rstrip(".")
            if not re.fullmatch(r"[0-9]+[a-z]?", no):
                raise ValueError(f"Oväntad punkt {no}")
            path = path.split("-")[0] + "-" + no
            parts(child, path, result)
        elif child.tag == "div":
            parts(child, path, result)
        else:
            add(child.text_content())
        add(child.tail)


def load(folder, celex, lang, metadata):
    prefix = "dcrd" if celex == OLD else "dcrd_20270111"
    data = (folder / f"{prefix}-{lang}.html").read_bytes()
    day = celex.split("-")[1]
    mark = f"{celex[:10]} — {lang.upper()} — {day[6:]}.{day[4:6]}.{day[:4]}"
    # Titeln hänvisar till grundaktens nummer. Referensraden anger
    # konsolideringens nummer. Båda ska bära samma språk och datum.
    title = ("3" + mark[1:] + "</title>").encode()
    if mark.encode() not in data[:2000] or title not in data[:2000]:
        raise ValueError(f"Fel källtext, väntade {mark}")
    metadata[celex + "-" + lang] = {
        "url": "https://publications.europa.eu/resource/celex/" + celex,
        "sha256": hashlib.sha256(data).hexdigest(),
    }
    root = lh.fromstring(data)
    for tag in root.xpath('//p[@class="modref"]|//a[starts-with(@title,"32")]'):
        tag.drop_tree()
    return root, {
        e.get("id")[4:]: e
        for e in root.xpath('//*[starts-with(@id,"art_")]')
        if re.fullmatch(r"art_[0-9]+[a-z]*", e.get("id"))
    }


def without_notes(node):
    return normalized(
        "".join(node.xpath('.//text()[not(ancestor::a[starts-with(@href,"#E")])]'))
    )


def extract(folder, lang, metadata):
    previous, earlier = load(folder, OLD, lang, metadata)
    tree, current = load(folder, NEW, lang, metadata)
    if len(earlier) != 190 or len(current) != 206 or earlier.keys() - current.keys():
        raise ValueError("Avvikande artikelbestånd")
    for appendix in ("I", "II"):
        earlier["b" + appendix] = previous.get_element_by_id("anx_" + appendix)
        current["b" + appendix] = tree.get_element_by_id("anx_" + appendix)
    result = {}
    for key, node in current.items():
        source = normalized(node.text_content())
        old = earlier.get(key)
        reuse = old is not None and without_notes(old) == without_notes(node)
        if reuse:
            if old.xpath(".//img/@src") != node.xpath(".//img/@src"):
                raise ValueError(f"Ändrade bilder i {lang} artikel {key}")
            if old.xpath(".//td/@rowspan|.//td/@colspan") != node.xpath(
                ".//td/@rowspan|.//td/@colspan"
            ):
                raise ValueError(f"Ändrad tabell i {lang} {key}")
        elif node.xpath(".//img|.//table|.//script|.//style"):
            raise ValueError(f"Granska bild eller tabell i artikel {key}")
        notes = {}
        for a in node.xpath('.//a[starts-with(@href,"#E")]'):
            p = tree.get_element_by_id(a.get("href")[1:]).getparent()
            if p.get("class") != "footnote":
                raise ValueError(key)
            notes[space(a.text_content())] = space(p.text_content())
        if key.startswith("b"):
            title = ("Bilaga " if lang == "sv" else "Annex ") + key[1:]
        elif node[1].get("class") == "eli-title":
            title = space(node[1].text_content())
        elif key == "54a" and node[1].get("class") == "norm":
            title = "Utan rubrik" if lang == "sv" else "No heading"
        else:
            raise ValueError(f"Oväntad artikelrubrik i {key}")
        result[key] = dict(
            title=title,
            notes=notes,
            added=old is None,
            renumbered=reuse and normalized(old.text_content()) != source,
            reuse=reuse,
        )
        if reuse:
            prior = old.xpath('.//a[starts-with(@href,"#E")]')
            latest = node.xpath('.//a[starts-with(@href,"#E")]')
            if len(prior) != len(latest):
                raise ValueError(f"Antalet noter avviker i {key}")
            mapping = {}
            for a, b in zip(prior, latest, strict=True):
                n = space(a.text_content())
                m = space(b.text_content())
                if mapping.setdefault(n, m) != m:
                    raise ValueError(f"Osäker notkoppling {key}.{n}")
            result[key]["mapping"] = mapping
        else:
            rows = []
            parts(node, key, rows)
            if normalized("".join(s for _, s in rows)) != source:
                raise ValueError(f"Textavvikelse i {lang} artikel {key}")
            result[key]["rows"] = rows
    return result


def ids(row):
    return list(dict.fromkeys(k for k, _ in row.get("rows", [])))


def build(folder):
    meta = {}
    sv, en = (extract(folder, lang, meta) for lang in ["sv", "en"])
    if sv.keys() != en.keys() or len(sv) != 208:
        raise ValueError("Avvikande uppsättning jämförelseartiklar")
    for key in sv:
        if ids(sv[key]) != ids(en[key]) or sv[key]["added"] != en[key]["added"]:
            raise ValueError(f"Indelningen skiljer sig i artikel {key}")
        if sv[key]["reuse"] != en[key]["reuse"]:
            raise ValueError(f"Olika ändringar i artikel {key}")
        if sv[key]["renumbered"] != en[key]["renumbered"]:
            raise ValueError(f"Avvikande fotnot i artikel {key}")
    renumbered = [key for key, row in sv.items() if row["renumbered"]]
    changed = [key for key, row in sv.items() if not row["reuse"]]
    if len(renumbered) != 18 or len(changed) != 19:
        raise ValueError("Avvikande antal ändrade artiklar eller noter")
    print("Endast ändrade notnummer", renumbered)
    print(
        len(sv) - 2,
        "artiklar, två bilagor,",
        sum(x["added"] for x in sv.values()),
        "nya",
    )
    print(sum(len(ids(x)) for x in sv.values()), "mål i nya och ändrade artiklar")
    return dict(
        celex=NEW,
        prior=OLD,
        source=meta,
        order=list(sv),
        changed=changed,
        renumbered=renumbered,
        sv=sv,
        en=en,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    data = (
        json.dumps(build(args.folder), ensure_ascii=False, indent=1) + "\n"
    ).encode()
    if args.write:
        TARGET.write_bytes(data)
    elif data != TARGET.read_bytes():
        raise SystemExit("Skillnad mot den lagrade jämförelsen")
    print(hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    main()
