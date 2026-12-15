"""Kör med python tests/larobok.py efter installation av Playwright och Chrome.
Egen lokal port och tom webbläsarprofil. Även offlinefilen öppnas på riktigt.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from math import exp, log, sqrt
from pathlib import Path
from statistics import NormalDist
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def ready(page, url):
    page.goto(url, wait_until='domcontentloaded', timeout=60000)
    page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=60000)


def irb_weight(pd):
    """CRR 153.1 iii. Vanligt företagslån med LGD 40 % och M 2,5 år."""
    normal = NormalDist()
    share = (1 - exp(-50 * pd)) / (1 - exp(-50))
    corr = .12 * share + .24 * (1 - share)
    b = (.11852 - .05478 * log(pd)) ** 2
    z = (normal.inv_cdf(pd) + sqrt(corr) * normal.inv_cdf(.999)) / sqrt(1 - corr)
    return .40 * (normal.cdf(z) - pd) * 12.5 / (1 - 1.5 * b)


def run(browser, url, offline=False, mobile=False):
    context = browser.new_context(offline=offline, has_touch=mobile,
                                  viewport={'width': 390 if mobile else 1460, 'height': 850})
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if offline and r.url.startswith('http') else None)
    ready(page, url + '#start')
    q = page.locator
    trigger = q('#irk-menu button[aria-controls=irk-book]')
    assert trigger.inner_text().strip() == 'Lärobok om IRK'
    assert not q('#bar #irk-menu').count()
    assert page.evaluate('scrollY') < 2
    if mobile:
        page.set_viewport_size({'width': 320, 'height': 720})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.evaluate("""['#sbart','#sbft','.hm .src'].every(s=>
            document.querySelector(s).getBoundingClientRect().right<=innerWidth-15)""")
        page.set_viewport_size({'width': 390, 'height': 850})
        trigger.tap()
    else:
        trigger.focus()
        page.keyboard.press('Enter')
    page.wait_for_selector('#irk-book[open] #ib-heading')
    assert 'intern kreditriskmodell' in q('#ib-heading').inner_text()
    def step(key):
        target = 'larobok-irk-1-' + key
        if mobile:
            q('#irk-book select').select_option(target)
        else:
            q('#irk-book nav button[data-ib-to="' + target + '"]').click()
        assert page.url.endswith('#' + target)
        assert q('#ib-sheet').evaluate('e=>e.scrollWidth<=e.clientWidth')
        assert q('#ib-sheet').evaluate('e=>e.scrollTop') == 0
        assert q('#ib-page a[href^="?"]').evaluate_all("""links=>links.length>0&&links.every(a=>{
          const v=window.__rl.parseView(a.href);
          return v?.v==='20260626' && v.a===a.hash.slice(1) && !!document.getElementById(v.a)
        })""")
    def choose(key, n):
        b = q('[data-set="' + key + '"] button').nth(n)
        b.tap() if mobile else b.click()
    def has(selector, phrase):
        assert phrase in ' '.join(q(selector).inner_text().split()), q(selector).inner_text()

    step('start')
    choose('purpose', 1)
    has('#ib-use-case', 'många kunder')
    choose('purpose', 2)
    has('#ib-use-case', 'riskvikten')
    q('#ib-permission button').first.click()
    has('#ib-permission', 'Pröva igen')
    q('#ib-permission button').last.click()
    has('#ib-permission', 'Rätt.')
    q('[data-ib-next]').click()
    assert page.url.endswith('#larobok-irk-1-metod')
    step('metod')
    def amount(n):
        return f'{round(n):,} kr'.replace(',', ' ')
    for i, probability in enumerate([.005, .02, .08]):
        choose('borrower', i)
        weight = irb_weight(probability)
        has('.ib-weight:first-child', '80 000 kr')
        has('.ib-weight:nth-child(2)', f'{weight*100:.1f} %'.replace('.', ','))
        has('.ib-weight:nth-child(2)', amount(weight * 1_000_000))
        has('.ib-weight:nth-child(2)', amount(weight * 80_000))
        has('#ib-weights>p', amount(abs(1 - weight) * 80_000) +
            (' lägre' if weight < 1 else ' högre'))
    q('[data-ib-next]').click()
    assert page.url.endswith('#larobok-irk-1-pd')
    assert q('#ib-companies svg g').count() == 100
    step('pd')
    choose('stage', 2)
    has('#ib-inside', '10 + 3 × 10 + 1 × 10 = 50')
    choose('stage', 4)
    has('#ib-inside', '20 fallissemang per 1 000')
    choose('year', 2)
    has('#ib-year-result', '6 av 100')
    step('data')
    q('#ib-leak button').nth(1).click()
    has('#ib-leak', 'Rätt.')
    step('traning')
    choose('weight', 1)
    has('#ib-fit', '2 av 2')
    step('riskklass')
    has('#ib-assigned', '50 poäng → klass 4 → PD 2 %')
    q('#ib-debt').focus()
    page.keyboard.press('ArrowRight')
    has('#ib-assigned', '55 poäng → klass 5 → PD 4 %')
    q('#ib-restore').click()
    step('kalibrering')
    choose('more', 1)
    has('#ib-average', '2,5 %')
    q('[data-ib-next]').click()
    has('#ib-amount', '10 000 kr')
    step('kalibrering')
    choose('more', 0)
    step('forlust')
    has('#ib-amount', '8 000 kr')
    q('#ib-recovery').focus()
    for _ in range(4):
        page.keyboard.press('ArrowRight')
    has('#ib-amount', '4 000 kr')
    q('#ib-ead').focus()
    page.keyboard.press('Home')
    has('#ib-amount', '400 kr')
    step('validering')
    choose('validation', 1)
    has('#ib-verdict', 'Rätt ordning')
    choose('validation', 2)
    has('#ib-verdict', 'omvänd ordning')
    step('test')
    q('#ib-test0 button').nth(2).click()
    has('#ib-test0', 'Pröva igen')
    for i in range(3):
        q('#ib-test' + str(i) + ' button').nth(i).click()
    has('#ib-count', '3 av 3 rätt')
    has('.ib-chain', '400 kr')
    q('#ib-reset-test').click()
    has('#ib-count', '0 av 3 rätt')
    page.keyboard.press('Escape')
    page.wait_for_selector('#irk-book', state='hidden')
    assert page.url.endswith('#start')
    assert page.evaluate('document.activeElement===document.querySelector("#irk-menu button[aria-controls=irk-book]")')
    trigger.click()
    page.wait_for_selector('#ib-count')
    page.go_back()
    page.wait_for_selector('#irk-book', state='hidden')
    ready(page, url+'#larobok-irk-1-riskklass')
    page.wait_for_selector('#ib-debt')
    q('#ib-page details').last.locator('summary').click()
    with context.expect_page() as popup:
        q('#ib-page a[href$="#crr-170-1-b"]').click()
    child = popup.value
    child.wait_for_selector('#crr-170-1-b', timeout=60000)
    assert child.locator('#ver').input_value() == '20260626'
    child.close()
    assert q('#ib-debt').is_visible()
    q('#ib-close').click()
    q('#q').fill('CRR 178.1 b')
    q('#q').press('Enter')
    page.wait_for_selector('#crr-178-1-b')
    assert not trigger.is_visible()
    page.wait_for_function("""document.querySelector('#crr-178-1-b').getBoundingClientRect().top
     >=document.querySelector('#bar').getBoundingClientRect().bottom-1 &&
     document.querySelector('#crr-178-1-b').getBoundingClientRect().top<innerHeight""")
    assert not errors, errors
    print('OK', 'Offline' if offline else 'Webb', 'mobil' if mobile else 'dator', flush=True)
    return page


def main():
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root)) as httpd, TemporaryDirectory() as tmp:
        Thread(target=httpd.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{httpd.server_port}/'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel='chrome', headless=True, args=['--no-proxy-server'])
            page = run(browser, url)
            with page.expect_download(timeout=60000) as event:
                page.locator('#boffline').evaluate('b=>b.click()')
            local = Path(tmp)/'lasare.html'
            event.value.save_as(local)
            assert '="app/larobok/' not in local.read_text(encoding='utf-8')
            page.context.close()
            run(browser, url, mobile=True).context.close()
            for mobile in [False, True]:
                run(browser, local.as_uri(), offline=True, mobile=mobile).context.close()
            browser.close()
        httpd.shutdown()


if __name__ == '__main__':
    main()
