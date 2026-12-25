"""Kontrollera citat och Word-export med python tests/citat.py (Playwright och Chrome)."""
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


def check(browser, url, folder):
    from base64 import b64decode
    from xml.etree import ElementTree as xml
    offline = url.startswith('file:')
    context = browser.new_context(offline=offline, viewport={'width': 1460, 'height': 925}, has_touch=True,
                                  ignore_https_errors=True, permissions=['clipboard-read', 'clipboard-write'])
    p = context.new_page()
    p.set_default_timeout(22000)
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    if offline:
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    q, run = p.locator, p.evaluate

    def close():
        q('#actionClose').click()

    def cite(point, lang='sv'):
        run('([id,lang]) => __rl.citationDialog(id,undefined,lang)', [point, lang])

    def select(selector):
        q(selector).first.evaluate("""el=>{
          const s=getSelection(),r=document.createRange();r.selectNodeContents(el);
          s.removeAllRanges();s.addRange(r)
        }""")
        q('#readingSelection button').first.click()
        q('#useSelection').wait_for()

    def clipboard(button):
        q('#citeActions').get_by_text(button, exact=True).click()
        p.wait_for_function('document.querySelector("#citeWarn").textContent.startsWith("Kopierat")')
        return run("""async ()=>{const [item]=await navigator.clipboard.read();
          const html=await (await item.getType('text/html')).text();
          const d=new DOMParser().parseFromString(html,'text/html');
          return [await navigator.clipboard.readText(),d.body.textContent,
            [...d.images].map(img=>img.getAttribute('src')),d.querySelectorAll('sup').length]}""")

    def word(action, expected=(), images=None, scripts=()):
        with p.expect_download() as ev:
            if callable(action):
                action()
            else:
                q(action).click()
        with ZipFile(ev.value.path()) as doc:
            assert doc.testzip() is None
            for name in doc.namelist():
                if name.endswith(('.rels', '.xml')):
                    xml.fromstring(doc.read(name))
            tree = xml.fromstring(doc.read('word/document.xml'))
            rels = xml.fromstring(doc.read('word/_rels/document.xml.rels'))
            text = ''.join(tree.itertext())
            assert not any(''.join(n.itertext()).strip() == ';' and n.find('./{*}r/{*}drawing') is None for n in tree.findall('.//{*}p'))
            for phrase in expected:
                assert phrase in text, (phrase, text[:440])
            assert '\uE000' not in text and 'bild saknas i ren text' not in text
            for script in scripts:
                assert any(script in n.attrib.values() for n in tree.findall('.//{*}vertAlign')), script
            paths = {r.attrib['Id']: r.attrib['Target'] for r in rels}
            actual = [doc.read('word/'+paths[next(iter(n.attrib.values()))]) for n in tree.findall('.//{*}blip')]
            if images is not None:
                assert actual == [b64decode(s.split(',')[1]) for s in images], (len(images), len(actual))
            return text

    try:
        p.goto(url+'?v=20260626&sv=0#crr-153-1', wait_until='domcontentloaded', timeout=90000)
        p.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        run('() => __rl.ensureEN()')
        images = q('#crr-153-1 img').evaluate_all('els=>els.map(e=>e.src)')
        assert len(images) == 4
        cite('crr-153-1')
        assert q('#citeRich img').count() == 4
        assert 'lnPD²' in q('#citePreview').input_value()
        assert 'bild saknas i ren text' in q('#citePreview').input_value()
        assert q('#citeRich sup').first.inner_text() == '2'
        scripts = ['superscript', 'subscript']
        word('#citeDocx', ['artikel 153.1', '02013R0575-20260626'], images, scripts)
        if not offline:
            text, _, copied, supers = clipboard('Till Word')
            assert copied == images and supers and 'lnPD²' in text
        p.set_viewport_size({'width': 390, 'height': 844})
        assert run("""()=>['#action','#actionBody','#citeRich'].every(s=>{
          const el=document.querySelector(s);return el.scrollWidth<=el.clientWidth+1})""")
        q('#citeLang').select_option('en')
        english = run("""()=>{const t=document.createElement('template');t.innerHTML=__rl.enUnitHtml('crr-153');
          return [...t.content.querySelectorAll('[id$="153-1"] img')].map(e=>e.src)}""")
        assert len(english) == 3, len(english)
        word('#citeDocx', [' · EN', 'exposure amount = RW · exposure value'], english, scripts)
        p.set_viewport_size({'width': 1460, 'height': 925})
        close()
        print('CRR 153.1, originalbilder och typografi i SV och EN, smal skärm OK')

        for lang in ['sv', 'en']:
            for part, count in [('a', 5), ('b', 7)]:
                target = 'crr-473a-1-st2-' + part
                cite(target, lang)
                expected = run('''([target, lang])=>[...__rl.fragment(target,lang).node.querySelectorAll('img')].map(img=>img.src)''', [target, lang])
                assert len(expected) == count
                text = word('#citeDocx', ['artikel 473a.1 andra stycket ' + part], expected)
                assert 'Redaktionell anmärkning' not in text
                close()
        print('CRR 473a.1 andra stycket, skilda led med samtliga formelbilder i Word OK')

        for lang, source in [('sv', images), ('en', english)]:
            cite('crr-153-1-iii', lang)
            word('#citeDocx', images=source[-2:-1])
            close()
        select('#crr-153-1')
        assert q('#citeRich img').count() == 4 and 'lnPD²' in q('#citePreview').input_value()
        q('#quoteAdd').click()
        close()
        select('#crr-153-1 sup')
        assert q('#citePreview').input_value().startswith('²\n')
        word('#citeDocx', images=[], scripts=['superscript'])
        close()
        select('#crr-153-1 p.c')
        word('#citeDocx', images=images[:1])
        close()
        print('Markerad punkt, ensam exponent och formel utan text OK')

        run("""()=>{__rl.pickDate('2024-06-30');__rl.go('dcrd-101')}""")
        cite('dcrd-101')
        required = ['Rätt lydelse saknas', 'referensmaterial', 'Frågedatum 30.6.2024', '11.7.2026']
        q('#citeShort').check()
        assert all(w in q('#citePreview').input_value() for w in required)
        if not offline:
            plain, rich, _, _ = clipboard('Till Word')
            assert all(w in plain and w in rich for w in required)
        q('#quoteAdd').click()
        close()
        run("""()=>{__rl.pickDate('2026-11-01');__rl.go('dcrd-101')}""")
        cite('dcrd-101', 'en')
        assert 'Rätt lydelse saknas' not in q('#citePreview').input_value()
        q('#quoteAdd').click()
        q('#actionBody').get_by_text('Visa citatsamling').click()
        assert q('.quotePart img').count() == 4 and q('.quotePart').count() == 3
        assert 'referensmaterial' in q('.quotePart').nth(1).inner_text()
        assert 'referensmaterial' not in q('.quotePart').nth(2).inner_text()
        combined = word('#quoteWord', required+['Frågedatum 1.11.2026', ' · EN'], images, scripts)
        assert combined.count('Rätt lydelse saknas') == 1
        close()
        print('Frågedatum, kort hänvisning och citatsamling med skilda datum OK')

        def workspace():
            run("""()=>__rl.workExport({entries:[{heading:'TESTPERSONLIG',memo:'TESTANTECKNING',
               url:__rl.linkFor({a:'dcrd-101',v:'20240109',d:'2024-06-30',b:'crr-153-1',w:'20260626'})}]})""")

        public = word(workspace, required+['avviker från frågedatumet'], images, scripts)
        assert 'TESTPERSONLIG' not in public and 'TESTANTECKNING' not in public
        run("""()=>{document.querySelector('.doc a.x[href="#crr-153-1"]').click();
          __rl.pickDate('2024-06-30');__rl.go('dcrd-101');
          document.querySelector('#d439-1 a.x[href="#dcrd-101"]').click()}""")
        word('#pinword', required, images, scripts)
        q('#pinclear').click()
        q('#pinclose').click()
        print('Fästa bestämmelser med formelbilder och datumvarning OK')
        run("""()=>{__rl.pickDate('2024-06-30');__rl.go('dcrd-101');
          __rl.saveNotes({'dcrd-101':{t:'TESTANTECKNING',day:'2024-06-30',ts:'2026-12-01T10:00:00Z'}})}""")
        q('#bmore').click()
        q('#bnotes').click()
        word('#nexp', required+['TESTANTECKNING'])
        run('()=>__rl.saveNotes({})')
        q('#backtoc').click()
        print('Arbetsyta och anteckning i sparad lydelse OK')
        assert not errors, errors[:2]
        if not offline:
            q('#tabs [data-doc=home]').click()
            if not q('#boffline').is_visible():
                q('#bmore').click()
            with p.expect_download(timeout=60000) as ev:
                q('#boffline').click()
            ev.value.save_as(folder / 'offline.html')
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
