/* Kör i ett separat lokalt testursprung utan personligt arbetsmaterial. */
'use strict';
const frame=document.querySelector('iframe'),log=document.querySelector('pre');
const write=x=>{log.textContent+='\n'+x;document.title=x.slice(0,90)};
const pause=t=>new Promise(r=>setTimeout(r,t));
const assert=(ok,t)=>{if(!ok)throw Error(t)};
async function until(fn,desc,ms=45000){
 const t=Date.now();while(!fn()){if(Date.now()-t>ms)throw Error(desc);await pause(100)}
}
const params=new URLSearchParams(location.search);
async function run(url,mode){
 const errors=[];
 frame.src=url;
 const expected=new URL(url,location.href);
 await until(()=>frame.contentDocument?.URL===expected.href&&frame.contentDocument.readyState==='complete'&&frame.contentDocument.querySelector('#bar'),mode+' saknar sidhuvud');
 const w=frame.contentWindow,d=w.document,$=s=>d.querySelector(s),all=s=>Array.from(d.querySelectorAll(s));
 w.addEventListener('error',e=>errors.push(e.message));w.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
 await until(()=>!$('#loading')||errors.length||/kunde inte/i.test($('#loading')?.textContent||''),'Laddning '+mode);
 assert(!$('#loading'),errors.join(',')+$('#loading')?.textContent);
 const rl=w.__rl;await rl.ensureEN();
 await until(()=>w.scrollY<2&&d.body.classList.contains('home'),'Start överst '+mode,4000);
 const meta=$('#doc-home footer .home-meta');
 assert(meta&&!meta.open&&!$('.hero .home-meta')&&$('.hero #homesearch #qf'),'Versionsinfo i sidfoten');
 meta.querySelector('summary').click();
 assert(meta.open&&meta.querySelector('.today').offsetHeight,'Visa versionsuppgifter');
 meta.querySelector('summary').click();
 $('#bdate').click();assert($('#asAt')&&$('#action').open,'Datum på startsidan');$('#actionClose').click();
 write(mode+' • '+$('script[src*="boot"]')?.getAttribute('src')+' • '+location.port);
 const temp=d.createElement('template');
 const english=(id,v)=>{temp.innerHTML=rl.enUnitHtml(id,v);return temp.content.firstElementChild};
 const foot=(id,v)=>rl.footnoteFor(english(id,v).querySelector('a.fnr'),v);
 const formula='L = (E − P) / E';
 assert($('#gdod-44 .formula')?.textContent===formula&&english('gdod-44').querySelector('.formula')?.textContent===formula,'Punkt 44, bråkstreck SV/EN');
 assert(english('gdod-3').textContent.includes('20.03.2017')&&english('gdod-3').textContent.includes('EBA/GL/2016/07'),'Rapporteringsuppgifter EN');
 assert(all('#hval-10 table.validation').length===3&&$('#hval-10-1')?.closest('table')&&$('#hval-10').textContent.includes('Recognition of multiple CRM'),'Handbokens tre tabeller');
 assert($('#hval-ib5 figcaption')?.textContent.includes('Figure 2')&&!$('#hval-fn-110').closest('p').textContent.includes('Figure'),'Bildtext till figur 2');
 for(const [id,n] of [['hval-9',1],['hval-ib5',2],['hval-ib11',3]])
   assert(rl.citation(id).text.includes('[Figur '+n+' ·'),'Källans figurnummer i textcitat '+id);
 assert(rl.citation('gdod-51').text.includes('NPV₀')&&rl.citation('gdod-44',undefined,'en').text.includes(formula),'Index och formel i citat');
 assert(foot('crr-129','20240109').node.textContent.startsWith('(22) Directive')&&foot('crr-129','20260626').node.textContent.startsWith('(32) Directive'),'Fotnot i vald CRR-lydelse');
 assert(foot('crr-520','20270101').node.textContent.includes('OJ L 176')&&foot('gdt-1').node.textContent.startsWith('(10) Regulation'),'Stjärnnot och avvikande engelsk numrering');
 assert(foot('d439-26').node.textContent.includes('Commission Delegated Regulation')&&rl.footnoteFor($('#d439-26 a.fnr')).node.textContent.includes('Kommissionens'),'Fotnoter i båda språken');
 const pin=$('#hval-ib5 a[href="#hval-fn-110"]');pin.click();
 assert($('#pinlist .card .pb2')?.textContent.includes('Article 175(4)(b) of the CRR'),'Fäst fotnot 110');
 $('#pinlist .card button[title="Ta bort"]').click();
 write(mode+' • Formler, tabeller och fotnoter OK');
 // Referensvärden för jämförelsen mot originalen den 12 december 2026.
 const printDigests={
   "20240109": "177d80b33f4996ccb40c385f46fe045ef52318ea9de931583e69aff61ccb163c",
   "20240709": "4766171191173f2b2d120bbabd5b9567a544c8bae944021cf4bdb28f606d0a5e",
   "20250101": "413a4468f9a16077fd6fbfe6650a891cc2b041a9c8291fe4f6e70526a3db7384",
   "20250629": "413a4468f9a16077fd6fbfe6650a891cc2b041a9c8291fe4f6e70526a3db7384",
   "20260101": "413a4468f9a16077fd6fbfe6650a891cc2b041a9c8291fe4f6e70526a3db7384",
   "20260626": "49338f35c5258d91a143badfe0f8717b62f258c9af89f2e95599a6856438c9b7",
   "20270101": "52e86aef4664c71054dca8f0a015184228efeba222f548384db05ccadb272cb5",
   "old": "d79c9bfbc6253d74d0dbf3e587766abf582fb2d1a0a3ed4cca8a9d799573c011"
};
 const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const hashes=new Map();
 async function imageHash(img){
   if(!hashes.has(img.src)){
     const image=new Image();image.src=img.src;await image.decode();
     assert(image.naturalWidth>0,'Tom bild');
     const bytes=Uint8Array.from(atob(img.src.split(',')[1]),c=>c.charCodeAt(0));
     hashes.set(img.src,(await sha(bytes)).slice(0,16))
   }
   return hashes.get(img.src)
 }
 async function checkPrint(v){
   const items=[];
   for(const {id,el,doc} of rl.units().filter(u=>v==='old'?u.doc==='gdod':u.doc==='crr'||v==='20260626')){
     for(const [lang,body] of [['sv',el],['en',english(id)]]){
       if(!body)continue;
       const parts=s=>[...body.querySelectorAll(s)].filter(n=>!n.closest('.enside,.amold,.chips'));
       const imgs=await Promise.all(parts('img').map(imageHash));
       const scripts=parts('sup,sub').filter(n=>!n.closest('.fnr,.mod,.note,.amd,.cp,.chips,button'));
       if((imgs.length||scripts.length)&&!id.startsWith('x')){
         const c=rl.citation(id,undefined,lang);
         assert(c,v+' saknat citat '+id+' '+lang);
         const photos=c.runs.filter(r=>r.src),indices=c.runs.filter(r=>r.script);
         const sources=parts('img');
         assert(photos.length===sources.length&&photos.every((r,i)=>r.src===sources[i].src&&r.width>0&&r.height>0),
           v+' bild i citat '+id+' '+lang+' '+photos.length+'/'+sources.length);
         assert(indices.length===scripts.length&&indices.every((r,i)=>r.value===scripts[i].textContent.trim()&&r.script===scripts[i].localName),
           v+' upphöjt/nedsänkt i citat '+id+' '+lang+' '+indices.length+'/'+scripts.length)
       }
       const notes=parts('a.fnr').map(a=>{
         const f=rl.footnoteFor(a),num=a.textContent.replace(/[()\s]/g,'');
         assert(f?.lang===(doc==='hval'?'en':lang)&&f.node.textContent.replace(/\s/g,'').startsWith('('+num+')'),v+' '+id+' '+lang+' fotnot '+num);
         return [a.getAttribute('href'),a.textContent,f.lang,f.node.textContent]
       });
       const tables=parts('table.t1').map(t=>[...t.rows].map(tr=>[...tr.cells].map(c=>[c.rowSpan,c.colSpan,c.textContent.replace(/\s/g,'')])));
       if(imgs.length||notes.length||tables.length)items.push([id,lang,imgs,notes,tables])
     }
   }
   const digest=await sha(new TextEncoder().encode(JSON.stringify(items)));
   assert(digest===printDigests[v],v+' avvikelse i bild, fotnot eller tabell '+digest)
 }
 function checkMaps(v){
   const links=all('#doc-tema a.tm-ref'),missing=[];
   assert(links.length>=229&&all('#doc-tema .topic').length===8,'Rättsfrågornas omfattning');
   for(const a of links){
     const key=a.hash.slice(1),f=rl.themeRef(a);
     assert(f?.node.textContent.trim(),v+' saknar förhandsvisning '+key);
     if(!f.jumpId){
       missing.push(key);
       assert(f.node.textContent.includes('vald lydelse'),v+' förklaring saknas '+key);
     }else{
       assert(f.jumpId===key&&d.getElementById(key),v+' fel hoppmål '+key);
       if(a.dataset.to)assert(f.ids?.includes(a.dataset.to),v+' ofullständigt intervall '+key);
     }
   }
   // Även kriterier som bara visas efter användarens val ska ha eget mål.
   const options=all('#tema-klassificering select:is([name=extension],[name=material],[name=notify]) option').filter(o=>/^I/.test(o.value));
   assert(options.length===34,'Antal kriterier i guiden '+options.length);
   for(const option of options){
     const key=option.value,id=rl.annexTargets.get(key);
     const a=d.createElement('a');a.dataset.annex=key;a.href='#'+id;
     const f=rl.themeRef(a);
     assert(id&&d.getElementById(id)&&f?.jumpId===id&&f.node.textContent.trim()&&rl.citation(id,v)?.text,v+' bilaga I '+key);
   }
   for(const a of all('#doc-tema a[href^="#"]:not(.tm-ref)')){
     const id=a.hash.slice(1);
     assert(d.getElementById(id)||w.irkBook.sections().some(s=>s.route===id),'Okänd intern länk '+id);
   }
   const expected=v.startsWith('2024')?['crr-494d','crr-494d','crr-494d-0-d','crr-494d-0-e']:[];
   if(v==='20240109')expected.push('crr-150-1a');
   assert(missing.sort().join()===expected.sort().join(),v+' avvikelser '+missing);
   assert($('#tema-omfattning .mapEdition').hidden===(v==='20260626'),'Datumvarning '+v);
   for(const [k,id] of Object.entries({forsening:'d529-3-6',brister:'crr-146',anmalan:'d439-2-4',fallissemang:'d529-bI-II-1-3',representativitet:'gpd-27',kapital:'dcrd-104a-1-d',valideringsfunktion:'d439-11-4',omfattning:'crr-494d-0-e'})){
     assert($('#tema-'+k+' a[href="#'+id+'"]'),'Saknat rättsstöd '+k);
   }
 }
 const choose=(s,v)=>{const a=$(s);a.value=v;a.dispatchEvent(new w.Event('change',{bubbles:true}))};
 const enter=(s,q)=>{const a=$(s);a.value=q;a.dispatchEvent(new w.Event('input',{bubbles:true}));a.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))};
 const check=(id,t)=>assert(rl.suggestions(t).items.some(x=>x.id===id),t);
 const boxes=all('#doc-hval .art [id]').filter(e=>/^hval-[icf]b\d+-0-(?:[a-z]|\d+)$/.test(e.id));
 assert(boxes.length===51,'Antal underpunkter i handbokens rutor');
 for(const e of boxes){
   const ref=rl.formalRef(e.id).split(' i EBA:')[0];
   const matches=rl.suggestions('EBA/REP/2023/29 '+ref).items;
   assert(matches.length===1&&matches[0].exact&&matches[0].id===e.id,ref);
   assert(rl.citation(e.id,'20260626')?.ref.startsWith(ref+' i '),ref+' i citat')
 }
 check('hval-fb6-0-b','handbok Focus box 6 b');
 for(const input of ['CRR 1789','CRR skäl 1a','EBA/REP/2023/29 Focus box 99']){
   assert(!rl.suggestions(input).items.length,'Falskt uppslag '+input)
 }
 assert(!$('#dcrd-top').textContent.includes('gäller i dag'),'Daterad CRD');
 write(mode+' • 51 delar i handbokens rutor, källuppgift och negativa fall OK');
 check('crr-178-1-b','CRR 178.1 b');check('d439-s5','439 skäl 5');check('gpd-21','GL PD punkt 21');
 check('d529-bI-II-2-5-b','529/2014 bilaga I del II avsnitt 2 punkt 5 b');
 assert(rl.suggestions('529/2014 bilaga I punkt 5 b').items.length===2,'Tvetydig bilagepunkt');
 assert(rl.formalRef('d529-bI-II-2-5-b').includes('avsnitt 2'),'Hänvisning');
 assert(rl.fragment('d529-bI-II-2-5-b','en').node.textContent.toLowerCase().includes('data'),'EN bilaga');
 for(const a of all('a.tm-ref')){const f=rl.fragFor(a);assert(f&&f.node.textContent.trim(),'Karta '+a.hash)}
 for(const a of all('#doc-gpd a.x,#doc-gdod a.x,#doc-gdt a.x'))assert(!(/^artik(?:el|larna)/i.test(a.textContent)&&/^#g(pd|dod|dt)-/.test(a.hash)),a.outerHTML);
 assert($('#gpd-21 a[data-draft]').hash==='#d439-37-2','RTS 40.2');
 assert(rl.fragFor($('#gpd-21 a[data-draft]')).node.textContent.includes('Äldre hänvisning'),'Förklaring');
 const ids=rl.fragFor($('#d439-26-1 a[data-to]')).ids;
 assert(ids.join()==='crr-178-1,crr-178-2,crr-178-3,crr-178-4,crr-178-5','Intervall 178 '+ids);
 assert(rl.fragFor($('#doc-tema a[href="#d529-3-5"][data-to="d529-3-7"]')).ids.includes('d529-3-7'),'3.5–7');
 check('crr-s136','CRR skäl 136');check('dcrd-s107','CRD skäl 107');
 check('d171-3','2018/171 artikel 3');
 assert(rl.citation('i100-ingress')?.source.endsWith('32016R0100'),'2016/100 ingress i EUT');
 assert(rl.citation('i100-13')?.source.endsWith('02016R0100-20251211'),'2016/100 konsoliderad artikel');
 assert(rl.citation('ecb-p374')?.source.endsWith('#page=374'),'ECB sista sidan');
 assert(all('#doc-d171 .art').length===7&&all('#doc-d171 .rct').length===13,'2018/171');
 assert(rl.citation('d171-3',undefined,'en')?.text.length>30,'2018/171 EN');
 assert(rl.citation('crr-s136',undefined,'en')?.edition.includes('32013R0575'),'Grundakt EN');
 const pd=(id,lang='en')=>rl.citation('gpd-'+id,'20260626',lang);
 for(const [letter,topic] of [['a','PD'],['b','LGD']]){
   const id='33-0-'+letter,quote=pd(id);
   assert(quote?.text.startsWith('('+letter+')')&&quote.text.includes(topic+' estimation')&&quote.source.endsWith('_EN.pdf'),'EBA 33 '+letter);
   assert(rl.fragment('gpd-'+id,'en').node.textContent.includes(topic+' estimation'),'Förhandsvisning 33 '+letter)
 }
 assert(pd('3').text.includes('25.06.2018')&&pd('3','sv').text.includes('25.06.2018')&&pd('3').text.includes('EBA/GL/2017/16'),'EBA 3');
 assert(pd('8').text.includes('ELBE')&&pd('193-0-b-iii').text.endsWith('points (i) and (ii).')&&!pd('193-0-b-iii-i'),'ELBE och hänvisning i 193');
 assert(pd('28').text.includes('575/2031')&&rl.fragment('gpd-28','en').node.textContent.includes('575/2013'),'Källskillnad 28');
 assert(!pd('193').text.includes('54(1)(a)')&&pd('193','sv').text.includes('54.1 a')&&pd('196-0-b').text.includes('paragraph 59;'),'Källskillnad 193 och 196');
 for(const [n,lang,tail] of [['85','sv','Instituten bör se till'],['86','en','Institutions should justify']]){
   assert(pd(n,lang).text.includes(tail)&&!pd(n+'-0-b',lang).text.includes(tail),'Avgränsa citat '+n+' b')
 }
 const oldId='crr-147-3-a';
 assert(rl.hasEN(oldId,'20240109')&&!rl.hasEN(oldId,'20260626')&&rl.enFrag({id:oldId,contextVersion:'20240109'}).node.textContent.length>10,'Andra rutans lydelse');
 assert(rl.fragment('x32004L0039-4-2','en').node.textContent.includes('överordnad nivå'),'Olik numrering i utdrag');
 const faulty=$('#gpd-33').cloneNode(true);
 faulty.querySelector('.pl').textContent='c)';
 assert(rl.languageCheck([{el:faulty,id:faulty.id,doc:'gpd'}]).issues.length===1,'Upptäck fel bokstav fast id stämmer');


 const bId='crr-178-1-b';
 const missing=rl.citation('dcrd-101','20240109','sv','2024-02-01');
 assert(missing.full.includes('Rätt lydelse saknas')&&missing.full.includes('referensmaterial')&&
   missing.edition.includes('1.2.2024')&&missing.edition.includes('11.7.2026'),'CRD, datum och referenslydelse');
 // Artikel 101 har samma ordalydelse från den 11 januari 2027. Artikel 47 är ändrad.
 for(const [date,gap] of [['2026-07-10',true],['2026-07-11',false],['2027-01-10',false],['2027-01-11',false]]){
   const c=rl.citation('dcrd-101',rl.dateVersion(date).v,'en',date);
   assert(c.warning.includes('Rätt lydelse saknas')===gap&&c.warning.includes('kontrolldagen')===(date>'2026-12-12'),'CRD gränsdag '+date);
   const changed=rl.citation('dcrd-47',rl.dateVersion(date).v,'en',date);
   assert(changed.warning.includes('Rätt lydelse saknas')===gap&&
     changed.warning.includes('till och med den 10 januari 2027')===(date==='2027-01-11'),'Ändrad CRD-artikel '+date)
 }
 assert(!rl.citation('crr-153-1','20260626','sv','2026-11-01').warning,'Ingen varning för vald CRR-lydelse');
 assert(rl.citation('crr-153-1','20240109','sv','2026-11-01').warning.includes('avviker'),'Avvikande CRR i andra rutan');
 const svC=rl.citation(bId,'20240109'),enC=rl.citation(bId,'20260626','en');
 assert(svC?.text.includes('gäldenärens')&&svC.source.includes('20240109')&&!svC.text.includes('Kopiera')&&enC?.text.includes('obligation'),'Citat 178.1 b '+JSON.stringify([svC,enC]).slice(0,320));
 await rl.citationDialog(bId,'20240109');assert($('#citePreview').value.includes('20240109'),'Citat med utgåva');$('#actionClose').click();
 assert(rl.matchText('modell genom validering',rl.querySpec('modell NÄRA/2 validering OR betalning -intern'))&&!rl.matchText('intern betalning',rl.querySpec('modell OR betalning -intern')),'Sökoperatorer');
 assert($('#d529-s4 a.x')?.hash==='#d529-4-1-c-ii'&&$('#d171-s10 a.x')?.hash==='#crr-148','Länk i skäl');
 const edition=$('#ver').value;
 const expectRef=(src,target,tail)=>{
   const a=$(src+' a.x[href="#'+target+'"]'),f=a&&rl.currentFrag(a);
   assert(a&&f?.node?.textContent?.trim()&&!a.dataset.miss,'Hänvisning '+src+' → '+target);
   if(tail)assert(a.dataset.to===tail&&f.ids?.at(-1)===tail,'Intervall '+src+' → '+tail);
   return f
 };
 expectRef('#crr-520','crr-308');
 expectRef('#crr-281','crr-280a-3');
 expectRef('#crr-428d','crr-bII-2-a','crr-bII-2-e');
 expectRef('#dcrd-66','dcrd-25');
 expectRef('#crr-s128','x32010R1093-10','x32010R1093-14');
 expectRef('#gpd-109','crr-4-1-74');expectRef('#gpd-110','crr-4-1-76');
 expectRef('#hval-107','gpd-218-0-a');
 expectRef('#hval-106','gpd-206');
 for(const [src,first,last,n] of [
   ['crr-bII','crr-bII-1-a','crr-bII-1-e',5],
   ['dcrd-91','dcrd-91-1d','dcrd-91-1j',7],
   ['d439-4','d439-4-1','d439-4-3',3],
   ['gdod-40','gdod-36','gdod-38',3],
   ['gpd-34','gpd-28','gpd-33',6],
   ['gdt-22','gdt-23','gdt-25',3],
   ['hval-94','hval-97','hval-100',4]
 ]){
   const a=$('#'+src+' a[href="#'+first+'"][data-to="'+last+'"]');
   const targets=a&&rl.currentFrag(a).ids;
   assert(targets?.length===n&&targets[0]===first&&targets.at(-1)===last,'Delat intervall '+src+' '+targets);
   assert($('#'+src+' a[href="#'+last+'"]'),'Bibehållet slutankare '+src)
 }
 write(mode+' • Delade intervall i sju källor inklusive handbok utan mellanliggande ruta OK');
 assert($('#hval-106 a[href="#gpd-206"]').dataset.to==='gpd-207','Handbok 106, slutpunkt');
 expectRef('#d439-s5','crr-20-8');
 expectRef('#d439-25-3','d439-25-2-a','d439-25-2-e');
 expectRef('#dcrd-2','dcrd-2-5-3','dcrd-2-5-23');
 expectRef('#dcrd-23','dcrd-22-1');
 assert($('#dcrd-21c a.xe[data-act="02013L0036-20270111"]')?.hash==='#art_21c','CRD 21c.1 i senare konsolidering');
 assert(all('#gpd-8 a[href="#crr-142-1-1"]').filter(a=>a.textContent.endsWith('punkt 1')).length===2,'PD- och LGD-modell');
 assert($('#gdt-15 a[href="#crr-181"][data-reason]')?.textContent==='punkt 181 b','Oklart punktnummer');
 assert(all('#doc-gdt a[data-draft="downturn"]').length===10,'Hänvisningar till EBA/RTS/2018/04');
 for(const nr of [31,35]){
   const f=expectRef('#gdt-'+nr,'d930-1-2-b'),c=rl.citation('gdt-'+nr);
   assert(f.reason.includes('allvarlighetsgraden')&&f.node.querySelector('a[href$="#page=22"]'),'Utkastets artikel 3');
   assert(c.text.includes('artikel 3')&&!c.text.includes('Redaktionell jämförelse')&&c.text.includes('xx/xx'),'Oförändrat citat, platshållare')
 }
 assert($('#crr-s6 a.xe').dataset.act==='12016E053'&&$('#dcrd-s104 a.xe').dataset.act==='12016M005','Fördragen');
 assert(rl.fragFor($('#dcrd-100 a[data-others]')).node.querySelectorAll('a').length===3,'Gemensamma hänvisningar');
 for(const [id,code] of [['crr-bIV','32013R0575'],['dcrd-bII','32013L0036']]){
   const refs=all('#'+id+' td a.xe');assert(refs.length>400,'Jämförelsetabell '+id);
   for(const a of refs)assert(a.dataset.act===[code,'32006L0048','32006L0049'][a.closest('td').cellIndex],'Fel kolumn '+a.href)
 }
 assert(!$('#dcrd-8a a[href="#dcrd-8a-6"]')&&$('#dcrd-8a a.xe[data-act="32014L0065"]'),'MiFID II');
 assert($('#dcrd-48k a[data-act="02013L0036-20270111"]').hash==='#art_48h','Kommande lydelse 48h');
 assert(!$('.doc:not(.extdoc) a.xm'),'Kvarvarande hänvisning utan dokumentlänk');
 assert($('#crr-493 a.xe[data-act="32013R0575"]')?.title.includes('2017'),'Historiskt mål 495.2');
 for(const [src,id] of [['d930-2','d930-1-2-a'],['d930-4','d930-1-2-b'],['d171-2','d171-1-2'],['gpd-14','gpd-8']]){
   rl.markDefs($('#'+src));
   const defs=all('#'+src+' span.dt').map(e=>rl.fragFor(e));
   assert(defs.some(f=>f.id===id&&f.lang==='sv'),'Uttryck i '+src);
   if(src==='d930-2')assert(defs.some(f=>f.id==='crr-142-1-2'),'Uttrycklig definition i CRR 142.1.2');
   if(src==='d171-2')assert(!defs.some(f=>f.id==='crr-142-1-1c'),'Kapiteldefinition utanför räckvidd')
 }
 for(const src of ['gdod-8','gdt-7','gpd-7']){
   rl.markDefs($('#'+src));
   assert(!$('#'+src+' span.dt'),'Adressater enligt EBA-förordningen '+src)
 }
 const titleRefs=()=>all('.doc:not(.extdoc) .dtitle p.dt a').map(a=>a.getAttribute('href')).join('|');
 const initialRefs=titleRefs();
 const checkEdition=v=>{
   assert(initialRefs===titleRefs()&&$('#d930-top h1').textContent.includes('181.1 b'),'Rubriker efter lydelsebyte '+v);
   expectRef('#doc-d930 .dtitle','crr-181-1-b');expectRef('#doc-d930 .dtitle','crr-182-1-b');
   if(v<'20250101'){
     expectRef('#crr-223','crr-166-8','crr-166-10');
     expectRef('#crr-151','crr-166-8-a','crr-166-8-d');
     expectRef('#d439-57','crr-153-3');
     assert(rl.fragFor($('#crr-150 a[href="#x32010R1093-16"]')).node.textContent.includes('1093/2012'),'Språkavvikelse 150.4')
   }else{
     expectRef('#crr-111','crr-5-0-10-a','crr-5-0-10-e');
     expectRef('#crr-199','dcrd-bI-0-2');expectRef('#crr-199','dcrd-bI-0-3');
     assert($('#d439-57 a[data-miss="3"][href="#crr-153"]'),'Återställd avvikelse 153.3');
     const f=rl.fragFor($('#d439-9 a[href="#crr-188"]'));
     assert(!f.id&&f.node.querySelector('a[href*="v=20240109"]')&&f.node.textContent.includes('vald lydelse'),'Datumförklaring 188');
     assert(!rl.fragFor($('#crr-457 a[data-to="crr-241"]')).ids,'Dolt slutmål får inte förkorta intervall')
   }
 };


 // Utgå från textens verkliga underindelning, inte från samma sökfunktion
 // som prövas. Bland annat ska avslutande i) finnas kvar i sökresultatet.
 function checkSubpoints(v){
   const keys={crr:'CRR',d439:'2022/439',d529:'529/2014',dcrd:'CRD',d930:'2021/930',d171:'2018/171',
     gdod:'EBA/GL/2016/07',gpd:'EBA/GL/2017/16',gdt:'EBA/GL/2019/03',hval:'handbok'};
   let count=0,lastI=0,irkI=0;
   for(const e of all('.doc:not(.extdoc) .art [id]:is(.pt,.np)')){
     const [k,a,...parts]=e.id.split('-'),edition=e.closest('[data-vn]');
     if(!keys[k]||e.closest('.enside,.amd')||edition&&!edition.dataset.vn.split(' ').includes(v))continue;
     if(!/^(?:b[IVX]+|[0-9]+[a-z]*)$/.test(a))continue;
     if(parts[0]==='0')parts.shift();
     let q=keys[k]+' '+(a.startsWith('b')?'bilaga '+a.slice(1)+' punkt ':a+(/^\d/.test(parts[0])?'.':' '))+parts.join(' ');
     if(k==='d529'&&a.startsWith('b')&&/^II?$/.test(parts[0]))
       q=keys[k]+' bilaga '+a.slice(1)+' del '+parts[0]+' avsnitt '+parts[1]+' punkt '+parts.slice(2).join(' ');
     // Bilaga II, del I, avsnitt 2 har ingen egen punkt 5. Behåll de
     // gamla adresserna, men pröva den beteckning som faktiskt är tryckt.
     if(/^d529-bII-5-[ab]$/.test(e.id))
       q='529/2014 bilaga II del I avsnitt 2 led '+parts.at(-1);
     if(parts.some(x=>x.startsWith('ss'))){
       const digits=parts.shift();
       q=keys[k]+' '+a+'.'+digits+' '+parts.slice(0,-1).join(' ')+' strecksats '+parts.at(-1).slice(2);
     }else if(parts.includes('lista2'))q=q.replace('lista2','andra uppräkningen');
     else if(parts.some(x=>x.startsWith('emir'))){
       const [,num,sub,letter]=parts;
       q='CRR 520.1 ändring av artikel '+num.slice(4)+(letter?'.'+sub+' '+letter:' '+sub)
     }
     if(parts.at(-1)==='i'){
       if(k==='crr'&&parseInt(a)>=142&&parseInt(a)<=191)irkI++;
       lastI++;
       assert(rl.suggestions(q+')').items.some(i=>i.id===e.id&&i.exact),v+' '+q+') → '+e.id)
     }
     count++;
     assert(rl.suggestions(q).items.some(i=>i.id===e.id&&i.exact),v+' '+q+' → '+e.id)
   }
   assert(count>9000&&lastI>350&&irkI>=10,'Ofullständig kontroll '+v);
   write(v+' • '+count+' punkt- och leduppslag, varav '+lastI+' slutar på i och '+irkI+' av dessa gäller CRR 142–191')
 }

 const totals=[710,726,741,741,741,737,751];
 if(mode==='Webb'&&!params.has('quick')){
 for(const [i,opt] of [...$('#ver').options].entries()){
   rl.setVersion(opt.value);await pause(10);checkEdition(opt.value);checkMaps(opt.value);checkSubpoints(opt.value);await checkPrint(opt.value);
   if(opt.value==='20240709')assert(rl.citation('crr-320',opt.value).text.startsWith('Article 320 '),'Tryckt rubrik CRR 320');
   if(opt.value==='20240709')assert($('#crr-124 a.xe[data-act="02013R0575-20250101"]')?.hash==='#art_124','CRR 124.3 a iii 2 i senare lydelse');
   if(opt.value==='20240709'){
     const a=$('#crr-323-2 a[href="#crr-323-1-a"]'),f=rl.fragFor(a);
     assert(a.dataset.to==='crr-323-1-h'&&!f.id&&!f.ids&&f.node.textContent.includes('led 155')&&
       f.node.querySelector('a[href$="#crr-323-1"]')?.href.includes('20250101')&&
       f.node.querySelector('a[href$="32024R1623#art_2"]')&&!rl.citation('crr-323-2').text.includes('led 155'),
       'CRR 323.2 tillämpas före punkt 1 a–h');
     const first=rl.citation('crr-181-1-st1',opt.value,'en'),full=rl.citation('crr-181-1',opt.value,'en');
     const suffix='For the purposes of the first subparagraph';
     assert(first?.text.includes('increasing by one year')&&!first.text.includes(suffix)&&
       first.warning.includes('tre ytterligare stycken')&&full.text.split(suffix).length===4&&
       !rl.citation('crr-181-1-st2',opt.value,'en'),'CRR 181.1 engelskt första stycke och avvikande språkpar')
   }
   if(opt.value>='20240709'){
     const range=rl.fragFor($('#crr-298 a[data-to$="sct_6"]')),named=[...range.node.querySelectorAll('.rlist a')].map(x=>x.hash);
     assert(range.ids.length===4&&['#crr-274','#crr-282','#crr-283','#crr-294'].every(x=>named.includes(x))&&!named.includes('#crr-295'),'CRR 298, avsnitten 3–6')
   }
   expectRef('#crr-53','crr-52-1-l-v');expectRef('#crr-53','crr-52-1-o');
   expectRef('#crr-94','crr-bII-3');expectRef('#crr-197','crr-bIII-12');
   assert(all('#crr-491 a[data-to="crr-490"]').some(a=>a.textContent==='punkt 6'),'CRR 491 c');
   if(opt.value<'20250101'){
     expectRef('#crr-124','crr-124-1a');expectRef('#crr-231','crr-231-2');
     expectRef('#crr-312','crr-312-3');expectRef('#crr-313','crr-313-3');
     expectRef('#crr-383','crr-383-4')
   }else{
     expectRef('#crr-124','crr-124-3-a-iii-2');expectRef('#crr-382a','crr-385-1');
     expectRef('#crr-104-4','crr-104-2-d','crr-104-2-i');
     expectRef('#crr-147-5a-st2','crr-147-5a-b')
   }
   const titles=rl.artList().filter(x=>/^crr-\d/.test(x.id)),sv=new Set(rl.units().map(x=>x.id)),en=new Set(rl.enIndex().map(x=>x.id));
   assert(titles.length===totals[i],'Antal '+opt.value+' '+titles.length);
   for(const a of titles){assert(sv.has(a.id),'SV '+a.id);assert(en.has(a.id),'EN '+a.id)}
   rl.quality();await until(()=>$('#qualityReport table'),'Kontroll för '+opt.value);
   const nums=all('#qualityReport summary').map(e=>e.textContent.split(' · ').at(-1));
   const pairs=Number($('#languageCount').dataset.count);
   // Jämfört med kontrollen före listregistret tillkommer 36 mål i 529,
   // 13 i CRD, två i fallissemang, ett i PD/LGD och 42 eller 48 i CRR.
   const oldPairs=[11002,11194,11665,11665,11665,11632,11679][i];
   // IRK-tilläggets 90 EU-avsnitt och 47 EBA-punkter är tvåspråkiga. Deras
   // numrerade punkter och led har egna mål sedan den 24 december 2026 (199 mål).
   assert(nums[4]==='0'&&pairs===oldPairs+36+13+2+1+(i<2?48:42)+90+47+199,'Språkpar '+opt.value+' '+pairs+' / '+nums[4]);
   // Det daterade tillägget länkar uttryckliga hänvisningar på artikelnivå.
   // Rapportera även dess olänkade kortformer, uppräkningar och andra källor.
   const expectedUnlinked={d598:7,d183:6,i100:14,gcrm:25,ecb:195};
   for(const b of all('#qualityReport details')[3].querySelectorAll('button')){
     const source=b.dataset.src.split('-')[0];
     assert(Object.hasOwn(expectedUnlinked,source),'Ogranskad artikelhänvisning '+b.dataset.src);
     expectedUnlinked[source]--;
   }
   assert(Object.values(expectedUnlinked).every(n=>n===0),'Olänkade hänvisningar '+opt.value);
   for(const a of all('.doc:not(.extdoc) a.xe[data-source-name]')){
     if(a.dataset.act==='EBA/GL/2021/05'){
       assert(a.closest('#hval-21')&&a.textContent==='paragraph 155'&&
        a.href==='https://eba.europa.eu/sites/default/files/document_library/Publications/Guidelines/2021/1016721/Final%20report%20on%20Guidelines%20on%20internal%20governance%20under%20CRD.pdf#page=49','Hänvisning i not 30');
       continue
     }
     assert(a.href.startsWith('https://eur-lex.europa.eu/legal-content/SV/TXT/')&&a.href.includes('CELEX:'+a.dataset.act),'Extern länk '+a.href)
   }
   if(opt.value==='20260626'&&params.has('issues')){
      const tables=all('#qualityReport details');for(const j of [0,3])write(Array.from(tables[j].querySelectorAll('button')).map(b=>b.dataset.src+'>'+b.textContent.split(' → ').at(-1)).join(' '))
   }
   for(const a of all('.doc:not(.extdoc) a.x')){
      const ver=a.closest('[data-vn]');if(ver&&!ver.dataset.vn.split(' ').includes(opt.value))continue;
      if(a.closest('.enside'))continue;
      const id=a.getAttribute('href').slice(1);
      const absent=k=>{const el=d.getElementById(k),h=el?.closest('[data-vn]');return !el||h&&!h.dataset.vn.split(' ').includes(opt.value)};
      const outside=absent(id)||a.dataset.to&&absent(a.dataset.to);
      if(outside||a.dataset.reason||a.dataset.fix||a.dataset.miss||a.dataset.to||a.dataset.baseRef){
        const f=rl.currentFrag(a);
        assert(f?.node?.textContent?.trim(),'Saknar förklaring '+id);
        if(outside)assert(!f.ids&&!f.id&&f.node.textContent.includes('vald lydelse'),'Otillgänglig del '+id);
        if(!outside&&a.dataset.to)assert(f.ids?.[0]===id&&f.ids.at(-1)===a.dataset.to&&id!==a.dataset.to,'Ändpunkter '+id+' / '+a.dataset.to)
      }
   }
   const checked=$('#qualityReport table+p+p').textContent.split(' ')[0];
   assert(all('#rattsfragor .rf-grid a').length===9,'Alla nio prövningsguider ska nås från översikten');
   write(opt.value+' • '+titles.length+' SV/EN • '+checked+' länkar • '+pairs+' språkpar • '+nums.join('/'));
   $('#actionClose').click()
 }
 }
 rl.setVersion('20240109');checkEdition('20240109');checkMaps('20240109');
 rl.setVersion('20260626');checkEdition('20260626');checkMaps('20260626');check('crr-159a','CRR indatagolv');
 enter('#qf','"indatagolven för PD"');await until(()=>$('#results [data-id="crr-159a"]'),'Sök 159a',5000);
 $('#backtoc').click();$('#qf').value='';
 enter('#q','CRR 178.1 b');await pause(600);
 const onTop=(s,h=0)=>{const t=$(s).getBoundingClientRect().top;assert(t>=h-2&&t<h+60,s+' y='+t+' h='+h)};
 onTop('#crr-178-1-b',$('#bar').offsetHeight);
 rl.go('bilaga-II-2-5-b');await pause(600);onTop('#d529-bI-II-2-5-b',$('#bar').offsetHeight);
 const tap=s=>{const el=$(s);el.dispatchEvent(new w.PointerEvent('pointerdown',{bubbles:true}));el.click()};
 if($('#bpar').getAttribute('aria-pressed')==='true')tap('#bpar');
 rl.go('crr-178-1-b');await pause(1100);
 const leftAt178=()=>onTop('#crr-178-1-b',$('#bar').offsetHeight+($('#lefttools').hidden?0:$('#lefttools').offsetHeight));
 leftAt178();
 // Framtvinga layout ovanför målet, t.ex. när webbläsaren läser av alla rubriker.
 for(const el of all('#doc-crr .art>.at'))el.getBoundingClientRect();
 await pause(450);leftAt178();
 if(w.innerWidth>1100){
   for(const width of ['320px','390px','']){
     let changed=false;
     w.addEventListener('resize',()=>{changed=true},{once:true});
     frame.style.width=width;
     await until(()=>changed,'Breddbyte',8000);
     await until(()=>Math.abs($('#crr-178-1-b').getBoundingClientRect().top-$('#bar').offsetHeight-11)<20,'Led b efter breddbyte',8000);
     await pause(1200);leftAt178();
     if(width)assert(d.documentElement.scrollWidth<=w.innerWidth,'Rättstext utan sidledsskroll på '+width)
   }
   write(mode+' • Växling mellan bred och smal skärm OK')
 }
 const control=w.innerWidth<=760?'#bmore':'#btoc';
 for(let i=0;i<2;i++){tap(control);await pause(1100);leftAt178()}
 write(mode+' • Läsposition efter byte av meny OK');
 tap('#bpar');
 await until(()=>$('#crr-178 .enside'),'Parallell');await pause(1100);
 leftAt178();
 if(w.innerWidth<=900)assert(!$('#crr-178 [data-pm]'),'Ingen förskjutning vid staplade språk');
 tap('#bpar');await pause(1100);leftAt178();
 tap('#bpar');await pause(1100);leftAt178();
 tap('#bsplit');choose('#spdoc','d439');await pause(1100);
 if(w.innerWidth>1100){
   leftAt178();
   const left=$('#content'),right=$('#spbody');
   for(const root of [left,right])assert(root.scrollHeight>root.clientHeight&&w.getComputedStyle(root).overflowY==='auto','Egen rullningslist '+root.id);
   const toggled=(button,panel,show)=>{
     if(!!$(panel).offsetWidth!==show)tap(button);
     assert(!!$(panel).offsetWidth===show&&$(button).getAttribute('aria-expanded')===String(show),button+' styr rätt panel')
   };
   toggled('#lptoc','#side',true);toggled('#sptoc','#rightSide',true);await pause(1100);
   assert($('#side').getBoundingClientRect().right<=left.getBoundingClientRect().left+1&&
     $('#rightSide').getBoundingClientRect().left>=right.getBoundingClientRect().right-1,'Innehåll vid ytterkanterna');
   leftAt178();
   const pos=left.scrollTop;
   tap('#sptocs a[href="#d439-11"]');await pause(1100);
   onTop('#S_d439-11',right.getBoundingClientRect().top);
   assert(Math.abs(left.scrollTop-pos)<2,'Höger innehåll påverkar inte vänster text');
   const pos2=right.scrollTop;
   tap('#toc-crr a[href="#crr-179"]');await pause(1100);
   onTop('#crr-179',left.getBoundingClientRect().top);
   assert(Math.abs(right.scrollTop-pos2)<2,'Vänster innehåll påverkar inte höger text');
   for(const root of [left,right]){root.dispatchEvent(new w.WheelEvent('wheel',{bubbles:true}));root.scrollTop=0}
   await pause(250);
   for(const root of [left,right]){
     root.scrollTop=240;await pause(250);
     assert(root.scrollTop>100&&w.scrollY<2,'Skrolla från början '+root.id);
     assert((root===left?right:left).scrollTop<2,'Oberoende skrollning');
     root.scrollTop=0
   }
   toggled('#sptoc','#rightSide',false);toggled('#lptoc','#side',false);
   write(mode+' • Två rullningslister och utfällbara sidopaneler OK');
   enter('#lpq','178.1 b');enter('#spq','11.2 d');await pause(1100);
   onTop('#S_d439-11-2-d',$('#spbody').getBoundingClientRect().top);
   for(let i=0;i<2;i++){
     tap('#bpar');await pause(1100);leftAt178();
     onTop('#S_d439-11-2-d',$('#spbody').getBoundingClientRect().top)
   }
   write(mode+' • Läsposition efter språkbyte i båda rutorna OK');
   $('#spswap').click();await pause(1200);
   onTop('#d439-11-2-d',$('#bar').offsetHeight+$('#lefttools').offsetHeight);
   onTop('#S_crr-178-1-b',$('#spbody').getBoundingClientRect().top);
   $('#spswap').click();await pause(200);
 }
 choose('#spdoc','crr');choose('#spver','20240109');enter('#spq','178.1 b');await pause(450);
 assert($('#S_crr-178-1-b')&&$('#spver').value!==$('#ver').value,'Två lydelser');
 assert(!$('#sptocs a[href="#crr-5a"]')&&$('#toc-crr a[href="#crr-5a"]'),'Äldre lydelse i höger innehåll');
 assert(!$('#sptocs [data-vn]')&&all('#sptocs a').every(a=>d.getElementById('S_'+a.hash.slice(1))),'Höger innehåll har egna giltiga mål');
 expectRef('#S_crr-223','crr-166-8','crr-166-10');
 const view=rl.onlyView(),url2=rl.linkFor({...view,notes:'TESTPRIVAT',q:'SÖKORD'});
 const part=rl.parseView(url2);
 assert(part?.v==='20260626'&&part?.w==='20240109'&&!url2.includes('TESTPRIVAT')&&!url2.includes('S%C3%96KORD'),'Två lydelser i länk '+url2);
 $('#bshare').click();assert($('#linkValue').value===url2,'Dela');$('#actionClose').click();
 $('#spclose').click();$('#bpar').click();rl.setVersion(edition);
 assert(!rl.pickDate('2020-01-01')&&!rl.dateVersion('2025-02-31'),'Datum utanför paketet');
 $('#bdate').click();assert(all('#coverage section').length===15&&$('#future').textContent.includes('EBA/RTS/2026/05'),'Täckning');
 $('#asAt').value='2026-10-18';$('#asAt').dispatchEvent(new w.Event('input'));$('#applyDay').click();
 assert($('#ver').value==='20260626'&&!$('#gdod-32').textContent.includes('Utgår'),'Äldre GL 32');
 assert($('#gdod-53-0-d')&&$('#gdod-39-0-a').textContent.includes('behöriga')&&$('#gdod-23-0-d')&&!$('#gdod-23-0-d-iii'),'Led i äldre lydelse');
 await checkPrint('old');
 const glPairs=()=>rl.languageCheck(rl.units().filter(u=>u.doc==='gdod'));
 assert(glPairs().total===210&&!glPairs().issues.length,'Språkpar före 19 oktober');
 const sv32=rl.citation('gdod-32'),en32=rl.citation('gdod-32',undefined,'en');
 assert(sv32?.text.length>60&&en32?.text.length>60&&!sv32.ref.includes('2026/05')&&sv32.url.includes('2026-10-18'),'Äldre citat SV/EN '+JSON.stringify([sv32,en32]).slice(0,200));
 const view32=rl.parseView(sv32.url);assert(view32?.d==='2026-10-18','Frågedatum i länk');
 assert(rl.units().find(x=>x.id==='gdod-32').raw.length>60&&rl.enIndex().find(x=>x.id==='gdod-32').raw.length>60,'Historisk söktext');
 rl.pickDate('2026-10-19');assert($('#gdod-32').textContent.includes('Utgår')&&$('#gdod-23-0-d-iii'),'Nya GL');
 const deleted32=rl.citation('gdod-32'),deletedEn32=rl.citation('gdod-32',undefined,'en');
 assert(deleted32.warning.includes('redaktionell')&&deleted32.amendment.endsWith('#page=5'),'Svensk ändringspunkt');
 assert(deletedEn32.warning.includes('punkt 10')&&deletedEn32.amendment.endsWith('#page=28'),'Engelsk ändringspunkt');
 assert(!sv32.amendment&&sv32.source.endsWith('_SV.pdf')&&en32.source.endsWith('_EN.pdf'),'Grundutgåvor');
 assert(glPairs().total===213&&!glPairs().issues.length,'Språkpar från 19 oktober');
 assert(!rl.citation('gdod-32').text.includes('factoring')&&rl.units().find(x=>x.id==='gdod-32').raw.length<40&&rl.enIndex().find(x=>x.id==='gdod-32').raw.length<50,'Äldre text utanför sökning och citat');
 assert(rl.citation('gdod-32',undefined,'sv',view32.d)?.text===sv32.text,'Arbetsyta i tidigare lydelse');
 rl.restoreView(view32);assert(!$('#gdod-32').textContent.includes('Utgår'),'Återställd historisk länk');
 rl.pickDate('2024-06-30');assert($('#ver').value==='20240109','Val av CRR');
 rl.go('dcrd-101');assert(!$('#dateAlert').hidden&&$('#dateAlert').textContent.includes('saknas'),'Saknad CRD');
 check('crd2027-48a-1-a','CRD 48a.1 a');
 assert(!rl.suggestions('CRD 48a.99').items.length,'Falsk CRD 48a.99');
 assert(rl.go('crd2027-48a-1-a')&&all('#crdArticle option').length===208,'CRD-jämförelse 2027');
 assert($('#crdPart').value==='48a-1-a'&&all('.crdText .selected').length===2,'Led och språk 48a');
 assert($('.crdText[lang="sv"] .selected').textContent.includes('5 miljarder EUR'),'CRD 48a SV');
 assert($('.crdText[lang="en"] .selected').textContent.includes('EUR 5 billion'),'CRD 48a EN');
 $('#actionClose').click();
 assert(rl.go('crd2027-21c')&&all('.crdText').length===2,'Två CRD-lydelser');
 assert(!$('#dcrd-21c-1')&&!$('#dcrd-48a'),'Senare text får inte hamna i den tidigare');
 $('#actionClose').click();
 rl.pickDate('2027-01-10');check('dcrd-104a-1','CRD 104a.1');
 const dash='CRD 94.1 g ii strecksats 2';
 assert(rl.suggestions(dash).items[0]?.id==='dcrd-94-1-g-ii-ss2','Strecksats före januari');
 rl.pickDate('2027-01-11');
 assert(rl.suggestions(dash).items[0]?.id==='crd2027-94-1-g-ii-ss2','Strecksats i januari');
 rl.pickDate('2027-01-10');
 rl.pickDate('2027-01-11');check('crd2027-104a-1','CRD 104a.1');
 check('crd2027-bI-0-1','CRD bilaga I punkt 1');
 assert(rl.go('crd2027-104a'),'CRD notnummer');
 const texts=all('.crdText').map(t=>t.textContent.replace(/\s+/g,''));
 assert(texts[0].includes('(35)')&&texts[1].includes('(36)'),'Not 35 till 36');
 assert(rl.go('crd2027-bII')&&all('.crdText table').length>=2,'Tabell i båda bilagorna');
 assert(rl.go('crd2027-133')&&all('.crdText img').length>=2,'Bild i båda lydelserna');
 $('#actionClose').click();
 write(mode+' • 206 CRD-artiklar och två bilagor från 11.1.2027, språk, notnummer, bilder och tabeller OK');
 assert(rl.go('ebapdf-hval-en-4')&&$('#ebaText').textContent.includes('Executive summary'),'EBA sammanfattning');
 assert(!rl.go('ebapdf-hval-en-97')&&!rl.go('ebapdf-gdt-en-37'),'Annan PDF-del får inte visas');
 assert($('#ebaWarning').textContent.includes('extraherad')&&$('#ebaSource').hash==='#page=4','PDF-källa och varning');
 assert(rl.go('ebapdf-hval-en-6')&&$('#ebaText strong').textContent==='CA','EBA förkortningar');
 assert(rl.go('ebapdf-gdod2026-en-27')&&$('#ebaText').textContent.includes('19.10.2026'),'Ändringsdokumentets egen punkt 6');
 $('#actionClose').click();
 write(mode+' • EBA:s PDF-text, inledning, förkortningar och ändringsdokument OK');
 rl.pickDate('2027-01-01');assert($('#ver').value==='20270101','Framtida konsolidering');
 rl.pickDate('');rl.go('crr-178-1-b');await pause(450);
 assert(rl.citation('gdod-23-0-d-iii')?.text.length>45,'Ändrat led återställt');
 $('#bdate').click();$('#compareJan').click();
 assert($('#cmp').value==='20260626'&&$('#ver').value==='20270101'&&!$('#sview').hidden,'Jämför 2027');
 choose('#cmp','');rl.pickDate('');rl.go('crr-178-1-b');
 write(mode+' • Datum, gränsdag, GL, historisk sökning och citat OK');
 assert(all('#doc-tema article.topic').length===8,'Antal kompletterande guider');
 rl.go('tema-forsening');assert(!$('#tema-forsening').hidden&&$('#rattsfragor').hidden,'Guide om försening');
 rl.researchLinks('crr-178-1-b');assert($('#sourceRows').textContent.includes('2019_4504')&&$('#chains').textContent.includes('datakälla'),'Källkedjor');$('#actionClose').click();
 rl.quality();await until(()=>$('#qualityReport table'),'Kvalitetsrapport');assert(all('#qualityReport tbody tr').length===15,'Antal källor');$('#actionClose').click();
 rl.go('crr-178-1-b');await pause(400);
 const savedClick=w.HTMLAnchorElement.prototype.click,outputs={},origURL=w.URL.createObjectURL,downloads=new Map();
 w.URL.createObjectURL=function(b){const u=origURL.call(w.URL,b);downloads.set(u,b);return u};
 w.HTMLAnchorElement.prototype.click=function(){if(this.download){const ext=this.download.split('.').pop();outputs[ext]=downloads.get(this.href).text()}else savedClick.call(this)};
 const field=(s,v)=>{const a=$(s);a.value=v;a.dispatchEvent(new w.Event('input',{bubbles:true}))};
 try{
   assert(rl.saveNotes({'crr-178-1-b':{t:'TESTANTECKNING',v:'20260626',ts:'2026-01-01T10:00:00Z'}}),'Lokal anteckning');
   $('#bnotes').click();$('#nbak').click();const nb=await outputs.json;assert(nb.includes('TESTANTECKNING'),'Kopia anteckningar');
   const restore=async(sel,data,check)=>{const file=new w.File([data],'kopia.json',{type:'application/json'}),dt=new w.DataTransfer();dt.items.add(file);const f=$(sel);f.files=dt.files;f.dispatchEvent(new w.Event('change'));await until(check,'Återläsning '+sel,3000)};
   rl.saveNotes({});await restore('#nfile',nb,()=>localStorage.getItem('rl.notes.v2')?.includes('TESTANTECKNING'));
   $('#backtoc').click();rl.workDialog({id:bId,v:'20260626'});field('#wsName','TESTARBETSYTA');$('#wsNew').click();$('#wsAdd').click();
   field('#wsQuestion','TESTFRÅGA');field('#wsSections textarea','TESTMEMO');$('#wsBackup').click();const bak=await outputs.json;
   assert(rl.readWork(bak)[0].entries[0].memo==='TESTMEMO','Lagring');
   assert(!rl.linkFor(rl.onlyView()).includes('TEST'),'Lokala uppgifter i URL');
   $('#wsPublic').click();const pub=await outputs.docx;assert(pub.startsWith('PK')&&pub.includes('20260626')&&!pub.includes('TESTMEMO')&&!pub.includes('TESTANTECKNING')&&!pub.includes('TESTARBETSYTA'),'Offentlig Word');
   $('#wsPrivate').click();const priv=await outputs.docx;assert(priv.includes('TESTMEMO')&&!priv.includes('TESTANTECKNING'),'Privat Word');
   $('#actionClose').click();localStorage.removeItem('rl.workspaces');rl.workDialog();await restore('#wsFile',bak,()=>$('#wsSections textarea')?.value==='TESTMEMO');$('#actionClose').click();
   write(mode+' • 9 guider, arbetsytor, JSON och Word OK')
 }finally{w.URL.createObjectURL=origURL;downloads.clear();w.HTMLAnchorElement.prototype.click=savedClick;rl.saveNotes({});localStorage.removeItem('rl.notes.v2');localStorage.removeItem('rl.workspaces')}
 assert(!errors.length,errors.join('|'));
 write(mode+' • OK');
 if(mode==='Webb'){
   let blob;
   const orig=w.HTMLAnchorElement.prototype.click;
   w.HTMLAnchorElement.prototype.click=function(){if(this.download.endsWith('.html'))blob=w.fetch(this.href).then(r=>r.text());else orig.call(this)};
   $('#boffline').click();await until(()=>blob,'Hämtning');
   const file=await blob;
   assert(!file.includes('src="app/boot')&&!file.includes('href="app/reader.css'),'Fristående fil');
   const response=await fetch('/tests/isolated.html',{method:'POST',body:file});assert(response.ok,'Starta tests/serve.py');
   write('Prövar hämtad fil • '+file.length+' tecken');frame.src='about:blank';await pause(180);await run('/tests/isolated.html#start','Offline');
 }
}
if(!['localhost','127.0.0.1'].includes(location.hostname))write('Kör endast på lokal server');
else if(localStorage.getItem('rl.notes.v2')||localStorage.getItem('rl.notes')||localStorage.getItem('rl.workspaces'))write('Välj en ledig testport utan arbetsmaterial');
else run('../index.html#start','Webb').then(()=>write('KLART')).catch(e=>write('FEL '+e.stack));

