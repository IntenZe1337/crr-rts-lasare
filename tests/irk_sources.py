"""Kontrollera hela IRK-tillägget i läsaren, med och utan nätverk."""

from functools import partial
from hashlib import sha256
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

from navigering import Quiet

__version__ = "2026.12.20.post4"
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "irk-2026-12-20"
META = json.loads((DATA / "sources.json").read_bytes())


def check_mapping(page):
    q = page.locator
    close = q("#actionClose")
    choose = q("#ecb-map input")
    rows = q("#ecb-map .ecb-row")
    marker = "Egen bedömning – kontrollera sambandet"

    def word(button):
        with page.expect_download() as ev:
            button.click()
        with ZipFile(ev.value.path()) as doc:
            return doc.read("word/document.xml").decode()

    def find(term, target):
        q("#q").fill(term)
        q("#q").press("Enter")
        page.wait_for_function("id=>location.hash==='#'+id", arg=target)
        expect(q("#" + target)).to_be_visible()

    page.evaluate("location.hash='ecb-top'")
    q("#ecb-top [data-ecb-map=pilot]").click()
    expect(rows).to_have_count(120)
    expect(q('#ecb-map [data-kind=own]')).to_have_count(12)
    assert page.evaluate("""() => {
      const points=[...document.querySelectorAll('#doc-ecb article > p[id]')];
      const ids=new Set(points.map(n=>n.id));
      const rows=[...document.querySelectorAll('#ecb-map .ecb-row')];
      const src=new Set(rows.map(n=>n.dataset.point));
      const allowed=new Set(['srt','qa6527','ecbr','ecbr-3','its451']);
      return points.length===932 && ids.size===932 && !ids.has('ecb-credit-312')
        && src.size===35 && Array.from({length:35},(_,i)=>'ecb-credit-'+(146+i))
          .every(id=>src.has(id)&&ids.has(id))
        && rows.every(n=>{
          const {kind,target}=n.dataset;
          if((kind==='own')!==!!n.querySelector('.ecb-warning'))return false;
          if(allowed.has(target))return n.querySelector('a').protocol==='https:';
          const t=document.getElementById(target);
          if(target==='gdod-h-sct_6')return !!t.querySelector('.ecb-open');
          return t && (ids.has(target)||(
             t.closest('article,.art')?.querySelector('.ecb-open')
             && __rl.citation(target)?.text));
        })
        && !__rl.citation('ecb-p93').text.includes('Egen bedömning')
        && !__rl.citation('ecb-p93').text.includes('Samband ·')
        && __rl.citation('ecb-credit-154').source.endsWith('#page=93');
    }""")
    expect(q("#ecb-map .ecb-reading")).to_have_count(35)
    expect(q("#ecb-map .ecb-sweden")).to_contain_text("4 kap. 3 § FFFS 2014:12")
    expect(q("#ecb-map .ecb-sweden")).to_contain_text("5 000 kr")
    expect(q("#ecb-map .ecb-sweden")).to_contain_text("FI meddelade 2026-09-17")
    expect(q("#ecb-map [data-status=removed]")).to_have_count(1)
    expect(q("#ecb-map [data-status=changed]")).to_have_count(14)
    expect(q("#ecb-map [data-status=same]")).to_have_count(53)
    expect(q("#ecb-map [data-status=transition]")).to_contain_text("2026-12-31")
    assert page.evaluate("""() => {
      const pairs=[...document.querySelectorAll('.ecb-row[data-status]')].filter(
        n=>n.dataset.target.startsWith('gdod-'));
      return pairs.length===68 && pairs.every(n=>{
        const text=day=>__rl.citation(n.dataset.target,undefined,'sv',day).text;
        const same=text('2026-06-30')===text('2026-10-19');
        return same===(n.dataset.status==='same');
      });
    }""")
    changes = q(".ecb-filters button").last
    changes.click()
    expect(rows).to_have_count(16)
    expect(q('[data-target=gdod-73-0-a]')).to_have_count(0)
    expect(q('[data-target=gdod-39] .ecb-status')).to_contain_text("led a utgår")
    removed = q(".ecb-row[data-point=ecb-credit-163][data-target=gdod-32]")
    removed.locator("button[aria-expanded]").click()
    side = removed.locator(".ecb-side").last
    expect(side.locator(".ecb-excerpt")).to_contain_text("[Utgår]")
    expect(side.locator('a[href$="#page=9"]')).to_have_count(1)
    expect(side.locator('a[href*="2026-07"]')).to_have_attribute(
        "href", re.compile(r"2026-07/.+#page=5$")
    )
    side.locator("[data-mode=original]").click()
    expect(side.locator(".ecb-excerpt")).not_to_contain_text("[Utgår]")
    side.locator("[data-mode=diff]").click()
    expect(side.locator("del").first).to_be_visible()
    saved = word(removed.locator(".ecb-compare > button"))
    assert "2026/05" in saved and "Utgått" in saved and "2026-07" in saved
    assert "Vid ECB:s utgivning" in saved and "[Utgår]" in saved
    changed = q(".ecb-row[data-point=ecb-credit-155][data-target=gdod-23-0-d]")
    changed.locator("button[aria-expanded]").click()
    changed.locator("[data-mode=diff]").click()
    expect(changed.locator("ins").first).to_be_visible()
    expect(changed.locator("del").first).to_be_visible()
    changes.click()
    card = q(".ecb-row[data-point=ecb-credit-180]").first
    card.locator("button[aria-expanded]").click()
    expect(card.locator(".ecb-side").first).to_contain_text("Fotnot 124")
    expect(card.locator(".ecb-side").first).to_contain_text("MoC to zero")
    expect(card.locator('.ecb-side a[href$="#page=103"]')).to_have_count(1)
    q(".ecb-background summary").click()
    expect(q(".ecb-background table")).to_be_visible()
    choose.check()
    expect(q(".ecb-background")).not_to_be_visible()
    expect(rows).to_have_count(108)
    expect(q("#ecb-map .ecb-reading").first).not_to_be_visible()
    expect(q(".ecb-row[data-point=ecb-credit-154]")).to_have_count(0)
    expect(q(".ecb-row[data-point=ecb-credit-155]")).to_have_count(1)
    filtered = word(q(".ecb-options button"))
    assert marker not in filtered and "fotnot 122" in filtered
    close.click()
    find("ECB kreditrisk 154", "ecb-credit-154")
    q("#ecb-credit-154 .ecb-open").click()
    expect(choose).to_be_checked()
    expect(rows).to_have_count(0)
    expect(q(".ecb-options button")).to_be_disabled()
    choose.uncheck()
    expect(rows).to_have_count(2)
    first = rows.first
    expect(first.locator(".ecb-warning summary")).to_contain_text(marker)
    first.locator("button[aria-expanded]").click()
    expect(first.locator(".ecb-warning p").first).to_contain_text("AI")
    expect(first.locator(".ecb-side").first).to_contain_text("91st")
    expect(first.locator(".ecb-side").last).to_contain_text("kreditförpliktelser")
    saved = word(first.locator(".ecb-compare > button"))
    assert marker in saved and "AI har föreslagit" in saved and "Led b" in saved
    assert "91st" in saved and "kreditförpliktelser" in saved
    first.locator(".ecb-actions button").first.click()
    # Offlinefilen sparar både läsvy och mål i samma URL-fragment.
    page.wait_for_function("__rl.parseView(location.href)?.a==='crr-178-1-b'")
    expect(q("#crr-178-1-b")).to_be_in_viewport()
    expect(q("#crr-178-1-b .ecb-open")).to_be_visible()
    q("#crr-178-1-b .ecb-open").click()
    link = q(".ecb-row[data-target=crr-178-1-b][data-point=ecb-credit-154]")
    expect(link.locator(".ecb-warning summary")).to_contain_text(marker)
    expect(q(".ecb-row[data-point=ecb-credit-146]")).to_have_count(0)
    q("[data-level=crr-178-1]").click()
    expect(q(".ecb-row[data-point=ecb-credit-146]")).to_have_count(1)
    expect(link).to_have_count(1)
    expect(q(".ecb-row[data-target=crr-178-2-d]")).to_have_count(0)
    q("[data-level=crr-178]").click()
    expect(q(".ecb-row[data-target=crr-178-2-d]").first).to_be_visible()
    close.click()
    q("#crr-178 > .at .ecb-open").click()
    expect(q(".ecb-row[data-point=ecb-credit-146]")).to_have_attribute(
        "data-kind", "text"
    )
    choose.check()
    expect(link).to_have_count(0)
    choose.uncheck()
    link.locator("button").first.click()
    page.wait_for_function("__rl.parseView(location.href)?.a==='ecb-credit-154'")
    expect(q("#ecb-credit-154")).to_be_in_viewport()
    find("ECB kreditrisk 177", "ecb-credit-177")
    q("#ecb-credit-177 .ecb-open").click()
    expect(rows).to_have_count(2)
    expect(first).to_contain_text("fotnot 122")
    expect(first.locator(".ecb-warning")).to_have_count(0)
    first.locator("button[aria-expanded]").click()
    expect(first.locator(".ecb-side").first).to_contain_text("Fotnot 122")
    expect(first.locator(".ecb-side").first).to_contain_text("supervisory approval")
    close.click()
    q("#q").fill("ECB punkt 154")
    expect(q("#sugg .s")).to_have_count(3)
    find("ECB 154 kreditrisk", "ecb-credit-154")
    find("ECB kreditrisk 167", "ecb-credit-167")
    q("#ecb-credit-167 .ecb-open").click()
    led = q(".ecb-row[data-target=ecb-credit-262-b]")
    led.locator("button[aria-expanded]").click()
    right = led.locator(".ecb-side").last
    expect(right).to_contain_text("open new facilities")
    expect(right).to_contain_text("through the diminished financial obligation")
    expect(right).not_to_contain_text("Realised LGD for individual")
    led.locator("button").first.click()
    expect(q("#ecb-credit-262-b")).to_be_in_viewport()
    assert "double-counting" in page.evaluate("__rl.citation('ecb-credit-262-b').text")
    find("ECB kreditrisk 229", "ecb-credit-229")
    q("#ecb-credit-229 .ecb-open").click()
    expect(rows).to_have_count(3)
    expect(q(".ecb-row[data-point=ecb-credit-229]")).to_have_count(2)
    expect(q(".ecb-inbound")).to_be_visible()
    expect(q(".ecb-row[data-point=ecb-credit-193]")).to_have_attribute(
        "data-target", "ecb-credit-229"
    )
    for n in (1, 2):
        expect(q(f".ecb-row[data-target=crr-180-{n}]")).to_have_count(1)
    close.click()
    find("ECB kreditrisk 230", "ecb-credit-230")
    q("#ecb-credit-230 .ecb-open").click()
    for n in range(73, 82):
        expect(q(f".ecb-row[data-target=gpd-{n}]")).to_have_count(1)
    expect(q(".ecb-row[data-target=gdod-104]")).to_contain_text("fotnot 148")
    q(".ecb-row[data-target=gpd-73] button[aria-expanded]").click()
    expect(q('.ecb-side a[href$="#page=22"]')).to_have_count(1)
    close.click()
    page.evaluate("location.hash='ecb-find-default'")
    expect(rows).to_have_count(120)
    close.click()
    for term, title in (
        ("PD calibration", "16.2.3"),
        ("LGD downturn", "17.3.6"),
        ("försiktighetsmarginal", "325–327"),
        ("artikel 178", "Art. 178"),
        ("egna bedömningar", "133 samband"),
    ):
        q("#q").fill("ECB " + term)
        q("#q").press("Enter")
        expect(q("#action[open] #actionBody")).to_contain_text(title)
        close.click()
    print("ECB 932 punkter, pilot, versioner, filter, omvänd läsning och Word OK")


