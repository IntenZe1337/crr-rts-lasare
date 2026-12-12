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
 await until(()=>frame.contentDocument?.querySelector('#bar'),mode+' saknar sidhuvud');
 const w=frame.contentWindow,d=w.document,$=s=>d.querySelector(s),all=s=>Array.from(d.querySelectorAll(s));
 w.addEventListener('error',e=>errors.push(e.message));w.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
 await until(()=>!$('#loading')||errors.length||/kunde inte/i.test($('#loading')?.textContent||''),'Laddning '+mode);
 assert(!$('#loading'),errors.join(',')+$('#loading')?.textContent);
 const rl=w.__rl;await rl.ensureEN();
 write(mode+' • '+$('script[src*="boot"]')?.getAttribute('src')+' • '+location.port);
 const choose=(s,v)=>{const a=$(s);a.value=v;a.dispatchEvent(new w.Event('change',{bubbles:true}))};
 const enter=(s,q)=>{const a=$(s);a.value=q;a.dispatchEvent(new w.Event('input',{bubbles:true}));a.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))};
 const check=(id,t)=>assert(rl.suggestions(t).items.some(x=>x.id===id),t);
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
 assert(rl.fragFor($('#doc-tema a[href="#d529-3-5"]')).ids.includes('d529-3-7'),'3.5–7');
 check('crr-s136','CRR skäl 136');check('dcrd-s107','CRD skäl 107');
 check('d171-3','2018/171 artikel 3');
 assert(all('#doc-d171 .art').length===7&&all('#doc-d171 .rct').length===13,'2018/171');
 assert(rl.citation('d171-3',undefined,'en')?.text.length>30,'2018/171 EN');
 assert(rl.citation('crr-s136',undefined,'en')?.edition.includes('32013R0575'),'Grundakt EN');
 const bId='crr-178-1-b';
 const svC=rl.citation(bId,'20240109'),enC=rl.citation(bId,'20260626','en');
 assert(svC?.text.includes('gäldenärens')&&svC.source.includes('20240109')&&!svC.text.includes('Kopiera')&&enC?.text.includes('obligation'),'Citat 178.1 b '+JSON.stringify([svC,enC]).slice(0,320));
 await rl.citationDialog(bId,'20240109');assert($('#citePreview').value.includes('20240109'),'Citat med utgåva');$('#actionClose').click();
 assert(rl.matchText('modell genom validering',rl.querySpec('modell NÄRA/2 validering OR betalning -intern'))&&!rl.matchText('intern betalning',rl.querySpec('modell OR betalning -intern')),'Sökoperatorer');
 const edition=$('#ver').value;
 const totals=[710,726,741,741,741,737,751];
 if(mode==='Webb'&&!params.has('quick')){
 for(const [i,opt] of [...$('#ver').options].entries()){
   rl.setVersion(opt.value);await pause(10);
   const titles=rl.artList().filter(x=>/^crr-\d/.test(x.id)),sv=new Set(rl.units().map(x=>x.id)),en=new Set(rl.enIndex().map(x=>x.id));
   assert(titles.length===totals[i],'Antal '+opt.value+' '+titles.length);
   for(const a of titles){assert(sv.has(a.id),'SV '+a.id);assert(en.has(a.id),'EN '+a.id)}
   write(opt.value+' • '+titles.length+' artiklar SV/EN')
 }
 }
 rl.setVersion('20260626');check('crr-159a','CRR indatagolv');
 enter('#qf','"indatagolven för PD"');await until(()=>$('#results [data-id="crr-159a"]'),'Sök 159a',5000);
 $('#backtoc').click();$('#qf').value='';
 enter('#q','CRR 178.1 b');await pause(600);
 const onTop=(s,h=0)=>{const t=$(s).getBoundingClientRect().top;assert(t>=h-2&&t<h+60,s+' y='+t+' h='+h)};
 onTop('#crr-178-1-b',$('#bar').offsetHeight);
 rl.go('bilaga-II-2-5-b');await pause(600);onTop('#d529-bI-II-2-5-b',$('#bar').offsetHeight);
 rl.go('crr-178-1-b');
 if($('#bpar').getAttribute('aria-pressed')!=='true')$('#bpar').click();
 await until(()=>$('#crr-178 .enside'),'Parallell');
 $('#bsplit').click();choose('#spdoc','d439');await pause(350);
 if(w.innerWidth>1100){
   enter('#lpq','178.1 b');enter('#spq','11.2 d');await pause(1100);
   onTop('#S_d439-11-2-d',$('#spbody').getBoundingClientRect().top);
   $('#spswap').click();await pause(1200);
   onTop('#d439-11-2-d',$('#bar').offsetHeight+$('#lefttools').offsetHeight);
   onTop('#S_crr-178-1-b',$('#spbody').getBoundingClientRect().top);
   $('#spswap').click();await pause(200);
 }
 choose('#spdoc','crr');choose('#spver','20240109');enter('#spq','178.1 b');await pause(450);
 assert($('#S_crr-178-1-b')&&$('#spver').value!==$('#ver').value,'Två lydelser');
 const view=rl.onlyView(),url2=rl.linkFor({...view,notes:'TESTPRIVAT',q:'SÖKORD'});
 const part=rl.parseView(url2);
 assert(part?.v==='20260626'&&part?.w==='20240109'&&!url2.includes('TESTPRIVAT')&&!url2.includes('S%C3%96KORD'),'Två lydelser i länk '+url2);
 $('#bshare').click();assert($('#linkValue').value===url2,'Dela');$('#actionClose').click();
 $('#spclose').click();$('#bpar').click();rl.setVersion(edition);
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
else if(localStorage.getItem('rl.notes')||localStorage.getItem('rl.workspaces'))write('Välj en ledig testport utan arbetsmaterial');
else run('../index.html#start','Webb').then(()=>write('KLART')).catch(e=>write('FEL '+e.stack));

