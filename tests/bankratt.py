"""Prova IRK och Bankrätt mot samma CRR och samma lokala bokmärken."""

from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright
from navigering import Quiet

__version__ = "2026.12.20.post3"


def check(page, base):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    q = page.locator

    def ready():
        page.wait_for_function('!!window.__rl && !document.querySelector("#loading")')

    def bookmarks():
        q("#readerOptions").click()
        q(".toolGrid").get_by_text("Bokmärken", exact=True).click()

    def settings():
        if not q("#bset").is_visible():
            q("#bmore").click()
        q("#bset").click()

    def style():
        return page.evaluate("""() => {
          const text = getComputedStyle(document.querySelector('#doc-crr'));
          return [document.documentElement.dataset.theme, text.fontFamily,
                  text.fontSize, getComputedStyle(document.body).backgroundColor];
        }""")

    article = "v=20240109&sv=0#crr-178-1-b"
    page.goto(base + "?" + article)
    ready()
    assert q("#tabs").is_visible() and not q("#bankratt").is_visible()
    assert "portal=" not in page.evaluate("__rl.linkFor(__rl.onlyView())")
    text = q("#crr-178-1-b").inner_text()
    bookmarks()
    q("#actionBody button").first.click()
    q("#actionBody input").fill("Delad läsning")
    q("#saveMark").click()
    settings()
    q("#opttheme").select_option("ringen")
    q("#optfont").select_option("easy")
    q("#optsize").select_option("xl")
    page.keyboard.press("Escape")
    irk = style()
    assert irk[0] == "ringen" and "Verdana" in irk[1]

    page.goto(base + "?portal=bankratt&" + article)
    ready()
    assert q("#bankratt").is_visible() and not q("#tabs").is_visible()
    theme, font, size, bg = style()
    assert theme == "light" and bg == "rgb(244, 243, 237)", style()
    assert "Georgia" in font and size == "17.28px"
    assert "system-ui" in q("#bankratt").evaluate(
        "e=>getComputedStyle(e).fontFamily.toLowerCase()"
    )
    for key in ("crr", "dcrd", "d529", "d439", "gdod", "gpd", "hval"):
        if key != "crr":
            q("#otherActs").click()
            q(f"#tabs [data-doc={key}]").click()
        doc = q("#doc-" + key)
        doc.wait_for()
        assert q("#bankratt .act").get_attribute("href") == f"#{key}-top"
        assert doc.evaluate("""e=>{
          const s=getComputedStyle(e);
          const width=e.clientWidth - parseFloat(s.paddingLeft)
            - parseFloat(s.paddingRight);
          return Math.abs(width-640)<1 && s.backgroundColor==="rgb(255, 254, 250)"
            && s.color==="rgb(23, 43, 39)" && s.fontFamily==="Georgia, serif"
            && s.fontSize==="17.28px" && s.lineHeight==="28.512px";
        }"""), key
        assert doc.locator(".art .at .an").first.evaluate("""e=>{
          const s=getComputedStyle(e);
          return s.fontFamily==="Georgia, serif" && s.fontSize==="21.12px"
            && s.fontWeight==="600" && s.color==="rgb(33, 76, 63)";
        }"""), key
        assert "portal=bankratt" in page.evaluate("__rl.linkFor(__rl.onlyView())")
    page.goto(base + "?portal=bankratt&" + article)
    ready()
    assert q("#crr-178 .at").first.evaluate("""head =>
        head.querySelector('.cp').getBoundingClientRect().bottom <=
        head.querySelector('.ast').getBoundingClientRect().top""")
    assert q("#crr-178-1-b p").first.evaluate("""e=>{
        const s=getComputedStyle(e);
        return s.fontFamily.includes("Georgia") && s.letterSpacing === "normal"
          && Math.abs(parseFloat(s.lineHeight)/parseFloat(s.fontSize)-1.65)<0.001;
    }""")
    assert text and q("#crr-178-1-b").inner_text() == text
    assert q('#toc-crr a[href="#crr-178"].hasMark').count() == 1
    bookmarks()
    assert "Delad läsning" in q(".bookmarkList").inner_text()
    page.keyboard.press("Escape")
    shared = page.evaluate("__rl.linkFor(__rl.onlyView())")
    assert "portal=bankratt" in shared and "v=20240109" in shared
    assert shared.endswith("#crr-178-1-b")
    q("#bankTheme").click()
    assert style()[3] == "rgb(20, 37, 33)"
    assert page.evaluate("localStorage.getItem('fmr:v1:theme')") == "dark"
    settings()
    assert q("#opttheme").input_value() == "dark"
    assert not q('#opttheme option[value="ringen"]').count()
    assert q("#optfont").input_value() == "serif"
    q("#optfont").select_option("sans")
    q("#optsize").select_option("s")
    page.keyboard.press("Escape")
    portal = style()
    assert "manrope" in portal[1].lower() and portal[2] != size
    page.reload()
    ready()
    assert style() == portal
    q("#ver").select_option("20260626")
    page.wait_for_function("location.search.includes('v=20260626')")
    assert "portal=bankratt" in page.url
    q("#otherActs").click()
    q("#tabs [data-doc=dcrd]").click()
    q("#doc-dcrd").wait_for()
    assert q("#bankratt").is_visible() and style() == portal
    q("#otherActs").click()
    q("#tabs [data-doc=crr]").click()
    q("#bankratt").wait_for()
    assert style() == portal
    q("#bankratt .more-acts a").click()
    page.wait_for_url(base + "#start")
    ready()
    q("#tabs [data-doc=crr]").click()
    q("#doc-crr").wait_for()
    assert "portal=" not in page.url and q("#tabs").is_visible()
    assert style() == irk
    assert not errors, errors[:2]


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=root)) as srv:
        Thread(target=srv.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel="chrome")
                page = browser.new_page(viewport={"width": 1460, "height": 925})
                page.set_default_timeout(45000)
                check(page, f"http://127.0.0.1:{srv.server_port}/")
                browser.close()
        finally:
            srv.shutdown()
    print("IRK, Bankrätt, gemensamt bokmärke och delning av CRR OK")