def check_credit(page, offline):
    """Pröva hela kreditriskregistret och de olika vägarna till originalen."""
    q = page.locator
    close = q("#actionClose")
    page.evaluate("location.hash='ecb-find-credit'")
    entries = q(".ecb-entry")
    expect(entries).to_have_count(319)
    assert entries.evaluate_all("a=>a.map(e=>e.dataset.point)") == [
        f"ecb-credit-{i}" for i in range(1, 336)
        if i not in (182, 326, 329) and not 312 <= i <= 324
    ]
    field = q(".ecb-fields input")
    group = q(".ecb-fields select").first
    kind = q(".ecb-fields select").last
    group.select_option("181")
    expect(entries).to_have_count(20)
    group.select_option("252")
    expect(entries).to_have_count(27)
    group.select_option("325")
    expect(entries).to_have_count(2)
    group.select_option("")
    kind.select_option("own")
    expect(q(".ecb-entry[data-point=ecb-credit-154]")).to_have_count(1)
    expect(q(".ecb-entry[data-point=ecb-credit-146]")).to_have_count(0)
    kind.select_option("note")
    expect(q(".ecb-entry[data-point=ecb-credit-243]")).to_have_count(1)
    kind.select_option("check")
    field.fill("220")
    expect(entries).to_have_count(1)
    entries.locator("button").last.click()
    expect(q("#ecb-map .ecb-sweden")).to_contain_text("efterlevnadstabell")
    expect(q("#ecb-map .ecb-background table")).to_have_count(1)
    expect(q(".ecb-row[data-target=crr-202]")).to_contain_text("utgått")
    q(".ecb-filters button").last.click()
    expect(field).to_have_value("220")
    expect(kind).to_have_value("check")
    q(".ecb-fields button").click()
    expect(entries).to_have_count(319)
    field.fill("182")
    expect(entries).to_have_count(0)
    close.click()
    if not offline:
        # Läs varje kort i båda riktningarnas gemensamma register. Öppna
        # jämförelser innan innehållet mäts, de byggs först på begäran.
        total = [0, 0, 0]
        for lo, hi in [(1, 68), (69, 145), (146, 180), (181, 251), (252, 335)]:
            data = page.evaluate(r"""([lo,hi])=>{
              const counts=[0,0,0], errors=[];
              const get=id=>document.getElementById(id);
              const reverse=new Set([...document.querySelectorAll('[data-ecb-map]')]
                .map(b=>b.dataset.ecbMap));
              for(let i=lo;i<=hi;i++){
                if([182,326,329].includes(i)||i>=312&&i<=324)continue;
                const src='ecb-credit-'+i, seen=new Set();
                get(src).querySelector('.ecb-open').click();
                const map=get('ecb-map');
                for(const card of map.querySelectorAll('.ecb-row')){
                  const {point,target,kind}=card.dataset;
                  if(point!==src)continue;
                  const own=kind==='own';
                  const label=point+' → '+target;
                  if(seen.has(target)||kind==='article')errors.push(label);
                  seen.add(target);
                  counts[own?2:kind==='note'?1:0]++;
                  if(own!==!!card.querySelector('.ecb-warning'))errors.push(label);
                  if(own&&card.querySelectorAll('.ecb-warning p').length<2)
                    errors.push(label);
                  if(get(target)&&!reverse.has(target))errors.push(label);
                  card.querySelector('button[aria-expanded]').click();
                  const [l,r]=card.querySelectorAll('.ecb-side');
                  const text=r.querySelector('.ecb-excerpt').textContent.trim();
                  if(!text||text.includes('saknas i vald')||
                     !r.querySelector('a[href^="https:"]'))errors.push(label);
                  const f=card.querySelector('.ecb-basis')?.textContent
                    .match(/fotnot(?:erna)? ([\d, ]+)/)?.[1];
                  for(const n of f?.split(/,\s*/)||[]){
                    if(!l.textContent.includes('Fotnot '+n+' '))errors.push(label);
                  }
                  if(/^d529-bI-II-[12]$/.test(target)&&text.length<1000)
                    errors.push(label);
                  if(/^ecb-.*-sec-/.test(target)&&!get(target))errors.push(label);
                }
                if(!seen.size||!map.querySelector('.ecb-reading'))errors.push(i);
              }
              return {counts,errors};
            }""", [lo, hi])
            assert not data["errors"], data["errors"][:8]
            total = [a + b for a, b in zip(total, data["counts"])]
        assert total == [769, 142, 82], total
        close.click()
    for n, target, fragment in [
        (1, "gpd-top", "Fotnot 1 EBA Guidelines on PD"),
        (2, "change34", "Egen bedömning"),
        (120, "crr-144-1-d", "Fotnot 100 See Articles"),
        (120, "ecb-credit-120-e", "the audit trail for critical IT systems"),
        (220, "crr-202", "Artikel 202 har utgått"),
        (243, "gpd-8", "Fotnot 160"),
        (265, "crr-500-1-b", "2024-12-31"),
        (267, "qa4824", "2019_4824"),
        (333, "crr-174-0-e", "Fotnot 190"),
    ]:
        page.evaluate("n=>location.hash='ecb-credit-'+n", n)
        q(f"#ecb-credit-{n} .ecb-open").first.click()
        row = q(f'.ecb-row[data-point=ecb-credit-{n}][data-target="{target}"]')
        row.locator("button[aria-expanded]").click()
        expect(row).to_contain_text(fragment)
        if target == "ecb-credit-120-e":
            expect(row.locator(".ecb-side").last).not_to_contain_text(
                "To allow an independent"
            )
        if n == 267:
            info = q("#ecb-map .ecb-sweden")
            expect(info).to_contain_text("EBA/GL/2019/03")
            expect(info.locator('a[href*="933347/"][href$="#page=4"]')).to_have_count(1)
        close.click()
    page.evaluate("location.hash='ecb-credit-220'")
    q("#ecb-credit-220 .ecb-open").click()
    q(".ecb-row[data-target=crr-202] button").first.click()
    page.wait_for_function(
        "__rl.parseView(location.href)?.d==='2024-12-31'"
    )
    expect(q("#crr-202")).to_be_in_viewport()
    q("#crr-202 .ecb-open").first.click()
    expect(q(".ecb-row[data-point=ecb-credit-220]")).to_have_count(1)
    close.click()
    print("Kreditrisk, ämnesval, fotnoter och historisk artikel 202 OK")



