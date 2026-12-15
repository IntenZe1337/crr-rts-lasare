"""Kontrollera läspositioner, fästa bestämmelser och engelska träffar med Playwright."""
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


target = '?v=20240109&sv=0#crr-178-1-b'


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

    def view():
        return run('__rl.onlyView()')

    def check_position(selector, root='#bar'):
        marker = q(selector).first.bounding_box()
        frame = q(root).bounding_box()
        top = frame['y'] + (frame['height'] if root == '#bar' else 0)
        assert marker and -2 <= marker['y'] - top <= 42, (selector, marker, top, view())

    def enter(selector, text):
        q(selector).fill(text)
        q(selector).press('Enter')

    def shared():
        return run('__rl.linkFor(__rl.onlyView())')

    def read(link):
        run('s=>__rl.restoreView(__rl.parseView(s))', link)
        wait(1200)

    def verify_link(**fields):
        actual = run('__rl.parseView(location.href)')
        assert actual and all(actual.get(k) == v for k, v in fields.items()), (fields, p.url)

    try:
        p.goto(url + target, wait_until='domcontentloaded', timeout=90000)
        p.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        wait(1200)
        check_position('#crr-178-1-b')
        q('#ver').select_option('20260626')
        wait(1150)
        check_position('#crr-178-1-b')
        verify_link(v='20260626', a='crr-178-1-b')
        run("()=>__rl.pickDate('2024-06-30')")
        wait(1150)
        check_position('#crr-178-1-b')
        verify_link(v='20240109', d='2024-06-30', a='crr-178-1-b')
        run("()=>__rl.go('crr-147-3-a')")
        wait(1050)
        q('#ver').select_option('20260626')
        wait(450)
        assert 'saknas' in q('#toast').inner_text(), q('#toast').inner_text()
        parent = 'crr-147-3' if q('#crr-147-3').is_visible() else 'crr-147'
        verify_link(v='20260626', a=parent)
        check_position('#'+parent)
        print('Versionsbyte, frågedatum och borttaget led OK')

        run('()=>__rl.ensureEN()')
        read(target)
        run("""()=>document.querySelector('.doc a.x[href="#crr-153-1"]').click()""")
        card = q('#pinlist .card').first
        card.locator('button.lng').click()
        card.locator('.pinEdition').get_by_text('EN', exact=False).wait_for()
        old = card.locator('.pb2').inner_text()
        verify_link(p=view()['p'])
        q('#ver').select_option('20260626')
        wait(1150)
        assert 'crr-153-1~20240109~en~' in view()['p']
        verify_link(v='20260626', p=view()['p'])
        p.reload(wait_until='domcontentloaded', timeout=90000)
        p.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        wait(1200)
        assert '9.1.2024' in card.locator('.pinEdition').inner_text()
        assert old == card.locator('.pb2').inner_text()
        assert q('#ver').input_value() == '20260626'
        card.get_by_text('Gå till', exact=True).click()
        wait(1200)
        check_position('#doc-crr #en_crr-153-1')
        verify_link(a='crr-153-1', v='20240109', en='l')
        read('?v=20260626&sv=0&p=crr-153-1~20240109#crr-178-1-b')
        assert card.get_attribute('data-lang') == 'sv'
        assert not run("__rl.parseView('?v=20260626&p=crr-153-1~20240109~xx#crr-178').p")
        print('Språk, fäst lydelse, Gå till och äldre länkar OK')

        read('?v=20260626&sv=0&b=crr-178-1-b&w=20240109#crr-178-1-a')
        q('#spver').select_option('20260626')
        wait(1150)
        q('#lpver').select_option('20240109')
        wait(1150)
        check_position('#crr-178-1-a', '#content')
        check_position('#S_crr-178-1-b', '#spbody')
        verify_link(v='20240109', w='20260626', a='crr-178-1-a', b='crr-178-1-b')
        q('#spswap').click()
        wait(1200)
        check_position('#crr-178-1-b', '#content')
        check_position('#S_crr-178-1-a', '#spbody')
        verify_link(v='20260626', w='20240109', a='crr-178-1-b', b='crr-178-1-a')
        print('Två oberoende lydelser och platsbyte OK')

        run("()=>document.querySelector('#S_crr-147 .cpen').click()")
        card.locator('.pinEdition').wait_for()
        assert 'crr-147~20240109~en~~r' in view()['p'], view()
        q('#spver').select_option('20260626')
        wait(1100)
        read(shared())
        card.get_by_text('Gå till', exact=True).click()
        wait(1150)
        assert q('#spver').input_value() == '20240109'
        assert q('#lpver').input_value() == '20260626'
        check_position('#S_crr-147 .enside [data-enid="en_crr-147"]', '#spbody')
        verify_link(v='20260626', w='20240109', b='crr-147', en='r')
        print('Engelsk fäst artikel från höger ruta i egen lydelse OK')
        read('?v=20260626&sv=0&b=crr-178-1-a&w=20240109#crr-178-1-b')

        phrase = '"days past due"'
        for prefix, root, pane in [('sp', '#S_crr-178', '#spbody'), ('lp', '#crr-178', '#content')]:
            field, box = '#'+prefix+'qf', q('#'+prefix+'results')
            enter(field, phrase)
            box.locator('input').check()
            box.locator('button[data-id="crr-178"]').first.click()
            wait(1200)
            check_position(root+' > .enside mark.currentHit', pane)
            assert 'p' not in view() and 'days' not in shared()
            q(field).focus()
            assert box.is_visible()
            q(field).fill('')
        q('#searchOpen').click()
        q('#allQuery').fill(phrase)
        q('#english').check()
        q('#allForm button').click()
        q('#allHits button[data-id="crr-178"]').last.click()
        wait(1150)
        check_position('#S_crr-178 > .enside mark.currentHit', '#spbody')
        q('#matched').get_by_text('Träfflista', exact=False).click()
        assert q('#allHits button[data-id="crr-178"]').count() == 2
        q('#actionClose').click()
        q('#matched button').last.click()
        print('Engelska i vänster, höger och gemensam sökning OK')

        read('?v=20260626&sv=0#gdod-67')
        q('#readerOptions').click()
        q('.toolGrid').get_by_text('Sök i källan', exact=True).click()
        q('#allQuery').fill('"distressed restructuring"')
        q('#english').check()
        q('#includeOlder').check()
        q('#allForm button').click()
        q('.olderHits summary').first.click()
        q('.olderHits button[data-id="gdod-73"]').first.click()
        wait(1150)
        check_position('#gdod-73 .enside mark.currentHit')
        assert view()['d'] == '2026-10-18'
        print('Äldre engelsk riktlinjetext OK')

        read('?v=20260626&sv=0#crr-178')
        enter('#qf', phrase)
        q('#enchk').check()
        q('#matches button[data-id="crr-178"]').first.click()
        wait(1200)
        current = '#crr-178 .enside mark.currentHit'
        check_position(current)
        assert q('#crr-178 .enside mark.ft').count() >= 2
        assert 'p' not in view() and view()['en'] == 'l'
        verify_link(a=view()['a'], en='l', v='20260626')
        q('#backtoc').click()
        p.set_viewport_size({'width': 390, 'height': 844})
        wait(700)
        read(target)
        enter('#qf', phrase)
        q('#matches button[data-id="crr-178"]').first.tap()
        wait(1300)
        check_position(current)
        mobile = shared()
        assert 'days' not in mobile and view()['en'] == 'l'
        read(mobile)
        assert view()['en'] == 'l'
        assert q('#pinlist .card').count() == 0
        print('Engelsk träff på dator, smal pekskärm och i återöppnad vy OK')

        if not offline:
            p.set_viewport_size({'width': 1460, 'height': 925})
            wait(700)
            q('#tabs [data-doc=home]').click()
            if not q('#boffline').is_visible():
                q('#bmore').click()
            with p.expect_download(timeout=60000) as ev:
                q('#boffline').click()
            ev.value.save_as(folder / 'offline.html')
        assert not errors, errors[:2]
        print('Samtliga kontroller OK', 'offline' if offline else 'webb')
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
