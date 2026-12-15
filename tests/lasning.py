"""Kontrollera läsverktygen med python tests/lasning.py (Playwright och Chrome)."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


target = '?v=20260626&sv=0&b=d439-11-2-d&w=20260626#crr-178-1-b'


def check(browser, url, folder):
    offline = url.startswith('file:')
    context = browser.new_context(offline=offline, viewport={'width': 1460, 'height': 925}, has_touch=True,
                                  ignore_https_errors=True)
    p = context.new_page()
    p.set_default_timeout(18000)
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    if offline:
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    q = p.locator
    run = p.evaluate
    wait = p.wait_for_timeout

    def close():
        q('#actionClose').click()

    def menu(text):
        q('#readerOptions').click()
        q('.toolGrid').get_by_text(text, exact=True).click()

    def docx(selector, required):
        with p.expect_download() as ev:
            q(selector).click()
        with ZipFile(ev.value.path()) as doc:
            xml = doc.read('word/document.xml').decode()
        for word in required:
            assert word in xml, word

    def current():
        return run('__rl.onlyView()')

    try:
        p.goto(url + target, wait_until='domcontentloaded', timeout=90000)
        p.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        wait(1300)
        q('#sptoc').click()
        q('#side .treeControls input').fill('fallissemang')
        assert q('#toc-crr a[href="#crr-178"]').is_visible()
        assert not q('#toc-crr a[href="#crr-1"]').is_visible()
        q('#side .treeControls input').fill('')
        q('#side .irkOnly').click()
        assert q('#toc-crr a[href="#crr-178"]').is_visible()
        assert not q('#toc-crr a[href="#crr-5"]').is_visible()
        q('#side .irkOnly').click()
        q('#side .treeControls select').select_option('1')
        assert not q('#toc-crr a[href="#crr-178"]').is_visible()
        q('#side .treeControls select').select_option('')
        q('#side .treeGrip').press('ArrowRight')
        q('#reading').click()
        assert not q('#lpdoc').is_visible()
        assert q('#trailR').is_visible()
        p.keyboard.press('Alt+l')
        assert q('#lpdoc').is_visible()
        wait(1200)
        assert current()['a'] == 'crr-178-1-b', current()
        assert 'Art. 11' in q('#trailR').text_content()
        q('#toc-crr a[href="#crr-179"]').click(button='right')
        q('#actionBody').get_by_text('Gå till', exact=True).click()
        wait(1200)
        assert current()['a'] == 'crr-179'
        menu('Historik')
        q('.pathRow').first.get_by_text('Till utgångspunkten').click()
        wait(1200)
        assert current()['a'] == 'crr-178-1-b', current()
        print('Innehåll, tangentbord, läsläge, högerklick och historik OK')

        run("""() => {
          const t=document.querySelector('#crr-178-1-b p').firstChild,r=document.createRange();
          r.setStart(t,0);r.setEnd(t,20);
          getSelection().removeAllRanges();getSelection().addRange(r)
        }""")
        q('#readingSelection button').first.click()
        assert q('#citeId').input_value() == 'crr-178-1-b'
        preview = q('#citePreview').input_value()
        assert len(preview.split('\n')[0]) == 20 and '20260626' in preview, preview
        q('#citeShort').check()
        q('#quoteAdd').click()
        q('#useSelection').uncheck()
        q('#quoteAdd').click()
        q('#actionBody').get_by_text('Visa citatsamling').click()
        assert q('.quotePart').count() == 2
        docx('#quoteWord', ['gäldenärens', 'kreditförpliktelser', '20260626'])
        close()
        print('Markering, kort hänvisning och två citat i Word OK')

        menu('Bokmärken')
        q('#actionBody button').first.click()
        q('#actionBody input').fill('LOKALTEST')
        q('#saveMark').click()
        assert q('#toc-crr a[href="#crr-178"].hasMark').count() == 1
        menu('Bokmärken')
        assert 'LOKALTEST' in q('.bookmarkList').inner_text()
        close()
        q('#searchOpen').click()
        q('#allQuery').fill('fallissemang')
        q('#extended').check()
        q('#english').check()
        q('#saveQuery').click()
        q('#allForm button').click()
        q('#allHits .hitGroup').last.wait_for()
        assert q('#allHits .hitGroup').count() == 2
        q('.hitGroup button').first.click()
        wait(700)
        assert q('.hitTrack button').count() > 5
        p.keyboard.press('F3')
        assert '2 /' in q('#matched').inner_text()
        q('#matched').get_by_text('Träfflista', exact=False).click()
        assert 'fallissemang' in q('#storedQuery').inner_text()
        close()
        q('#matched button').last.click()
        print('Bokmärke, sparad gemensam sökning och F3 OK')

        menu('Jämför CRR-lydelser')
        q('select[aria-label="Artikel eller bilaga"]').select_option('crr-143')
        q('select[aria-label="Från lydelse"]').select_option('20240109')
        q('select[aria-label="Till lydelse"]').select_option('20240709')
        q(".compareMore summary").click()
        assert '1623' in q('.dateInfo').inner_text(), q('.dateInfo').inner_text()
        assert q('.matchRow ins').count() + q('.matchRow del').count() > 0
        docx('#compareWord', ['32024R1623', '2024'])
        q('#changedOnly').uncheck()
        assert q('.matchRow.same').count() > 0
        close()
        print('Lydelser, ändringsakt och Word OK')

        run("""() => {__rl.go('crr-178-1-b',{offset:-36});__rl.spScroll('d439-11-2-d',-29)}""")
        wait(1200)
        q('#ratio').evaluate("e => {e.value=54;e.dispatchEvent(new Event('input',{bubbles:true}))}")
        wait(600)
        view = current()
        link = run('__rl.linkFor(__rl.onlyView())')
        assert 'LOKALTEST' not in link and 'fallissemang' not in link
        run('__rl.restoreView(__rl.parseView(__rl.linkFor(__rl.onlyView())))')
        wait(1400)
        after = current()
        for key in ['ui', 'a', 'b', 'ol', 'or']:
            assert after[key] == view[key], (view, after)
        for key in ['lx', 'rx']:
            assert abs(view[key] - after[key]) < 3, (view, after)
        q('#tabs [data-doc=home]').click()
        wait(500)
        assert run('window.scrollY') < 2
        q('#resumeView').click()
        wait(1200)
        assert current()['a'] == view['a'] and current()['b'] == view['b']
        print('Sparade vyer, delning och fortsatt läsning OK')
        p.set_viewport_size({'width': 390, 'height': 844})
        wait(900)
        for mode in ('stack', 'columns', 'switch'):
            q('#mobileModes select').select_option(mode)
            wait(1100)
            assert run('document.documentElement.scrollWidth <= innerWidth')
            if mode != 'switch':
                assert q('#content').is_visible() and q('#spbody').is_visible()
            else:
                q('#pane0').tap()
                assert q('#content').is_visible() and not q('#spbody').is_visible()
                q('#pane1').tap()
                assert not q('#content').is_visible() and q('#spbody').is_visible()
        assert not errors, errors[:2]
        print('Alla tre lägen på pekskärm OK', 'offline' if offline else 'webb')
        if not offline:
            q('#mobileModes button').last.tap()
            q('#tabs [data-doc=home]').tap()
            q('#bmore').tap()
            with p.expect_download(timeout=60000) as ev:
                q('#boffline').tap()
            ev.value.save_as(folder / 'offline.html')
    finally:
        if errors:
            print(errors[:2])
        context.close()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with TemporaryDirectory() as tmp, sync_playwright() as pw:
            binary = os.getenv('CHROME')
            opts = {'executable_path': binary} if binary else {'channel': 'chrome'}
            browser = pw.chromium.launch(**opts)
            check(browser, f'http://127.0.0.1:{server.server_port}/', Path(tmp))
            check(browser, (Path(tmp) / 'offline.html').as_uri(), Path(tmp))
            browser.close()
    finally:
        server.shutdown()
