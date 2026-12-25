"""Kontrollera att hänvisningar i alla svenska och engelska texter når ett innehåll.

    python3 tests/hanvisningslankar.py
    python3 tests/hanvisningslankar.py --behov behov.json   (underlag till tools/externa.py)
    python3 tests/hanvisningslankar.py --mal mal.json       (underlag till tools/lydelser.py)

Hänvisningar som inte kan lösas ska stå i tests/hanvisningar-utan-mal.json, med
skälet. En ny olöst hänvisning och en post som inte längre behövs ger båda fel.
"""
from collections import defaultdict
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KNOWN = Path(__file__).with_name('hanvisningar-utan-mal.json')

COLLECT = """async()=>{
  await __rl.ensureEN();
  const rows=[],errors=[],dead=[];
  const get=t=>document.getElementById(t);
  const note=lang=>x=>rows.push({lang,unit:x.unit,text:x.text,around:x.around.replace(/\\s+/g,' '),same:x.same,linked:x.linked,type:x.type,
    hit:x.hit?.id||null,ext:x.ext||null,old:x.old||null});
  const plain=e=>e.textContent.replace(/\\s+/g,'');
  // Länkens mål, och utdrag för hänvisningar till akter utanför läsaren.
  const verify=(root,unit,lang)=>{
    for(const a of root.querySelectorAll('a[data-auto]')){
      const d=a.dataset;
      // En upphävd bestämmelse saknas i vald lydelse. Då ska rutan förklara det.
      if(a.matches('.x,.xa')&&!get(decodeURIComponent(a.hash.slice(1)))&&!__rl.fragFor(a)?.node?.textContent.trim())
        dead.push([lang,unit,a.hash,a.textContent]);
      if(a.matches('.xe')){
        const code=/^12016[EM]/.test(d.act)?d.act.slice(0,6):d.act,act=irkExternal.acts[code];
        const key=d.ref||'',part=!key?'1':key.startsWith('b')?key.split('|')[0]:key.startsWith('h|')?key:key.split('-')[0];
        if(!act?.units.includes(part))dead.push([lang,unit,d.act+' '+key,a.textContent])
      }
    }
  };
  for(const u of document.querySelectorAll('.art,.rct')){
    if(u.closest('.enside,#enstage'))continue;
    const doc=u.id.split('-')[0],lang=doc==='ecb'||doc==='hval'?'en':'sv',before=plain(u);
    try{
      delete u.dataset.refs;__rl.linkUnit(u,undefined,note(lang));
      if(plain(u)!==before)errors.push('Ändrad text '+u.id);
      verify(u,u.id,lang)
    }catch(e){errors.push(u.id+' '+e.stack.slice(0,200))}
  }
  let english=0;
  for(const u of document.querySelectorAll('.doc:not(.extdoc) .art,.doc:not(.extdoc) .rct')){
    const html=__rl.enUnitHtml(u.id);if(!html)continue;english++;
    const box=document.createElement('div');box.innerHTML=html;const before=plain(box);
    try{
      __rl.linkEnglish(box,u,document.querySelector('#ver').value,note('en'));
      if(plain(box)!==before)errors.push('Ändrad engelsk text '+u.id);
      verify(box,u.id,'en')
    }catch(e){errors.push('en '+u.id+' '+e.stack.slice(0,200))}
  }
  // Varje granskad rad ska användas och nå den angivna nivån i det externa utdraget.
  const used=new Set(rows.map(r=>r.lang+' '+r.unit+' '+r.text)),reviewed=[];
  for(const [key,[target]] of Object.entries(irkReviewedReferences)){
    if(!used.has(key)){reviewed.push(['används inte',key]);continue}
    if(target[0]==='#')continue;
    const cut=target.indexOf(' '),a=document.createElement('a');a.className='xe';a.dataset.act=target.slice(0,cut);a.dataset.ref=target.slice(cut+1);a.textContent=key;
    document.body.append(a);const fr=__rl.fragFor(a);await fr?.ready;a.remove();
    if(!fr||/kunde inte (?:avgränsas|hämtas)/.test(fr.node.textContent)||fr.node.textContent.length<60)reviewed.push(['saknar text',key,target])
  }
  return {rows,errors,dead,english,reviewed}
}"""