def check_principles(page, offline):
    q = page.locator
    page.evaluate("location.hash='ecb-find-principles'")
    expect(q(".ecb-entry")).to_have_count(101)
    q(".ecb-fields input").fill("36")
    q(".ecb-entry button").last.click()
    foot = q('.ecb-row[data-point=ecb-principles-36][data-target=dcrd-76-3]')
    foot.locator("button[aria-expanded]").click()
    expect(foot.locator(".ecb-side").first).to_contain_text("risk committee results")
    q(".ecb-filters button").last.click()
    expect(q(".ecb-fields input")).to_have_value("36")
    q("#ecb-topic").get_by_text("Fotnot 46 till avsnitt 9.7.1").click()
    expect(q('.ecb-row[data-point="ecb-principles-sec-9.7.1"]')).to_have_count(17)
    q("#actionClose").click()
    page.evaluate("location.hash='ecb-find-matrix-178'")
    expect(q(".ecb-matrix .ecb-count")).to_contain_text("64 samband")
    expect(q(".ecb-local")).to_contain_text("FFFS 2014:12")
    q(".ecb-matrix input[type=checkbox]").check()
    expect(q(".ecb-local, .ecb-matrix [data-kind=own]")).to_have_count(0)
    q(".ecb-matrix input[type=checkbox]").uncheck()
    q(".ecb-matrix tbody button[aria-expanded]").first.click()
    expect(q(".ecb-expanded .ecb-side")).to_have_count(2)
    q(".ecb-matrix select").nth(1).select_option("gl")
    expect(q(".ecb-matrix tbody")).to_contain_text("EBA/GL/2016/07")
    q(".ecb-matrix tbody button").first.click()
    q(".ecb-filters button").last.click()
    expect(q(".ecb-matrix select").nth(1)).to_have_value("gl")
    q("#actionClose").click()
    page.evaluate("location.hash='ecb-find-own'")
    expect(q("#ecb-map .ecb-check")).to_have_count(133)
    q("#actionClose").click()
    if not offline:
        report = page.evaluate(r"""()=>{
          const get=id=>document.getElementById(id);
          const ids=[...Array.from({length:101},(_,i)=>'ecb-principles-'+(i+1)),
            'ecb-principles-sec-9.7.1'];
          const counts=[0,0,0], errors=[];
          const reversed=new Set([...document.querySelectorAll('[data-ecb-map]')]
            .map(b=>b.dataset.ecbMap));
          for(const id of ids){
            get(id).querySelector('button.ecb-open').click();
            const rows=get('ecb-map').querySelectorAll('.ecb-row[data-point="'+id+'"]');
            if(!rows.length)errors.push(id);
            for(const row of rows){
              const {kind,target}=row.dataset, own=kind==='own';
              counts[own?2:kind==='note'?1:0]++;
              if(own!==!!row.querySelector('.ecb-check')||
                 own!==!!row.querySelector('.ecb-warning'))errors.push([id,target,'AI']);
              if(get(target)&&!reversed.has(target))errors.push([id,target,'reverse']);
              row.querySelector('button[aria-expanded]').click();
              const [l,r]=row.querySelectorAll('.ecb-side');
              if(!r.querySelector('.ecb-excerpt').textContent.trim()||
                 !r.querySelector('a[href^="https:"]'))errors.push([id,target,'text']);
              const numbers=row.querySelector('.ecb-basis')?.textContent
                .match(/fotnot(?:erna)? ([\d, ]+)/)?.[1];
              for(const n of numbers?.split(/,\s*/)||[]){
                 if(!l.textContent.includes('Fotnot '+n+' '))errors.push([id,target,n]);
              }
              if(id==='ecb-principles-37'&&
                 l.textContent.includes('risk committee results'))
                errors.push([id,'note 37']);
            }
          }
          return {counts,errors};
        }""")
        assert not report["errors"], report["errors"][:8]
        assert report["counts"] == [117, 105, 51], report
        q("#actionClose").click()
        ledger = page.evaluate("window.__rl.ecbLedger()")
        register = json.loads(
            (ROOT / "data/ecb-kontroll-2026-12-20.json").read_text("utf8")
        )
        assert register["points"] == {
            k: [r[0] for r in rows] for k, _, rows in ledger["points"]
        }
        # Listan i fotnot 22 delas upp i egna stycken i PDF-filen.
        texts = {k: text for k, text, _ in ledger["points"]}
        assert "migration across grades" not in texts["ecb-credit-37"]
        assert "systems, including those implemented" in texts["ecb-credit-37"]
        assert any(
            "Fotnot 22" in text and "organisational structure.”" in text
            for text in texts.values()
        )
    print("Principer, rättskällor, granskning och matris OK")


