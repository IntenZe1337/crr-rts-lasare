"""Kontrollera hela IRK-tillägget i läsaren, med och utan nätverk."""

from functools import partial
from hashlib import sha256
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from navigering import Quiet

__version__ = "2026.12.20"
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "irk-2026-12-20"
META = json.loads((DATA / "sources.json").read_bytes())


def check(page, folder, offline=False):
    q = page.locator
    page.wait_for_function('!!window.__rl && !document.querySelector("#loading")')
    expect(q("#ecb-top")).to_be_visible()
    if not offline:
        expect(q("#bankratt")).to_be_visible()
    report = page.evaluate("""async () => {
      const r=window.__rl;
      await r.ensureEN();
      const units=r.units().filter(u=>u.el.matches('.irk-unit'));
      const counts={}, missing=[];
      for(const u of units){
        counts[u.doc]=(counts[u.doc]||0)+1;
        if(!document.querySelector('#toc-'+u.doc+' a[href="#'+u.id+'"]'))
          missing.push(u.id);
        if(u.doc!=='ecb'&&!r.enUnitHtml(u.id))missing.push('en_'+u.id);
        if(u.doc==='ecb'){
          const page=u.id.slice(5);
          const link=u.el.querySelector('.ecb-page a');
          if(link.hash!=='#page='+page || !u.raw.trim())missing.push(u.id);
        }
      }
      const links=[...document.querySelectorAll('.irk-supplement a[href^="#"]')];
      for(const a of links)if(!document.getElementById(a.hash.slice(1)))
        missing.push(a.hash);
      const c=r.citation('ecb-p37');
      return {counts,missing,issues:r.languageCheck(units).issues,
        pages:c.source.endsWith('#page=37') && c.lang==='en',
        en:r.citation('gcrm-2',undefined,'en').text.includes('Guidelines'),
        found:units.some(u=>u.doc==='ecb'&&u.low.includes('counterparty credit risk')),
        links:links.filter(a=>a.classList.contains('x')).length};
    }""")
    assert report["counts"] == {k: v["units"] for k, v in META["documents"].items()}
    assert report["counts"]["ecb"] == 374 and report["counts"]["gcrm"] == 47
    assert not report["missing"] and not report["issues"], report
    assert report["pages"] and report["found"] and report["en"], report
    assert report["links"] == 989
    assert q("#doc-ecb table").count() == 48
    with page.expect_download() as download:
        q(".ecb-download").click()
    dest = folder / "test.pdf"
    download.value.save_as(dest)
    original = META["documents"]["ecb"]["sources"][0]["sha256"]
    assert sha256(dest.read_bytes()).hexdigest() == original
    for term, unit in [
        ("ECB sida 37", "ecb-p37"),
        ("ECB sida 374", "ecb-p374"),
        ("EBA/GL/2020/05 punkt 47", "gcrm-47"),
        ("183/2014 4", "d183-4"),
        ("2016/100 13", "i100-13"),
        ("2021/598 bilaga IV", "d598-bil4"),
    ]:
        q("#q").fill(term)
        q("#q").press("Enter")
        expect(q("#" + unit)).to_be_visible()
        page.wait_for_function("id=>location.hash==='#'+id", arg=unit)
    for k in ("d171", "gdt", "d930"):
        page.evaluate("k=>location.hash=k+'-top'", k)
        expect(q("#doc-" + k)).to_be_visible()
        if not offline:
            expect(q("#bankratt")).to_be_visible()
    page.evaluate("__rl.researchLinks('crr-143')")
    expect(q("#chains")).to_contain_text("Gemensamma beslut")
    q("#actionClose").click()
    print("Offline" if offline else "Webb", report)


def run(browser, url, folder):
    errors = []
    page = browser.new_page(viewport={"width": 1440, "height": 944})
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(url + "?portal=bankratt#ecb-top")
    check(page, folder)
    if not url.startswith("https:"):
        page.goto(url + "#start")
        page.wait_for_function("!!window.__rl")
        if not page.locator("#boffline").is_visible():
            page.locator("#bmore").click()
        with page.expect_download(timeout=60000) as ev:
            page.locator("#boffline").click()
        target = folder / "irk.html"
        ev.value.save_as(target)
        page.context.set_offline(True)
        page.goto(target.as_uri() + "#ecb-top")
        check(page, folder, offline=True)
    assert not errors, errors[:2]


if __name__ == "__main__":
    with (
        ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT)) as srv,
        TemporaryDirectory() as tmp,
        sync_playwright() as pw,
    ):
        Thread(target=srv.serve_forever, daemon=True).start()
        path = sys.argv[1] if len(sys.argv) > 1 else f"http://127.0.0.1:{srv.server_port}/"
        try:
            with pw.chromium.launch(channel="chrome") as browser:
                run(browser, path, Path(tmp))
        finally:
            srv.shutdown()
