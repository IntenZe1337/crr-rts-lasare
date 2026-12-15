"""Prov i isolerade Chrome-profiler. Fiktiva data. Kör python tests/rattsfragor.py."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import sys
from playwright.sync_api import sync_playwright
from larobok import Quiet, ready


def run(browser, url, tmp, offline=False, mobile=False):
    ctx = browser.new_context(offline=offline, has_touch=mobile,
                              viewport=dict(width=390 if mobile else 1440, height=900))
    page = ctx.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if offline and r.url.startswith('http') else None)
    ready(page, url+'#start')
    q = page.locator

    def go(key):
        page.evaluate("k=>location.hash=k", key)
        q('#irk-book[open]' if key.startswith('larobok-') else '#'+key).wait_for()

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), page.url

    def word(selector):
        with page.expect_download() as download:
            q(selector).click()
        path = tmp/'test.docx'
        download.value.save_as(path)
        with ZipFile(path) as doc:
            return ''.join(ET.fromstring(doc.read('word/document.xml')).itertext())

    menu = q('#irk-menu a')
    assert menu.inner_text().strip() == 'Rättsfrågor'
    assert menu.bounding_box()['y'] > q('#irk-menu button[aria-controls=irk-book]').bounding_box()['y']
    assert not q('#bar #bthemes').count()
    if mobile:
        menu.tap()
    else:
        menu.focus()
        page.keyboard.press('Enter')
    q('#rattsfragor').wait_for()
    targets = q('.rf-grid a').evaluate_all("aa=>aa.map(a=>a.hash.slice(1))")
    assert len(set(targets)) == 9
    for theme in ['light', 'dark', 'contrast', 'ringen']:
        page.evaluate("t=>document.documentElement.dataset.theme=t", theme)
        fits()
    if mobile:
        page.set_viewport_size(dict(width=320, height=765))
        fits()
    for target in targets:
        go(target)
        assert q('.rf-guide:visible').count() == 1
        fits()
        if target == 'tema-klassificering':
            continue
        topic = q('#'+target)
        topic.locator('.rf-expand').click()
        assert topic.locator('.rf-reason[open]').count() == 4
        fits()
        topic.locator('.rf-expand').click()
        topic.locator('[name=s0][value="?"]').check()
        assert 'Kvar att utreda' in topic.locator('.rf-text').inner_text()
        for i in range(4):
            topic.locator(f'[name=s{i}][value="0"]').check()
        assert topic.locator('progress').get_attribute('value') == '4'
        assert topic.locator('.rf-response:visible').count() == 4
        if not mobile:
            text = word('#'+target+' .rf-word')
            assert 'Prövningsguide' in text and 'Saknas i vald lydelse' not in text, target
        topic.locator('[type=reset]').click()
        assert topic.locator('input:checked').count() == 0
    print('Åtta guider med svar, källor och återställning OK', flush=True)
    for old in ['temakartor', 'tema-fragor']:
        page.evaluate("k=>location.hash=k", old)
        q('#rattsfragor').wait_for()
        go('tema-fallissemangsdata')
        assert q('#tema-fallissemangsdata').evaluate('d=>d.open && d.closest("article").hidden===false')
        fits()
    go('tema-forsening')
    q('#tema-forsening .rf-path a').nth(2).click()
    q('#rf-forsening-3 .rf-reason[open]').wait_for()
    go('tema-fallissemang')
    q('#tema-fallissemang input[name=s0][value="1"]').check()
    q('#tema-fallissemang a[href="#larobok-irk-1-kalibrering"]').click()
    q('#irk-book[open]').wait_for()
    assert q('#ib-page a[href="#tema-fallissemang"]').count()
    page.keyboard.press('Escape')
    q('#irk-book').wait_for(state='hidden')
    assert page.url.endswith('#tema-fallissemang') and q('#tema-fallissemang input[value="1"][name=s0]').is_checked()
    go('larobok-irk-1-kalibrering')
    q('#ib-page .rf-reading a[href="#tema-klassificering"]').click()
    q('#tema-klassificering').wait_for()
    q('#irk-book').wait_for(state='hidden')
    page.evaluate("__rl.researchLinks('crr-178-1-b')")
    assert 'Läroboken' in q('#chains').inner_text() and 'datakälla' in q('#chains').inner_text()
    q('#actionClose').click()
    page.evaluate("__rl.researchLinks('d529-4-1-c-i')")
    q('#chains button').filter(has_text='Prövningsguide').first.click()
    q('#tema-klassificering').wait_for()

    def result():
        return q('#rf-utfall h2').inner_text()

    def preset(name, expected):
        q('[data-preset='+name+']').click()
        assert result().startswith(expected), (name, result())
        fits()

    preset('definition', 'Tillstånd')
    assert 'punkt 3' in q('#rf-utfall').inner_text()
    preset('source', 'Förhandsanmälan')
    assert '5 b' in q('#rf-utfall').inner_text()
    preset('seven', 'Förhandsanmälan')
    preset('two', 'Efterhandsanmälan')
    form = q('[data-guide=klassificering]')
    assert not form.locator('select[name=material] option[value*="II-1-5"]').count()
    for after, expected in [('95,000001', 'Efter'), ('95', 'Förhands'), ('85.000001', 'Förhands'),
                             ('85', 'Tillstånd'), ('108', 'Efter'), ('-1', 'Underlag'), ('', 'Underlag')]:
        form.locator('[name=after]').fill(after)
        assert result().startswith(expected), (after, result())
    form.locator('[name=after]').fill('97')
    form.locator('[name=total]').fill('200,000001')
    assert result().startswith('Efter')
    assert 'strax under 1,5 %' in q('#rf-utfall').inner_text()
    form.locator('[name=total]').fill('200')
    assert result().startswith('Tillstånd')
    form.locator('[name=level]').select_option('group')
    assert result().startswith('Underlag')
    form.locator('[name=prev]').fill('105')
    form.locator('[name=next]').fill('104')
    assert result().startswith('Efter')
    form.locator('[name=next]').fill('101')
    assert result().startswith('Tillstånd')
    form.locator('[name=verified]').uncheck()
    assert result().startswith('Underlag')
    form.locator('[name=scope]').select_option('extend')
    form.locator('[name=extension]').select_option('I-1-1-a')
    assert result().startswith('Tillstånd')
    form.locator('[name=effect]').select_option('none')
    form.locator('[name=extension]').select_option('none')
    assert result().startswith('Förhands')
    form.locator('[name=scope]').select_option('both')
    form.locator('[name=material]').select_option('?')
    assert result().startswith('Underlag')
    form.locator('[name=scope]').select_option('reduce')
    assert result().startswith('Förhands')
    for s, msg in [('routine','Kontrollera'), ('new','Pröva'), ('old','Utred')]:
        form.locator('[name=scope]').select_option(s)
        assert result().startswith(msg)
    preset('source','Förhands')
    print('Kvalitativa grunder, separata nämnare, gränsvärden och ofullständigt underlag OK', flush=True)

    a = q('#rf-utfall a[href="#d529-5-1-a"]')
    if mobile:
        a.tap()
    else:
        a.hover()
        q('.tm-source').wait_for()
        a.click()
        q('.tm-source .lng').click()
        q('.tm-source.en').wait_for()
    q('.tm-source button').filter(has_text='Fäst').click()
    q('#pinlist .card').first.wait_for()
    q('#pinclose').click()
    text = word('#rf-utfall .rf-word')
    assert 'Förhandsanmälan' in text and '5 b' in text and 'Saknas i vald lydelse' not in text, text[:1200]
    q('#rf-utfall .rf-save').click()
    q('#wsNew').click()
    q('#wsAdd').click()
    assert 'Förhandsanmälan' in q('#wsSections textarea').input_value()
    stored = page.evaluate("__rl.readWork()[0].entries[0]")
    assert 'Förhandsanmälan' not in stored['url'] and '20260626' in stored['url']
    assert 'Prövningsguide' not in word('#wsPublic')
    assert 'Prövningsguide' in word('#wsPrivate')
    q('#actionClose').click()
    assert not errors, errors
    print('Webb' if not offline else 'Offline', 'mobil' if mobile else 'dator',
          '· meny, guider, länkar, förhandsvisning, arbetsyta och Word OK', flush=True)
    return page


def main():
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root)) as httpd, TemporaryDirectory() as tmp:
        Thread(target=httpd.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{httpd.server_port}/'
        if '--public' in sys.argv:
            url = 'https://intenze1337.github.io/crr-rts-lasare/'
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel='chrome',headless=True,args=['--no-proxy-server'])
            page = run(browser,url,Path(tmp))
            with page.expect_download(timeout=60000) as event:
                page.locator('#boffline').evaluate('b=>b.click()')
            local = Path(tmp)/'lasare.html'
            event.value.save_as(local)
            assert '="app/rattsfragor/' not in local.read_text(encoding='utf-8')
            page.context.close()
            run(browser,url,Path(tmp),mobile=True).context.close()
            for mobile in [False, True]:
                run(browser,local.as_uri(),Path(tmp),offline=True,mobile=mobile).context.close()
            browser.close()
        httpd.shutdown()


if __name__ == '__main__':
    main()
