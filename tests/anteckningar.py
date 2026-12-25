"""Prov med enbart fiktiv text i en ny, separat webbläsarprofil."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from xml.etree import ElementTree
from zipfile import ZipFile
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


target = '?v=20260626&sv=0&b=crr-178-1-b&w=20240109#crr-178-1-b'
point = 'crr-178-1-b'
ts = '2026-12-01T10:00:00Z'
old = {point: {'v': '20240109', 'day': '2024-06-30', 'ts': ts, 't': 'TEST äldre'}}
legacy = json.dumps(old)


def check(browser, url, folder):
    offline = url.startswith('file:')
    context = browser.new_context(offline=offline, viewport={'width': 1460, 'height': 925},
                                  has_touch=True, ignore_https_errors=True)
    p = context.new_page()
    p.set_default_timeout(16000)
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    if offline:
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    q, run, wait = p.locator, p.evaluate, p.wait_for_timeout

    def ready():
        p.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        wait(1250)

    def state():
        return run("JSON.parse(localStorage.getItem('rl.notes.v2'))")

    def read(link):
        run('s=>__rl.restoreView(__rl.parseView(s))', link)
        wait(1200)

    def write(text):
        q('.noted textarea').fill(text)
        q('.noted textarea').press('Control+Enter')
        q('.noted').wait_for(state='detached')

    def edit(selector, value):
        q(selector).first.hover(position={'x': 25, 'y': 8})
        p.keyboard.press('n')
        assert q('.noted textarea').input_value() == value

    def panel():
        run("()=>document.querySelector('#bnotes').click()")
        q('#nexp').wait_for()

    def download(button):
        with p.expect_download(timeout=60000) as ev:
            q(button).click()
        return ev.value.path()

    def word(button):
        with ZipFile(download(button)) as doc:
            assert doc.testzip() is None
            xml = ElementTree.fromstring(doc.read('word/document.xml'))
            return '\n'.join(''.join(n.itertext()) for n in xml.iter() if n.tag.endswith('}p'))

    def load(data):
        q('#nfile').set_input_files({'name': 'test.json', 'mimeType': 'application/json',
                                     'buffer': json.dumps(data).encode()})
        wait(500)

    try:
        # Lägg in den äldre anteckningen från en öppnad sida. Ett startskript från Playwright
        # körs vid varje omladdning och kan då få en tom localStorage för en lokal fil.
        p.goto(url, wait_until='domcontentloaded', timeout=90000)
        run("s=>localStorage.setItem('rl.notes',s)", legacy)
        p.goto('about:blank')
        p.goto(url+target, wait_until='domcontentloaded', timeout=90000)
        ready()
        assert state() is None
        assert q('#S_crr-178-1-b.hasnote').count() and not q('#crr-178-1-b.hasnote').count()
        assert q('#sptocs a.hasMemo[href="#crr-178"]').count()
        assert not q('#toc-crr a.hasMemo[href="#crr-178"]').count()
        edit('#S_crr-178-1-b p', 'TEST äldre')
        assert '9.1.2024' in q('.noted').inner_text()
        q('.noted textarea').press('Escape')
        edit('#crr-178-1-b p', '')
        assert '26.6.2026' in q('.noted').inner_text()
        write('TEST nyare')
        assert run("localStorage.getItem('rl.notes')") == legacy
        assert len(state()['notes']) == 2
        assert q('#toc-crr a.hasMemo[href="#crr-178"]').count()
        assert q('#crr-178 .kno').first.inner_text() == '✎ 1'
        assert q('#S_crr-178 .kno').first.inner_text() == '✎ 1'
        q('#bpar').click()
        wait(1000)
        edit('#S_crr-178 .enside [data-enid="en_crr-178-1-b"].hasnote p', 'TEST äldre')
        q('.noted textarea').press('Escape')
        q('#bpar').click()
        print('Två lydelser, lokala äldre anteckningar, innehåll och N på svenska och engelska OK')

        p.reload(wait_until='domcontentloaded', timeout=90000)
        ready()
        q('#S_crr-178 .kno').first.click()
        card = q('#pinlist .card').first
        assert 'TEST äldre' in card.inner_text() and 'TEST nyare' not in card.inner_text()
        card.locator('[data-edit]').hover()
        wait(450)
        assert not errors, errors[:2]
        card.locator('[data-edit]').click()
        write('TEST äldre ändrad')
        assert 'TEST äldre ändrad' in card.inner_text()
        assert 'TEST' not in run('__rl.linkFor(__rl.onlyView())') and 'TEST' not in p.url
        q('#pinclear').click()
        q('#pinclose').click()
        panel()
        row = q('#sview .noteRow').filter(has_text='TEST äldre ändrad')
        assert '30.6.2024' in row.inner_text()
        row.locator('[data-edit]').click()
        write('TEST äldre slutlig')
        notes = {n['v']: n for n in state()['notes']}
        assert notes['20240109']['t'] == 'TEST äldre slutlig'
        assert notes['20240109']['day'] == '2024-06-30'
        assert notes['20260626']['t'] == 'TEST nyare'
        assert not notes['20260626']['day']
        doc = word('#nexp')
        assert doc.count('TEST äldre slutlig') == doc.count('TEST nyare') == 1
        assert doc.index('02013R0575-20240109') < doc.index('TEST äldre slutlig') < doc.index('02013R0575-20260626') < doc.index('TEST nyare')
        assert 'Frågedatum 30.6.2024' in doc
        print('Omladdning, redigering från anteckningslista och fäst kort, Word och delning OK')

        backup = json.loads(download('#nbak').read_text())
        assert backup['version'] == 2 and len(backup['notes']) == 2
        run('()=>__rl.saveNotes({})')
        load(backup)
        assert state()['notes'] == backup['notes']
        load(backup)
        assert len(state()['notes']) == 2
        incoming = {'app': 'rattsaktslasare', 'version': 1, 'notes': old}
        load(incoming)
        q('#noteCancel').click()
        assert state()['notes'] == backup['notes']
        load(incoming)
        q('#noteApply').click()
        assert state()['notes'] == backup['notes']
        load(incoming)
        q('#noteMerge select').select_option('incoming')
        q('#noteApply').click()
        assert {n['t'] for n in state()['notes']} == {'TEST äldre', 'TEST nyare'}
        saved = state()
        for bad in [{**backup, 'version': 3}, {**backup, 'notes': backup['notes']*2},
                    {**backup, 'notes': [*backup['notes'], {'t': 'ofullständig'}]}]:
            load(bad)
            assert 'Ogiltig' in q('#noteReport').inner_text()
            assert state() == saved
        print('JSON i båda formaten, konflikter, dubbletter och ogiltig fil OK')
        q('#backtoc').click()

        read('?v=20260626&sv=0&p=crr-178-1-b~20240109~sv~2024-06-30~l#crr-178-1-b')
        assert '✎ Anteckning' in card.inner_text()
        card.locator('.editNote').click()
        assert q('.noted textarea').input_value() == 'TEST äldre'
        write('TEST fäst')
        doc = word('#pinword')
        assert 'TEST fäst' in doc and 'TEST nyare' not in doc and '30.6.2024' in doc
        read('?v=20260626&sv=0#crr-178-1-b')
        panel()
        q('#sview .noteRow').filter(has_text='TEST fäst').locator('.noteTarget').click()
        wait(1200)
        assert run('__rl.onlyView().v') == '20240109' and run('__rl.onlyView().a') == point
        assert run('__rl.onlyView().d') == '2024-06-30'
        q('#backtoc').click()
        print('Fäst äldre bestämmelse, separat Word-export och återgång till rätt lydelse OK')

        read('?v=20260626&d=2026-10-18&sv=0#gdod-73-0-f')
        edit('#gdod-73-0-f p', '')
        write('TEST före')
        run("()=>__rl.pickDate('2026-10-19')")
        wait(1200)
        assert not q('#gdod-73-0-f.hasnote').count()
        edit('#gdod-73-0-f p', '')
        write('TEST efter')
        q('#gdod-73 details.amold').evaluate('el=>el.open=true')
        edit('#gdod-73 details.amold p', 'TEST före')
        q('.noted textarea').press('Escape')
        panel()
        doc = word('#nexp')
        assert doc.count('TEST före') == doc.count('TEST efter') == 1
        assert 'Frågedatum 18.10.2026' in doc and 'Frågedatum 19.10.2026' in doc
        assert doc.count('framtvingade omförhandlingen') == 1
        assert doc.index('framtvingade omförhandlingen') < doc.index('TEST före') < doc.index('TEST efter')
        assert 'TEST' not in run('__rl.linkFor(__rl.onlyView())')
        print('Äldre och ändrad punkt 73 f i fallissemangsriktlinjerna OK')

        load({'crr-147-3-a': {'ts': ts, 't': 'TEST utan lydelse'}})
        row = q('#sview .noteRow').filter(has_text='TEST utan lydelse')
        assert 'Okänd lydelse' in row.inner_text()
        assert row.locator('.noteTarget').is_disabled()
        assert 'Endast anteckningen återges' in word('#nexp')
        row.locator('[data-edit]').click()
        q('.noted select').select_option(index=1)
        write('TEST återställd')
        assert any(n['t'] == 'TEST återställd' and n['v'] == '20240109' for n in state()['notes'])
        q('#backtoc').click()

        read('?v=20260626&sv=0#crr-178-1-b')
        p.set_viewport_size({'width': 390, 'height': 844})
        wait(700)
        read('?v=20260626&sv=0&p=crr-178-1-b~20260626~sv~~l#crr-178-1-b')
        card.locator('.editNote').tap()
        assert q('.noted textarea').input_value() == 'TEST nyare'
        assert q('.noted').evaluate('e=>e.getBoundingClientRect().right<=innerWidth')
        q('.noted [data-a=del]').tap()
        q('.noted [data-a=del]').tap()
        assert not any(n['t'] == 'TEST nyare' for n in state()['notes'])
        assert any(n['t'] == 'TEST fäst' for n in state()['notes'])
        print('Okänd lydelse, manuell koppling, smal pekskärm och isolerad radering OK')

        p.set_viewport_size({'width': 1460, 'height': 925})
        wait(700)
        read('?v=20260626&sv=0#crr-178-1-b')
        edit('#crr-178-1-b p', '')
        before = state()
        run("""()=>{window.originalSet=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if(k==='rl.notes.v2')throw Error('quota');
            originalSet.call(this,k,v)
          }}""")
        q('.noted textarea').fill('TEST utkast')
        q('.noted [data-a=save]').click()
        assert 'sparades inte' in q('.noted .noteStatus').inner_text() and state() == before
        run("""()=>{Storage.prototype.setItem=window.originalSet;
          const s=JSON.parse(localStorage.getItem('rl.notes.v2'));
          s.saved='2026-12-16T00:00:00Z';localStorage.setItem('rl.notes.v2',JSON.stringify(s))}""")
        q('.noted [data-a=save]').click()
        assert 'annan flik' in q('.noted .noteStatus').inner_text()
        assert q('.noted textarea').input_value() == 'TEST utkast'
        q('.noted [data-a=close]').click()
        assert run("localStorage.getItem('rl.notes')") == legacy
        print('Full lagring, samtidiga ändringar och bevarad originalkopia OK')

        if not offline:
            q('#tabs [data-doc=home]').click()
            if not q('#boffline').is_visible():
                q('#bmore').click()
            with p.expect_download(timeout=60000) as ev:
                q('#boffline').click()
            ev.value.save_as(folder / 'offline.html')
            content = (folder / 'offline.html').read_text()
            assert 'TEST fäst' not in content and 'TEST utkast' not in content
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