# Målet för varje hänvisning i skäl, riktlinjer, tekniska standarder och vägledningar.
TARGETS = """async()=>{
  await __rl.ensureEN();
  const out=[];
  const take=(root,unit,lang)=>{
    for(const a of root.querySelectorAll('a.x,a.xa,a.xe')){
      if(lang==='sv'&&a.closest('.enside'))continue;
      const [act,key]=__rl.referredKey(a);
      if(act)out.push([lang,unit,act,key||'',a.textContent.slice(0,80)])
    }
  };
  for(const u of document.querySelectorAll('.doc:not(.extdoc) .art,.doc:not(.extdoc) .rct')){
    if(u.closest('.enside,#enstage'))continue;
    const doc=u.id.split('-')[0];
    if(/^(?:crr|dcrd)$/.test(doc)&&!/^\\w+-s\\d/.test(u.id))continue;
    // En punkt i GL/2016/07 som ändrades 2026 finns i två lydelser, från olika år.
    const old=doc==='gdod'&&__rl.glUnit(u.id,'2026-10-18'),unit=u.id+(old&&old!==u?'@2026':'');
    delete u.dataset.refs;__rl.linkUnit(u);take(u,unit,doc==='ecb'||doc==='hval'?'en':'sv');
    if(old&&old!==u){delete old.dataset.refs;__rl.linkUnit(old);take(old,u.id,'sv')}
    const html=__rl.enUnitHtml(u.id);if(!html)continue;
    const box=document.createElement('div');box.innerHTML=html;
    __rl.linkEnglish(box,u,document.querySelector('#ver').value);take(box,unit,'en')
  }
  return out
}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def collect(script=COLLECT):
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            binary = os.getenv('CHROME')
            browser = pw.chromium.launch(**({'executable_path': binary} if binary else {'channel': 'chrome'}))
            page = browser.new_page()
            page.goto(f'http://127.0.0.1:{server.server_port}/')
            page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=60000)
            result = page.evaluate(script)
            browser.close()
            return result
    finally:
        server.shutdown()


def external(row):
    """Akt och bestämmelse i en hänvisning till en akt utanför läsaren."""
    for source in (row['ext'], row['old']):
        if source:
            return source.get('code') or source.get('act'), source.get('key') or source.get('ref') or ''
    return None, ''


def main():
    if '--mal' in sys.argv:
        rows = collect(TARGETS)
        Path(sys.argv[sys.argv.index('--mal') + 1]).write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
        print(len(rows), 'hänvisningar')
        return
    result = collect()
    if '--behov' in sys.argv:
        need = defaultdict(set)
        for row in result['rows']:
            for source in (None if row['linked'] and not row['old'] else row['ext'], row['old']):
                code = source and (source.get('code') or source.get('act'))
                if code:
                    code = code.replace('/', '-')
                    need[code].add(source.get('key') or '1')
        path = Path(sys.argv[sys.argv.index('--behov') + 1])
        path.write_text(json.dumps({k: sorted(v) for k, v in sorted(need.items())}, ensure_ascii=False, indent=1), encoding='utf-8')
        print(len(need), 'akter')
        return
    assert not result['errors'], result['errors'][:5]
    assert not result['dead'], result['dead'][:10]
    assert not result['reviewed'], result['reviewed'][:10]
    acts = json.loads((ROOT / 'app/lasning/externa.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip(';\n'))['acts']
    open_ = {}
    inside = 0
    for row in result['rows']:
        if row['hit'] or row['same'] or row['linked']:
            continue
        code, key = external(row)
        # Ett led i den egna artikeln eller punkten står i texten läsaren redan har framför sig.
        if row['type'] == 'local' and not code and (row['unit'][:2] == 'x3' or row['unit'][:3] == 'ecb'):
            inside += 1
            continue
        code = code[:6] if code and code.startswith('12016') else code
        part = key.split('|')[0] if key.startswith('b') else key if key.startswith('h|') else key.split('-')[0]
        if code in acts and (part or '1') in acts[code]['units']:
            continue
        open_.setdefault(f"{row['lang']} {row['unit']} {row['text']}", row['around'])
    if '--lista' in sys.argv:
        print(json.dumps(open_, ensure_ascii=False, indent=1))
        return
    known = json.loads(KNOWN.read_text(encoding='utf-8'))
    listed = {ref for group in known for ref in group['hanvisningar']}
    new = {k: v for k, v in open_.items() if k not in listed}
    gone = sorted(listed - set(open_))
    assert not new, f'{len(new)} nya hänvisningar utan mål: ' + json.dumps(dict(list(new.items())[:10]), ensure_ascii=False)
    assert not gone, f'Poster som inte längre behövs: {gone[:10]}'
    print(len(result['rows']), 'hänvisningar,', result['english'], 'engelska enheter,', len(open_), 'redovisade utan mål,', inside, 'led i samma punkt OK')


if __name__ == '__main__':
    main()
