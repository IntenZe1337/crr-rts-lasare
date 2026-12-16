"""Kontrollera exakta hänvisningar, lydelser, frassökning och läsläge vid datumbyte."""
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

    def date(day):
        q('#bdate').click()
        q('#asAt').fill(day)
        q('#applyDay').click()
        page.wait_for_timeout(1100)

    def scroll(pane, prefix, start, end):
        bounds = q(pane).bounding_box()
        page.mouse.move(bounds['x'] + bounds['width'] * .57, 580)
        diff = q(prefix + end).bounding_box()['y'] - q(prefix + start).bounding_box()['y']
        page.mouse.wheel(0, round(diff))
        page.wait_for_timeout(480)

    def visible_points(dual):
        # Mät vad pekaren träffar. Ett element kan rapportera rätt koordinat
        # även när webbläsaren ännu visar en annan artikel på samma plats.
        for selector, expected in [('#content', 'crr-4-1-78'), ('#spbody', 'S_crr-4-1-80')][:1 + int(dual)]:
            found = q(selector).evaluate("""e=>{
              const b=e.getBoundingClientRect();
              const y=Math.max(b.top,document.querySelector('#bar').getBoundingClientRect().bottom)+19;
              return document.elementFromPoint(b.left+b.width*.5,y)?.closest('.pt[id]')?.id
            }""")
            assert found == expected, (found, expected)

    def hits(field, box, phrase):
        search(field, phrase)
        q(box + ' [data-id="crr-178"]').first.wait_for()
        return q(box + ' [data-id]').evaluate_all('rows=>rows.map(e=>e.dataset.id)')

    target = '?v=20260626#d439-47'
    link = '#d439-47 a[href="#crr-181-2-st2"]'
    try:
        page.goto(url + target, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=90000)
        page.wait_for_timeout(1100)
        run('__rl.ensureEN()')
        q(link).first.hover()
        q('.pop .refNotice').wait_for()
        assert 'ytterligare utnyttjanden' in q('.pop .pb2').inner_text()
        assert 'tredje stycket' in q('.pop .refNotice').inner_text()
        q('.pop .lng').click()
        q('.pop.en .refNotice').wait_for()
        assert 'additional drawings' in q('.pop .pb2').inner_text()
        q('.pop .ph').get_by_role('button', name='Fäst', exact=True).click()
        q('.card .refNotice button').last.focus()
        page.keyboard.press('Enter')
        page.wait_for_function('__rl.onlyView().a==="crr-181-2-st3" && __rl.onlyView().en==="l"')
        assert 'five years' in run("__rl.citation('crr-181-2-st3',undefined,'en').text")
        view('?v=20240109#d439-47')
        q(link).first.hover()
        q('.pop .pb2').wait_for()
        assert 'minst fem års data' in q('.pop .pb2').inner_text()
        assert not q('.pop .refNotice,#d439-47 .refNotice').count()
        page.keyboard.press('Escape')
        page.mouse.move(1, 1)
        print('Tryckt hänvisning, redaktionell förklaring, engelska, fäst kort och tangentbord OK')

        # Läs även den äldre riktlinjeversionen i de två första CRR-lydelserna.
        for v in ['20240109', '20240709', '20250101', '20250629', '20260101', '20260626', '20270101']:
            if v in ['20240109', '20240709', '20250101']:
                day = {'20240109': '2024-05-01', '20240709': '2024-10-01', '20250101': ''}[v]
                run("s=>__rl.pickDate(s)", day)
            run('v=>__rl.setVersion(v)', v)
            result = run(r"""v=>{
              const issues=[], get=id=>document.getElementById(id);
              function check(ok,what){if(!ok)issues.push(what)}
              let exact=0,broad=0,historical=0;
              const refs=[...document.querySelectorAll('.doc:not(.extdoc) a.x')];
              for(const a of refs){
                if(a.closest('.enside'))continue;
                const visible=n=>!n.closest('[data-vn]')||n.closest('[data-vn]').dataset.vn.includes(v);
                if(!visible(a))continue;
                const d=a.dataset,id=a.getAttribute('href').slice(1);
                if(!d.precision)continue;
                const f=__rl.fragFor(a), node=get(id);
                check(node&&f?.node.textContent.trim(),id);
                if(!node||!f)continue;
                if(!visible(node)){
                  historical++;
                  check(f.node.textContent.includes('kan inte visas'),id+' historisk');continue
                }
                check(f.id===id,id+' mål');
                if(id===d.precision){
                  exact++;
                  check(!f.reason,id+' oväntad varning')
                }else{
                  broad++;
                  check(id===d.broader&&f.reason?.includes('sammanhang'),id+' förklaring')
                }
              }
              const current=v>='20250101';
              for(const [src,id,n=1] of [
                ['gpd-70','crr-4-1-78'],['gpd-73','crr-4-1-78'],['gpd-131','crr-4-1-55'],
                ['gpd-8','crr-142-1-2'],['gpd-12','crr-142-1-1'],['gdod-21','crr-178-2-d'],
                ['gdod-86','crr-178-1-st2'],['gdod-92','crr-178-1-st2'],
                ['d439-47','crr-181-2-st2',3],['gpd-147','crr-181-2-st2',2],
                ['crr-153-9','crr-153-5-st2'],['d171-1-3','d171-1-1-st2'],
                ['crr-11','dcrd-21a-6-d'],['crr-354','x32010R1093-15'],['crr-422','crr-418',2],
                ...(current?[['crr-180-2-a','crr-178-1-st2'],['crr-4-1-78','crr-178-1-st2',2],
                  ['crr-151-9','crr-151-8-st2'],['crr-150-1a','crr-150-1-st2'],
                  ['crr-150-1a-st3','crr-150-1-st2']]:[])
              ]){
                const links=get(src).querySelectorAll('a.x[href="#'+id+'"]');
                check(links.length===n,src+' -> '+id+' ('+links.length+')');
                for(const a of links)check(__rl.fragFor(a)?.id===id,src+' förhandsvisning');
              }
              for(const id of ['d439-47','gpd-147','crr-181']){
                check(!!get(id).querySelector('.refNotice')===current,id+' not');
                check(!__rl.citation(id).text.includes('Redaktionell anmärkning'),id+' citat')
              }
              const period='crr-181-2-st'+(current?'3':'2');
              check(__rl.citation(period).text.includes('minst fem års data'),period);
              check(__rl.citation(period,v,'en').text.includes('five years'),period+' EN');
              check(__rl.citation('crr-178-1-st2',v,'en').text.includes('retail'), '178.1 EN');
              check(__rl.citation('crr-153-5-st2',v,'en').text.startsWith('In assigning'),'153.5 EN');
              // I artikel 520 är 50a–50d rubriker i en citerad ändringsakt.
              for(const src of document.querySelectorAll('.doc:not(.extdoc)')){
                const w=document.createTreeWalker(src,NodeFilter.SHOW_TEXT);let t;
                while(t=w.nextNode()){
                  if(!/artik(?:el|larna)\s+\d/i.test(t.data)||t.parentElement.closest('a,button,.at,script,.enside,.mod,.note,.chips'))continue;
                  const unit=t.parentElement.closest('.art,.rct');
                  if(!unit||unit.id==='crr-520'&&/^Artikel 50[a-d]$/.test(t.data.trim()))continue;
                  issues.push(unit.id+' olänkad '+t.data.slice(0,55))
                }
              }
              return {exact,broad,historical,issues}
            }""", v)
            print(v, result)
            assert result['exact'] >= 110 and not result['issues'], result

        view('?v=20260626#crr-178-1-b')
        source = q('#crr-178-1-b').text_content()
        for phrase in ['90 dagar', 'sedan mer än 90 dagar']:
            original = hits('#qf', '#matches', '"' + phrase + '"')
            assert len(original) == (9 if phrase == '90 dagar' else 5), original
            for space in ['\u00a0', '  ', '\u202f', '\t']:
                assert hits('#qf', '#matches', '"' + phrase.replace(' ', space) + '"') == original
        q('#qf').fill('')
        q('#qf').evaluate(r"""e=>{
            const data=new DataTransfer();data.setData('text/plain','"90\r\ndagar"');
            e.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))
        }""")
        assert q('#qf').input_value() == '"90 dagar"'
        q('#qf').press('Enter')
        q('#matches [data-id="crr-178"]').first.click()
        q('#crr-178-1-b mark.ft').first.wait_for()
        assert q('#crr-178-1-b').text_content() == source
        print('Frassökning, inklistring och markering utan ändring av texten OK')

        for dual in [False, True]:
            view('?v=20260626' + ('&b=crr-4-1-77&w=20260626' if dual else '') + '#crr-4-1-76')
            scroll('#content', '#crr-4-1-', '76', '78')
            if dual:
                scroll('#spbody', '#S_crr-4-1-', '77', '80')
            before = run('__rl.onlyView()')
            assert before['a'] == 'crr-4-1-78' and (not dual or before['b'] == 'crr-4-1-80'), before
            visible_points(dual)
            date('2024-05-01')
            after = run('__rl.onlyView()')
            visible_points(dual)
            assert after['v'] == '20240109' and after['a'] == before['a'], after
            assert abs(before['lx'] - after['lx']) <= 2, (before, after)
            if dual:
                assert after['w'] == after['v'] and after['b'] == before['b'], after
                assert abs(before['rx'] - after['rx']) <= 2, (before, after)
            assert 'crr-4-1-78' in page.url, page.url
        print('Manuell skrollning och datumbyte i en och två rutor OK')

        for field, box in [('#lpqf', '#lpresults'), ('#spqf', '#spresults'), ('#allQuery', '#allHits')]:
            if field == '#allQuery':
                q('#searchOpen').click()
            found = hits(field, box, '"90 dagar"')
            assert hits(field, box, '"90\u00a0  dagar"') == found
            if field != '#allQuery':
                q(field).press('Escape')
            else:
                q('#actionClose').click()
        view(target)
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(500)
        q(link).first.tap()
        card = q('#pinlist .card').first
        assert card.locator('.refNotice').evaluate('n=>n.scrollWidth<=n.clientWidth+1')
        card.locator('.refNotice button').last.tap()
        page.wait_for_function('__rl.onlyView().a==="crr-181-2-st3"')
        print('Sökning i båda rutorna och pekskärm OK')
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
