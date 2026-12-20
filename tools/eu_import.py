"""Build the three IRB legal texts. Usage: python eu_import.py CACHE OUTPUT.json

Requires requests and beautifulsoup4. Download the Publications Office XHTML
manifestations, not the multilingual EUR-Lex navigation shell. A saved source
must be accompanied by its .url file, generated on the first run.
"""

import argparse
import hashlib
import html
import json
import re
import time
import warnings
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup, Comment, Tag, XMLParsedAsHTMLWarning

__version__ = "2026.12.20"

# EUT original, consolidated text (if different), recitals, articles, annexes.
ACTS = {
    "d598": ("32021R0598", "32021R0598", 12, 7, 4),
    "d183": ("32014R0183", "02014R0183-20220711", 15, 7, 0),
    "i100": ("32016R0100", "02016R0100-20251211", 16, 14, 0),
}
ROWS = [44, 28, 27, 16]
# Pin each checked XHTML manifestation, including the original preambles.
# If an upstream file changes, compare it with the original before updating.
# Values below are in English, Swedish order.
SHA = {
    "02014R0183-20220711": (
        "04413ca550ba2ea85973f1482759cfaf87ffba8c73aa93faf3595254714379d0",
        "fdf6120450cac201ee98dbcbf68be2ef14f38f74b265283cfe0458640fcfc861",
    ),
    "02016R0100-20251211": (
        "9529fc54e196d99b853461884f3c548e519bf726d49698bcdb342a9a93fe671d",
        "f3c7743fcbb9dbcdebedbc4652603d2c147ce65cbfda3c27af0b8eb39f18a896",
    ),
    "32014R0183": (
        "d08f1ce815354f690de5994978d9ded37a72663253b14766438b7a034542e2ea",
        "d8eaace48bc78ee666dd421ecca7a93729702a6b858cd8abb0494dd6e7175ab8",
    ),
    "32016R0100": (
        "098a11cb3caa17be10a09532f6541771f29a76db24ec966966fa8e326c73ff0c",
        "62f940c199ad263744ad6dc944d6ab2bf634f07cf4c1eb9ddda3a60bbca2770b",
    ),
    "32021R0598": (
        "b76401e1a532c1ffcfe9ec4949d7cacb69fe9cb561ad6a76cee73e6678ba2747",
        "ce9095320f34b8d9b2343c311dbb91aa3185ed7a4076c9956e69a7cd84c62d6e",
    ),
}


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def portal(celex, lang):
    return f"https://eur-lex.europa.eu/legal-content/{lang}/TXT/?uri=CELEX:{celex}"


def download(celex, lang):
    for attempt in range(3):
        try:
            url = f"https://publications.europa.eu/resource/celex/{celex}"
            for _ in range(4):
                check(urlsplit(url).netloc == "publications.europa.eu", url)
                response = requests.get(
                    url,
                    timeout=22,
                    headers={
                        "Accept": "application/xhtml+xml,text/html;q=0.9",
                        "Accept-Language": lang.lower(),
                    },
                    allow_redirects=False,
                )
                if not response.is_redirect:
                    break
                url = urljoin(url, response.headers["location"]).replace(
                    "http://", "https://"
                )
            response.raise_for_status()
            if response.status_code == 200 and b"<body" in response.content:
                return response.content, url
            raise OSError("No XHTML from " + url)
        except (requests.RequestException, OSError):
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def parse(text):
    # Both XML-prefixed and HTML source documents contain legacy HTML entities.
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", XMLParsedAsHTMLWarning)
        return BeautifulSoup(text, "html.parser")


def source(cache, celex, lang, sources):
    path = cache / f"{celex}-{lang}.html"
    location = path.with_suffix(".html.url")
    if not path.exists() or not location.exists():
        raw, url = download(celex, lang)
        path.write_bytes(raw)
        location.write_text(url, encoding="utf-8")
    raw = path.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    check(
        digest == SHA[celex][("EN", "SV").index(lang)],
        f"Source changed: {path} (sha256: {digest})",
    )
    url = location.read_text("utf-8").strip()
    check(url.startswith("https://publications.europa.eu/resource/cellar/"), url)
    body = parse(raw.decode("utf-8")).body
    language = body.select_one(".oj-hd-lg, .reference")
    check(lang in plain(language), f"Wrong language: {path}")
    if celex.startswith("0"):
        check(celex.split("-")[0] in plain(language), str(path))
        date = celex.split("-")[1]
        check(f"{date[6:]}.{date[4:6]}.{date[:4]}" in plain(language), str(path))
    sources.append(
        {
            "url": url,
            "sha256": digest,
            "celex": celex,
            "lang": lang,
            "eurlex": portal(celex, lang),
        }
    )
    return body


