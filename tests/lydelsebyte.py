"""Kontrollera att CRR och CRD byter lydelse på rätt dag utan att läsaren väljer datum."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CRD = json.loads((ROOT / 'data/crd-2027-01-11.json').read_text(encoding='utf-8'))
CHANGED = ['21c', '47', '48']
ADDED = [a for a in CRD['order'] if CRD['sv'][a].get('added')]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def flat(text):
    return re.sub(r'\s+', '', text)


def check(browser, url):
    context = browser.new_context(viewport={'width': 1440, 'height': 920}, locale='sv-SE',
                                  timezone_id='Europe/Stockholm')
    context.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page = context.new_page()
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    q, run = page.locator, page.evaluate

    def opened(day, target=''):
        page.goto('about:blank')
        page.clock.set_fixed_time(day + 'T12:00:00+01:00')
        page.goto(url + target, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        page.wait_for_timeout(1100)

    def on_top(selector):
        """Målet ska ligga överst i läsytan."""
        box = q(selector).bounding_box()
        assert box and 0 <= box['y'] < 420, (selector, box)

    # Dagen före ändringen visas den äldre lydelsen, precis som i dag.
    opened('2027-01-10', '#dcrd-47')
    assert q('#dcrd-47').inner_text().find('Anmälan avseende filialer') >= 0
    assert not q('.crdToday:visible').count() and not q('.crdPastHead:visible').count()
    assert '11.7.2026' in q('#dcrd-top').inner_text() and '48a–48j' not in q('#dcrd-top').inner_text()
    print('Den 10 januari 2027 visas den äldre lydelsen OK')

    # Från och med ändringsdagen visas gällande text, ordagrant som i källan.
    opened('2027-01-11', '#dcrd-47')
    assert run("[...document.querySelectorAll('#doc-dcrd .crdToday')].map(e => e.dataset.article)") == \
        [a for a in CRD['order'] if a in CHANGED + ADDED]
    for lang in ('sv', 'en'):
        for article in CHANGED + ADDED:
            data = CRD[lang][article]
            shown = run('([a, l]) => document.querySelector(`#doc-dcrd [data-article="${a}"] [lang=${l}]`).textContent',
                        [article, lang])
            source = ''.join(t for _, t in data['rows']) + ''.join(data['notes'].values())
            assert flat(shown) == flat(source), (article, lang)
    order = run("""() => [...document.querySelectorAll('#doc-dcrd .crdToday, #doc-dcrd > .art, #doc-dcrd .art')]
        .filter(e => !e.closest('.enside')).map(e => e.dataset.article || e.id.slice(5))""")
    seen = list(dict.fromkeys(order))
    assert [a for a in seen if a in CRD['order']] == [a for a in CRD['order'] if a in seen]
    on_top('#doc-dcrd [data-article="47"]')
    old = q('#dcrd-47 .crdPastHead')
    assert not q('#dcrd-47 .at').is_visible() and old.inner_text() == 'Visa artikel 47 till och med den 10 januari 2027'
    old.click()
    assert q('#dcrd-47 .at').is_visible() and old.inner_text().startswith('Dölj')
    old.click()
    assert not q('#dcrd-47 .at').is_visible()
    assert 'samma ordalydelse' in q('#dcrd-top .crdTodayHead').inner_text()
    print('Den 11 januari 2027 visas 3 ändrade och 16 nya artiklar ordagrant på svenska och engelska OK')

    # En punkt som bara finns i den äldre lydelsen öppnas där.
    gone = run("""ids => [...document.querySelectorAll('#dcrd-47 [id], #dcrd-48 [id]')].map(e => e.id)
        .find(id => /^dcrd-4[78]-\\d+(-[a-z])?$/.test(id) && !ids.includes(id.slice(5)))""",
               [i for a in CHANGED for i, _ in CRD['sv'][a]['rows']])
    run('id => __rl.go(id)', gone)
    page.wait_for_timeout(500)
    assert q('#' + gone).is_visible()
    on_top('#' + gone)

    # Innehållsförteckningen, uppslag, fritext, citat och förhandsvisning.
    item = q('#toc-dcrd a[data-crd="48c"]')
    assert 'Minimivillkor' in item.text_content()
    item.evaluate('e => e.click()')
    page.wait_for_timeout(500)
    on_top('#doc-dcrd [data-article="48c"]')
    assert not q('#crdCompare').count() or not q('#crdCompare').is_visible()
    assert run("__rl.suggestions('CRD 47').items.map(i => i.id)") == ['crd2027-47']
    assert run("__rl.suggestions('CRD 48a.1 a').items[0].id") == 'crd2027-48a-1-a'
    assert run("__rl.suggestions('CRD 101').items[0].id") == 'dcrd-101'
    q('#qf').fill('"filialer från tredjeland"')
    q('#qf').press('Enter')
    q('.crdTodayHits').wait_for()
    expected = [a for a in CHANGED + ADDED if 'filialer från tredjeland' in
                ' '.join([CRD['sv'][a]['title'], *(t for _, t in CRD['sv'][a]['rows'])]).lower()]
    assert len(expected) > 10 and q('.crdTodayHits a').all_inner_texts() == expected
    q('#qf').fill('')
    q('#qf').press('Enter')
    past = 'Texten gällde till och med den 10 januari 2027'
    for lang in ('sv', 'en'):
        assert past in run("l => __rl.citation('dcrd-47', __rl.dateVersion('2027-01-11').v, l).warning", lang)
        assert not run("l => __rl.citation('dcrd-101', __rl.dateVersion('2027-01-11').v, l).warning", lang)
    assert past not in run("__rl.citation('dcrd-47', __rl.dateVersion('2026-12-01').v, 'sv', '2026-12-01').warning")
    print('Innehåll, uppslag, fritext och citat följer den gällande lydelsen OK')

    # Frågedatumet styr före dagens datum, i båda riktningarna.
    run("__rl.pickDate('2027-01-01')")
    page.wait_for_timeout(400)
    assert not q('.crdToday:visible').count() and q('#dcrd-47 .at').is_visible()
    run("__rl.pickDate('')")
    page.wait_for_timeout(400)
    assert q('#doc-dcrd [data-article="47"]').is_visible()
    q('#bpar').click()
    page.wait_for_timeout(600)
    assert q('#doc-dcrd [data-article="47"] [lang=en]').is_visible()
    q('#bpar').click()

    # Två rutor.
    opened('2027-01-11', '?v=20270101&b=dcrd-48&w=20270101#crr-178')
    right = q('#spbody [data-article="48"]')
    assert right.is_visible() and 'Förbud mot diskriminering' in right.inner_text()
    assert not q('#S_dcrd-48 .at').is_visible()
    q('#S_dcrd-48 .crdPastHead').click()
    assert q('#S_dcrd-48 .at').is_visible()
    assert q('#sptocs a[data-crd="48a"]').count() == 1
    opened('2027-01-11', '#dcrd-47')
    assert q('body.split').count() == 1
    on_top('#doc-dcrd [data-article="47"]')
    q('#spclose').click()
    page.wait_for_timeout(500)
    on_top('#doc-dcrd [data-article="47"]')
    print('Frågedatum, engelska och två rutor OK')

    # Ett sparat CRR-val gäller tills nästa lydelse träder i kraft.
    opened('2026-12-31', '#crr-178')
    assert run('document.querySelector("#ver").value') == '20260626'
    q('#ver').select_option('20250101')
    page.wait_for_timeout(500)
    opened('2026-12-31', '#crr-178')
    assert run('document.querySelector("#ver").value') == '20250101'
    opened('2027-01-01', '#crr-178')
    assert run('document.querySelector("#ver").value') == '20270101'
    assert run("localStorage.getItem('rl.ver')") == '20250101'
    print('Ett sparat CRR-val ersätts av dagens lydelse när en ny träder i kraft OK')

    # Mobil bredd utan vågrät rullning.
    page.set_viewport_size({'width': 390, 'height': 844})
    opened('2027-01-11', '#dcrd-48')
    on_top('#doc-dcrd [data-article="48"]')
    assert run('document.documentElement.scrollWidth <= innerWidth')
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
    print('LYDELSEBYTE KLART')


if __name__ == '__main__':
    main()
