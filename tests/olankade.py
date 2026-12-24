"""Sök efter hänvisningar som står utan länk, i alla texter på svenska och engelska.

    python3 tests/olankade.py

Sökningen i tests/olankade.js är fristående från koden som skapar länkarna. Den
hittar därför även hänvisningar som länkkoden aldrig har känt igen. Träffar som
inte är hänvisningar står i UNDANTAG med skälet. Ett undantag som inte längre
behövs ger också fel.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import re
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# (enhet, sammanhang med träffen inom ⟦ ⟧, skäl)
UNDANTAG = [
    (r'.*', r'(?:ett|tillfälligt) ⟦led i⟧', '"Ett led i" är vanligt språk'),
    (r'crr-76|x32012R0648-49', r'⟦leden i⟧ punkt', '"Leden i punkt 2": punkten är länkad'),
    (r'.*', r'(?:^\s*⟦\d\d/\d{4}⟧\s*$|\d\d/⟦\d\d/\d{4}⟧|⟦\d\d/\d\d/\d{4})', 'Datum'),
    (r'.*', r'⟦BCBS ?\d*⟧', 'Baselkommittén är ingen rättskälla i portalen'),
    (r'crr-.*', r'(?:at|de)tachment ⟦points? \([AD]\)⟧', 'Matematisk beteckning'),
    (r'.*', r'⟦point \(ESAP\)⟧', 'Förkortning'),
    (r'ecb-p313', r'grid ⟦points \(t\)⟧', 'Matematisk beteckning'),
    (r'ecb-p5', r'⟦Annex 362⟧', 'Innehållsförteckningens sidnummer'),
    (r'd529-bIII', r'^\s*⟦(?:Avsnitt|Section) [12]⟧', 'Bilagans egna rubriker'),
    (r'crr-197', r'bilaga III, ⟦del 3⟧', 'Bilaga III saknar numera delar. Bilagan och punkten är länkade'),
]
COLLECT = """async()=>{
  await __rl.ensureEN();
  const out=[];let units=0;
  for(const u of document.querySelectorAll('.art,.rct')){
    if(u.closest('.enside,#enstage'))continue;
    const doc=u.id.split('-')[0],lang=doc==='ecb'||doc==='hval'?'en':'sv';
    __rl.linkUnit(u);units++;
    for(const x of olankade(u,lang))out.push([lang,u.id,x.c])
  }
  for(const u of document.querySelectorAll('.doc:not(.extdoc) .art,.doc:not(.extdoc) .rct')){
    const html=__rl.enUnitHtml(u.id);if(!html)continue;
    const box=document.createElement('div');box.innerHTML=html;
    __rl.linkEnglish(box,u,document.querySelector('#ver').value);units++;
    for(const x of olankade(box,'en'))out.push(['en',u.id,x.c])
  }
  return {units,out}
}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        binary = os.getenv('CHROME')
        browser = pw.chromium.launch(**({'executable_path': binary} if binary else {'channel': 'chrome'}))
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.wait_for_function('!!window.__rl && !document.querySelector("#loading")', timeout=60000)
        page.add_script_tag(path=str(ROOT / 'tests/olankade.js'))
        result = page.evaluate(COLLECT)
        browser.close()
    server.shutdown()
    used, gaps = set(), []
    for lang, unit, around in result['out']:
        reason = next((i for i, (u, c, _) in enumerate(UNDANTAG) if re.fullmatch(u, unit) and re.search(c, around)), None)
        if reason is None:
            gaps.append(f'{lang} {unit}: {around.strip()}')
        else:
            used.add(reason)
    assert result['units'] > 3000, result['units']
    assert not gaps, f'{len(gaps)} hänvisningar utan länk:\n' + '\n'.join(gaps[:40])
    unused = [UNDANTAG[i] for i in range(len(UNDANTAG)) if i not in used]
    assert not unused, f'Undantag som inte behövs: {unused}'
    print(f'Hänvisningar utan länk: OK ({result["units"]} enheter, 0 utan länk, {len(result["out"])} granskade undantag)')


if __name__ == '__main__':
    main()
