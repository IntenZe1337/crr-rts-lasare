"""Kontrollera lydelser och uppslag med python tests/lydelser.py (Playwright och Chrome)."""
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


target = '?v=20260626&sv=0#crr-178-1-b'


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

    try:
        p.goto(url + target, wait_until='domcontentloaded', timeout=90000)
        p.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        wait(1300)
        run('() => __rl.ensureEN()')

        def enter(selector, value):
            q(selector).fill(value)
            q(selector).press('Enter')
            wait(350)

        def goto(id):
            run('id => __rl.go(id)', id)
            wait(600)

        def select_old(selector):
            q(selector).evaluate("""e => {
              e.open=true;
              const r=document.createRange(), s=getSelection();
              r.selectNodeContents(e.querySelector('p'));
              s.removeAllRanges(); s.addRange(r)
            }""")
            q('#readingSelection button').first.click()
            assert q('#oldQuote').is_visible()
            return q('#citePreview').input_value()

        def version():
            return q('#ver').input_value()

        for text in ['CRR 147.2 c i)', '147.2 c i', 'artikel 147.2 c i) i CRR',
                     'artikel 147.2 c i) i förordning (EU) nr 575/2013']:
            enter('#q', text)
            assert p.url.endswith('#crr-147-2-c-i'), (text, p.url)
        enter('#q', 'CRR 147.2 c ii)')
        assert p.url.endswith('#crr-147-2-c-ii')
        assert run("""__rl.suggestions('CRR 147.2 c ix)').items[0].exact""") is False
        assert run("""__rl.suggestions('artikel 147.2 c i CRR').items[0].id""") == 'crr-147-2-c'
        print('Underled och prepositioner OK')

        enter('#q', 'EBA/GL/2026/05 punkt 22')
        assert p.url.endswith('#gdod-73-0-f'), p.url
        assert 'EN punkt 21' in q('#amendmentTrail').inner_text()
        assert q('#amendmentTrail a').first.get_attribute('href').endswith('#page=7')
        assert q('#amendmentTrail a').last.get_attribute('href').endswith('#page=30')
        enter('#q', 'EBA/GL/2026/05 punkt 5')
        assert 'punkt 6' in q('#sugg').inner_text()
        enter('#q', 'EBA/GL/2026/05')
        assert 'Numren nedan' in q('#actionBody').inner_text()
        close()
        enter('#q', 'EBA/GL/2016/07 punkt 22')
        assert p.url.endswith('#gdod-22')
        for sv, en, key in [(9, 8, '23-0-d'), (10, 9, '31'), (11, 10, '32'), (12, 11, '39-0-a'),
                            (13, 12, 'h-sct_5.sbs_4'), (14, 13, '49'), (15, 14, '50'), (16, 15, '52'),
                            (17, 16, '53'), (18, 17, '54'), (19, 18, '55'), (20, 19, '59-0-h'),
                            (21, 20, '72'), (22, 21, '73-0-f'), (23, 22, '83-0-b'), (24, 23, '107')]:
            for query in [f'punkt {sv} i EBA/GL/2026/05', f'EN EBA/GL/2026/05 paragraph {en}']:
                found = run('q => __rl.suggestions(q).items[0]', query)
                assert found['id'] == 'gdod-' + key and found['exact'], (query, found)
                assert run('id => !!document.getElementById(id)', found['id'])
        print('Samtliga 16 ändringar i SV och EN OK')

        goto('gdod-73')
        quote = select_old('#gdod-73 .amold')
        assert 'framtvingade omförhandlingen' in quote and 'punkt 73 f' in quote, quote
        assert 'före 19.10.2026' in quote and 'd=2026-10-18#gdod-73-0-f' in quote
        assert q('#citeId').input_value() == 'gdod-73-0-f'
        assert run('url=>__rl.parseView(url).d', quote.splitlines()[-1]) == '2026-10-18'
        q('#quoteAdd').click()
        q('#useSelection').uncheck()
        assert 'framtvingade omförhandlingen' in q('#citePreview').input_value()
        q('#citeLang').select_option('en')
        assert 'distressed restructuring' in q('#citePreview').input_value()
        q('#actionBody').get_by_text('Visa citatsamling').click()
        docx('#quoteWord', ['före 19.10.2026', '2026-10-18', 'framtvingade omförhandlingen'])
        close()
        run("""() => {
           const r=document.createRange(),s=getSelection();
           r.setStart(document.querySelector('#gdod-73-0-f p'),0);
           r.setEndAfter(document.querySelector('#gdod-73 .amold p'));
           s.removeAllRanges();s.addRange(r)
        }""")
        q('#selectionWarning').wait_for()
        assert not q('#readingSelection').is_visible()
        run('getSelection().removeAllRanges()')
        assert 'framtvingade omförhandlingen' not in run("__rl.citation('gdod-73-0-f').text")
        print('Äldre citat, språkbyte, direktlänk, Word och blandad markering OK')

        term = '"distressed restructuring"'
        enter('#qf', term)
        q('#enchk').check()
        q('#matches button[data-id="gdod-67"]').wait_for()
        assert q('#matches button[data-id^="gdod-"]').count() == 1
        q('#backtoc').click()
        q('#qf').fill('')
        q('#bsplit').click()
        q('#spdoc').select_option('gdod')
        wait(750)
        for prefix in ['lp','sp']:
            enter('#'+prefix+'q', 'EBA/GL/2026/05 punkt 22')
            assert '73 f' in q('#amendmentTrail').inner_text()
            enter('#'+prefix+'qf', term)
            box = q('#'+prefix+'results')
            box.locator('input').check()
            box.locator('[data-id="gdod-67"]').wait_for()
            assert box.locator('button').count() == 1, box.inner_text()
            q('#'+prefix+'qf').fill('')
        q('#searchOpen').click()
        q('#allQuery').fill(term)
        q('#english').check()
        q('#allForm button').click()
        q('#allHits button[data-id="gdod-67"]').first.wait_for()
        assert q('#allHits button').count() == 2, q('#allHits').inner_text()
        q('#includeOlder').check()
        q('#allForm button').click()
        q('.olderHits').first.wait_for()
        assert q('#allHits > .hitGroup button').count() == 2
        assert q('.olderHits').count() == 2
        assert q('.olderHits').first.locator('button[data-id="gdod-73"]').count() == 1
        assert q('.olderHits').first.locator('button[data-id="gdod-49"]').count() == 1
        close()
        print('Aktuell och historisk sökning, alla sökvägar OK')

        run("() => __rl.spScroll('gdod-73')")
        q('#bpar').click()
        q('#S_gdod-73 > .enside .amold').wait_for(state='attached')
        quote = select_old('#S_gdod-73 > .enside .amold')
        assert 'distressed restructuring' in quote and ' · EN' in quote and '2026-10-18#gdod-73-0-f' in quote, quote
        close()
        q('#bpar').click()
        enter('#spq', 'EBA/GL/2026/05 EN punkt 21')
        assert 'EN punkt 21' in q('#amendmentTrail').inner_text()
        assert q('#pinlist .card').first.is_visible()
        q('#bpins').click()
        print('Engelskt uppslag och engelskt citat i höger ruta OK')
        q('#spclose').click()
        goto('gdod-73')
        run("() => __rl.pickDate('2026-10-18')")
        wait(800)
        assert not q('#gdod-73 details.amold').count()
        assert 'framtvingade omförhandlingen' in q('#gdod-73-0-f').inner_text()
        enter('#q', 'EBA/GL/2026/05 punkt 22')
        assert 'Byt frågedatum' in q('#actionBody').inner_text()
        q('#actionBody button').first.click()
        wait(800)
        assert p.url.endswith('#gdod-73-0-f') and q('#gdod-73 .amold').count()
        print('Historiskt frågedatum och uttryckligt byte av lydelse OK')
        goto('crr-178-1-b')
        menu('Sök i källan')
        q('#allQuery').fill('indatagolven')
        q('#includeOlder').check()
        q('#allForm button').click()
        q('.olderHits').first.wait_for(timeout=45000)
        assert q('.olderHits').count() > 0
        q('.olderHits summary').first.click()
        q('.olderHits button').first.click()
        wait(1100)
        assert version() < '20260626', version()
        print('Äldre CRR-träff öppnas i vald lydelse OK')
        assert not errors, errors[:2]
        print('Samtliga kontroller OK', 'offline' if offline else 'webb')
        if not offline:
            q('#tabs [data-doc=home]').click()
            q('#bmore').click()
            with p.expect_download(timeout=60000) as ev:
                q('#boffline').click()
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