def check(page, folder, offline=False):
    q = page.locator
    page.wait_for_function('!!window.__rl && !document.querySelector("#loading")')
    expect(q("#ecb-top")).to_be_visible()
    if not offline:
        expect(q("#bankratt")).to_be_visible()
    report = page.evaluate("""async () => {
      const r=window.__rl;
      await r.ensureEN();
      const units=r.units().filter(u=>u.el.matches('.irk-unit'));
      const counts={}, missing=[];
      for(const u of units){
        counts[u.doc]=(counts[u.doc]||0)+1;
        if(!document.querySelector('#toc-'+u.doc+' a[href="#'+u.id+'"]'))
          missing.push(u.id);
        if(u.doc!=='ecb'&&!r.enUnitHtml(u.id))missing.push('en_'+u.id);
        if(u.doc==='ecb'){
          const page=u.id.slice(5);
          const link=u.el.querySelector('.ecb-page a');
          if(link.hash!=='#page='+page || !u.raw.trim())missing.push(u.id);
        }
      }
      const links=[...document.querySelectorAll('.irk-supplement a[href^="#"]')];
      for(const a of links)if(!document.getElementById(a.hash.slice(1)))
        missing.push(a.hash);
      const c=r.citation('ecb-p37');
      return {counts,missing,issues:r.languageCheck(units).issues,
        pages:c.source.endsWith('#page=37') && c.lang==='en',
        en:r.citation('gcrm-2',undefined,'en').text.includes('Guidelines'),
        found:units.some(u=>u.doc==='ecb'&&u.low.includes('counterparty credit risk')),
        links:links.filter(a=>a.classList.contains('x')).length};
    }""")
    assert report["counts"] == {k: v["units"] for k, v in META["documents"].items()}
    assert report["counts"]["ecb"] == 374 and report["counts"]["gcrm"] == 47
    assert not report["missing"] and not report["issues"], report
    assert report["pages"] and report["found"] and report["en"], report
    assert report["links"] == 989
    assert q("#doc-ecb table").count() == 48
    with page.expect_download() as download:
        q(".ecb-download").click()
    dest = folder / "test.pdf"
    download.value.save_as(dest)
    original = META["documents"]["ecb"]["sources"][0]["sha256"]
    assert sha256(dest.read_bytes()).hexdigest() == original
    for term, unit in [
        ("ECB sida 37", "ecb-p37"),
        ("ECB sida 374", "ecb-p374"),
        ("EBA/GL/2020/05 punkt 47", "gcrm-47"),
        ("183/2014 4", "d183-4"),
        ("2016/100 13", "i100-13"),
        ("2021/598 bilaga IV", "d598-bil4"),
    ]:
        q("#q").fill(term)
        q("#q").press("Enter")
        expect(q("#" + unit)).to_be_visible()
        page.wait_for_function("id=>location.hash==='#'+id", arg=unit)
    for k in ("d171", "gdt", "d930"):
        page.evaluate("k=>location.hash=k+'-top'", k)
        expect(q("#doc-" + k)).to_be_visible()
        if not offline:
            expect(q("#bankratt")).to_be_visible()
    page.evaluate("__rl.researchLinks('crr-143')")
    expect(q("#chains")).to_contain_text("Gemensamma beslut")
    q("#actionClose").click()
    check_mapping(page)
    check_principles(page, offline)
    check_credit(page, offline)
    print("Offline" if offline else "Webb", report)


def run(browser, url, folder):
    errors = []
    page = browser.new_page(viewport={"width": 1440, "height": 944})
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(url + "?portal=bankratt#ecb-top")
    check(page, folder)
    if not url.startswith("https:"):
        page.goto(url + "#start")
        page.wait_for_function("!!window.__rl")
        if not page.locator("#boffline").is_visible():
            page.locator("#bmore").click()
        with page.expect_download(timeout=60000) as ev:
            page.locator("#boffline").click()
        target = folder / "irk.html"
        ev.value.save_as(target)
        page.context.set_offline(True)
        page.goto(target.as_uri() + "#ecb-top")
        check(page, folder, offline=True)
    assert not errors, errors[:2]


if __name__ == "__main__":
    with (
        ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT)) as srv,
        TemporaryDirectory() as tmp,
        sync_playwright() as pw,
    ):
        Thread(target=srv.serve_forever, daemon=True).start()
        path = sys.argv[1] if len(sys.argv) > 1 else f"http://127.0.0.1:{srv.server_port}/"
        try:
            with pw.chromium.launch(channel="chrome") as browser:
                run(browser, path, Path(tmp))
        finally:
            srv.shutdown()
