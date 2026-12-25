"""Kontrollera frågedatum där rättstext visas före ett uppslag, även utan nät."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, url, folder):
    offline = url.startswith('file:')
    context = browser.new_context(offline=offline, has_touch=True, viewport={'width': 1440, 'height': 920})
    page = context.new_page()
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    if offline:
        page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    q, run = page.locator, page.evaluate

    def view(link):
        run('s => __rl.restoreView(__rl.parseView(s))', link)
        page.wait_for_timeout(1100)

    def search(field, phrase):
        q(field).fill(phrase)
        q(field).press('Enter')

    def warning(selector, *parts):
        node = q(selector).first
        node.wait_for()
        text = node.inner_text()
        assert node.locator('.editionWarning').count() == 1 and all(s in text for s in parts), (selector, text[:400])
        assert node.locator('.editionWarning').evaluate('e => e.scrollWidth <= e.clientWidth + 1')

    def close_pop():
        page.keyboard.press('Escape')
        page.mouse.move(1, 1)

    target = '?v=20250101&d=2025-03-01#d439-1-1-e'
    link = '#d439-1-1-e a[href="#dcrd-101"]'
    gap = ('Rätt lydelse saknas', '1.3.2025', '11.7.2026', 'referensmaterial')
    try:
        page.goto(url + target, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        page.wait_for_timeout(1100)
        q(link).hover()
        warning('.pop .ph', *gap)
        assert not q('#dateAlert').is_visible()
        q('.pop .lng').click()
        warning('.pop.en .ph', 'EN', *gap)
        q('.pop .ph').get_by_role('button', name='Fäst', exact=True).click()
        warning('.card .ph', 'EN', *gap)
        q('#pinclose').click()
        print('Förhandsvisning, språkbyte och fäst bestämmelse OK')

        q('#q').fill('CRD 101')
        warning('#sugg .s', *gap)
        q('#q').press('Escape')
        search('#qf', 'kreditrisk')
        row = '#matches [data-id="dcrd-3"]'
        warning(row, *gap)
        warning('#matches [data-id="dcrd-8a"]', *gap)
        assert q('#matches [data-id^="crr-"] .editionWarning').count() == 0
        while q('#matches .moreHits').count():
            q('#matches .moreHits').click()
        counts = run("""() => [...document.querySelectorAll('#matches button[data-id]')].map(b =>
            [b.dataset.id, !!b.querySelector('.editionWarning')])""")
        assert any(k.startswith('crr-') for k, _ in counts)
        assert all(warn == k.startswith('dcrd-') for k, warn in counts)
        q(row).first.click()
        assert 'rätt lydelse saknas' in q('#dateAlert').inner_text().lower()
        q('#bresults').click()
        warning(row, *gap)
        search('#qf', '"credit risk"')
        q('#enchk').check()
        warning('#matches [data-id="dcrd-3"]:has-text("(EN)")', *gap)
        q('#enchk').uncheck()
        search('#qf', 'kreditrisk')
        run("__rl.pickDate('2026-07-11')")
        q(row).first.wait_for()
        assert q('#matches .editionWarning').count() == 0
        assert 'saknas' not in q('#dateAlert').inner_text()
        q('#bpins').click()
        warning('.card .ph', *gap)
        q('#pinclose').click()
        q('#qf').fill('')
        q('#qf').press('Enter')
        print('Artikelförslag, fritext, fler träffar, öppning och datumbyte OK')

        # Artikel 101 har samma ordalydelse från den 11 januari 2027.
        for day, expected in [('2026-07-10', True), ('2026-07-11', False),
                              ('2027-01-10', False), ('2027-01-11', False)]:
            v = run('d => __rl.dateVersion(d).v', day)
            view(f'?v={v}&d={day}#d439-1-1-e')
            q(link).hover()
            q('.pop .ph').wait_for()
            text = q('.pop .ph').inner_text()
            assert ('Rätt lydelse saknas' in text) == expected, (day, text)
            assert ('kontrolldagen' in text) == (day > '2026-12-12'), (day, text)
            close_pop()
        view('?v=20260626#d439-1-1-e')
        q(link).hover()
        q('.pop .ph').wait_for()
        assert '11.7.2026' in q('.pop .ph').inner_text() and not q('.pop .editionWarning').count()
        close_pop()
        print('Gränsdagar för CRD, kontrolldag och läsning utan frågedatum OK')

        view('?v=20250101&d=2025-03-01&b=dcrd-101&w=20250101#crr-178-1-b')
        q('#spq').fill('101')
        warning('#spsugg button', *gap)
        q('#spq').press('Escape')
        search('#spqf', 'kreditrisk')
        warning('#spresults [data-id="dcrd-3"]', *gap)
        q('#spqf').press('Escape')
        q('#searchOpen').click()
        search('#allQuery', 'kreditrisk')
        warning('#allHits [data-id="dcrd-3"]', *gap)
        assert q('#allHits [data-id^="crr-"] .editionWarning').count() == 0
        q('#actionClose').click()
        view('?v=20250101&d=2025-03-01&b=crr-178&w=20260626#crr-178')
        search('#spqf', 'fallissemang')
        warning('#spresults [data-id="crr-178"]', 'avviker från frågedatumet', '26.6.2026', '1.3.2025')
        search('#lpqf', 'fallissemang')
        assert q('#lpresults [data-id="crr-178"]').is_visible()
        assert not q('#lpresults .editionWarning').count()
        print('Två källor, gemensam sökning och olika CRR-lydelser OK')

        view(target)
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(500)
        q(link).tap()
        warning('#pinlist .card .ph', *gap)
        q('#pinclose').tap()
        search('#qf', 'kreditrisk')
        warning(row, *gap)
        q(row).first.tap()
        assert q('#dateAlert').is_visible() and 'saknas' in q('#dateAlert').inner_text()
        print('Smal skärm och pekinmatning OK')
        if not offline and folder:
            page.set_viewport_size({'width': 1440, 'height': 920})
            q('#tabs [data-doc=home]').click()
            if not q('#boffline').is_visible():
                q('#bmore').click()
            with page.expect_download(timeout=60000) as ev:
                q('#boffline').click()
            ev.value.save_as(folder / 'offline.html')
        assert not errors, errors[:2]
        print('Godkänt', 'offline' if offline else url)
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
            browser = pw.chromium.launch(**({'executable_path': binary} if binary else {'channel': 'chrome'}))
            check(browser, f'http://127.0.0.1:{server.server_port}/', Path(tmp))
            check(browser, (Path(tmp) / 'offline.html').as_uri(), None)
            browser.close()
    finally:
        server.shutdown()