def plain(node):
    return " ".join(node.get_text().split())


def compact(text):
    return re.sub(r"\s+", "", text)


def verify(markup, nodes):
    original = "".join(node.get_text() for node in nodes)
    check(compact(parse(markup).get_text()) == compact(original), original[:80])


def listed(label, body):
    # Some original list markers are in separate cells, others in a grid.
    prefix = html.escape(plain(label))
    if body.startswith("<p>"):
        return f"<p>{prefix} " + body[3:]
    return f"<p>{prefix} {body}</p>"


def annex_table(table):
    rows = table.select(":scope > tbody > tr")
    output = []
    for i, row in enumerate(rows):
        cols = row.find_all("td", recursive=False)
        check(len(cols) == 5, "Annex must contain five columns")
        cells = []
        for j, col in enumerate(cols):
            tag = "th" if not i or not j else "td"
            cells.append(f"<{tag}>{inside(col)}</{tag}>")
        output.append("<tr>" + "".join(cells) + "</tr>")
    return (
        "<table><thead>"
        + output[0]
        + "</thead><tbody>"
        + "".join(output[1:])
        + "</tbody></table>"
    )


def inside(node):
    return "".join(format_node(child) for child in node.children).strip()


def format_node(node):
    if isinstance(node, Comment):
        return ""
    if not isinstance(node, Tag):
        return html.escape(re.sub(r"\s+", " ", str(node)))
    classes = node.get("class", [])
    if node.name == "table":
        if "oj-table" in classes:
            return annex_table(node)
        cols = node.select(":scope > tbody > tr > td, :scope > tr > td")
        check(len(cols) == 2, "Unexpected layout table")
        return listed(cols[0], inside(cols[1]))
    if "grid-list" in classes or (
        node.name == "div" and node.find(class_="no-parag", recursive=False)
    ):
        label, body = node.find_all(recursive=False)
        return listed(label, inside(body))
    if node.name == "br":
        return "<br>"
    if node.name in ("hr", "col"):
        return ""
    content = inside(node)
    if node.name == "p":
        if "modref" in classes:
            return f"<p><small>{content}</small></p>"
        return f"<p>{content}</p>" if content else ""
    if node.name == "span":
        for tag, names in [
            ("strong", {"oj-bold", "boldface"}),
            ("em", {"oj-italic", "italics"}),
            ("sup", {"oj-super", "superscript"}),
        ]:
            if names.intersection(classes):
                return f"<{tag}>{content}</{tag}>"
    check(node.name in {"a", "div", "span", "td"}, node.name)
    return content


def render(nodes):
    markup = "".join(format_node(n) for n in nodes)
    verify(markup, nodes)
    return markup


def add(sections, code, title, markup, group=""):
    check(code not in sections and title and markup, code)
    sections[code] = {"title": title, "html": markup, "group": group}


def preamble(sections, act, count, sv):
    nodes = act.select_one("#pbl_1").find_all(recursive=False)
    first = next(i for i, n in enumerate(nodes) if n.get("id") == "rct_1")
    recitals = nodes[first:-1]
    check(len(recitals) == count, "Recital count")
    group = "Ingress och skäl i grundakten" if sv else "Preamble and recitals"
    add(
        sections,
        "ingress",
        "Ingress" if sv else "Preamble",
        render(nodes[:first]),
        group,
    )
    for i, row in enumerate(recitals, 1):
        check(row["id"] == f"rct_{i}", "Recital order")
        marker, text = row.select("td")
        check(plain(marker) == f"({i})", "Recital number")
        title = f"Skäl {i}" if sv else f"Recital {i}"
        add(sections, f"s{i}", title, render([text]), group)
    add(
        sections,
        "beslut",
        "Beslutsformel" if sv else "Enactment",
        render(nodes[-1:]),
        group,
    )


def version(sections, act, sv):
    # Preserve the authority's consolidation warning and the ►B/►M1 legend.
    first, second = act.find_all("table")[:2]
    selected = [
        act.select_one(".reference"),
        act.select_one(".disclaimer"),
        first,
        act.select_one(".hd-modifiers"),
        second,
    ]
    markup = "".join(
        "<p>" + html.escape(" ".join(n.stripped_strings)) + "</p>" for n in selected
    )
    verify(markup, selected)
    add(
        sections,
        "lydelse",
        "Konsoliderad lydelse" if sv else "Consolidation",
        markup,
        "Källuppgifter" if sv else "Sources",
    )


