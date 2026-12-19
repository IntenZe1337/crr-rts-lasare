"""Prova IRK och Bankrätt mot samma CRR och samma lokala bokmärken."""

from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright
from navigering import Quiet

__version__ = "2026.12.20"


def check(page, base):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    q = page.locator

    def ready():
        page.wait_for_function('!!window.__rl && !document.querySelector("#loading")')

    def bookmarks():
        q("#readerOptions").click()
        q(".toolGrid").get_by_text("Bokmärken", exact=True).click()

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

    page.goto(base + "?portal=bankratt&" + article)
    ready()
    assert q("#bankratt").is_visible() and not q("#tabs").is_visible()
    assert text and q("#crr-178-1-b").inner_text() == text
    assert q('#toc-crr a[href="#crr-178"].hasMark').count() == 1
    bookmarks()
    assert "Delad läsning" in q(".bookmarkList").inner_text()
    page.keyboard.press("Escape")
    shared = page.evaluate("__rl.linkFor(__rl.onlyView())")
    assert "portal=bankratt" in shared and "v=20240109" in shared
    assert shared.endswith("#crr-178-1-b")
    q("#ver").select_option("20260626")
    page.wait_for_function("location.search.includes('v=20260626')")
    assert "portal=bankratt" in page.url
    q("#otherActs").click()
    q("#tabs [data-doc=dcrd]").click()
    q("#doc-dcrd").wait_for()
    assert not q("#bankratt").is_visible()
    q("#tabs [data-doc=crr]").click()
    q("#bankratt").wait_for()
    q("#bankratt .more-acts a").click()
    page.wait_for_url(base + "#start")
    ready()
    q("#tabs [data-doc=crr]").click()
    q("#doc-crr").wait_for()
    assert "portal=" not in page.url and q("#tabs").is_visible()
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
