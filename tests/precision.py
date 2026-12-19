"""Kontrollera datum, intervall, citat, frassökning, stycken och hänvisningsfilter."""

from zipfile import ZipFile
import xml.etree.ElementTree as xml
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright

__version__ = '2026.12.19'


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


target = '#start'


def check(browser, url, folder):
    offline = url.startswith('file:')
    context = browser.new_context(
        offline=offline,
        viewport={'width': 1460, 'height': 925},
        has_touch=True,
        ignore_https_errors=True,
    )
    p = context.new_page()
    p.set_default_timeout(35000)
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    if offline:
        p.on(
            'request',
            lambda r: errors.append(r.url) if r.url.startswith('http') else None,
        )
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

    def date(day):
        q('#bdate').click()
        q('#asAt').fill(day)
        q('#applyDay').click()
        p.wait_for_function('day=>__rl.onlyView().d===day', arg=day)

    def verify_date(day, number, deleted):
        p.wait_for_function('day=>__rl.onlyView().d===day', arg=day)
        assert view()['a'] == 'gdod-' + number, view()
        assert (
            '[Utgår]' in q('#gdod-' + number + '>p').first.text_content()
        ) == deleted
        quote = run('id=>__rl.citation(id)', 'gdod-' + number)
        assert ('[Utgår]' in quote['text']) == deleted and day in quote['url'], quote[
            'edition'
        ]

    def work_word(personal):
        with p.expect_download() as ev:
            q('#wsPrivate' if personal else '#wsPublic').click()
        with ZipFile(ev.value.path()) as doc:
            assert doc.testzip() is None
            text = ''.join(xml.fromstring(doc.read('word/document.xml')).itertext())
            for expected in [
                '19.10.2026',
                '9.1.2024',
                ' · EN',
                'avviker från frågedatumet',
                'more than 90 days past due',
                'markerat utdrag',
            ]:
                assert expected in text, (expected, text[:400])
            assert 'Competent authorities' not in text and 'gäldenär' not in text
            assert ('TESTMEMO' in text) == personal
            assert 'compareDay=1' in text

    try:
        p.goto(url + target, wait_until='domcontentloaded', timeout=90000)
        p.wait_for_function(
            '!!window.__rl && !document.querySelector("#loading")', timeout=90000
        )
        run('()=>__rl.ensureEN()')
        enter('#q', 'GL 49')
        q('#gdod-49').wait_for()
        date('2026-10-18')
        verify_date('2026-10-18', '49', False)
        enter('#q', 'GL 50')
        p.wait_for_function('__rl.onlyView().a==="gdod-50"')
        date('2026-10-19')
        p.go_back()
        verify_date('2026-10-18', '49', False)
        p.go_forward()
        verify_date('2026-10-19', '50', True)
        print('Bakåt och Framåt återställer frågedatum, text och citat')

        enter('#q', 'CRR 178.1 b')
        p.wait_for_function('__rl.onlyView().a==="crr-178-1-b"')
        run("""()=>{
          const node=__rl.fragFor(document.querySelector('#crr-178 .kgl')).node;
          for(const id of ['gdod-49','gdod-50','gdod-59-0-h']){
            if(node.querySelector('.blr a[href="#'+id+'"]')||
               !node.querySelector('[data-prior="'+id+'"]'))throw Error(id)
          }
          const gl=__rl.fragFor(document.querySelector('#gdod-49 .kall')).node;
          if(gl.querySelector('a[href="#gdod-107"]')||
             !gl.querySelector('[data-prior="gdod-107"]'))throw Error('107');
          document.querySelector('#crr-178 .kall').click()
        }""")
        card = q('#pinlist .card').first
        card.locator('.refTarget').select_option('crr-178-1-b')
        for scope, label in [
            ('exact', 'Direkt · Art. 178.1 b'),
            ('point', 'Direkt · Art. 178.1'),
            ('article', 'Direkt · Art. 178'),
            ('range', 'Intervall'),
        ]:
            card.locator('.refScope').select_option(scope)
            rows = card.locator('.relation').all_text_contents()
            assert rows and all(label in row for row in rows), (scope, rows[:4])
        card.locator('.refScope').select_option('all')
        card.locator('.pastRefs summary').click()
        card.locator('[data-prior="gdod-49"]').click()
        verify_date('2026-10-18', '49', False)
        assert run(
            """()=>!!__rl.fragFor(document.querySelector('#crr-178 .kgl'))
              .node.querySelector('a[href="#gdod-49"]')"""
        )
        date('2026-10-19')
        print(
            'Separata äldre hänvisningar, öppning i äldre lydelse '
            'och samtliga filter OK'
        )

        enter('#q', 'CRR 178.1 andra stycket')
        p.wait_for_function('__rl.onlyView().a==="crr-178-1-st2"')
        check_position('#crr-178-1-st2')
        assert p.url.endswith('#crr-178-1-st2')
        assert run("""()=>{
          const r=__rl,first=r.citation('crr-178-1-st1');
          const second=r.citation('crr-178-1-st2');
          return first.text.includes('90 dagar')&&!first.text.includes('Vid hushålls')&&
           second.text.startsWith('Vid hushålls')&&
           second.ref.includes('andra stycket')&&
           r.citation('crr-178-1-st2',undefined,'en').text
             .startsWith('In the case of retail')&&
           r.suggestions('CRR 178.1 första stycket').items[0].id==='crr-178-1-st1'&&
           !r.suggestions('CRR 178.1 tredje stycket').items[0].exact&&
           r.suggestions('2022/439 46.2 andra stycket').items[0].id==='d439-46-2-st2'
        }""")
        assert run("""()=>{
          const r=__rl,first=r.citation('crr-41-1-st1',undefined,'en');
          const second=r.citation('crr-41-1-st2',undefined,'en');
          const c=r.citation('crr-181-1-st1','20240709','en');
          const d=r.citation('crr-181-1','20240709','en');
          const e=r.citation('crr-181-1','20260626','en');
          const tail='For the purposes of the first subparagraph';
          const warning='tre ytterligare stycken';
          return first.text.includes('(b)')&&
           !first.text.includes('Those assets used to reduce')&&
           second.text.startsWith('Those assets used to reduce')&&
           c.text.includes('increasing by one year')&&!c.text.includes(tail)&&
           d.text.split(tail).length===4&&d.warning.includes(warning)&&
           c.warning.includes(warning)&&!e.warning.includes(warning)&&
           r.citation('crr-181-1-st2','20240709','en')===null
        }""")
        for phrase in ['tröskel som avses i punkt 2 d', 'vid tillämpning av punkt 1 b']:
            enter('#qf', '"' + phrase + '"')
            q('#matches button[data-id="crr-178"]').first.click()
            assert q('#crr-178 a.x mark.ft').count()
            q('#nextHit').click()
            parts = q('#crr-178 mark.currentHit').all_text_contents()
            assert ' '.join(''.join(parts).lower().split()) == phrase, parts
        print('Styckemål och sammanhängande fraser över länkgränser OK')

        q('#qf').fill('')
        run("""()=>__rl.restoreView({a:'crr-178-1-b',v:'20260626',b:'crr-178-1-a',
             w:'20240109',sv:0,d:'2026-10-19'})""")
        wait(700)
        for prefix, root, pane in [
            ('sp', '#S_crr-178', '#spbody'),
            ('lp', '#crr-178', '#content'),
        ]:
            field = '#' + prefix + 'qf'
            enter(field, '"tröskel som avses i punkt 2 d"')
            q('#' + prefix + 'results button[data-id="crr-178"]').first.click()
            wait(500)
            check_position(root + ' mark.ft', pane)
            q(field).fill('')
        enter('#spq', '178.1 andra stycket')
        wait(700)
        check_position('#S_crr-178-1-st2', '#spbody')
        enter('#lpq', '178.1 första stycket')
        wait(700)
        check_position('#crr-178-1-st1', '#content')
        run("()=>{location.hash='crr-181'}")
        p.wait_for_function('__rl.onlyView().a==="crr-181"')
        p.go_back()
        p.wait_for_function('__rl.onlyView().b==="crr-178-1-st2"')
        wait(700)
        current = view()
        assert current['a'] == 'crr-178-1-st1' and current['w'] == '20240109', current
        assert current['v'] == '20260626' and current['d'] == '2026-10-19', current
        print('Två rutor, skilda lydelser, fraser, stycken och webbhistorik OK')

        run("""()=>__rl.restoreView({a:'crr-178-1-b',v:'20260626',b:'crr-178-1-b',
             w:'20240109',sv:1,en:'r',d:'2026-10-19'})""")
        wait(900)
        q('#S_crr-178 .enside [data-enid="en_crr-178-1-b"] p').first.evaluate("""el=>{
          const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
          const word='more than 90 days past due';
          let n;
          while(n=walker.nextNode()){
            const i=n.data.indexOf(word);
            if(i<0)continue;
            const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+word.length);
            const s=getSelection();s.removeAllRanges();s.addRange(r);return
          }
          throw Error(el.textContent)
        }""")
        q('#readingSelection button').first.click()
        q('#useSelection').wait_for()
        q('#citeActions').get_by_text('Till arbetsyta', exact=True).click()
        q('#wsName').fill('TEST')
        q('#wsNew').click()
        q('#wsAdd').click()
        q('#wsSections textarea').fill('TESTMEMO')
        with p.expect_download() as ev:
            q('#wsBackup').click()
        backup = ev.value.path()
        entry = json.loads(backup.read_text())['spaces'][0]['entries'][0]
        assert 'more than' not in entry['url'] and 'TEST' not in entry['url']
        assert (
            'en=l' in entry['url']
            and 'd=2026-10-19' in entry['url']
            and 'v=20240109' in entry['url']
        )
        p.once('dialog', lambda d: d.accept())
        q('#wsDelete').click()
        q('#wsFile').set_input_files(
            {
                'name': 'test.json',
                'mimeType': 'application/json',
                'buffer': backup.read_bytes(),
            }
        )
        q('#wsSections textarea').wait_for()
        work_word(False)
        work_word(True)
        q('#wsSections').get_by_text('Öppna', exact=True).click()
        q('#useSelection').wait_for()
        preview = q('#citePreview').input_value()
        assert (
            'more than 90 days past due' in preview
            and 'Competent authorities' not in preview
        )
        assert 'avviker från frågedatumet' in preview and view()['d'] == '2026-10-19'
        assert q('#citeLang').input_value() == 'en' and view()['v'] == '20240109'
        q('#actionClose').click()
        print(
            'Markerat EN-utdrag från höger, säkerhetskopia, återläsning, '
            'båda Word-filerna och återöppning OK'
        )

        run("""()=>__rl.restoreView({a:'crr-181',v:'20260626',sv:0})""")
        versions = (
            q('#ver option').evaluate_all('es=>es.map(e=>e.value)')
            if os.getenv('ALL_EDITIONS')
            else ['20260626']
        )
        for version in versions:
            summary = run(
                """v=>{
              __rl.setVersion(v);document.querySelector('#bmap').click();
              const map=new Map([...document.querySelectorAll('#sview .gmr')]
                .map(e=>[e.firstElementChild.hash.slice(1),
                [...e.querySelectorAll('.gml a')].map(a=>a.hash.slice(1))]));
              const cache=new Map(), result={pairs:0,errors:[]};
              const selector='#doc-d439 .art a[data-to][href^="#crr-"]';
              for(const a of document.querySelectorAll(selector)){
                const src=a.closest('.art'),first=a.hash.slice(1),last=a.dataset.to;
                if(first.split('-').length>2||last.split('-').length>2)continue;
                const fwd=__rl.fragFor(src.querySelector('.kfwd')).node;
                for(let n=document.getElementById(first);n;n=n.nextElementSibling){
                  if(n.matches('.art')&&
                     (!n.dataset.vn||n.dataset.vn.split(' ').includes(v))){
                    result.pairs++;
                    if(!cache.has(n.id)){
                      const chip=n.querySelector('.k439');
                      const refs=chip?__rl.fragFor(chip).node
                        .querySelectorAll('.blr a'):[];
                      cache.set(n.id,[...refs]
                        .map(e=>e.hash.slice(1).split('-').slice(0,2).join('-')))
                    }
                    const row=fwd.querySelector('a[href="#'+n.id+'"]');
                    if(!map.get(n.id)?.includes(src.id)||!cache.get(n.id).includes(src.id)||
                       !row?.parentNode.textContent.includes('Intervall'))result.errors.push([src.id,n.id])
                  }
                  if(n.id===last)break
                }
              }
              return result
            }""",
                version,
            )
            assert not summary['errors'] and summary['pairs'] == (
                171 if version.startswith('2024') else 153
            ), summary
            print(
                version,
                summary['pairs'],
                'intervallkopplingar i båda riktningarna och kartan OK',
            )
        p.set_viewport_size({'width': 390, 'height': 850})
        wait(450)
        run("()=>__rl.go('crr-178-1-b')")
        if q('#backtoc').is_visible():
            q('#backtoc').click()
        run("()=>document.querySelector('#crr-178 .kall').click()")
        ref = q('#pinlist .card').first
        ref.locator('.refTarget').select_option('crr-178-1-b')
        ref.locator('.refScope').select_option('exact')
        assert ref.locator('.blr').count()
        assert ref.locator('.refControls').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        ref.locator('.ph button').last.tap()
        p.set_viewport_size({'width': 1460, 'height': 925})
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
