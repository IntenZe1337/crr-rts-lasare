"""Julbiblioteket, temaval och en fristående offlinefil. Kör med Playwright och Chrome."""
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


# Unika utdrag ur respektive vers och dess brev.
pairs = [
    ('nittiofem', 'Önskvärt'),
    ('släden värd', 'pelargonerna'),
    ('tydlighetens skull', 'leksaksfabriker'),
    ('av sig skägget', 'träffa er samtidigt'),
    ('frågade vi syskonen', 'vasen gick sönder'),
    ('Midsommarafton', 'piano'),
    ('dubbelt marknadspris', 'tisdag'),
    ('vargen snäll', 'hönshus'),
]


def check(browser, url, file):
    offline = url.startswith('file:')
    context = browser.new_context(offline=offline, has_touch=True, color_scheme='dark',
                                  viewport={'width': 1440, 'height': 940})
    page = context.new_page()
    page.set_default_timeout(30000)
    issues, assets = [], []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('response', lambda r: issues.append((r.status, r.url)) if r.status >= 400 else None)
    page.on('request', lambda r: assets.append(r.url) if r.url.startswith('http') else None)
    q = page.locator

    def theme():
        return q('html').get_attribute('data-theme')

    def switch(selected):
        if not q('#bset').is_visible():
            q('#bmore').click()
        q('#bset').click()
        q('#opttheme').select_option(selected)
        q('#dset .x2').click()
        if q('#bset').is_visible():
            q('#bmore').click()
        assert theme() == (selected or None)

    def home():
        q('#homesearch #q').wait_for()
        page.evaluate('document.fonts.ready')

    try:
        page.goto(url + '#start')
        home()
        assert theme() == 'ringen' and q('.home-ring').is_visible()
        assert not any('/jul/' in s and s.endswith(('.webp', '.woff')) for s in assets)
        switch('jul')
        home()
        assert not q('.home-ring').is_visible() and q('.julkort').is_visible()
        assert q('.julval option').count() == len(pairs)
        assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()") == '#0e231e'
        assert q('.julbild').evaluate("""async el => {
            const url = getComputedStyle(el).backgroundImage.match(/url\\("([^"]+)"\\)/)[1];
            const img = new Image(); img.src = url; await img.decode(); return img.naturalWidth > 640;
        }""")
        print('Standardtema och julbild OK')
        for w, h in [(1440, 940), (390, 844), (320, 568), (590, 790), (768, 1024), (1160, 800)]:
            page.set_viewport_size(dict(width=w, height=h))
            page.emulate_media(color_scheme='light' if w == 390 else 'dark')
            for i, (verse, letter) in enumerate(pairs):
                assert q('.julval select').evaluate('el => el.selectedIndex') == i
                assert verse in q('.julkort blockquote').inner_text()
                assert page.evaluate('document.documentElement.scrollWidth') <= w
                lines = q('.julkort blockquote').evaluate('el => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)')
                assert abs(lines - 4) < 0.1, (w, i, lines)
                if w == 390:
                    q('.lasbrev').tap()
                    assert letter in q('#julbrev[open]').inner_text()
                    q('.brevslut').tap()
                    q('[data-step="1"]').tap()
                else:
                    q('[data-step="1"]').click()
            assert q('.julval select').evaluate('el => el.selectedIndex') == 0
            print(w, 'px OK')
        q('[data-step="-1"]').click()
        assert pairs[-1][0] in q('.julkort blockquote').inner_text()
        q('.julval select').select_option(index=3)
        q('.lasbrev').press('Enter')
        assert pairs[3][1] in q('#julbrev[open]').inner_text()
        page.keyboard.press('Escape')
        assert not q('#julbrev').is_visible()
        q('#q').fill('CRR 178.1 b')
        q('#q').press('Enter')
        page.wait_for_function("location.hash.startsWith('#crr-178-1-b')")
        assert not q('.julkort').is_visible() and theme() == 'jul'
        q('#tabs [data-doc=home]').click()
        home()
        assert pairs[3][0] in q('.julkort blockquote').inner_text()
        page.reload()
        home()
        assert theme() == 'jul' and pairs[4][0] in q('.julkort blockquote').inner_text()
        page.set_viewport_size(dict(width=390, height=844))
        switch('ringen')
        assert q('.home-ring').is_visible()
        page.goto(url + '?tema=jul#start')
        home()
        assert theme() == 'jul' and q('.julkort').is_visible()
        assert page.evaluate("localStorage.getItem('rl.theme')") == 'ringen'
        switch('contrast')
        assert 'tema=' not in page.url
        page.set_viewport_size(dict(width=1440, height=940))
        for mode in ('light', 'dark', '', 'ringen'):
            switch(mode)
            assert not q('.julkort').is_visible()
        if not offline:
            q('#bmore').click()
            with page.expect_download(timeout=60000) as ev:
                q('#boffline').click()
            ev.value.save_as(file)
        else:
            assert not assets, assets[:3]
        assert not issues, issues[:3]
        print('Offline OK' if offline else 'Webb OK')
    finally:
        if issues:
            print(issues[:3])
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
            file = Path(tmp) / 'offline.html'
            check(browser, f'http://127.0.0.1:{server.server_port}/', file)
            check(browser, file.as_uri(), file)
            browser.close()
    finally:
        server.shutdown()