def articles(sections, act, count, sv):
    heads = act.select(".title-article-norm, .oj-ti-art")
    check(len(heads) == count, "Article count")
    for number, head in enumerate(heads, 1):
        expected = ("Artikel " if sv else "Article ") + str(number)
        check(plain(head) == expected, expected)
        group = "Artiklar" if sv else "Articles"
        chapter = head.find_parent(id=re.compile("^cpt_"))
        prefix = []
        if chapter:
            group = " · ".join(
                plain(x) for x in chapter.find_all(recursive=False, limit=2)
            )
            prev = head.parent.find_previous_sibling()
            if "modref" in prev.get("class", []):
                prefix = [prev]
        subtitle = head.find_next_sibling()
        nodes = []
        for sibling in subtitle.find_next_siblings():
            if "title-article-norm" in sibling.get("class", []):
                break
            nodes.append(sibling)
        if head.parent is act and number == count:
            # The older consolidation has no separate closing-formula element.
            check(
                "binding" in plain(nodes[-1]) or "bindande" in plain(nodes[-1]),
                "Expected final formula",
            )
            nodes.pop()
        add(sections, str(number), plain(subtitle), render(prefix + nodes), group)

    actual = "".join(s["html"] for code, s in sections.items() if code.isdigit())
    for marker in ("▼M1", "▼B"):
        check(
            actual.count(marker)
            == sum(plain(m) == marker for m in act.select(".modref")),
            f"Missing change marker {marker}",
        )


def endmatter(sections, act, original, sv, count):
    last = original.select_one("#fnp_1 .oj-final").find_all(recursive=False)
    if act is not original:
        # Keep the operative closing text of the consolidation, then the
        # place, date and signature from the journal.
        closing = act.select_one("#fnp_1") or act.find_all("p")[-1]
        last[0] = closing
    group = "Slutbestämmelser och noter" if sv else "Final provisions and notes"
    add(sections, "slut", "Underskrift" if sv else "Signature", render(last), group)
    notes = original.select_one(".eli-container").select("p.oj-note")
    add(
        sections,
        "noter",
        "Noter till grundakten" if sv else "Original notes",
        render(notes),
        group,
    )
    foot = act.select("p.footnote")
    if foot:
        add(
            sections,
            "noterk",
            "Noter till konsolideringen" if sv else "Notes to the consolidation",
            render(foot),
            group,
        )
    annexes = original.select("div[id^=anx_]")
    check(len(annexes) == count, "Annex count")
    for i, annex in enumerate(annexes, 1):
        name, heading, *content = annex.find_all(recursive=False)
        check(
            len(annex.select("table.oj-table > tbody > tr")) == ROWS[i - 1],
            f"Missing table rows in annex {i}",
        )
        number = plain(name).capitalize()
        add(
            sections,
            f"bil{i}",
            number.split()[0] + " " + plain(name).split()[1] + " · " + plain(heading),
            render(content),
            "Bilagor" if sv else "Annexes",
        )


def document(cache, key):
    orig, current, n_rec, n_art, n_anx = ACTS[key]
    sources = []
    langs = {}
    titles = {}
    for lang in ("SV", "EN"):
        sv = lang == "SV"
        original = source(cache, orig, lang, sources)
        sections = {}
        titles[lang] = " ".join(original.select_one("#tit_1").stripped_strings)
        num = {"d598": "2021/598", "d183": "183/2014", "i100": "2016/100"}[key]
        check(num in titles[lang], titles[lang])
        act = original
        if orig != current:
            act = source(cache, current, lang, sources)
            version(sections, act, sv)
        preamble(sections, original, n_rec, sv)
        articles(sections, act, n_art, sv)
        endmatter(sections, act, original, sv, n_anx)
        langs[lang] = sections
    check(list(langs["SV"]) == list(langs["EN"]), key)
    return {
        "key": key,
        "full": titles["SV"],
        "enFull": titles["EN"],
        "url": portal(current, "SV"),
        "enUrl": portal(current, "EN"),
        "sha256": next(row["sha256"] for row in sources if row["celex"] == current),
        "sources": sources,
        "sections": [
            {
                "id": code,
                **unit,
                "en": langs["EN"][code]["html"],
                "enTitle": langs["EN"][code]["title"],
                "enGroup": langs["EN"][code]["group"],
            }
            for code, unit in langs["SV"].items()
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True, parents=True)
    docs = [document(args.cache, key) for key in ACTS]
    args.output.write_text(
        json.dumps(docs, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    for doc in docs:
        print(doc["key"], len(doc["sections"]), doc["sha256"])


if __name__ == "__main__":
    main()
