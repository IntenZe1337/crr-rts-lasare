"""Kontrollera hela IRK-tillägget i läsaren, med och utan nätverk."""

from functools import partial
from hashlib import sha256
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

from navigering import Quiet

__version__ = "2026.12.20.post1"
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "irk-2026-12-20"
META = json.loads((DATA / "sources.json").read_bytes())


def check_mapping(page):
    q = page.locator
    close = q("#actionClose")
    choose = q("#ecb-map input")
    rows = q("#ecb-map .ecb-row")
    marker = "Egen bedömning – kontrollera sambandet"

    def word(button):
        with page.expect_download() as ev:
            button.click()
        with ZipFile(ev.value.path()) as doc:
            return doc.read("word/document.xml").decode()

    def find(term, target):
        q("#q").fill(term)
        q("#q").press("Enter")
        page.wait_for_function("id=>location.hash==='#'+id", arg=target)
        expect(q("#" + target)).to_be_visible()

    page.evaluate("location.hash='ecb-top'")
    q("#ecb-top [data-ecb-map=pilot]").click()
    expect(rows).to_have_count(112)
    expect(q('#ecb-map [data-kind=own]')).to_have_count(12)
    assert page.evaluate("""() => {
      const points=[...document.querySelectorAll('#doc-ecb article > p[id]')];
      const ids=new Set(points.map(n=>n.id));
      const rows=[...document.querySelectorAll('#ecb-map .ecb-row')];
      const src=new Set(rows.map(n=>n.dataset.point));
      const allowed=new Set(['srt','qa6527','ecbr','ecbr-3']);
      return points.length===932 && ids.size===932 && !ids.has('ecb-credit-312')
        && src.size===35 && Array.from({length:35},(_,i)=>'ecb-credit-'+(146+i))
          .every(id=>src.has(id)&&ids.has(id))
        && rows.every(n=>{
          const {kind,target}=n.dataset;
          if((kind==='own')!==!!n.querySelector('.ecb-warning'))return false;
          if(allowed.has(target))return n.querySelector('a').protocol==='https:';
          const t=document.getElementById(target);
          return t && (ids.has(target)||(
             t.closest('article,.art')?.querySelector('.ecb-open')
             && __rl.citation(target)?.text));
        })
        && !__rl.citation('ecb-p93').text.includes('Egen bedömning')
        && !__rl.citation('ecb-p93').text.includes('Samband ·')
        && __rl.citation('ecb-credit-154').source.endsWith('#page=93');
    }""")
    q(".ecb-background summary").click()
    expect(q(".ecb-background table")).to_be_visible()
    choose.check()
    expect(q(".ecb-background")).not_to_be_visible()
    expect(rows).to_have_count(100)
    expect(q(".ecb-row[data-point=ecb-credit-154]")).to_have_count(0)
    expect(q(".ecb-row[data-point=ecb-credit-155]")).to_have_count(1)
    filtered = word(q(".ecb-options button"))
    assert marker not in filtered and "fotnot 122" in filtered
    close.click()
    find("ECB kreditrisk 154", "ecb-credit-154")
    q("#ecb-credit-154 .ecb-open").click()
    expect(choose).to_be_checked()
    expect(rows).to_have_count(0)
    expect(q(".ecb-options button")).to_be_disabled()
    choose.uncheck()
    expect(rows).to_have_count(2)
    first = rows.first
    expect(first.locator("summary")).to_contain_text(marker)
    first.locator("button[aria-expanded]").click()
    expect(first.locator(".ecb-warning p").first).to_contain_text("AI")
    expect(first.locator(".ecb-side").first).to_contain_text("91st")
    expect(first.locator(".ecb-side").last).to_contain_text("kreditförpliktelser")
    saved = word(first.locator(".ecb-compare > button"))
    assert marker in saved and "AI har föreslagit" in saved and "Led b" in saved
    assert "91st" in saved and "kreditförpliktelser" in saved
    first.locator(".ecb-actions button").first.click()
    # Offlinefilen sparar både läsvy och mål i samma URL-fragment.
    page.wait_for_function("__rl.parseView(location.href)?.a==='crr-178-1-b'")
    expect(q("#crr-178-1-b")).to_be_in_viewport()
    expect(q("#crr-178-1-b .ecb-open")).to_be_visible()
    q("#crr-178-1-b .ecb-open").click()
    link = q(".ecb-row[data-target=crr-178-1-b][data-point=ecb-credit-154]")
    expect(link.locator("summary")).to_contain_text(marker)
    expect(q(".ecb-row[data-point=ecb-credit-146]")).to_have_count(0)
    close.click()
    q("#crr-178 > .at .ecb-open").click()
    expect(q(".ecb-row[data-point=ecb-credit-146]")).to_have_attribute(
        "data-kind", "text"
    )
    choose.check()
    expect(link).to_have_count(0)
    choose.uncheck()
    link.locator("button").first.click()
    page.wait_for_function("__rl.parseView(location.href)?.a==='ecb-credit-154'")
    expect(q("#ecb-credit-154")).to_be_in_viewport()
    find("ECB kreditrisk 177", "ecb-credit-177")
    q("#ecb-credit-177 .ecb-open").click()
    expect(rows).to_have_count(2)
    expect(first).to_contain_text("fotnot 122")
    expect(first.locator(".ecb-warning")).to_have_count(0)
    first.locator("button[aria-expanded]").click()
    expect(first.locator(".ecb-side").first).to_contain_text("Fotnot 122")
    expect(first.locator(".ecb-side").first).to_contain_text("supervisory approval")
    close.click()
    print("ECB 932 punkter, pilot, filter, omvänd läsning och Word OK")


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
    check_mapping(page)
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
