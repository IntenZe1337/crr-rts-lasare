"""Kontrollera att en hänvisning visar den lydelse som gällde när den skrevs.

Skäl, riktlinjer och vägledningar öppnar dåtidens text och kan växla till den nuvarande.
En bindande artikel följer den valda lydelsen och kan växla till dåtidens.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# (bestämmelse, hänvisning, knapp, text i rutan, text efter byte)
CASES = [
    ('ecb-p167', 'Article 92', 'Nuvarande lydelse', 'konsoliderad 9.1.2024', '26.6.2026'),
    ('gdod-16', 'artikel 178.1 b', 'Nuvarande lydelse', 'ersätta de 90 dagarna', 'Inte lydelsen när hänvisningen skrevs (28.9.2016)'),
    ('crr-s30', 'artiklarna 20', 'Nuvarande lydelse', 'konsoliderad 28.6.2013', '26.6.2026'),
    ('d439-10', 'artikel 144.1 f', 'Tidigare lydelse', 'SV · CRR · 26.6.2026', 'modell för aktieexponeringar'),
]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def flat(text):
    return ' '.join(text.split())


def check(browser, url):
    context = browser.new_context(viewport={'width': 1440, 'height': 920}, locale='sv-SE',
                                  timezone_id='Europe/Stockholm')
    context.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page = context.new_page()
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.clock.set_fixed_time('2026-12-25T12:00:00+01:00')
    page.goto(url, wait_until='domcontentloaded', timeout=90000)
    page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
    pop = page.locator('.pop').first

    def opened(unit, words):
        page.evaluate('id => __rl.go(id)', unit.removeprefix('en_'))
        page.wait_for_timeout(700)
        link = page.locator(f'#{unit} a').filter(has_text=words).first
        link.scroll_into_view_if_needed()
        page.mouse.move(5, 5)
        link.hover()
        pop.wait_for()
        page.wait_for_function("() => !document.querySelector('.pop').innerText.includes('Hämtar texten')")

    for unit, words, button, first, second in CASES:
        opened(unit, words)
        assert first in flat(pop.inner_text()), (unit, pop.inner_text()[:600])
        pop.get_by_role('button', name=button, exact=True).click()
        page.wait_for_timeout(500)
        assert second in flat(pop.inner_text()), (unit, pop.inner_text()[:600])
        back = 'Tidigare lydelse' if button == 'Nuvarande lydelse' else 'Vald lydelse'
        pop.get_by_role('button', name=back, exact=True).click()
        page.wait_for_timeout(500)
        assert first in flat(pop.inner_text()), (unit, 'tillbaka', pop.inner_text()[:600])
        page.keyboard.press('Escape')
        page.wait_for_timeout(200)
        print(unit, words, 'OK')

    # Den engelska texten i parallelläget.
    page.locator('#bpar').click()
    page.wait_for_timeout(800)
    opened('en_gdod-16', 'point (b) of Article 178(1)')
    assert 'konsoliderad 19.7.2016' in flat(pop.inner_text()) and 'replace the 90 days' in flat(pop.inner_text()), pop.inner_text()[:600]
    print('Engelska OK')

    # En fäst äldre lydelse finns kvar när sidan läses om.
    opened('gdod-16', 'artikel 178.1 b')
    pop.get_by_role('button', name='Fäst', exact=True).click()
    page.reload()
    page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
    page.wait_for_function("() => document.querySelector('#pinlist').innerText.includes('ersätta de 90 dagarna')")
    assert 'konsoliderad 19.7.2016' in page.locator('#pinlist').inner_text()
    print('Fäst äldre lydelse OK')
    assert not errors, errors
    context.close()


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        chrome = os.environ.get('CHROME')
        browser = p.chromium.launch(**({'executable_path': chrome} if chrome else {}))
        check(browser, f'http://127.0.0.1:{server.server_port}/index.html')
        browser.close()
    server.shutdown()
    print('DÅVARANDE LYDELSER KLART')


if __name__ == '__main__':
    main()
