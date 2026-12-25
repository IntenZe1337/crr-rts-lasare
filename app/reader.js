const {CHECKED,CRD27,EBAPDF,META,EXTM,CRRV,VARS,RESEARCH,DATES,BUILD,portalActs={}}=window.__readerBootData;
delete window.__readerBootData;
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const DOC={}; META.forEach(m=>DOC[m.key]=m);
const EXTD={}; EXTM.forEach(m=>EXTD[m.key]=m);
const ORDER=META.map(m=>m.key);
const SHORT={d171:'2018/171',crr:'CRR',c27:'CRR (fr.o.m. 1.1.2027)',d529:'529/2014',d439:'2022/439',dcrd:'CRD',gdod:'EBA GL fallissemang',d930:'2021/930',gpd:'EBA GL PD/LGD',gdt:'EBA GL nedgångs-LGD',hval:'EBA handbok validering'};
const PUNKT=new Set(['gdod','gpd','gdt','hval','gcrm']), EBAD=new Set(['gdod','gpd','gdt','hval','gcrm']);
const BOXN={fb:'Focus box',cb:'Context box',ib:'Interaction box'};
function boxLabel(rest){
  const m=/^(fb|cb|ib)(\d+)(?:-0-(\d+|[a-z]))?$/.exec(rest);
  if(m)return BOXN[m[1]]+' '+m[2]+(m[3]?(/^\d/.test(m[3])?' punkt ':' led ')+m[3]:'');
}
const FORMAL={d171:'delegerad förordning (EU) 2018/171',crr:'förordning (EU) nr 575/2013',c27:'förordning (EU) nr 575/2013',d529:'delegerad förordning (EU) nr 529/2014',d439:'delegerad förordning (EU) 2022/439',dcrd:'direktiv 2013/36/EU',gdod:'EBA:s riktlinjer om tillämpningen av definitionen av fallissemang (EBA/GL/2016/07, ändrade genom EBA/GL/2026/05)',d930:'delegerad förordning (EU) 2021/930',gpd:'EBA:s riktlinjer för PD-skattning, LGD-skattning och hantering av fallerade exponeringar (EBA/GL/2017/16)',gdt:'EBA:s riktlinjer för skattning av LGD som är rimlig vid en ekonomisk nedgång (EBA/GL/2019/03)',hval:'EBA:s tillsynshandbok om validering av riskklassificeringssystem enligt internmetoden (EBA/REP/2023/29)'};
const supplements=META.filter(m=>m.unitLabels);
for(const m of supplements){
  SHORT[m.key]=m.short;
  FORMAL[m.key]=m.celex ? (m.key==='i100'?'genomförandeförordning':'delegerad förordning')+' (EU) '+m.short :
    m.key==='ecb'?'ECB guide to internal models (juni 2026)':'EBA:s riktlinjer om kreditriskreducering (EBA/GL/2020/05)';
}
EXTM.forEach(m=>{SHORT[m.key]=m.name;FORMAL[m.key]=m.name.charAt(0).toLowerCase()+m.name.slice(1)});
const store={get(k,d){try{const v=localStorage.getItem('rl.'+k);return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem('rl.'+k,v);return true}catch(e){return false}}};
let active=null,toolsUI=null,ecbMap=null;

/* ---------- labels ---------- */
function splitId(id){const m=/^(crr|c27|d529|d439|dcrd|gdod|d930|d171|gpd|gdt|hval|ecb|d598|d183|i100|gcrm|x\d{5}[A-Z]\d{4})-(.*)$/.exec(id||'');return m?{doc:m[1],rest:m[2]}:null}
function subLabel(parts){ // parts after article: [para, pt, sub...]
  let s='';
  if(!parts.length) return s;
  const [p,...pts]=parts;
  if(p && p!=='0') s+='.'+p;
  pts.forEach((x,i)=>{ if(/^\d/.test(x)) s+='.'+x; else s+=' '+x+(i>0&&/^[ivx]+$/.test(x)?')':''); });
  return s;
}
function label(id){
  const point=ecbMap?.points.get(id);
  if(point)return point.chapter+(point.section?' · avsnitt ':' · punkt ')+point.n;
  if(listNames.has(id))return listNames.get(id);
  const st=styckeId.exec(id);if(st)return label(st[1])+' '+styckeSuffix(st);
  if(annexNames.has(id))return annexNames.get(id);
  const sp=splitId(id); if(!sp) return id;
  const r=sp.rest, d=sp.doc;
  if(r==='top') return DOC[d]?(DOC[d].card||DOC[d].tab):(EXTD[d]?EXTD[d].name:d);
  if(Object.hasOwn(DOC[d]?.unitLabels||{},r))return DOC[d].unitLabels[r];
  if(r==='pre') return 'Ingress och skäl';
  if(r.startsWith('h-')){const el=document.getElementById(id);return el?el.textContent.trim():r}
  if(r.startsWith('fn-')) return 'Fotnot';
  let m;
  if((m=/^b([IVX]+)(?:-(.*))?$/.exec(r))){const parts=m[2]?m[2].split('-'):[];if(parts[0]==='0')parts.shift();return 'Bilaga '+m[1]+(parts.length?' punkt '+parts[0]+(parts.length>1?' '+parts.slice(1).join(' '):''):'')}
  if((m=/^s(\d+)$/.exec(r))) return 'Skäl '+m[1];
  if(d==='hval'&&boxLabel(r)) return boxLabel(r);
  const parts=r.split('-'); const art=parts.shift();
  if(PUNKT.has(d)) return 'Punkt '+art+subLabel(parts);
  return 'Art. '+art+subLabel(parts);
}
function formalRef(id){
  if(listNames.has(id))return listNames.get(id)+' i '+FORMAL[splitId(id).doc];
  const st=styckeId.exec(id);if(st)return formalRef(st[1]).replace(' i ',' '+styckeSuffix(st)+' i ');
  if(annexNames.has(id))return annexNames.get(id).replace('Bilaga','bilaga')+' till '+FORMAL.d529;
  const sp=splitId(id); if(!sp) return '';
  const r=sp.rest; let m;
  if(r==='top') return FORMAL[sp.doc];
  if(ecbMap?.points.has(id)||Object.hasOwn(DOC[sp.doc]?.unitLabels||{},r)||r.startsWith('h-'))return label(id)+' i '+FORMAL[sp.doc];
  if((m=/^b([IVX]+)(?:-(.*))?$/.exec(r))){const parts=m[2]?m[2].split('-'):[];if(parts[0]==='0')parts.shift();return (parts.length?'punkt '+parts[0]+(parts.length>1?' '+parts.slice(1).join(' '):'')+' i ':'')+'bilaga '+m[1]+' till '+FORMAL[sp.doc]}
  if((m=/^s(\d+)$/.exec(r))) return 'skäl '+m[1]+' i '+FORMAL[sp.doc];
  if(sp.doc==='hval'&&boxLabel(r)) return boxLabel(r)+' i '+FORMAL[sp.doc];
  const parts=r.split('-'); const art=parts.shift();
  if(PUNKT.has(sp.doc)) return 'punkt '+art+subLabel(parts)+' i '+FORMAL[sp.doc];
  return 'artikel '+art+subLabel(parts)+' i '+FORMAL[sp.doc];
}
function unitOf(el){return el.closest('.art,.rct,.dochead,h2.hd')}
function titleOf(el){const u=el&&el.closest('.art');if(!u)return '';const t=u.querySelector('.ast');return t?t.textContent:''}


/* ---------- startsida ---------- */
const HOMEINFO={
  d171:{tag:'Delegerad förordning (RTS)',cls:'bind',status:'Bindande och direkt tillämplig. Om tröskeln för förfallna kreditförpliktelser.',links:[]},
  crr:{tag:'Förordning',cls:'bind',status:'Bindande och direkt tillämplig',links:[['crr-142','Internmetoden, art. 142–191'],['crr-178','Art. 178 Fallissemang'],['crr-4','Art. 4 Definitioner']]},
  d529:{tag:'Delegerad förordning (RTS)',cls:'bind',status:'Bindande och direkt tillämplig',links:[['d529-2','Art. 2 Ändringskategorier'],['d529-bI','Bilaga I']]},
  d439:{tag:'Delegerad förordning (RTS)',cls:'bind',status:'Bindande och direkt tillämplig',links:[['@map','Granskningskarta']]},
  dcrd:{tag:'Direktiv',cls:'',status:'Bindande för medlemsstaterna; gäller i Sverige genom genomförandelagstiftningen',links:[['dcrd-101','Art. 101 Löpande översyn'],['dcrd-78','Art. 78 Riktmärkning'],['dcrd-3','Art. 3 Definitioner']]},
  gdod:{tag:'EBA-riktlinjer',cls:'soft',status:'Inte rättsligt bindande; myndigheter och institut ska söka följa dem (art. 16 i förordning 1093/2010). ',links:[['gdod-h-sct_4','Förfallen betalning'],['gdod-h-sct_5','Osannolikhet för betalning'],['gdod-h-sct_7','Återgång till ej fallerande']]},
  d930:{tag:'Delegerad förordning (RTS)',cls:'bind',status:'Bindande och direkt tillämplig',links:[]},
  gpd:{tag:'EBA-riktlinjer',cls:'soft',status:'Inte rättsligt bindande; myndigheter och institut ska söka följa dem (art. 16 i förordning 1093/2010). Gäller fr.o.m. 1.1.2021.',links:[]},
  gdt:{tag:'EBA-riktlinjer',cls:'soft',status:'Inte rättsligt bindande; myndigheter och institut ska söka följa dem (art. 16 i förordning 1093/2010). Gäller fr.o.m. 1.1.2021.',links:[]},
  hval:{tag:'EBA-handbok (endast engelska)',cls:'soft',status:'Inte rättsligt bindande; tillsynspraxis för behöriga myndigheter, skapar inga nya krav för instituten',links:[]}
};
for(const m of supplements)HOMEINFO[m.key]={tag:m.tag,cls:m.celex?'bind':'soft',status:m.status,links:[]};
const HOMEEVENTS=[
  {d:'2026-10-19',t:'EBA/GL/2026/05 ändrar riktlinjerna om fallissemangsdefinitionen (factoring, anståndsåtgärder)',id:'gdod-top'},
  {d:'2026-07-11',t:'Senaste konsoliderade versionen av CRD i läsaren',id:'dcrd-top'},
  {d:'2027-01-11',t:'Ny konsolidering av CRD, främst filialer till tredjelandsinstitut. Jämför 206 artiklar och två bilagor.',id:'crd2027-21c'}
];
function homeCount(k){return (k==='dcrd'&&crdNow()?CRD27.order.filter(a=>CRD27.sv[a].added).length:0)+$$('#doc-'+k+' .art').filter(a=>!a.closest('.enside')&&!a.classList.contains('anx')&&!a.classList.contains('glbox')&&inVer(a)).length}
function homeBoxes(k){return $$('#doc-'+k+' .art.glbox').length}
function renderHome(){
  const box=$('#doc-home'); if(!box) return;
  const tv=todayV(), tvl=VLAB[tv], iso=isoToday();
  const nxt=CRRV.list.find(c=>c.frm>iso);
  const ev=CRRV.list.filter(c=>c.v!==CRRV.list[0].v).map(c=>({d:c.frm,t:'CRR · ny konsolidering ('+c.label+')',v:c.v})).concat(HOMEEVENTS).sort((a,b)=>a.d<b.d?1:-1);
  let h='<div class="hm"><section class="hero"><h1>Regelverket för interna metoder</h1>'+
    '<figure class="home-ring"><blockquote>”En metod att klassa dem alla,<br>en metod att vikta dem,<br>en metod att samla dem alla<br>och i Excels mörker binda dem.”</blockquote><figcaption>Sagan om internmetoden</figcaption></figure><div id="homesearch"></div>'+
    '</section>';
  h+='<h2>Rättskällor</h2><div class="grid">';
  META.forEach(m=>{const I=HOMEINFO[m.key]||{tag:'',status:'',links:[]};const n=homeCount(m.key);
    const ver=m.key==='crr'?('Lydelse '+VLAB[CV].label+' · sju lydelser 2024–2027'):m.key==='dcrd'&&crdNow()?'Konsoliderad 11.1.2027 (02013L0036-20270111)':m.version;
    h+='<article class="src"><span class="tag '+(I.cls||'')+'">'+esc(I.tag)+'</span><h3><a href="#'+m.key+'-top">'+esc(m.card||m.tab)+'</a></h3><p class="full">'+esc(m.full)+'</p>'+
      '<dl><dt>Version</dt><dd>'+esc(ver)+'</dd><dt>Status</dt><dd>'+esc(I.status)+'</dd><dt>Omfattning</dt><dd>'+n+(m.key==='ecb'?' PDF-sidor':PUNKT.has(m.key)?' punkter':' artiklar')+(homeBoxes(m.key)?' och '+homeBoxes(m.key)+' rutor':'')+'</dd></dl>'+
      '<div class="go"><a class="pri" href="#'+m.key+'-top">Öppna</a></div></article>'});
  h+='</div><div class="two"><section class="panel"><h2>Ändringar och tillämpningsdatum</h2><ol class="tl">'+
    ev.slice(0,8).map(e=>{const cls=e.d<=iso?'past':(e===ev.filter(x=>x.d>iso).slice(-1)[0]?'next':'');
      const tx=esc(e.t)+(e.d>iso?' <small>(kommande)</small>':'');
      const lk=e.v?'<a href="#crr-top" data-hv="'+e.v+'">'+tx+'</a>':(e.id?'<a href="#'+e.id+'">'+tx+'</a>':tx);
      return '<li class="'+cls+'"><span class="d">'+esc(fmtD(e.d))+'</span><span>'+lk+'</span></li>'}).join('')+'</ol></section>';
  const nn=Object.keys(NOTES||{}).length, np=$$('#pinlist .card').length;
  h+='<section class="panel"><h2>Ditt arbete</h2><div class="ws">'+
    '<button type="button" data-hm="work">Arbetsytor <span class="n">›</span></button>'+
    '<button type="button" data-hm="research">Källregister <span class="n">›</span></button>'+
    '<button type="button" data-hm="date">Datum och kommande regler <span class="n">›</span></button>'+
    '<button type="button" data-hm="quality">Kvalitetsrapport <span class="n">›</span></button>'+
    '<button type="button" data-hm="notes">Anteckningar <span class="n">'+nn+'</span></button>'+
    '<button type="button" data-hm="pins">Fästa bestämmelser <span class="n">'+np+'</span></button>'+
    '<button type="button" data-hm="map">Granskningskarta CRR och RTS 2022/439 <span class="n">›</span></button>'+
    '<button type="button" data-hm="info">Om läsaren, källor och kortkommandon <span class="n">›</span></button></div></section></div>';
  h+='<footer><p class="foot">Källor: Europeiska unionens publikationsbyrå (EUR-Lex), svenska och engelska språkversioner, samt Europeiska bankmyndigheten (EBA). Konsoliderade texter är dokumentationshjälpmedel utan rättslig verkan; endast texterna i EUT är giltiga. Riktlinjerna är sammanställda i läsaren eftersom EBA inte har publicerat någon konsoliderad text. En fristående offlinefil kan sparas från webbversionen. Anteckningar sparas bara i den här webbläsaren.</p>'+
    '<details class="home-meta"><summary><span>Versionsinfo</span><span class="home-meta-current'+(CV!==tv?' warnv':'')+'">'+esc(VLAB[CV].label)+(CV!==tv?' (annat datum)':'')+'</span></summary><dl class="today" aria-label="Versionsuppgifter"><div><dt class="lab">CRR efter dagens datum i paketet</dt><dd>'+esc(tvl.label)+'</dd></div>'+
    '<div><dt class="lab">Visas nu</dt><dd class="'+(CV!==tv?'warnv':'')+'">'+esc(VLAB[CV].label)+(CV!==tv?' (annat datum)':'')+'</dd></div>'+
    (nxt?'<div><dt class="lab">Nästa CRR-lydelse</dt><dd>fr.o.m. '+esc(fmtD(nxt.frm))+'</dd></div>':'')+
    '<div><dt class="lab">Källkontroll</dt><dd>'+esc(DATES.checked)+'</dd></div></dl></details>'+
    '<p class="foot">'+esc(buildLabel)+'</p>'+
    '</footer></div>';
  const sw=$('#searchwrap');box.innerHTML=h;
  if(active==='home') window.irkJul?.render(store);
   if(active==='home'&&sw) $('#homesearch').appendChild(sw);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#doc-home [data-hm]');
  if(b){const k=b.dataset.hm;
    if(k==='work')workDialog()
    else if(k==='research')researchLinks()
    else if(k==='date')dateDialog()
    else if(k==='quality')quality()
    else if(k==='notes'){showDoc('crr');openNotesView()}
    else if(k==='pins'){showDoc('crr');history.replaceState(null,'','#crr-top');showPins(true)}
    else if(k==='map'){showDoc('d439');history.replaceState(null,'','#d439-top');$('#bmap').click()}
    else if(k==='info'){$('#binfo').click()}
    return}
  const v=e.target.closest('#doc-home [data-hv]');
  if(v){setVersion(v.dataset.hv,true)}
});

/* ---------- tabs / docs ---------- */
// Samma CRR, läsläge och lokala data i båda ingångarna. Endast CRR har portalmenyn.
const bankratt=new URLSearchParams(location.search).get('portal')==='bankratt';
const irkTitle=document.title;
function portalHeader(k){
  if(!bankratt)return;
  const inPortal=Object.hasOwn(portalActs,k);
  $('#bankratt').hidden=!inPortal;
  document.documentElement.toggleAttribute('data-bankratt',inPortal);
  applyAppearance();
  if(inPortal){
    const [name,code]=portalActs[k],link=$('#bankratt .act');
    const title=name+' ('+code+')';
    link.href='#'+k+'-top';
    link.title=title+' – till början';
    link.setAttribute('aria-label',link.title);
    link.innerHTML='<span>'+name+' (</span>'+code+'<span>)</span>';
    $('#bankratt .portal a:last-child').hash=k==='crr'?'faq-crr':'faq';
    document.title=title+' · Bankrätt';
  }else document.title=irkTitle;
  $('#otherActs').setAttribute('aria-expanded','false');
}
function buildTabs(){
  const t=$('#tabs');
  if(bankratt)$('#otherActs').onclick=function(){
    this.setAttribute('aria-expanded',String(this.getAttribute('aria-expanded')!=='true'));
    setBarH();
  };
  {const b=document.createElement('button');b.type='button';b.className='home';b.textContent='Start';b.dataset.doc='home';b.setAttribute('role','tab');b.title='Startsida';b.onclick=()=>{location.hash='start'};t.appendChild(b)}
  META.forEach(m=>{const b=document.createElement('button');b.type='button';b.textContent=m.tab;b.dataset.doc=m.key;b.setAttribute('role','tab');b.title=m.full;b.onclick=()=>{showDoc(m.key);location.hash=m.key+'-top'};t.appendChild(b)});
}
function showDoc(k){
  clearAmendment();
  if(active===k) return;
  toolsUI?.leaving(k);
  const wasHome=active==='home';
  if(k==='home'||k==='tema')$$('.paneTools [aria-pressed=true]').forEach(b=>b.click());
  if(k!=='home'&&k!=='tema'&&splitOn()){clearTimeout(ftT);ftRunId++;}
  active=k;dateNotice();
  $('#q').placeholder=k==='ecb'?'ECB kreditrisk 154 eller ECB sida 37':k==='gcrm'?'t.ex. EBA/GL/2020/05 punkt 26':'t.ex. 178.1 b, CRD 101, GL punkt 23';
  $('#sbart label').textContent=k==='ecb'?'PDF-sida':PUNKT.has(k)?'Punkt':'Artikel';
  portalHeader(k);
  document.body.classList.toggle('theme-mode',k==='tema');
  document.body.classList.toggle('home',k==='home');
  const sw=$('#searchwrap');
  if(k==='home'){renderHome();$('#homesearch').appendChild(sw);window.scrollTo(0,0)}
  else if(wasHome){$('#tabs').after(sw)}
  $$('#content>.doc').forEach(d=>d.hidden=d.dataset.doc!==k);
  $$('#tocs .toc').forEach(d=>d.hidden=d.dataset.doc!==k);
  $$('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.doc===k));
  if(k==='tema'){$('#crumb').textContent='IRK › Rättsfrågor'}
  syncLeftPane(true);
  toolsUI?.refresh();dateNotice();setBarH();
  observe();
}

/* ---------- navigation ---------- */
let flashEls=[],flashTimer;
// Använd källans markerade punktgränser. Listled följer sitt inledande
// stycke. Tabeller, formler och oklar struktur ger ingen gissad numrering.
const ordinals='första andra tredje fjärde femte sjätte sjunde åttonde nionde tionde elfte tolfte trettonde fjortonde femtonde sextonde sjuttonde artonde nittonde tjugonde'.split(' ');
const styckeId=/^(.*)-st(\d+)(?:-([a-z]))?$/;
function styckeSuffix(st){return styckeName(+st[2])+(st[3]?' '+st[3]:'')}
function styckeName(n){return (ordinals[n-1]||n+':e')+' stycket'}
const CRDDAY='2027-01-11';
function crdNow(day=asAt){return (day||isoToday())>=CRDDAY}
function crdArticle(id){return CRD27.sv[/^(?:S_|en_)*dcrd-(\d+[a-z]*|bI{1,2})(?:-|$)/.exec(id||'')?.[1]]}
// Artiklarna 21c, 47 och 48 fick ny lydelse den 11 januari 2027.
function crdPast(id){const data=crdArticle(id);return !!data&&!data.reuse&&!data.added}
function languageNotice(id,v){
 if(v==='20240709'&&/^crr-181(?:-1(?:-|$)|$)/.test(id)){
   return 'CRR 181.1 den 9 juli 2024. Den engelska konsolideringen har tre ytterligare stycken efter led j. Kontrollera ändringsakten och tillämpningsdagen i EUT.'
 }
 return ''
}
function showLanguageNotice(box,id,v){
 $('.languageNotice',box)?.remove();
 $('.refNotice',box)?.remove();
 if(v>='20250101'&&['d439-47','gpd-147','crr-181'].includes(id)){
   const note=document.createElement('small');note.className='refNotice';
   note.textContent='Redaktionell anmärkning · Artikel 47 i 2022/439 och punkt 147 a och e i EBA/GL/2017/16 anger artikel 181.2 andra stycket. I vald CRR-lydelse finns kravet på observationsperiod i tredje stycket.';
   box.append(note)
 }
 const sourceWarning={
   'crr-472':'Punkt 1 gäller 2014–2017. Artikel 468.4 har fått ett annat innehåll. Förhandsvisningen länkar till en äldre lydelse.',
   'd439-70':'Led i iii hänvisar till en äldre indelning av CRR 152. Jämför punkt 8 om beräkningar som utförs av tredje part.',
   ...(v>='20250101'?{
     'd439-62':'I punkt 4 a anges CRR 154.4 d och e. I vald lydelse finns motsvarande villkor i 147.5a d och e.',
     'd439-8':'Punkterna 1 och 2 hänvisar till en äldre lydelse av CRR 150.1. Jämför även andra stycket i den valda lydelsen.',
     'd439-7':'CRR 148.5 har utgått. Kontrollera även övergångsreglerna för aktieexponeringar i CRR 495.',
     'd529-7b':'Hänvisningen till CRR 363.3 gäller marknadsrisk. Kontrollera tidsgränsen i CRR 520a.'
   }:{})
 }[id];
 if(sourceWarning){
   const note=document.createElement('small');note.className='refNotice';
   note.textContent='Redaktionell anmärkning · '+sourceWarning;box.append(note)
 }
 const message=languageNotice(id,v);
 if(!message)return;
 const info=document.createElement('small');info.className='languageNotice';info.textContent=message;box.append(info)
}
// Kontrollerade undantag där en tabell, en formel eller en upprepad
// ledbeteckning gör att det inte går att räkna alla p-element som stycken.
// Vid ny struktur lämnas målet öppet för förnyad källkontroll.
function reviewedHeads(lead,parts){
 const id=lead.id.replace(/^en_/,'');
 if(!['crr-125-2','crr-126-2','crr-325bf-6','crr-72e-4','crr-473a-1'].includes(id))return null;
 const shape=parts.map(n=>n.matches('.np')?'N':n.matches('.pt')?'L':n.matches('table.t0')?'T':
   n.matches('.c')&&n.querySelector('table.t1')?'C':n.matches('p')?(n.textContent.trim()?'P':'_'):'?').join('');
 if(id==='crr-125-2'||id==='crr-126-2'){
   // Tabell 1 ligger efter andra stycket. Undantaget med led a och b är det tredje.
   if(shape==='NP_CPLL'&&/^(Genom undantag|By way of derogation)/.test(parts[4].textContent.trim()))
     return [lead,parts[1],parts[4]]
 }else if(id==='crr-72e-4'){
   // ”där” och samtliga tio teckenförklaringar hör till formeln.
   if(shape==='NP'+'T'.repeat(10)+'P'&&/^(där|where:)$/i.test(parts[1].textContent.trim()))
     return [lead,parts.at(-1)]
 }else if(id==='crr-325bf-6'){
   if(lead.querySelector('table.t1')&&/^(I exceptionella fall|In extraordinary circumstances)/.test(parts[1]?.textContent.trim())){
     if(shape==='NP')return [lead,parts[1]];
     if(shape==='NPLLP')return [lead,parts[1],parts[4]]
   }
 }else if(id==='crr-473a-1'&&/^NPL_PT{2}[_P]T{7}L_PT{2}[_P]T{7}$/.test(shape)){
   // Två beräkningar med var sin formel och nio förklaringar i andra stycket.
   if([parts[3],parts[16]].every(n=>n.querySelector('img')))return [lead,parts[1]]
 }
 return null
}
function secondList(parts,heads){
 // Led a och b finns redan i första stycket. Behåll de gamla direktlänkarna.
 const list=parts.filter(n=>n.matches('.pt'));
 if(list.length!==2||list.some((n,i)=>n.id||n.querySelector(':scope>.pl')?.textContent.replace(/[()\s]/g,'')!=='ab'[i]))return;
 list.forEach((n,i)=>{
   n.id=heads[1].id+'-'+'ab'[i];n.dataset.styckeLed='1'
 })
}
function addUnnumbered(root,v){
 for(const key of ['dcrd-73','crr-174']){
   const article=root.querySelector('[id="'+key+'"],[id="en_'+key+'"]');
   if(!article||article.querySelector(':scope>[data-stycke]'))continue;
   const content=Array.from(article.children).filter(n=>!n.matches('.at,.mod,.enside'));
   const shape=content.map(n=>n.matches('p:not([id])')?'P':n.matches('.pt')?'L':'?').join('');
   if(key==='dcrd-73'?shape!=='PP':!/^PLLLLLP?$/.test(shape))continue;
   const ps=content.filter(n=>n.matches('p'));
   if(article.id.startsWith('en_')&&+byVersion(key+'-st1',v)?.dataset.total!==ps.length)continue;
   ps.forEach((n,i)=>{n.id=article.id+'-st'+(i+1);n.dataset.stycke=i+1;n.dataset.total=ps.length})
 }
}
function addStycken(root,v){
 addUnnumbered(root,v);
 // I dessa källutdrag ligger hela stycken kvar efter uppräkningen eller
 // inledningen i samma behållare. Använd samma struktur som övriga punkter.
 for(const key of ['crr-150-1','crr-151-8','d171-1-1','dcrd-78-1','dcrd-111-1','crr-468-4']){
   const lead=root.querySelector('[id="'+key+'"],[id="en_'+key+'"]');
   if(!lead||lead.querySelector('[data-stycke]'))continue;
   const parts=$$(':scope>.pb>*',lead);
   const cut=parts.findIndex((n,i)=>i>0&&n.matches('p'));
   if(cut<0||!parts[0].matches('p')||!parts.slice(1,cut).every(n=>n.matches('.pt'))||
      !parts.slice(cut).every(n=>n.matches('p:not([id])')&&n.textContent.trim()&&!n.querySelector('img,table')))continue;
   const rest=parts.slice(cut);
   rest.forEach(n=>n.dataset.p=lead.dataset.p);
   lead.after(...rest)
 }
 // I det engelska utdraget ligger andra stycket av 41.1 i samma behållare
 // som det första. Följ textgränsen efter led b utan att ändra texten.
 const lead41=$('[id="en_crr-41-1"]',root);
 const tail=lead41?.querySelector(':scope>.pb>.pt + p:last-child');
 if(tail?.textContent.trim().startsWith('Those assets used to reduce')){
   tail.dataset.p=lead41.dataset.p;lead41.after(tail)
 }
 for(const lead of $$('.art > [data-ps][id]',root)){
   if(!/^(?:en_)?(?:crr|dcrd|d439|d529|d930|d171)-\d+[a-z]*-\d+[a-z]?$/.test(lead.id)||
     (lead.closest('.enside')&&!root.matches('.enside'))||lead.querySelector('[data-stycke]'))continue;
   const parts=paraGroup(lead).filter(n=>!n.matches('.mod'));
   // I dessa tre punkter ryms hela tabellen/formeln i första stycket i SV
   // och EN. Endast en separat, efterföljande text inleder andra stycket.
   const tableLead=/^(?:en_)?crr-(153-5|92-3|318-1)$/.test(lead.id)&&lead.querySelector('table')&&
     parts[1]?.matches('p')&&parts.slice(2).every(n=>n.matches('.pt'));
   const reviewed=reviewedHeads(lead,parts);
   if(!reviewed&&parts.some(n=>!(n===lead&&tableLead)&&(!n.matches('p,.np,.pt')||n.querySelector('img,table')||
      (n.matches('p')&&!n.textContent.trim())||n.matches('.np')&&$$(':scope>.pb>p',n).length>1)))continue;
   const heads=reviewed||parts.filter(n=>!n.matches('.pt'));
   if(!heads.length||heads[0]!==lead||heads.slice(1).some(n=>n.id))continue;
   if(lead.id.startsWith('en_')){
     const id=lead.id.slice(3);
     const sv=byVersion(id+'-st1',v);
     if(!sv)continue;
     if(Number(sv.dataset.total)!==heads.length){
       // I 02013R0575-20240709 slutar SV 181.1 efter j. ENG har
       // ytterligare tre stycken. Avgränsa bara det gemensamma första.
       if(id!=='crr-181-1'||v!=='20240709'||sv.dataset.total!=='1'||heads.length!==4||
          !lead.querySelector('[id="en_crr-181-1-j"]')||
          !heads.slice(1).every(n=>n.textContent.trim().startsWith('For the purposes of the first subparagraph')))continue;
       heads[1].dataset.stycke='2';
       heads.length=1
     }
   }
   const first=document.createElement('span');first.dataset.total=heads.length;
   (lead.querySelector(':scope>.pn')||lead).prepend(first);
   heads[0]=first;
   heads.forEach((n,i)=>{n.id=lead.id+'-st'+(i+1);n.dataset.stycke=i+1})
   if(reviewed&&/crr-(473a-1|325bf-6)$/.test(lead.id))secondList(parts,heads)
 }
 indexLists(root)
}
// Upprepade bokstäver måste knytas till rätt stycke. Andra uppräkningar
// saknar egna nummer. Använd då en uttrycklig läsposition inom föräldern.
const listNames=new Map(),listSearch=new Map();
const listNorm=q=>q.toLowerCase().replace(/\b([ivx]+)\)?\.(?=\d)/g,'$1 ').replace(/[\s,()]+/g,' ').trim();
function listName(id,text){
  listNames.set(id,text);
  const doc=splitId(id).doc,key=({gpd:'EBA/GL/2017/16',hval:'EBA/REP/2023/29',dcrd:'CRD',d529:'529/2014',crr:'CRR'})[doc];
  const name=listNorm(key+' '+text.replace(/^artikel |^punkt /i,''));
  const targets=listSearch.get(name)||new Set();targets.add(id);listSearch.set(name,targets)
}
function indexLists(root){
  const pos=new Map();
  for(const node of $$('.art:not(.rct) .pt:not([id])',root)){
    const article=node.closest('.art');
    if(article.closest('.extdoc,.amd,.amold,.enside')&&!root.matches?.('.enside'))continue;
    const prefix=article.id.startsWith('en_')?'en_':'',unit=article.id.slice(prefix.length);
    const mark=node.querySelector(':scope>.pl')?.textContent.replace(/[.()\s]/g,'');
    const parent=node.parentElement.closest('[id]')?.id.slice(prefix.length);
    if(!mark||!parent)continue;
    const put=(id,text)=>{
      if(article.querySelector('[id="'+prefix+id+'"]'))return;
      node.id=prefix+id;
      if(text&&!prefix)listName(id,text)
    };
    if(mark==='—'&&/^(?:crr-(?:84|85|87|122a|153|427|501a)|d529-(?:4|6)|dcrd-94)$/.test(unit)){
      const no=(pos.get(parent)||0)+1;pos.set(parent,no);
      put(parent+'-ss'+no,label(parent).replace(/^Art\. /,'Artikel ')+' strecksats '+no);continue
    }
    if(/^(?:viii|xiii)$/.test(mark)&&/^(?:crr-427-1-b|crr-433a-1-b|gpd-37-0-a)$/.test(parent)){
      put(parent+'-'+mark);continue
    }
    if(/^(?:crr-47a|crr-72e|crr-124|crr-162|crr-197|crr-430|dcrd-88|dcrd-104a)$/.test(unit)){
      let head=node.previousElementSibling;
      while(head?.matches('.mod,.pt'))head=head.previousElementSibling;
      if(head?.dataset.stycke&&head.dataset.p===node.dataset.p&&/^[abc]$/.test(mark)){
        put(head.id.slice(prefix.length)+'-'+mark);node.dataset.styckeLed='1'
      }
      continue
    }
    const n=pos.get(unit)||0;pos.set(unit,n+1);
    if(/^(crr-123|crr-198|crr-316)$/.test(unit)&&/^[abc]$/.test(mark)){
      const p=unit==='crr-316'?'-1':unit==='crr-198'?'-2':'';
      put(unit+p+'-lista2-'+mark,'Artikel '+unit.slice(4)+p.replace('-','.')+' andra uppräkningen '+mark)
    }else if(unit==='crr-520'){
      const block=['50b','50b','50c.1','50c.1','50c.1','50c.1','50c.3','50c.3','50c.3','50d','50d','50d'][n];
      if(block&&mark==='ababceabcabc'[n])put(unit+'-0-1-emir'+block.replace('.','-')+'-'+mark,
        'Artikel 520.1 ändring av artikel '+block+' '+mark)
    }else if(/^hval-(ib4|fb8|fb9|ib12)$/.test(unit)){
      // I Focus box 9 finns en ny numrering även inuti den andra listan.
      const list=unit==='hval-fb9'?[3,3,4,4,5,5,5,6,6,6,6][n]:2;
      if(list&&/^[1-4]$/.test(mark))put(unit+'-lista'+list+'-'+mark,
        label(unit)+' lista '+list+' punkt '+mark)
    }
  }
}
function styckeParts(el){
 const start=el.dataset.stycke==='1'?el.closest('[data-ps]')||el:el;
 const items=[start];let n=start.nextElementSibling;
 while(n&&n.dataset.p===start.dataset.p&&!n.dataset.ps&&!n.dataset.stycke&&!n.matches('.gs,.enside')){
   items.push(n);n=n.nextElementSibling
 }
 return items
}

function paraGroup(el){
  if(el.dataset.stycke)return styckeParts(el);
  if(el.dataset.styckeLed){
    const group=[el];let n=el.nextElementSibling;
    while(n&&n.dataset.p===el.dataset.p&&!n.dataset.ps&&!n.dataset.stycke&&!n.matches('.pt,.mod,.gs,.enside')){
      group.push(n);n=n.nextElementSibling
    }
    return group
  }
  // I bland annat CRR 153.1 iii ligger den aviserade formeln efter ledets sluttagg.
  if(el.matches('.pt')&&el.textContent.trimEnd().endsWith(':')){
    const parts=[el];let n=el.nextElementSibling;
    while(n?.matches('p:not([id]):not([data-ps])')&&!n.textContent.trim()&&n.querySelector('img')){
      parts.push(n);n=n.nextElementSibling
    }
    return parts
  }
  if(!el.dataset.ps) return [el];
  const p=el.dataset.p, out=[el]; let n=el.nextElementSibling;
  while(n && n.dataset.p===p && !n.dataset.ps&&!n.classList.contains('gs')){out.push(n);n=n.nextElementSibling}
  return out;
}
function go(id,opts={}){
  clearAmendment();
  if(id.startsWith('crd2027-'))return showCrdComparison(id.slice(8));
  if(id.startsWith('ebapdf-'))return ebaView(id);
  if(id.startsWith('ecb-find-')){
    if(!go('ecb-top',opts))return false;
    return ecbMap.openTopic(id.slice(9),CV);
  }
  if(id.startsWith('larobok-irk')&&window.irkBook){if(active!=='home'&&active!=='tema')openStart();return window.irkBook.open(id)}
  if(locks[0]&&splitOn())return toast('Lås upp den första rutan för att byta läsposition');
  if(id==='temakartor'||id==='tema-fragor')id='rattsfragor';
  const el=id.startsWith('bilaga-')?themeAnnex.get(id.slice(7)):document.getElementById(id);
  if(!el){
    const base=styckeId.exec(id)?.[1];
    if(base&&document.getElementById(base)){
      toast('Stycket kan inte avgränsas. Visar '+label(base)+'.');return go(base,opts)
    }
    toast('Hittade inte '+id);return false
  }
  if(el.closest('.extdoc')){pin(id);return true}
  if(!inVer(el)){pin(id);toast(label(id)+' ingår inte i vald CRR-lydelse. Visas i sidopanelen.');return true}
  const d=el.closest('.doc'); if(d)showDoc(d.dataset.doc);
  if(DOC[active])toolsUI?.switchPane(0);
  remember(0,el.id,opts.offset);
  if(splitOn()&&$('#linkRTS')?.checked&&!locks[1]&&asDoc(id)==='crr'){const r=blFor(artOf(id),'439')[0];if(r)spGo(r.src?.id||r.sa.id);else toast('Ingen automatisk träff i 2022/439. Andra rutan är oförändrad.')}
  closePops();
  if(d?.dataset.doc==='tema')window.irkGuides.show(el);
  let det=el.closest('details'); while(det){det.open=true;det=det.parentElement.closest('details')}
  const today=!opts.mark&&crdTodayTarget(el);
  if(today){
    place(today,false,opts.offset??11);
    flashEls.forEach(e=>e.classList.remove('hlt'));flashEls=[$('h3',today)||today];flashEls[0].classList.add('hlt');
    clearTimeout(flashTimer);flashTimer=setTimeout(()=>flashEls[0].classList.remove('hlt'),2600);
    return true
  }
  if(crdPast(el.id))unitOf(el)?.classList.add('crdOpen');
  place(el,false,opts.offset??11);
  flashEls.forEach(e=>e.classList.remove('hlt'));
  if(d?.dataset.doc==='tema')return true;
  flashEls=el.matches('#doc-ecb strong[id]')?[el.parentNode]:el.classList.contains('art')?[el]:paraGroup(el);
  flashEls.forEach(e=>e.classList.add('hlt'));
  clearTimeout(flashTimer);
  flashTimer=setTimeout(()=>flashEls.forEach(e=>e.classList.remove('hlt')),2600);
  if(opts.mark) markTerms(unitOf(el)||el,opts.mark);
  return true;
}
function openStart(){
  if(!location.hash){
    const u=new URL(location.href);u.hash='start';history.replaceState(history.state,'',u);
  }
  showDoc('home');
  window.scrollTo(0,0);
  requestAnimationFrame(()=>{if(location.hash==='#start')window.scrollTo(0,0)});
}
// Native hopp skapar ett nytt fragment utan tillstånd. En återbesökt
// historikpost har däremot en egen läsvy, även när bara datumet skiljer.
let restoredAddress='';
function recordHistory(view){
 history.replaceState({reading:linkFor(view)},'',location.href)
}
function historyView(){
 if($('#action[open] :is(#ecb-topic,#ecb-map)')&&!location.hash.startsWith('#ecb-find-'))$('#action').close();
 if($('#action[open] #ebaPages')&&!location.hash.startsWith('#ebapdf-'))$('#action').close();
 if($('#action[open] #crdCompare')&&!location.hash.startsWith('#crd2027-'))$('#action').close();
 const v=history.state?.reading&&parseView(history.state.reading);
 if(!v)return;
 restoredAddress=location.href;
 restoreView(v)
}
window.addEventListener('popstate',historyView);
window.addEventListener('hashchange',()=>{
 if($('#action[open] :is(#ecb-topic,#ecb-map)')&&!location.hash.startsWith('#ecb-find-'))$('#action').close();
 if($('#action[open] #ebaPages')&&!location.hash.startsWith('#ebapdf-'))$('#action').close();
 if($('#action[open] #crdCompare')&&!location.hash.startsWith('#crd2027-'))$('#action').close();
 if(restoredAddress===location.href&&history.state?.reading){restoredAddress='';return}
 restoredAddress='';
 if(location.protocol==='file:'&&location.hash.startsWith('#?')){
   const view=parseView(location.href);if(view){recordHistory(view);return restoreView(view)}
 }
 const id=decodeURIComponent(location.hash.slice(1));
 if(!id||id==='start'){openStart();recordHistory({a:'start',v:CV,sv:+parOn(),d:asAt});return}
 if(go(id)&&legalID(id)){
   const view=onlyView();view.a=id;view.lx=11;
   if(view.en)view.en=view.en.replace('l','');
   if(asAt||location.search.includes('v='))replaceViewURL(view);else recordHistory(view)
 }
});
window.addEventListener('pageshow',e=>{if(e.persisted&&(!location.hash||location.hash==='#start'))openStart()});

/* ---------- fragments for popup / pins ---------- */
function stripIds(n){if(n.querySelectorAll){$$('.enside',n).forEach(e=>e.remove());$$('[data-pm]',n).forEach(e=>{e.style.marginTop='';delete e.dataset.pm});if(n.classList)n.classList.remove('parv');if(n.style)n.style.minHeight=''}
  $$('.refNotice',n).forEach(e=>e.remove());
  n.removeAttribute&&n.removeAttribute('id');$$('[id]',n).forEach(e=>e.removeAttribute('id'));$$('.hlt',n).forEach(e=>e.classList.remove('hlt'));if(n.classList)n.classList.remove('hlt');$$('mark.ft',n).forEach(m=>m.replaceWith(m.textContent));return n}
function byVersion(id,v=CV){return id.startsWith('crr-')&&v!==CV?crrRoot(v).querySelector('#'+CSS.escape(id)):document.getElementById(id)}
function crrRoot(v){
  if(v===versionRootKey&&versionRoot)return versionRoot;
  const root=crrBase.cloneNode(true), map=VMAP[v]||{};
  for(const el of $$('[id]',root)){if(map[el.id])el.outerHTML=map[el.id]}
  addStycken(root,v);
  alignReferences(root,id=>id.startsWith('crr-')?root.querySelector('#'+CSS.escape(id)):document.getElementById(id),v);
  updateVersionHeader(root.querySelector('#crr-top'),v);
  versionRoot=root;versionRootKey=v;return root
}
function fragment(id,lang,v=CV,day=asAt){
  let el, enExact=true;
  if(lang==='en'){const r=enEl(id,v,day); if(!r) return null; el=r.el; enExact=r.exact}
  else el=id.startsWith('gdod-')?glUnit(id,day):byVersion(id,v);
  if(el&&lang!=='en')linkUnit(el.closest('.art,.rct'),v);
  let upNote=null;
  if(!el && lang!=='en'){let c=id;while(!el&&c.lastIndexOf('-')>c.indexOf('-')){c=c.slice(0,c.lastIndexOf('-'));if(/-0$/.test(c))c=c.slice(0,-2);el=c.startsWith('gdod-')?glUnit(c,day):byVersion(c,v)} if(el) upNote='Den angivna underindelningen ('+label(id)+') finns inte i vald lydelse. Närmaste befintliga nivå visas.'}
  if(!el) return null;
  const box=document.createElement('div');
  let crumb='';
  if(el.classList.contains('dochead')){box.appendChild(stripIds(el.cloneNode(true)))}
  else if(el.classList.contains('fnr')){const p=el.closest('p');box.appendChild(stripIds((p||el).cloneNode(true)))}
  else if(el.matches('h2.hd')){box.appendChild(stripIds(el.cloneNode(true)));
    const toc=$('.toc a[href="#'+CSS.escape(id)+'"]'); if(toc){const li=toc.parentElement;const ul=li.querySelector('ul');if(ul){const c=document.createElement('div');c.className='ctxp';c.style.fontFamily='var(--font)';c.style.fontSize='13px';c.innerHTML=Array.from(ul.children).slice(0,60).map(x=>{const a=x.querySelector('a');return '<div><a class="x" href="'+a.getAttribute('href')+'">'+a.innerHTML+'</a></div>'}).join('');box.appendChild(c)}}}
  else if(el.classList.contains('art')||el.classList.contains('rct')){box.appendChild(stripIds(el.cloneNode(true)))}
  else if(el.dataset.ps||el.dataset.stycke){paraGroup(el).forEach(e=>box.appendChild(stripIds(e.cloneNode(true))))}
  else if(el.classList.contains('pt')){
    // show the lead-in sentence of the paragraph for context
    const top=el.closest('[data-p]');
    if(top && top!==el){const lead=top.classList.contains('np')?top.querySelector('.pb>p'):(top.tagName==='P'?top:null);
      if(lead && !lead.closest('.pt')){const c=stripIds(lead.cloneNode(true));c.classList.add('ctxp');if(top.classList.contains('np')){const pn=top.querySelector('.pn');if(pn)c.insertBefore(document.createTextNode(pn.textContent+' '),c.firstChild)}box.appendChild(c)}}
    // parent points for nested
    const chain=[];let a=el.parentElement&&el.parentElement.closest('.pt');while(a){chain.unshift(a);a=a.parentElement.closest('.pt')}
    chain.forEach(pp=>{const c=document.createElement('div');c.className='pt ctxp';c.innerHTML='<span class="pl">'+pp.querySelector('.pl').textContent+'</span><div class="pc">'+((pp.querySelector('.pc>p')||{}).innerHTML||'')+'</div>';stripIds(c);box.appendChild(c)});
    paraGroup(el).forEach(n=>box.append(stripIds(n.cloneNode(true))));
  }
  else box.appendChild(stripIds(el.cloneNode(true)));
  if(inVer(el,v))for(const n of $$('[data-vn]',box)){
    if(inVer(n,v))n.removeAttribute('data-vn');else n.remove()
  }
  const u=el.closest('.art');
  const diff={
    'gpd-28':'I EBA:s engelska PDF står 575/2031 och i den svenska 575/2013. Länken går till CRR enligt den svenska texten.',
    'gpd-193':'EBA:s svenska PDF anger artikel 54.1 a och den engelska artikel 54.1. Hänvisningen avser utkastet till tekniska standarder.'
  }[id];
  if(diff)box.prepend(noteEl(diff));
  if(languageNotice(id,v))box.prepend(noteEl(languageNotice(id,v)));
  if(upNote) box.insertBefore(noteEl(upNote),box.firstChild);
  if(lang==='en'){
    if(!enExact) box.insertBefore(noteEl('Det går inte att säkert koppla underindelningen till den engelska texten. En överordnad nivå visas.'),box.firstChild);
  } else if(!inVer(el,v)){
    const n=noteEl('Ingår inte i vald CRR-lydelse ('+VLAB[v].label+'). Texten nedan gäller i lydelsen '+vnText(el)+'.');n.classList.add('vnote');box.insertBefore(n,box.firstChild);
  }
  return {id,version:splitId(id)?.doc==='crr'?(inVer(byVersion(id,v)||el,v)?v:null):undefined,contextVersion:v, lang:lang||'sv', label:(SHORT[splitId(id).doc]||'')+' · '+label(id), title:u?(u.querySelector('.ast')||{}).textContent||'':'', node:box};
}


/* ---------- CRR-lydelser ---------- */
let CV=CRRV.base;
const VLAB={}; CRRV.list.forEach(c=>VLAB[c.v]=c);
(function(){const st=document.createElement('style');st.textContent=CRRV.list.map(c=>'body.cv'+c.v+' [data-vn]:not([data-vn~="'+c.v+'"])').join(',')+'{display:none!important}';document.head.appendChild(st)})();
function isoToday(){const t=new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
function todayV(){const d=isoToday();let v=CRRV.list[0].v;CRRV.list.forEach(c=>{if(d>=c.frm)v=c.v});return v}
// Ett sparat val gäller tills nästa lydelse träder i kraft. Därefter visas dagens lydelse.
function saveVersion(key,v){store.set(key,v);store.set(key+'.idag',todayV())}
function savedVersion(key){const v=store.get(key,'');return VLAB[v]&&store.get(key+'.idag','')===todayV()?v:null}
function fmtD(iso){const [y,m,d]=iso.split('-');return (+d)+'.'+(+m)+'.'+y}
function inVer(el,v=CV){const h=el&&el.closest&&el.closest('[data-vn]');return !h||h.dataset.vn.split(' ').includes(v)}
function vnText(el){const h=el.closest('[data-vn]');return h?h.dataset.vn.split(' ').map(v=>VLAB[v].label).join(' och '):''}
const BASEHTML={};
let crrBase=null, versionRoot=null, versionRootKey=null;
function captureBase(){crrBase=$('#doc-crr').cloneNode(true);Object.values(VMAP).forEach(o=>Object.keys(o).forEach(id=>{if(!(id in BASEHTML)){const el=document.getElementById(id);if(el)BASEHTML[id]=el.outerHTML}}))}
function updateVersionHeader(hd,v){
  if(!hd)return;const c=VLAB[v],t=hd.querySelector('.vtxt'),l=hd.querySelector('.vlink');
  if(t)t.textContent='Konsoliderad version '+fmtD(c.frm)+' – vald period '+c.label;
  if(l)l.href='https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+c.cons
}
/* Spara målet innan texten byts ut, även om en ruts höjd ändras när banden ritas om. */
function editionPoint(right){
 const point=readingPoint(right);if(!point)return null;
 const el=right?spLookup(point.id):leftLookup(point.id);
 const parents=[];
 for(let n=el?.parentElement;n&&!n.matches('.doc');n=n.parentElement){
   if(n.id&&splitId(originalId(n)))parents.push(originalId(n))
 }
 return {...point,parents}
}
function editionPoints(){
 return [editionPoint(false),splitOn()?editionPoint(true):null]
}
function restoreEditionPoints(points){
 const missing=[];
 setBarH();
 const resolved=points.map((point,i)=>{
   if(!point)return null;
   const lookup=i?spLookup:leftLookup;
   const id=[point.id,...point.parents].find(k=>lookup(k));
   const target=id||asDoc(point.id)+'-top';
   if(target!==point.id)missing.push((splitOn()?'Ruta '+(i+1)+' · ':'')+label(point.id)+' saknas i den valda lydelsen. '+(id?label(id):'Rättskällans början')+' visas.');
   const el=lookup(target);if(!el)return null;
   const next={id:target,offset:target===point.id?point.offset:11,en:point.en&&target===point.id};
   const visible=next.en&&parOn()&&parallelElement(el,!!i)||el;
   if(next.offset<0&&-next.offset>=visible.getBoundingClientRect().height-8)next.offset=11;
   remember(i,target,next.offset);
   restoreReading(next,!!i);
   return next
 });
 writeReadingAddress(...resolved);
 if(missing.length)toast(missing.join(' '));
 dateNotice()
}
function writeReadingAddress(first,second){
 if(!DOC[active])return;
 const view=onlyView();
 for(const [p,key,off] of [[first,'a','lx'],[second,'b','rx']]){
   if(!p||!legalID(p.id,key==='a'?CV:SPV))continue;
   view[key]=p.id;view[off]=Math.round(p.offset);
   if(key==='b')view.w=SPV;
 }
 if(view.sv){
   const left=first?first.en:view.en?.includes('l');
   const right=second?second.en:view.en?.includes('r');
   view.en=(left?'l':'')+(right?'r':'')
 }
 replaceViewURL(view)
}
function replaceViewURL(view){
 const url=new URL(linkFor(view,location.href));
 // En lokal fil får bara ändra fragmentet i adressfältet.
 history.replaceState({reading:linkFor(view)},'',url.protocol==='file:'?'#'+url.search+url.hash:url.href)
}
function changeRightVersion(v){
 if(locks[1]){$('#spver').value=SPV;return toast('Lås upp den andra rutan först.')}
 const points=editionPoints();
 SPWanted=v;saveVersion('spver',v);rightSearch.reset();spRender('crr',null);
 restoreEditionPoints(points)
}
function setVersion(v,user,keep=user){
  if(keep&&locks[0]&&splitOn()){
    $('#lpver').value=CV;$('#ver').value=CV;return toast('Lås upp den första rutan först.')
  }
  const points=keep&&DOC[active]?editionPoints():null;
  if(user&&splitOn()&&SPK==='crr'&&!SPWanted)SPWanted=SPV;

  clearAmendment();
  if(user&&asAt&&v!==dateVersion(asAt)?.v){asAt='';swapGL(false);rightSearch?.reset();$('#bdate').textContent='Datum';dateNotice()}
  if(!VLAB[v]) v=CRRV.base;
  if(v!==CV)$$('#doc-crr .parv').forEach(unrenderPar);
  const ids=new Set(Object.keys(BASEHTML));
  ids.forEach(id=>{const el=document.getElementById(id);if(!el)return;const html=(VMAP[v]&&VMAP[v][id])||BASEHTML[id];if(el.outerHTML!==html){el.outerHTML=html;const n=document.getElementById(id);if(n)addButtonsTo(n)}});
  CV=v;
  addStycken($('#doc-crr'),v);
  mapEdition(v);
  alignReferences($('#content'),id=>document.getElementById(id),v);
  watchReferences($('#content'));
  CRRV.list.forEach(c=>document.body.classList.toggle('cv'+c.v,c.v===v));
  const c=VLAB[v], hd=document.getElementById('crr-top');
  updateVersionHeader(hd,v);
  ARTS=null;UNITS=null;closePops();hideSugg();
  const sel=$('#ver'); if(sel) sel.value=v;
  $('#verwrap').classList.toggle('other',v!==todayV());
  if(user){saveVersion('ver',v);toast('CRR-lydelse: '+c.label+(v===todayV()?' (datumval i underlaget)':''))}
  if(typeof observe==='function'&&active) observe();
  if(BL){buildBL();computeChanges();refreshChips();markToc();rebuildMainDefs();refreshNoteMarks();ENIDX=null;observePar()}
  if(typeof spRefresh==='function') spRefresh();
  if(!$('#sview').hidden&&$('#sview .gm'))$('#sview').innerHTML=gmapHtml();
  syncLeftPane(true);
  if(user&&$('#qf').value.trim()&&!$('#bresults').hidden){const hidden=$('#results').hidden;ftRun(true);if(hidden)$('#backtoc').click()}
  if(active==='home')renderHome();
  if(points)restoreEditionPoints(points)
}
function buildVerSel(){
  const sel=$('#ver'), tv=todayV();
  CRRV.list.forEach(c=>{const o=document.createElement('option');o.value=c.v;o.textContent=c.label+(c.v===tv?' (datumval)':'');sel.appendChild(o)});
  sel.onchange=()=>setVersion(sel.value,true);
}

/* ---------- engelsk lydelse ---------- */
const ENP={}; let enReady=null;
function ensureEN(){
  if(enReady) return enReady;
  enReady=Promise.all($$('script.enpack').map(sc=>{
    const bin=Uint8Array.from(atob(sc.textContent.trim()),ch=>ch.charCodeAt(0));
    return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).json().then(o=>{if(sc.dataset.k==='d529'){
        for(const n of ['I','II','III']){
          const t=document.createElement('template'),key='d529-b'+n;t.innerHTML=o[key];
          mapAnnex(t.content.firstElementChild,true,n);o[key]=t.innerHTML
        }
      }else if(sc.dataset.k==='gdod'){
        const t=document.createElement('template');t.innerHTML=o['gdod-79'];
        splitDefaultPoints(t.content,'en_');o['gdod-79']=t.innerHTML;
        o['gdod-44']=o['gdod-44'].replace(/<p>[^<]*where: [^<]+<\/p>/,lossFormula+'<p>where:</p>');
        o['gdod-3']=o['gdod-3'].replace('([dd.mm.yyyy])','20.03.2017').replace('EBA/GL/201x/xx','EBA/GL/2016/07');
      } ENP[sc.dataset.k]=o});
  })).catch(e=>{console.error(e);toast('Kunde inte läsa in den engelska texten i den här webbläsaren.')});
  return enReady;
}
function enUnitHtml(uid,v=CV,day=asAt){
  const html=rawEnUnitHtml(uid,v,day);
  if(!html)return html;
  return restoreImages(html,CHECKED.images[v+'en']?.[uid]).replaceAll('class="fnr"','class="fnr" data-foot-lang="en"')
}
function rawEnUnitHtml(uid,v,day){if(uid.startsWith('gdod-'))return glEn(uid,ENP.gdod?.[uid],earlier(day));if(ENP.journal?.[uid])return ENP.journal[uid];const d=(splitId(uid)||{}).doc; if(!d) return null;
  if(d==='crr'){const cv=ENP.crrv; const pick=v=>cv&&cv.map[v]&&(uid in cv.map[v])?cv.blobs[cv.map[v][uid]]:null;
    let h=pick(v); if(h) return h; const can=VARS.canon[uid]; if(can){h=pick(can); if(h) return h} return ENP.crr&&ENP.crr[uid]||null}
  return ENP[d]&&ENP[d][uid]||null}
function enEl(id,v=CV,day=asAt){
  const sv=id.startsWith('gdod-')?glUnit(id,day):byVersion(id,v); const unit=sv&&sv.closest('.art,.rct'); if(!unit||!inVer(sv,v)) return null;
  const html=enUnitHtml(unit.id,v,day); if(!html) return null;
  const st=$('#enstage'), k=v+(earlier(day)?'earlier':'')+'|'+unit.id;
  let box=$$('#enstage>div').find(x=>x.dataset.k===k);
  if(!box){box=document.createElement('div');box.dataset.k=k;box.innerHTML=html;addStycken(box,v);linkEnglish(box,unit,v);st.appendChild(box); if(st.children.length>60) st.firstElementChild.remove()}
  // I äldre utdrag kan samma nummer avse en post i en lista och en hel punkt.
  // Visa då artikeln med förklaring i stället för en missvisande exakt träff.
  let cand=['x32004L0039-4','x31986L0635-4','x31986L0635-27'].includes(unit.id)?unit.id:id;
  while(cand){const e=box.querySelector('[id="en_'+CSS.escape(cand)+'"]'); if(e) return {el:e,exact:cand===id}; if(cand===unit.id) break; cand=cand.slice(0,cand.lastIndexOf('-')); if(/-0$/.test(cand)) cand=cand.slice(0,-2)}
  return null;
}
function hasEN(id,v=CV){const sp=splitId(id||'');if(!sp)return false;const d=sp.doc;if(d!=='d171'&&!(d in ENP)&&!$$('script.enpack').some(s=>s.dataset.k===d))return false;const sv=byVersion(id,v);return !!(sv&&inVer(sv,v)&&sv.closest('.art,.rct'))}
function previewHasEN(fr){
 const available=id=>hasEN(id,fr.contextVersion||CV);
 return (fr.id&&available(fr.id))||fr.ids?.some(available)
}
function enFrag(fr,day=asAt){
  const v=fr.contextVersion||CV;
  if(fr.ids&&fr.ids.length){
    const box=document.createElement('div'), missing=[];let n=0;
    fr.ids.forEach(id=>{const f=fragment(id,'en',v,day);if(!f){missing.push(label(id));return}n++;
      const h=document.createElement('div');h.className='rh';h.textContent=label(id);box.append(h,f.node)});
    if(fr.reason)box.prepend(noteEl(fr.reason));
    if(missing.length)box.prepend(noteEl('Engelsk text saknas för '+missing.join(', ')+'.'));
    return n?{node:box}:null
  }
  const translated=fr.id?fragment(fr.id,'en',v,day):null;if(fr.reason&&translated)translated.node.prepend(noteEl(fr.reason));return translated;
}


/* ---------- lydelsedata ---------- */
let VMAP={};
function unpack(b64){const bin=Uint8Array.from(atob(b64.trim()),c=>c.charCodeAt(0));return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}
async function loadVars(){const o=await unpack(VARS.pack);VMAP={};for(const v in o.map){VMAP[v]={};for(const id in o.map[v])VMAP[v][id]=o.blobs[o.map[v][id]]}}
function presentIn(el,v){const h=el.closest('[data-vn]');return !h||h.dataset.vn.split(' ').includes(v)}
function htmlFor(id,v){if(VMAP[v]&&VMAP[v][id]) return VMAP[v][id]; const el=document.getElementById(id); if(!el||!presentIn(el,v)) return null; return BASEHTML[id]||el.outerHTML}

/* ---------- hänvisningsindex (vad hänvisar hit, RTS 2022/439, övergångsregler) ---------- */
let BL=null, FWD=null, previousRefs={};
function artOf(id){
 const point=ecbMap?.points.get(id);
 if(point)return 'ecb-p'+point.page;
 const sp=splitId(id);if(!sp||sp.doc[0]==='x')return null;if(Object.hasOwn(DOC[sp.doc]?.unitLabels||{},sp.rest))return id;const m=/^(b[IVX]+|s\d+|\d+[a-z]*)(?=-|$)/.exec(sp.rest);return m?sp.doc+'-'+m[1]:null}
function buildBL(){({back:BL,forward:FWD,prior:previousRefs}=linkIndex())}
// Båda riktningarna och kartan utgår från samma mål i den valda lydelsen.
// Räkna bara märkta syskon på samma nivå, aldrig framräknade artikelnummer.
function linkIndex(v=CV){
  const back={},forward={},prior={},currentGL=new Set();
  const source=(v===CV?$$('.doc:not(.extdoc) a.x'):[...$$('.doc:not(.extdoc):not(#doc-crr) a.x'),...$$('a.x',crrRoot(v))]).filter(a=>!a.dataset.auto);
  function add(a,historical=false){
    if(a.closest('.enside,.amd,.amold'))return;
    const start=referenceId(a,v),end=a.dataset.to;
    const t=artOf(start),sa=a.closest('.art,.rct');if(!t||!sa||!inVer(a,v))return;
    let src=a.parentElement.closest('[id]');if(!src||!sa.contains(src))src=sa;
    if(sa.dataset.doc==='gdod'){
      const key=[src.id,start,end].join('|');
      if(historical&&currentGL.has(key))return;
      if(!historical)currentGL.add(key)
    }
    let ids=[start],limited=false;
    if(end){
      const first=byVersion(start,v),last=byVersion(end,v);
      const nodes=first&&last&&inVer(first,v)&&inVer(last,v)&&rangeNodes(first,last);
      if(nodes&&nodes.includes(first)&&nodes.includes(last)){
        ids=nodes.filter(n=>n.id&&inVer(n,v)&&!n.dataset.stycke&&
          (first.matches('.art')?n.matches('.art'):first.matches('.pt')?n.matches('.pt'):!!n.dataset.ps)).map(n=>n.id)
      }else limited=true
    }
    for(const tid of ids){
      const target=artOf(tid);if(!target)continue;
      const r={a,src,sa,tid,start,end,limited};
      if(!historical)(forward[sa.id]??=[]).push(r);
      if(sa.id!==target)((historical?prior:back)[target]??=[]).push(r)
    }
  }
  for(const a of source)add(a);
  if(!oldGL)for(const saved of originalGL.values()){
    const unit=previousGL(saved.cloneNode(true));
    for(const a of $$('a.x',unit))add(a,true)
  }
  return {back,forward,prior}
}
function indexes(v){
  if(v===CV)return {back:BL,forward:FWD,prior:previousRefs};
  return v===SPV&&SPLinks?SPLinks:linkIndex(v)
}
function relationText(r){
  if(r.a.dataset.miss)return 'Endast närmaste nivå · '+r.a.textContent.trim();
  return r.end?'Intervall · '+r.a.textContent.trim()+(r.limited?' (endast startmålet verifierat)':''):'Direkt · '+label(r.tid)
}

const MON='januari|februari|mars|april|maj|juni|juli|augusti|september|oktober|november|december';
const DATE_RE=new RegExp('\\b\\d{1,2}\\s+('+MON+')\\s+\\d{4}\\b','i');
function isTrans(r){
  const sa=r.sa; if(sa.dataset.doc!=='crr') return false;
  if(sa.dataset.n==='521') return true;
  const t=(sa.querySelector('.ast')||{}).textContent||'', x=r.src.textContent;
  if(/tio/i.test(sa.dataset.l1||'') && /övergång|undantag|tillämp|infasning|datum|senast den/i.test(t+' '+x)) return true;
  return DATE_RE.test(x) && /(tillämpas|tillämpa|till och med|från och med|genom undantag|övergång)/i.test(x);
}
function isPrim(r){return /bedöm|kontroller|verifier|uppfyller/i.test(r.src.textContent)}
function acceptRef(r,kind){
  return kind==='439'?r.sa.dataset.doc==='d439':kind==='gl'?EBAD.has(r.sa.dataset.doc):kind==='tr'?isTrans(r):true
}
function uniqueRefs(list){
  return [...groupRelations(list,r=>srcId(r)).values()].map(rows=>({...rows[0],rows}))
}
function blFor(id,kind,v=CV){
  return uniqueRefs((indexes(v).back[id]||[]).filter(r=>acceptRef(r,kind)))
}
function snippet(r){
  try{
    const g=(s,e)=>{const x=document.createRange();s(x);e(x);const content=x.cloneContents();$$('.amd,.amold,.enside,.chips,.mod,button',content).forEach(n=>n.remove());return content.textContent.replace(/[\s ]+/g,' ')};
    const pre=g(x=>x.setStart(r.src,0),x=>x.setEndBefore(r.a)), post=g(x=>x.setStartAfter(r.a),x=>x.setEnd(r.src,r.src.childNodes.length));
    let st=Math.max(0,pre.length-170); const dot=pre.lastIndexOf('. ',pre.length-2); if(dot>=0&&dot+2>st) st=dot+2;
    const pe=post.search(/\.(\s|$)/); const p2=(pe>=0&&pe<110)?post.slice(0,pe+1):post.slice(0,110)+(post.length>110?' …':'');
    return (st>0?'… ':'')+esc(pre.slice(st))+'<b>'+esc(r.a.textContent)+'</b>'+esc(p2);
  }catch(e){return ''}
}
function srcId(r){return r.src.id||r.sa.id}
function rowsHtml(L,opts={}){
  const groups=[['d171','RTS 2018/171'],['d439','Bedömningsmetod i RTS 2022/439'],['gdod','EBA:s riktlinjer om fallissemangsdefinitionen'],['gpd','EBA:s riktlinjer om PD- och LGD-skattning'],['gdt','EBA:s riktlinjer om nedgångs-LGD'],['hval','EBA:s handbok om validering'],['tr','Övergångsregler och särskilda tillämpningsdatum (CRR)'],['crr','CRR'],['d529','RTS 529/2014'],['d930','RTS 2021/930 (ekonomisk nedgång)'],['dcrd','CRD']];
  for(const m of supplements)groups.push([m.key,m.tab]);
  const by=Object.fromEntries(groups.map(([key])=>[key,[]]));
  L.forEach(r=>{const d=r.sa.dataset.doc; if(d==='crr'&&isTrans(r)) by.tr.push(r); else if(by[d]) by[d].push(r)});
  let h='';
  groups.forEach(([k,t])=>{const G=by[k]; if(!G.length) return; if(opts.only&&(Array.isArray(opts.only)?!opts.only.includes(k):opts.only!==k)) return;
    if(k==='d439') G.sort((a,b)=>isPrim(b)-isPrim(a));
    h+='<div class="rh">'+esc(t)+' ('+G.length+')</div>';
    G.forEach(r=>{const sid=srcId(r); h+='<div class="blr'+(k==='d439'&&isPrim(r)?' prim':'')+'"><a class="x" href="#'+esc(sid)+'">'+esc(SHORT[r.sa.dataset.doc]+' · '+label(sid))+'</a> <small>'+esc(((r.sa.querySelector('.ast')||{}).textContent||'').slice(0,90))+'</small><small class="relation">'+esc(relationSummary(r.rows||[r],false))+'</small><div class="sn">'+snippet(r)+'</div></div>'});

  });
  return h;
}
function linkControls(box,d,id,k,v,b){
 const day=b.closest('.pop,.card')?._quoteDay??asAt;
 const {back,prior}=indexes(v);
 const current=(back[id]||[]).filter(r=>acceptRef(r,k));
 const old=(prior[id]||[]).filter(r=>acceptRef(r,k));
 const ui=document.createElement('div'),right=!!b.closest('#spbody');
 ui.className='refControls';
 ui.innerHTML='<label>Mål <select class="refTarget"></select></label><label>Hänvisning <select class="refScope"><option value="all">Alla i artikeln</option><option value="exact">Exakt valt mål</option><option value="point">Punkten som helhet</option><option value="article">Hela artikeln</option><option value="range">Intervall som omfattar målet</option></select></label><small role="status"></small>';
 const target=$('.refTarget',ui),scope=$('.refScope',ui);
 const root=byVersion(id,v),point=readingPoint(right)?.id;
 for(const el of [root,...$$('[id]',root)]){
   if(!el.id||artOf(el.id)!==id||el.closest('.enside,.amd,.amold')||!inVer(el,v)||el.id.includes('-fn-'))continue;
   target.add(new Option(label(el.id),el.id))
 }
 if(point&&[...target.options].some(o=>o.value===point))target.value=point;
 box.insertBefore(ui,d);
 const past=document.createElement('details');past.className='pastRefs';box.append(past);
 const draw=()=>{
   const tid=target.value,part=tid.slice(id.length+1).split('-')[0];
   const parent=part&&part!=='0'?id+'-'+part:'';
   scope.querySelector('[value=point]').disabled=!parent;
   if(!parent&&scope.value==='point')scope.value='all';
   const filter=r=>{
     if(scope.value==='all')return true;
     if(scope.value==='range')return r.end&&(tid===id||tid===r.tid||tid.startsWith(r.tid+'-'));
     if(r.end||r.a.dataset.miss)return false;
     return r.tid===({exact:tid,point:parent,article:id})[scope.value]
   };
   const rows=uniqueRefs(current.filter(filter)),earlier=uniqueRefs(old.filter(filter));
   $('small',ui).textContent=rows.length+' källställen i vald lydelse. Automatiskt urval från märkta länkar. Kontrollera innehållet i källan.';
   d.innerHTML=rowsHtml(rows)||'<p>Inga hänvisningar i detta urval.</p>';
   for(const link of $$('.blr > a.x',d))resultEdition(link.parentElement,link.hash.slice(1),v,day);
   past.hidden=!earlier.length;past.replaceChildren();
   if(!earlier.length)return;
   const title=document.createElement('summary');title.textContent='Äldre EBA-hänvisningar t.o.m. 18.10.2026 ('+earlier.length+')';past.append(title);
   for(const r of earlier){
     const link=document.createElement('button');link.type='button';link.dataset.prior=srcId(r);
     link.textContent=label(srcId(r))+' · '+relationText(r);
     link.onclick=()=>{
       if(locks.some(Boolean))return toast('Lås upp läsrutorna för att byta frågedatum.');
       history.pushState(null,'',location.href);
       openSourceTarget(srcId(r),dateVersion(priorGLDay).v,priorGLDay,right&&splitOn(),false)
     };
     const excerpt=document.createElement('p');excerpt.innerHTML=snippet(r);
     past.append(link,excerpt)
   }
 };
 scope.onchange=draw;target.onchange=()=>{if(scope.value==='all')scope.value='exact';draw()};draw()
}
function groupRelations(rows,key){
 const grouped=new Map();
 for(const r of rows){
   const id=key(r);if(!grouped.has(id))grouped.set(id,[]);
   grouped.get(id).push(r)
 }
 return grouped
}
function relationSummary(rows,includeSource){
 return [...new Set(rows.map(r=>(includeSource?label(srcId(r))+' · ':'')+relationText(r)))].join(' • ')
}

function chipFrag(b,v=CV){
  const id=b.dataset.id, k=b.dataset.k, box=document.createElement('div');
  if(k==='no')return notesFrag(id,v,b.closest('.pop,.card')?._quoteDay??asAt,!!b.closest('#spbody'));
  if(k==='fwd'){
    const L=(indexes(v).forward[id]||[]).filter(r=>r.tid.startsWith('crr-'));
    const arr=[...groupRelations(L,r=>r.tid)].sort((a,b)=>Number(b[1].some(isPrim))-Number(a[1].some(isPrim))||cmpId(a[0],b[0]));
    box.appendChild(noteEl('Bestämmelser i CRR som artikeln hänvisar till. Fetstil: hänvisningen står i en mening om bedömning eller om att kraven ska vara uppfyllda.'));
    const d=document.createElement('div');d.className='rlist';
    d.innerHTML=arr.map(([t,rows])=>{const p=rows.some(isPrim),el=byVersion(t,v);const u=el&&el.closest('.art');return '<div class="blr'+(p?' prim':'')+'"><a class="x" href="#'+esc(t)+'">CRR · '+esc(label(t))+'</a> <small>'+esc(u?((u.querySelector('.ast')||{}).textContent||''):'')+'</small><small class="relation">'+esc(relationSummary(rows,true))+'</small></div>'}).join('');
    box.appendChild(d);
    return {key:'fwd:'+id,contextVersion:v,label:SHORT[splitId(id).doc]+' · '+label(id)+' · avser CRR',title:'',node:box};
  }
  if(k==='chg'||k==='new'||k==='gone') return diffFrag(id,v);
  const L=blFor(id,k==='all'?null:k,v);
  if(k==='439') box.appendChild(noteEl('Artiklar i RTS 2022/439 (bedömningsmetod för IRK-metoden) som hänvisar till denna bestämmelse. Fetstil: hänvisningen står i en mening om bedömning eller om att kraven ska vara uppfyllda. Urvalet görs automatiskt.'));
  if(k==='tr') {const n=noteEl('Bestämmelser i CRR som hänvisar hit och som innehåller övergångsregler, undantag eller särskilda tillämpningsdatum. Urvalet görs automatiskt utifrån texten och ersätter inte en egen genomgång av del tio och artikel 521.');n.classList.add('vnote');box.appendChild(n)}
  const d=document.createElement('div');d.className='rlist';box.append(d);
  linkControls(box,d,id,k,v,b);
  if(k==='gl') box.appendChild(noteEl('Punkter och rutor i EBA:s riktlinjer (fallissemang, PD/LGD, nedgångs-LGD) och i EBA:s handbok om validering som hänvisar till denna bestämmelse. Hänvisningar i handboken tolkas ur den engelska texten.'));
  const T={all:'hänvisningar hit',439:'bedömning enligt RTS 2022/439',gl:'EBA:s riktlinjer och handbok',tr:'övergångsregler och datum'}[k];
  return {key:'bl:'+k+':'+id,contextVersion:v,label:SHORT[splitId(id).doc]+' · '+label(id)+' · '+T,title:L.length+' st.',node:box};
}
function cmpId(a,b){const x=splitId(a),y=splitId(b);const n=s=>{const m=/^(\d+)([a-z]*)/.exec(s.rest);return m?[+m[1],m[2]]:[9999,s.rest]};const p=n(x),q=n(y);return p[0]-q[0]||String(p[1]).localeCompare(String(q[1]))}
function mkChip(k,id,txt,tt){const b=document.createElement('button');b.type='button';b.className='chip k'+k;b.dataset.k=k;b.dataset.id=id;b.textContent=txt;b.title=tt;return b}
function refreshChips(){ setTimeout(()=>{if(typeof refreshNoteMarks==='function'&&NOTES)refreshNoteMarks()},0);
  ecbMap?.exactTargets();
  $$('.doc:not(.extdoc) .art>.at .chips').forEach(c=>c.remove());
  $$('.doc:not(.extdoc) .art').forEach(art=>{
    const h=art.querySelector(':scope>.at'); if(!h) return; const box=document.createElement('span');box.className='chips';
    const id=art.id, all=blFor(id), n439=all.filter(r=>r.sa.dataset.doc==='d439').length, ntr=all.filter(isTrans).length;
    if(art.dataset.doc==='d439'){const f=(FWD[id]||[]).filter(r=>artOf(r.tid)&&artOf(r.tid).startsWith('crr-')); const u=new Set(f.map(r=>r.tid)).size; if(u) box.appendChild(mkChip('fwd',id,'Avser CRR ('+u+')','CRR-bestämmelser som artikeln hänvisar till'))}
    if(n439) box.appendChild(mkChip('439',id,'RTS 2022/439 ('+n439+')','Bedömningsmetod i RTS 2022/439 som hänvisar hit'));
    const ngl=EBAD.has(art.dataset.doc)?0:all.filter(r=>EBAD.has(r.sa.dataset.doc)).length;
    if(ngl) box.appendChild(mkChip('gl',id,'EBA ('+ngl+')','Punkter i EBA:s riktlinjer och i handboken om validering som hänvisar hit'));
    if(ntr) box.appendChild(mkChip('tr',id,'Övergång/datum ('+ntr+')','Övergångsregler eller särskilda tillämpningsdatum som hänvisar hit'));
    if(all.length||previousRefs[id]) box.appendChild(mkChip('all',id,'Hänvisas hit ('+all.length+')','Alla bestämmelser som hänvisar hit'));
    if(CHG&&CHG[id]){const s=CHG[id]; box.appendChild(mkChip(s,id,{chg:'Ändrad',new:'Ny',gone:'Utgår'}[s],'Jämfört med lydelsen '+VLAB[CMP].label+'. Håll muspekaren här för att se ändringarna.'))}
    ecbMap?.attach(box,id);
    showLanguageNotice(box,id,CV);
    if(box.children.length){const an=h.querySelector('.cpen')||h.querySelector('.an'); an.after(box)}
  });
}

/* ---------- granskningskarta och sidovyer ---------- */
function showSideView(title,html){
  if(active==='home') showDoc('crr');
  $('#tocs').hidden=true;$('#results').hidden=true;const v=$('#sview');v.innerHTML=html;v.hidden=false;$('#backtoc').hidden=false;$('#sidetitle').textContent=title;
  showLeftSide(true);
}
function gmapHtml(){
  const m=new Map();
  $$('#doc-d439 .art').forEach(art=>{(FWD[art.id]||[]).forEach(r=>{const t=artOf(r.tid); if(!t||!t.startsWith('crr-')) return; if(!m.has(t)) m.set(t,new Map()); const g=m.get(t); if(!g.has(art.id))g.set(art.id,[]);g.get(art.id).push(r)})});
  const keys=[...m.keys()].sort(cmpId);
  let h='<div class="gm"><p class="rinfo">CRR-artiklar som RTS 2022/439 hänvisar till, och vilka artiklar i 2022/439 som gör det. Fetstil: hänvisningen står i en mening om bedömning eller om att kraven ska vara uppfyllda. Håll muspekaren över en länk för att läsa bestämmelsen. Urvalet görs automatiskt.</p>';
  keys.forEach(t=>{const el=document.getElementById(t);const tt=el?((el.querySelector('.ast')||{}).textContent||''):'';
    const arr=[...m.get(t).entries()].sort((a,b)=>cmpId(a[0],b[0]));
    h+='<div class="gmr"><a class="x" href="#'+t+'"><b>CRR '+esc(label(t))+'</b></a> <small>'+esc(tt)+'</small><div class="gml">'+arr.map(([d,rows])=>'<span><a class="x'+(rows.some(isPrim)?' gp':'')+'" href="#'+d+'">'+esc(label(d).replace('Art. ','art. '))+'</a>'+[...groupRelations(rows,srcId)].map(([sid,refs])=>'<small class="relation">'+(sid===d?'':'<a class="x" href="#'+esc(sid)+'">'+esc(label(sid))+'</a> · ')+esc(relationSummary(refs,false))+'</small>').join('')+'</span>').join(' ')+'</div></div>'});
  return h+'</div>';
}

/* ---------- jämförelse mellan lydelser ---------- */
let CMP='', CHG=null;
function linesOf(html,withRuns=false){
  const box=document.createElement('div');box.innerHTML=html;const art=box.firstElementChild; if(!art) return [];
  $$('.cp,.cpen,.chips,a.mod,.mod,.fnr sup,sup.fnr',art).forEach(e=>e.remove());
  const decode=printNotation(art); $$('.an',art).forEach(a=>a.after(' – '));
  const out=[], lab=[]; let cur=null,curB=null,isL=false;
  const w=document.createTreeWalker(art,NodeFilter.SHOW_TEXT); let n;
  while((n=w.nextNode())){const b=n.parentElement.closest('p,td,th,li,.pb,.pc,.pl,.pn,h3');
    if(cur===null||b!==curB){if(cur!==null){out.push(cur);lab.push(isL)} cur='';curB=b;isL=!!(b&&b.matches('.pl,.pn'))} cur+=n.nodeValue}
  if(cur!==null){out.push(cur);lab.push(isL)}
  const res=[]; let pend='';
  out.forEach((s,i)=>{s=s.replace(/[\s ]+/g,' ').trim(); if(!s) return; if(lab[i]){pend+=s+' ';return} res.push(pend+s);pend=''});
  if(pend.trim()) res.push(pend.trim());
  return res.map(s=>{const r=decode(s);return withRuns?r:r.text});
}
function myers(a,b){
  const N=a.length,M=b.length,MAX=N+M; if(!MAX) return [];
  const v={1:0}, trace=[];
  for(let d=0;d<=MAX;d++){
    trace.push(Object.assign({},v));
    for(let k=-d;k<=d;k+=2){
      let x=(k===-d||(k!==d&&v[k-1]<v[k+1]))?v[k+1]:v[k-1]+1; let y=x-k;
      while(x<N&&y<M&&a[x]===b[y]){x++;y++}
      v[k]=x;
      if(x>=N&&y>=M){
        const ops=[]; let X=N,Y=M;
        for(let D=d;D>0;D--){const V=trace[D],K=X-Y;const pk=(K===-D||(K!==D&&V[K-1]<V[K+1]))?K+1:K-1;const px=V[pk],py=px-pk;
          while(X>px&&Y>py){ops.push(['=',a[X-1]]);X--;Y--}
          if(X===px) ops.push(['+',b[Y-1]]); else ops.push(['-',a[X-1]]); X=px;Y=py}
        while(X>0&&Y>0){ops.push(['=',a[X-1]]);X--;Y--}
        return ops.reverse();
      }
    }
    if(d>4000) break;
  }
  return a.map(x=>['-',x]).concat(b.map(x=>['+',x]));
}
function wordDiff(x,y){
  const A=x.split(/(\s+)/),B=y.split(/(\s+)/); const ops=myers(A,B);
  return ops.map(([o,t])=>o==='='?esc(t):o==='-'?'<del>'+esc(t)+'</del>':'<ins>'+esc(t)+'</ins>').join('').replace(/<\/del>(\s*)<del>/g,'$1').replace(/<\/ins>(\s*)<ins>/g,'$1');
}
function diffHtml(A,B){
  const ops=myers(A,B), rows=[]; let i=0;
  while(i<ops.length){
    if(ops[i][0]==='='){rows.push({eq:true,h:esc(ops[i][1])});i++;continue}
    const dl=[],il=[]; while(i<ops.length&&ops[i][0]!=='='){(ops[i][0]==='-'?dl:il).push(ops[i][1]);i++}
    const n=Math.min(dl.length,il.length);
    for(let k=0;k<n;k++) rows.push({h:wordDiff(dl[k],il[k])});
    dl.slice(n).forEach(x=>rows.push({h:'<del>'+esc(x)+'</del>'})); il.slice(n).forEach(x=>rows.push({h:'<ins>'+esc(x)+'</ins>'}));
  }
  const keep=rows.map((r,j)=>!r.eq||(rows[j-1]&&!rows[j-1].eq)||(rows[j+1]&&!rows[j+1].eq)||j===0);
  let h='',gap=0;
  rows.forEach((r,j)=>{if(keep[j]){if(gap){h+='<p class="gap">… '+gap+' oförändrade stycken …</p>';gap=0} h+='<p class="dl'+(r.eq?'':' ch')+'">'+r.h+'</p>'} else gap++});
  if(gap) h+='<p class="gap">… '+gap+' oförändrade stycken …</p>';
  return h;
}
function vOrder(v){return CRRV.list.findIndex(c=>c.v===v)}
function diffFrag(id,v=CV){
  if(!CMP||CMP===v)return null;
  const A=vOrder(CMP)<vOrder(v)?CMP:v,B=A===CMP?v:CMP;
  const ha=htmlFor(id,A), hb=htmlFor(id,B); const box=document.createElement('div');box.className='diff';
  box.appendChild(noteEl('Ändringar från lydelsen '+VLAB[A].label+' till '+VLAB[B].label+'. Struken text är borttagen, markerad text är tillagd. Fotnotsnummer och ändringsmarkeringar jämförs inte.'));
  const d=document.createElement('div');
  if(!ha&&hb){d.innerHTML='<p class="gap">Artikeln finns inte i lydelsen '+esc(VLAB[A].label)+'. Hela texten är ny.</p>'+linesOf(hb).map(x=>'<p class="dl ch"><ins>'+esc(x)+'</ins></p>').join('')}
  else if(ha&&!hb){d.innerHTML='<p class="gap">Artikeln finns inte i lydelsen '+esc(VLAB[B].label)+'.</p>'+linesOf(ha).map(x=>'<p class="dl ch"><del>'+esc(x)+'</del></p>').join('')}
  else if(ha&&hb){d.innerHTML=diffHtml(linesOf(ha),linesOf(hb))}
  box.appendChild(d);
  return {key:'diff:'+id+':'+A+':'+B,id,nolang:true,label:'CRR · '+label(id)+' · ändringar',title:VLAB[A].label+' → '+VLAB[B].label,node:box};
}
function computeChanges(){
  CHG=null; if(!CMP||CMP===CV) return;
  const A=vOrder(CMP)<vOrder(CV)?CMP:CV, B=A===CMP?CV:CMP;
  const ids=new Set([...Object.keys(VMAP[A]||{}),...Object.keys(VMAP[B]||{})]); $$('#doc-crr .art[data-vn]').forEach(e=>ids.add(e.id));
  CHG={};
  ids.forEach(id=>{const ha=htmlFor(id,A),hb=htmlFor(id,B); if(!ha&&!hb) return;
    if(!ha) CHG[id]='new'; else if(!hb) CHG[id]='gone'; else if(linesOf(ha).join('\n')!==linesOf(hb).join('\n')) CHG[id]='chg'});
}
function markToc(){$$('.toc li.tchg').forEach(l=>l.classList.remove('tchg')); if(!CHG) return; Object.keys(CHG).forEach(id=>{const a=$('#toc-crr a[href="#'+CSS.escape(id)+'"]'); if(a) a.parentElement.classList.add('tchg')})}
function chgListHtml(){
  if(!CHG) return '<p class="rinfo">Välj en lydelse att jämföra med.</p>';
  const A=vOrder(CMP)<vOrder(CV)?CMP:CV, B=A===CMP?CV:CMP;
  const ids=Object.keys(CHG).sort(cmpId); const cnt={chg:0,new:0,gone:0}; ids.forEach(i=>cnt[CHG[i]]++);
  let h='<p class="rinfo">Från '+esc(VLAB[A].label)+' till '+esc(VLAB[B].label)+': '+cnt.chg+' ändrade, '+cnt.new+' nya och '+cnt.gone+' utgångna artiklar och bilagor. Håll muspekaren över en rad för att se ändringarna.</p>';
  ids.forEach(id=>{const el=document.getElementById(id);const tt=el?((el.querySelector('.ast')||{}).textContent||''):'';h+='<div class="blr"><button type="button" class="chip k'+CHG[id]+'" data-k="'+CHG[id]+'" data-id="'+id+'">'+{chg:'Ändrad',new:'Ny',gone:'Utgår'}[CHG[id]]+'</button> <a class="x" href="#'+id+'">'+esc(label(id))+'</a> <small>'+esc(tt)+'</small></div>'});
  return h;
}
function setCompare(v){CMP=v||'';computeChanges();refreshChips();markToc();spDecorate();$('#cmp').value=CMP;$('#bchg').hidden=!CMP; if(!$('#sview').hidden&&$('#sview').dataset.view==='chg') openChgList()}
function openChgList(){showSideView('Ändringar mellan lydelser',chgListHtml());toolsUI?.changeLinks();$('#sview').dataset.view='chg'}
function buildCmpSel(){const s=$('#cmp');s.innerHTML='<option value="">ingen jämförelse</option>'+CRRV.list.map(c=>'<option value="'+c.v+'">'+esc(c.label)+'</option>').join('');s.onchange=()=>setCompare(s.value);$('#bchg').onclick=openChgList}

/* ---------- definitioner ---------- */
let DEFS=null, DEFRE=null, SIDOF={};
const SFX='(?:a|e|en|ena|er|erna|ernas|ens|et|ets|n|na|nas|ns|r|s|t|ts|ar|arna|arnas|or|orna|ornas|ers)?';
function reEsc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function buildSid(){SIDOF={};$$('.doc:not(.extdoc)').forEach(d=>{let cur='';Array.from(d.children).forEach(ch=>{if(ch.matches('h2.hd')&&ch.id.includes('-h-'))cur=ch.id.split('-h-')[1];else if(ch.matches('.art'))SIDOF[ch.id]=cur})})}
function scopeOf(art,lead){
  const aid=originalId(art),sid=SIDOF[aid]||'',t=lead.toLowerCase();
  const cut=tok=>{const parts=sid.split('.');const i=parts.findIndex(p=>p.startsWith(tok+'_'));return i>=0?parts.slice(0,i+1).join('.'):null};
  if(/denna förordning|detta direktiv/.test(t)) return {kind:'doc',txt:art.dataset.doc==='dcrd'?'hela direktivet':'hela förordningen'};
  for(const [w,tok,n] of [['detta underavsnitt','sbs','underavsnittet'],['detta avsnitt','sct','avsnittet'],['detta kapitel','cpt','kapitlet'],['denna avdelning','tis','avdelningen'],['denna del','prt','delen']]){if(t.includes(w)){const c=cut(tok);if(c){const h=document.getElementById(art.dataset.doc+'-h-'+c);return {kind:'sid',sid:c,txt:(h?h.textContent.replace(/\s+/g,' ').trim():n)}}}}
  if(/denna artikel|denna punkt|detta led/.test(t)) return {kind:'art',art:aid,txt:'artikeln'};
  if(/denna bilaga/.test(t)) return {kind:'art',art:aid,txt:'bilagan'};
  return {kind:'unknown',txt:'oklar räckvidd'};
}
function originalId(e){return e.id.replace(/^S_/,'')}
// En term i löpande text har inget eget definitionsnummer. Länka till
// hela ledet som inför termen. Endast former som stöds av språkversionen.
const inlineTerms=[
  ['d171-1-2','förfallen kreditförpliktelse','förfall(?:en kreditförpliktelse|na kreditförpliktelsen(?:s)?)','credit obligation past due'],
  ['d930-1-2-a','uppsättning relevanta indikatorer','uppsättning(?:en)? relevanta indikatorer','relevant indicator set'],
  ['d930-1-2-b','det tillämpliga tidsspannet','tillämplig(?:t|a)(?: historiska)? tidsspann(?:et)?','applicable time-span'],
  ['d930-1-2-c','en nedgångsperiods varaktighet','nedgångsperiods varaktighet','duration of a downturn period']
];
function termExpression(defs){
  const pats=[...new Set(defs.map(d=>d.pat))].sort((a,b)=>b.length-a.length);
  const re=pats.length?new RegExp('(?<![\\p{L}\\d])(?:'+pats.join('|')+')(?![\\p{L}\\d])','giu'):null;
  return {defs,re}
}
// Engelska ord hämtas ur det numrerade ledet i den valda utgåvan.
// Enbart explicita definitioner och motstående tabellrader tas med.
const englishTermSets=new WeakMap();
function englishTerms(source,v){
  if(englishTermSets.has(source))return englishTermSets.get(source);
  const roots=new Map(),defs=[],seen=new Set();
  for(const d of source){
    if(!roots.has(d.art)){
      const el=document.createElement('div');
      el.innerHTML=enUnitHtml(d.art,v)||'';
      roots.set(d.art,el)
    }
    const root=roots.get(d.art);
    let term,row=null,plural=false;
    if(d.row){
      const rows=$$('table.gltab td.gt',root);
      if(rows.length!==source.filter(e=>e.art===d.art&&e.row).length)continue;
      row=rows[d.rowIndex]?.closest('tr');
      term=row?.querySelector('td.gt')?.textContent.trim().replace(/\s+/g,' ')
    }else{
      const pc=root.querySelector('[id="en_'+CSS.escape(d.pt)+'"]');
      if(!pc)continue;
      const text=pc.textContent.trim().replace(/[\s\u00a0]+/g,' ');
      if(d.inline){
        if(!text.includes(d.inline))continue;
        term=d.inline
      }else{
        const body=pc.querySelector(':scope>.pc>p')||pc.querySelector(':scope>.pc');
        const match=/^[‘'“"]([^’'”"]{3,110})[’'”"]\s+(?:means?|shall mean)\b/i.exec(body?.textContent.trim()||'');
        if(!match)continue;
        term=match[1].replace(/\s+/g,' ');
        plural=/\b(institution|firm|undertaking|exposure|system|provider|entity|instrument|agreement|facility|market|position|transaction|model|obligation|authority|service|group|arrangement|requirement|guarantee|risk|method|asset|investment|counterparty|contract|unit|body|item|parameter)$/i.test(term)
      }
    }
    if(!term||seen.has(d.pt+'|'+term))continue;
    seen.add(d.pt+'|'+term);
    let pat=term.split(' ').map(reEsc).join('\\s+');
    if(d.pt==='d930-1-2-b')pat='(?:applicable\\s+time-span|historical\\s+time-span\\s+applicable)';
    if(plural)pat=pat.endsWith('y')?pat.slice(0,-1)+'(?:y|ies)':pat+'s?';
    defs.push({...d,term,row,pat,re:new RegExp('^'+pat+'$','iu')})
  }
  const index=termExpression(defs);
  englishTermSets.set(source,index);
  return index
}
function definitionIndex(v=CV){
  const defs=[];
  for(const [pt,term,expression,inline] of inlineTerms){
    const pat=expression.replaceAll(' ','\\s+'),doc=asDoc(pt);
    if(!byVersion(pt,v))continue;
    defs.push({term,pat,inline,doc,pt,art:artOf(pt),re:new RegExp('^'+pat+'$','iu'),
      sc:{kind:'doc',txt:'förordningen'}})
  }
  // Punkt 8 i båda riktlinjerna har en definition per tabellrad. Hänvisa
  // till den beständiga punkten, visa raden och behåll hela tabellen i citat.
  for(const doc of ['gpd','gdt']){
    const id=doc+'-8';
    for(const [rowIndex,cell] of $$('#'+id+' table.gltab td.gt').filter(e=>!e.closest('.enside')).entries()){
      const term=cell.textContent.trim().replace(/\s+/g,' ');
      if(!term||!cell.nextElementSibling)continue;
      const pat=term.split(' ').map(reEsc).join('\\s+')+SFX;
      defs.push({term,re:new RegExp('^'+pat+'$','iu'),pat,pt:id,art:id,doc,
        sc:{kind:'doc',txt:'riktlinjerna'},rowIndex,row:cell.closest('tr')})
    }
  }
  const arts=v===CV?$$('.doc:not(.extdoc) .art'):[...$$('.doc:not(.extdoc):not(#doc-crr) .art'),...$$('.art',crrRoot(v))];
  arts.filter(a=>inVer(a,v)&&!a.closest('.enside')).forEach(art=>{
    const t=((art.querySelector('.ast')||{}).textContent||'').toLowerCase(); if(!/definition/.test(t)) return;
    $$('.pt[id]',art).forEach(pt=>{
      if(pt.closest('.enside'))return;
      const p=pt.querySelector(':scope>.pc>p')||pt.querySelector(':scope>.pc'); if(!p) return;
      let term=null; const fi=p.firstElementChild;
      if(fi&&fi.tagName==='I'){const before=p.textContent.slice(0,p.textContent.indexOf(fi.textContent));const after=p.textContent.slice(p.textContent.indexOf(fi.textContent)+fi.textContent.length);if(!before.trim()&&/^\s*:/.test(after)) term=fi.textContent}
      if(!term){const m=/^\s*[”"“‘']([^”"“’']{2,80})[”"“’']\s*:/.exec(p.textContent); if(m) term=m[1]}
      if(!term){const m=/^\s*([^:;.]{2,110}?)\s+:\s/.exec(p.textContent.replace(/[\s\u00a0]+/g,' ')); if(m&&!/^(a|b|c|i|ii)\)/.test(m[1])) term=m[1]}
      if(!term) return;
      const top=pt.parentElement.closest('.np,[data-p]')||art;
      // Läs endast ingressen. I en hel .pb kan ett senare led nämna
      // denna förordning trots att definitionerna bara gäller ett kapitel.
      const leadEl=top.querySelector(':scope>.pb>p')||top.querySelector('p')||art.querySelector('p');
      const lead=leadEl?.textContent||'';
      const sc=scopeOf(art,lead);
      if(sc.kind==='unknown')return;
      term.split(/\s+(?:eller|respektive)\s+|\s*,\s+|\s*;\s*/).map(x=>x.replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim()).filter(x=>x.length>=3&&x.length<=70).forEach(x=>{
        const w=x.split(' '); const pat=w.map((y,i)=>reEsc(y)+(i===w.length-1?SFX:'')).join('\\s+');
        defs.push({term:x,re:new RegExp('^'+pat+'$','iu'),pat,pt:originalId(pt),art:originalId(art),doc:art.dataset.doc,sc});
      });
    });
  });
  return termExpression(defs)
}
function buildDefs(){buildSid();({defs:DEFS,re:DEFRE}=definitionIndex())}
function rebuildMainDefs(){stripDefMarks($('#content'));buildDefs();observeDefs()}
function stripDefMarks(root){$$('span.dt',root).forEach(e=>{const p=e.parentNode;e.replaceWith(e.textContent);p.normalize()});$$('.art,.enside',root).forEach(a=>dmarked.delete(a))}
function defsFor(term,art,defs){
  const aid=originalId(art),sid=SIDOF[aid]||'',doc=art.dataset.doc;
  const guideline=['gdod','gpd','gdt'].includes(doc);
  // Adressater och inledning hänvisar till artikel 4 i EBA-förordningen.
  if(guideline&&/^(gdod-[1238]|gpd-[1237]|gdt-[1237])$/.test(aid))return [];
  // 2021/930 artikel 1.1 hänvisar uttryckligen till just den här
  // definitionen i CRR. Visa närliggande IRK-termer enbart för jämförelse.
  const explicit=d=>(doc==='d930'&&d.pt==='crr-142-1-2')||
    (d.art==='crr-142'&&(guideline||doc==='hval'||doc==='d439'||doc==='d529'));
  return defs.map((d,i)=>[d,i]).filter(([d])=>d.re.test(term)&&(d.art!==aid||d.sc.kind==='art')&&(
    explicit(d)||(d.doc===doc&&(d.sc.kind==='doc'||(d.sc.kind==='sid'&&(sid===d.sc.sid||sid.startsWith(d.sc.sid+'.')))||(d.sc.kind==='art'&&d.sc.art===aid)))||
    (d.sc.kind==='doc'&&(
      (d.doc==='crr'&&(guideline||['hval','d529','d439','d930','d171'].includes(doc)))||
      (d.doc==='dcrd'&&guideline)||(d.doc==='gpd'&&doc==='gdt')))))
   .sort((a,b)=>(b[0].doc===doc)-(a[0].doc===doc)||((b[0].sc.sid||'').length-(a[0].sc.sid||'').length)).map(x=>x[1]);
}
function markEnglishDefinitions(art,aside,source,v){
  if(!aside||!source||document.body.classList.contains('nodefs'))return;
  const idx=englishTerms(source,v);
  markDefs(aside,idx.defs,idx.re,art)
}
const dmarked=new WeakSet();
function markDefs(art,defs=DEFS,regex=DEFRE,context=null){
  if(!context&&art.closest('.enside'))return;
  if(!context)linkUnit(art.closest('.art,.rct'),contextVersionFor(art));
  if(!context&&art.dataset.doc==='hval'){
    const v=contextVersionFor(art);
    ensureEN().then(()=>{
      if(art.isConnected&&v===contextVersionFor(art)&&defs===(art.closest('#spbody')?SPDefs?.defs:DEFS))
        markEnglishDefinitions(art,art,defs,v)
    });
    return
  }
  if(!context)markEnglishDefinitions(art,art.querySelector(':scope>.enside'),defs,contextVersionFor(art));
  if(!regex||dmarked.has(art)||document.body.classList.contains('nodefs')) return; dmarked.add(art);
  const seen=new Set(); let cnt=0;
  const skip='a,.at,.dt,button,.pl,.pn,sup,mark,.chips,.mod,i'+(context?'':',.enside');
  const w=document.createTreeWalker(art,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest(skip)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  const nodes=[];let n;while((n=w.nextNode()))nodes.push(n);
  for(const node of nodes){
    if(cnt>60) break; const s=node.nodeValue; regex.lastIndex=0; let m, last=0; const frag=[];
    while((m=regex.exec(s))){const key=m[0].toLowerCase(); const ds=defsFor(m[0],context||art,defs); if(!ds.length) continue; const k0=defs[ds[0]].pt+'|'+defs[ds[0]].term; if(seen.has(k0)) continue; seen.add(k0);
      frag.push([m.index,m[0],ds]); cnt++}
    if(!frag.length) continue;
    const f=document.createDocumentFragment(); frag.forEach(([i,t,ds])=>{f.appendChild(document.createTextNode(s.slice(last,i)));const sp=document.createElement('span');sp.className='dt';sp.dataset.defs=ds.join(',');if(context)sp.dataset.defLang='en';sp.tabIndex=0;sp.setAttribute('role','button');sp.setAttribute('aria-label','Definition av '+t);sp.textContent=t;f.appendChild(sp);last=i+t.length});
    f.appendChild(document.createTextNode(s.slice(last))); node.replaceWith(f);
  }
}
let dio=null;
function observeDefs(){if(dio) dio.disconnect(); if(!DEFS) return; dio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){markDefs(e.target);dio.unobserve(e.target)}}),{rootMargin:'400px 0px'}); $$('.doc:not(.extdoc) .art').forEach(a=>{if(!dmarked.has(a)) dio.observe(a)})}
function defFrag(sp,day=asAt){
  const right=sp.closest('#spbody'),v=contextVersionFor(sp),src=right?SPDefs.defs:DEFS;
  const lang=sp.dataset.defLang||'sv',defs=lang==='en'?englishTerms(src,v).defs:src;
  const ds=(sp.dataset.defs||'').split(',').filter(Boolean).map(Number).map(i=>defs[i]).filter(Boolean); const box=document.createElement('div');
  ds.forEach((d,j)=>{
    const h=document.createElement('div');h.className='rh';
    h.textContent=(j?'Även: ':'')+'Definition i '+SHORT[d.doc]+' '+label(d.pt).replace('Art. ','art. ')+' · gäller för '+d.sc.txt;
    if(d.doc!==sp.closest('.art')?.dataset.doc){
      h.textContent='Jämför · '+h.textContent;
      resultEdition(h,d.pt,v,day)
    }
    box.appendChild(h);
    if(d.row){
      const table=document.createElement('table');table.className='gltab';
      table.append(stripIds(d.row.cloneNode(true)));stripDefMarks(table);box.appendChild(table)
    }else{
      const f=fragment(d.pt,lang,v,day);if(f){stripDefMarks(f.node);box.appendChild(f.node)}
      if(d.pt==='d171-1-2'){
        const hint=document.createElement('div');hint.className='rh';
        hint.textContent='Se även artikel 1.3 om enskilda kreditfaciliteter och artikel 2.2 om andra exponeringar än hushållsexponeringar.';
        box.append(hint)
      }
    }
    if(j){
      const a=document.createElement('button');a.type='button';
      a.onclick=()=>openSourceTarget(d.pt,v,day,!!right,false);
      a.textContent='Öppna '+SHORT[d.doc]+' '+label(d.pt);box.appendChild(a)
    }
  });
  if(!ds.length) box.appendChild(noteEl('Ingen definition hittades.'));
  return {lang,key:'def:'+lang+':'+(ds[0]?ds[0].pt:sp.textContent),id:ds[0]?ds[0].pt:null,contextVersion:v,version:ds[0]?.doc==='crr'?v:undefined,label:'Definition: '+(ds[0]?ds[0].term:sp.textContent),title:'Markeringen bygger på automatisk matchning av ordformer. Kontrollera att ordet används i den definierade betydelsen.',node:box};
}

/* ---------- anteckningar ---------- */
let NOTES={},noteStore,editor=null;
function loadNotes(){
  noteStore=window.irkNoteStore({asDoc,DOC,earlier});
  NOTES=noteStore.load();
  window.addEventListener('storage',e=>{
    if(e.key!==null&&e.key!==noteStore.storage&&e.key!==noteStore.legacy)return;
    if(editor||$('#noteMerge'))return; // Sparandet jämför alltid med den inlästa kopian.
    NOTES=noteStore.load();notesChanged()
  })
}
function updNoteCount(){
 const count=Object.keys(NOTES).length;
 $('#bnotes').textContent='Anteckningar ('+count+')';
 const home=$('[data-hm="notes"] .n');if(home)home.textContent=count
}
function notesChanged(){
 updNoteCount();refreshNoteMarks();
 const edit=$('#crdNote');if(edit)edit.textContent=NOTES[edit.dataset.key]?'Redigera anteckning · 2027':'Anteckna · 2027';
 if(!$('#sview').hidden&&$('#sview').dataset.view==='notes')openNotesView()
}
function commitNotes(next){
 noteStore.save(next);NOTES=next;notesChanged()
}
function saveNotes(data){
 try{commitNotes(noteStore.decode(data));return true}
 catch(err){toast(err.message);return false}
}
function noteFor(id,v=CV,day=asAt){
 return NOTES[noteStore.key(noteStore.context(id,v,day))]
}
function noteArt(id){return artOf(id)||id}
function editionNotes(v=CV,day=asAt){
 return Object.values(NOTES).filter(n=>n.edition===noteStore.context(n.id,v,day).edition)
}
function noteLabel(n){
 if(crdFutureNote(n))return 'CRD · konsoliderad 11.1.2027';
 const k=asDoc(n.id);
 if(n.edition==='unknown')return 'Okänd lydelse';
 if(n.edition.startsWith('eut:'))return 'Grundakt · EUT';
 if(k==='crr')return VLAB[n.v]?'CRR · '+fmtD(VLAB[n.v].frm):'CRR · '+n.v+' (saknas)';
 if(k==='gdod')return glLabel(earlier(n.day));
 return n.edition===noteStore.context(n.id,CV,n.day).edition?DOC[k]?.version||SHORT[k]:n.edition.replace(/^source:/,'')
}
function noteInfo(n){
 return [noteLabel(n),n.day?'Frågedatum '+fmtD(n.day):'',
   n.ts?'Ändrad '+new Date(n.ts).toLocaleDateString('sv-SE'):''].filter(Boolean).join(' · ')
}
function noteVersion(n){
 return n.v||dateVersion(n.day)?.v||CV
}
// Möjliga mål ändras bara vid byte av källpaket (ny sidladdning).
const noteTargets=new Map();
function crdFutureNote(n){
 return n?.id?.startsWith('dcrd-')&&n.edition==='source:'+CRD27.celex
}
function noteAvailable(n){
 if(!n||n.edition==='unknown'||!DOC[asDoc(n.id)])return false;
 if(crdFutureNote(n))return crdTargets(n.id.split('-')[1]).includes(n.id.slice(5));
 const v=noteVersion(n);
 if(n.edition!==noteStore.context(n.id,v,n.day).edition)return false;
 const k=noteStore.key(n);
 if(!noteTargets.has(k))noteTargets.set(k,!!pinTarget(n.id,v,n.day));
 return noteTargets.get(k)
}
function noteRef(n){
 if(crdFutureNote(n))return crdLabel(n.id.slice(5))+' i direktiv 2013/36/EU';
 if(asDoc(n.id)!=='gdod')return formalRef(n.id)||n.id;
 if(n.edition==='unknown')return 'EBA/GL/2016/07 · '+label(n.id);
 const src=earlier(n.day)?glRef.replace(', ändrade genom EBA/GL/2026/05',''):glRef;
 return formalRef(n.id).replace(FORMAL.gdod,src)
}
function noteButton(b){
 const host=b.closest('.pop,.card'),f=host?._fr;if(!f)return;
 b.textContent=noteFor(f.id,f.contextVersion||CV,host._quoteDay??asAt)?'✎ Anteckning':'Anteckning'
}
function markEnglishNote(art,id){
 const en=art?.querySelector(':scope>.enside');if(!en)return;
 const key=CSS.escape('en_'+id);
 en.querySelector('[id="'+key+'"],[data-enid="'+key+'"]')?.classList.add('hasnote')
}
function markNotes(right){
 const root=right?$('#spbody'):$('#content'),find=right?spLookup:id=>document.getElementById(id);
 $$('.hasnote',root).forEach(n=>n.classList.remove('hasnote'));
 $$('.chip.kno',root).forEach(n=>n.remove());
 const counts=new Map();
 for(const n of editionNotes(right?SPV:CV)){
   const el=find(n.id);
   if(!el||!root.contains(el)||!inVer(el,right?SPV:CV))continue;
   if(!el.matches('.art')){
     el.classList.add('hasnote');
     markEnglishNote(el.closest('.art,.rct'),n.id)
   }
   const a=noteArt(n.id);counts.set(a,(counts.get(a)||0)+1)
 }
 for(const [id,count] of counts){
   const h=find(id)?.querySelector(':scope>.at');if(!h)continue;
   let box=h.querySelector(':scope>.chips');
   if(!box){box=document.createElement('span');box.className='chips';(h.querySelector('.cpen')||h.querySelector('.an')||h.lastElementChild)?.after(box)}
   box.prepend(mkChip('no',id,'✎ '+count,'Dina anteckningar till den här lydelsen'))
 }
}
function refreshNoteMarks(){
 if(!noteStore)return;
 markNotes(false);if(splitOn()&&SPK)markNotes(true);
 $$('.editNote').forEach(noteButton);
 for(const card of $$('#pinlist .card')){
   const f=card._fr;if(!f?.noteArticle)continue;
   const node=notesFrag(f.noteArticle,f.contextVersion,card._quoteDay,f.fromRight).node;
   $('.pb2',card).replaceChildren(node);f.node=node
 }
 toolsUI?.badges()
}
function openNote(id,x,y,version=CV,day=asAt,saved=null){
 if(noteStore.blocked)return toast(noteStore.blocked);
 const context=saved||noteStore.context(id,version,day);
 const key=noteStore.key(context),original=NOTES[key],n=original||context;
 if(!saved&&!noteAvailable(n))return toast('Bestämmelsen saknas i den valda lydelsen.');
 if(editor){
   if(editor.dirty())return toast('Spara eller stäng den öppna anteckningen först.');
   editor.remove()
 }
 closePops();
 const d=document.createElement('div');d.className='noted';d.setAttribute('role','dialog');d.setAttribute('aria-labelledby','noteTitle');
 d.innerHTML='<div class="nh"><b id="noteTitle"></b><small></small></div><textarea rows="7" aria-label="Anteckning" placeholder="Skriv din anteckning. Den sparas lokalt i webbläsaren."></textarea><p class="noteStatus" role="status" hidden></p><div class="nb"><button type="button" data-a="save" class="pri">Spara</button><button type="button" data-a="del">Ta bort</button><button type="button" data-a="close">Stäng</button><span class="nk">Ctrl+Enter sparar · Esc stänger</span></div>';
 $('b',d).textContent=noteRef(n);$('small',d).textContent=noteInfo(n);
 const ta=$('textarea',d),status=$('.noteStatus',d),del=$('[data-a="del"]',d);
 ta.value=n.t||'';del.hidden=!original;
 const notice=text=>{status.hidden=!text;status.textContent=text};
 const choices=[n];let select;
 if(n.edition==='unknown'){
   select=document.createElement('select');select.setAttribute('aria-label','Knyt till en kontrollerad lydelse');
   select.add(new Option('Behåll utan fastställd lydelse','0'));
   const choicesForDoc=asDoc(id)==='crr'?Object.keys(VLAB).map(v=>noteStore.context(id,v,n.day)):
     [priorGLDay,'2026-10-19'].map(day=>noteStore.context(id,CV,day));
   for(const option of choicesForDoc){
     if(!noteAvailable(option))continue;
     select.add(new Option(noteLabel(option),String(choices.length)));choices.push(option)
   }
   ta.before(select);notice('Uppgift om lydelse saknas. Välj endast en utgåva som du har kontrollerat.')
 }else if(!noteAvailable(n))notice('Den sparade lydelsen saknas. Texten i anteckningen kan fortfarande redigeras.');
 else notice(crdFutureNote(n)?'Anteckningen hör bara till konsolideringen den 11 januari 2027.':sourceDate(asDoc(id),n.day,n.v,id).warning);
 d.dirty=()=>ta.value!==(n.t||'')||!!select?.selectedIndex;
 const close=()=>{d.remove();editor=null};
 const save=(remove=false)=>{
   const chosen=choices[select?.selectedIndex||0],dest=noteStore.key(chosen);
   if(NOTES[key]!==original)return notice('Anteckningen har ändrats. Kopiera din text och öppna anteckningen igen.');
   if(!remove&&!ta.value.trim())return notice('Skriv en anteckning eller välj Ta bort.');
   if(!remove&&dest!==key&&NOTES[dest])return notice('Den lydelsen har redan en anteckning. Inget har skrivits över.');
   const next={...NOTES};delete next[key];
   if(!remove)next[dest]={...chosen,t:ta.value,ts:new Date().toISOString()};
   try{commitNotes(next)}catch(err){notice(err.message);return}
   close();toast(remove?'Anteckningen togs bort':'Anteckningen sparades')
 };
 $('[data-a="save"]',d).onclick=()=>save();
 $('[data-a="close"]',d).onclick=close;
 del.onclick=()=>{
   if(del.dataset.confirm)return save(true);
   del.textContent='Bekräfta borttagning';del.dataset.confirm='1';
   notice('Bara anteckningen för den här lydelsen tas bort.')
 };
 d.addEventListener('keydown',e=>{
   if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();save()}
   if(e.key==='Escape'){e.stopPropagation();close()}
 });
 const host=$('#action[open] #crdCompare')?$('#action'):document.body;
 host.appendChild(d);editor=d;
 if(host!==document.body)host.addEventListener('close',()=>{
   if(editor===d&&d.isConnected){document.body.appendChild(d);ta.focus()}
 },{once:true});
 d.style.left=Math.max(8,Math.min(x,innerWidth-d.offsetWidth-8))+'px';
 d.style.top=Math.max(8,Math.min(y+12,innerHeight-d.offsetHeight-8))+'px';ta.focus()
}
function pointedId(t){
 if(!t?.closest)return null;
 for(let el=t.closest('[data-enid],[id]');el;el=el.parentElement?.closest('[data-enid],[id]')){
   const id=(el.dataset.enid||el.id).replace(/^(S_|en_)/,'');
   if(splitId(id)&&!/-fn-|-top$/.test(id)&&el.closest('.art,.rct'))return id
 }
 return null
}
function noteAtPointer(t){
 const host=t?.closest?.('.pop,.card'),v=contextVersionFor(t);
 let id=host?._fr?.id||pointedId(t),day=host?._quoteDay??asAt;
 const old=t?.closest?.('details.amold'),art=old?.closest('.art');
 if(old&&art){
   const target=oldSelectionId(art,old,t);
   if(!target)return toast('Den äldre textens nummer kunde inte fastställas.');
   id=target;day=priorGLDay
 }
 if(id)openNote(id,lastMouse.x-200,lastMouse.y,v,day)
}
function sortedNotes(values=Object.values(NOTES)){
 return values.sort((a,b)=>ORDER.indexOf(asDoc(a.id))-ORDER.indexOf(asDoc(b.id))||cmpId(a.id,b.id)||
   a.id.localeCompare(b.id,'sv',{numeric:true})||a.edition.localeCompare(b.edition))
}
function noteRow(n,right=false){
 const r=document.createElement('div');r.className='blr noteRow';
 r.innerHTML='<button type="button" class="noteTarget"></button><small></small><div class="ntx"></div><button type="button" class="chip" data-edit="">Redigera</button>';
 const target=$('.noteTarget',r),edit=$('[data-edit]',r);
 target.textContent=crdFutureNote(n)?'CRD · '+crdLabel(n.id.slice(5)):[SHORT[asDoc(n.id)],label(n.id)].filter(Boolean).join(' · ');
 target.disabled=!noteAvailable(n);target.title=target.disabled?'Sparad lydelse saknas':'Öppna i sparad lydelse';
 target.onclick=()=>{
   if(!splitDesktop.matches)showLeftSide(false);
   if(crdFutureNote(n)){
     const id='crd2027-'+n.id.slice(5);
     if(location.hash==='#'+id)go(id);else location.hash=id;
     return
   }
   const v=noteVersion(n),useRight=splitOn()&&(right||asDoc(n.id)===SPK&&(active!==SPK||SPK==='crr'&&SPV===v&&CV!==v));
   openSourceTarget(n.id,v,n.day,useRight,false)
 };
 $('small',r).textContent=noteInfo(n);$('.ntx',r).textContent=n.t;
 edit.dataset.edit=n.id;
 edit.onclick=e=>{
   e.stopPropagation();
   const pos=edit.getBoundingClientRect();
   openNote(n.id,pos.left,pos.bottom,noteVersion(n),n.day,n)
 };
 return r
}
function notesFrag(aid,v=CV,day=asAt,right=false){
 const box=document.createElement('div'),items=editionNotes(v,day).filter(n=>noteArt(n.id)===aid);
 for(const n of sortedNotes(items))box.append(noteRow(n,right));
 if(!items.length)box.textContent='Inga anteckningar kvar för den här lydelsen.';
 return {key:'notes:'+aid,noteArticle:aid,contextVersion:v,day,fromRight:right,
   label:SHORT[asDoc(aid)]+' · '+label(aid)+' · anteckningar',title:'',node:box,nolang:true}
}
function noteExport(n){
 const c=noteAvailable(n)&&(crdFutureNote(n)?crdCitation(n.id.slice(5),'sv'):citation(n.id,noteVersion(n),'sv',n.day));
 if(!c)return {label:[SHORT[asDoc(n.id)],label(n.id)].filter(Boolean).join(' · '),sub:noteInfo(n),
   warning:'Den sparade lydelsen kunde inte fastställas. Endast anteckningen återges.',privateNote:n};
 return {...citationItem(c),privateNote:n}
}
function importNotes(incoming){
 const baseline=NOTES;
 const {next,added,conflicts}=noteStore.merge(baseline,incoming);
 const apply=()=>{
   if(baseline!==NOTES)throw Error('Anteckningarna har ändrats. Läs in filen igen.');
   let replaced=0;
   for(const c of conflicts)if(c.choice.value==='incoming'){next[c.key]=c.incoming;replaced++}
   if(added||replaced)commitNotes(next);
   const report='Nya anteckningar '+added+' · Ersatta '+replaced+' · Bibehållna vid konflikt '+(conflicts.length-replaced);
   if($('#noteReport'))$('#noteReport').textContent=report;
   toast(report)
 };
 if(!conflicts.length)return apply();
 const page=modal('Jämför anteckningar','<div id="noteMerge"><p></p><div class="noteChoices"></div><p role="status"></p><div class="row"><button id="noteApply">Spara val och läs in</button> <button id="noteCancel">Avbryt</button></div></div>');
 $('#noteMerge p').textContent='Nya anteckningar '+added+'. För '+conflicts.length+' bestämmelser finns olika texter eller frågedatum i samma lydelse. Välj vilken anteckning som ska sparas. Inget har ändrats ännu.';
 for(const c of conflicts){
   const section=document.createElement('fieldset');
   section.innerHTML='<legend></legend><b>På enheten</b><small></small><div class="ntx"></div><b>I säkerhetskopian</b><small></small><div class="ntx"></div><label>Spara <select><option value="local">Behåll på enheten</option><option value="incoming">Använd säkerhetskopian</option></select></label>';
   $('legend',section).textContent=[SHORT[asDoc(c.local.id)],label(c.local.id),noteLabel(c.local)].filter(Boolean).join(' · ');
   [c.local,c.incoming].forEach((n,i)=>{
     $$('small',section)[i].textContent=noteInfo(n);$$('.ntx',section)[i].textContent=n.t
   });
   c.choice=$('select',section);$('.noteChoices',page).append(section)
 }
 const close=()=>$('#action').close();
 $('#noteApply').onclick=()=>{try{apply();close()}catch(err){$('#noteMerge [role=status]').textContent=err.message}};
 $('#noteCancel').onclick=close;
 $('#action').addEventListener('close',()=>$('#noteMerge',page)?.remove(),{once:true})
}
function openNotesView(){
 const items=sortedNotes();
 const side=$('#side'),preserve=!$('#sview').hidden&&$('#sview').dataset.view==='notes';
 const top=preserve?side.scrollTop:0;
 showSideView('Anteckningar','<div class="nbar"><button type="button" id="nexp" class="pri">Exportera till Word</button><button type="button" id="nbak">Säkerhetskopiera</button><button type="button" id="nimp">Läs in säkerhetskopia</button><input type="file" id="nfile" accept=".json,application/json" hidden></div><p id="noteReport" role="status"></p><p class="rinfo">Anteckningar sparas lokalt per lydelse. Peka på texten och tryck <kbd>N</kbd> eller välj Anteckning i en fäst bestämmelse. Säkerhetskopian och Word-filen innehåller dina texter.</p>');
 const panel=$('#sview');panel.dataset.view='notes';
 $('#noteReport').textContent=noteStore.blocked||items.length+' '+(items.length===1?'anteckning':'anteckningar');
 for(const n of items)panel.append(noteRow(n));
 side.scrollTop=top;
 $('#nexp').disabled=!items.length;
 $('#nexp').onclick=()=>exportDocx(sortedNotes().map(noteExport),'Anteckningar');
 $('#nbak').disabled=!!noteStore.blocked&&noteStore.raw===null;
 $('#nbak').onclick=()=>{
   const json=noteStore.blocked?noteStore.raw:JSON.stringify(noteStore.pack(NOTES),null,2);
   dl(new Blob([json],{type:'application/json'}),'anteckningar-rattsaktslasare-'+isoToday()+'.json')
 };
 $('#nimp').disabled=!!noteStore.blocked;
 $('#nimp').onclick=()=>$('#nfile').click();
 $('#nfile').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   try{importNotes(noteStore.decode(JSON.parse(await f.text())))}
   catch(err){
     const msg=err instanceof SyntaxError?'Filen kunde inte läsas. Inga anteckningar ändrades.':err.message;
     if($('#noteReport'))$('#noteReport').textContent=msg;toast(msg)
   }finally{e.target.value=''}
 }
}

/* ---------- Word-export (.docx) ---------- */
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){
  const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  const u16=n=>[n&255,(n>>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
  files.forEach(([name,str])=>{const nm=enc.encode(name),data=str instanceof Uint8Array?str:enc.encode(str),c=crc32(data);
    const lh=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0)]);
    parts.push(lh,nm,data);
    cd.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
    off+=lh.length+nm.length+data.length});
  const cdl=cd.reduce((s,x)=>s+x.length,0);
  const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cdl),...u32(off),...u16(0)]);
  return new Blob([...parts,...cd,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
function xe(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')}
function wp(text,o={}){
  const rp=(o.b?'<w:b/>':'')+(o.i?'<w:i/>':'')+(o.sz?'<w:sz w:val="'+o.sz+'"/><w:szCs w:val="'+o.sz+'"/>':'')+(o.c?'<w:color w:val="'+o.c+'"/>':'');
  const pp=(o.style?'<w:pStyle w:val="'+o.style+'"/>':'')+(o.keep?'<w:keepNext/>':'')+'<w:spacing w:before="'+(o.before||0)+'" w:after="'+(o.after==null?80:o.after)+'"/>'+(o.ind?'<w:ind w:left="'+o.ind+'"'+(o.hang?' w:hanging="'+o.hang+'"':'')+'/>':'');
  const runs=(Array.isArray(text)?text:[[text,{}]]).map(([t,ro])=>{
    if(ro?.drawing)return ro.drawing;
    const r2=rp+(ro?.script?'<w:vertAlign w:val="'+(ro.script==='sup'?'superscript':'subscript')+'"/>':'')+(ro&&ro.b?'<w:b/>':'')+(ro&&ro.i?'<w:i/>':'');return String(t).split('\n').map((ln,i)=>(i?'<w:r><w:br/></w:r>':'')+'<w:r>'+(r2?'<w:rPr>'+r2+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xe(ln)+'</w:t></w:r>').join('')}).join('');
  return '<w:p><w:pPr>'+pp+'</w:pPr>'+runs+'</w:p>';
}
/* Samma ordning och innehåll för förhandsvisning, urklipp och Word.
   Separata objekt för bilder och typografi, även när texten radbryts. */
function sourcePicture(img,number){
  const src=img.getAttribute('src')||'';
  const type=/^data:image\/(jpe?g|png);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(src);
  const title=img.closest('figure')?'Figur':/left accolade/i.test(img.alt)?'Klammer':'Formel';
  const caption=img.closest('figure')?.querySelector('figcaption')?.textContent;
  const sourceNumber=caption?.match(/^\s*Figure\s+(\d+)\b/i)?.[1];
  const alt=title+' '+(sourceNumber||number),desc=img.alt&&img.alt!=='image'?img.alt:alt;
  let w=Number(img.getAttribute('width')),h=Number(img.getAttribute('height'));
  const png=type?.[1].toLowerCase()==='png';
  // De inbäddade PNG-figurerna i handboken saknar ibland HTML-mått.
  if(png&&(!w||!h)&&type[2].length>=32){
    const header=new DataView(Uint8Array.from(atob(type[2].slice(0,32)),ch=>ch.charCodeAt(0)).buffer);
    w=header.getUint32(16);h=header.getUint32(20)
  }
  if(!type||!(w>0&&h>0&&isFinite(w)&&isFinite(h)))return {text:'['+alt+' kan inte återges. Kontrollera originalet.]'};
  const scale=Math.min(1,564/w,740/h);
  return {src,ext:png?'png':'jpg',width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale)),
    alt:desc,text:title==='Klammer'?'{':'['+alt+' · bild saknas i ren text. Se originalet.]'}
}
function printNotation(root){
  const parts=[];
  let count=0;
  // Tillfälliga markörer finns bara i klonen medan blanksteg och stycken ordnas.
  const mark=(n,obj)=>n.replaceWith('\uE000'+(parts.push(obj)-1)+'\uE001');
  $$('sup,sub',root).forEach(n=>{
    const value=n.textContent.trim(),ref=n.closest('.fnr');
    if(ref){
      const wrapped=ref.textContent.includes('(')||(/\(\s*$/.test(ref.previousSibling?.textContent)&&/^\s*\)/.test(ref.nextSibling?.textContent));
      if(!wrapped)n.textContent='('+value+')';
      return
    }
    const up=n.tagName==='SUP',glyphs=up?'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾':'₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎';
    const text=/^[0-9+−=()-]+$/.test(value)?value.replace(/./g,d=>glyphs['0123456789+-=()'.indexOf(d==='−'?'-':d)]):(up?'^':'_')+'('+value+')';
    mark(n,{value,text,script:up?'sup':'sub'})
  });
  $$('img',root).forEach(i=>{
    // I t.ex. CRR 153.1 ii ligger skiljetecknet direkt efter formelns stycke.
    const p=i.parentElement,next=p?.nextSibling;
    if(p?.matches('p')&&!p.textContent.trim()&&next?.nodeType===Node.TEXT_NODE&&/^\s*[,.;:]\s*$/.test(next.data)){
      if(i.nextSibling?.nodeType===Node.TEXT_NODE&&!i.nextSibling.data.trim())i.nextSibling.remove();
      p.append(next.data.trim());next.remove()
    }
    mark(i,sourcePicture(i,++count))
  });
  $$('td,th',root).forEach(c=>{
    $$('p',c).forEach(p=>{if(p.nextElementSibling)p.append(' ')});
    if(c.nextElementSibling)c.append('\t'.repeat(c.colSpan))
  });
  return text=>{
    const runs=parts.length?text.split(/(\uE000\d+\uE001)/).filter(Boolean).map(s=>/^\uE000\d+\uE001$/.test(s)?(parts[+s.slice(1,-1)]||s):s):[text];
    return {runs,text:runs.map(r=>typeof r==='string'?r:r.text).join('')}
  }
}
function quoteContent(root){
  const decode=printNotation(root);
  $$('p,li,tr,caption,h3,.pl,.pn,.np,.pt,.ast,.an',root).filter(e=>!e.closest('th,td')).forEach(e=>e.append(e.matches('.pl,.pn,.an')?' ':'\n'));
  return decode(root.textContent.replace(/[ \u00a0]+/g,' ').replace(/ *\n\s*/g,'\n').trim())
}
function richText(runs){
  return runs.map(r=>{
    if(r.src)return '<img src="'+r.src+'" width="'+r.width+'" height="'+r.height+'" alt="'+esc(r.alt)+'" style="max-width:100%;height:auto">';
    if(r.script)return '<'+r.script+'>'+esc(r.value)+'</'+r.script+'>';
    return esc(r.text??r).replace(/\n/g,'<br>')
  }).join('')
}
function wordPictures(){
  const files=[],rels=[],seen=new Map();
  let count=0;
  function drawing(r){
    let rel=seen.get(r.src);
    if(!rel){
      const file='media/image'+(seen.size+1)+'.'+r.ext;
      rel='rId'+(seen.size+2);seen.set(r.src,rel);
      const data=atob(r.src.slice(r.src.indexOf(',')+1));
      files.push(['word/'+file,Uint8Array.from(data,ch=>ch.charCodeAt(0))]);
      rels.push('<Relationship Id="'+rel+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="'+file+'"/>')
    }
    const size='cx="'+r.width*9525+'" cy="'+r.height*9525+'"',id=++count;
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent '+size+'/>'+
      '<wp:docPr id="'+id+'" name="Bild '+id+'" descr="'+xe(r.alt)+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
      '<pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="Bild '+id+'"/><pic:cNvPicPr/></pic:nvPicPr>'+
      '<pic:blipFill><a:blip r:embed="'+rel+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext '+size+'/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'+
      '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
  }
  return {files,rels,drawing}
}
function wordRuns(runs,pictures){
  return runs.map(r=>r.src?['',{drawing:pictures.drawing(r)}]:r.script?[r.value,{script:r.script}]:[r.text??r,{}])
}
// Knyt tabeller och källnoter till just den citerade helheten. Vid ett
// texturval eller utdrag i en arbetsyta används egna runs utan resten.
const wordExtras=new WeakMap();
function citationStructure(section,v,comparison=null){
  const notes=new Map();
  for(const a of $$('a.fnr',section)){
    if(comparison){
      const marker=$('sup',a)||a,number=marker.textContent.match(/\d+/)?.[0];
      const next=comparison.mapping[number],text=comparison.notes[next];
      if(!text)throw new Error('Kontrollera CRD-not '+number+' mot EUR-Lex.');
      marker.textContent=marker.textContent.replace(number,next);
      notes.set(next,[text]);continue
    }
    const f=footnoteFor(a,v);
    if(f&&!notes.has(f.key))notes.set(f.key,quoteContent(f.node).runs)
  }
  const tables=[];
  section=section.cloneNode(true);
  const cellRuns=cell=>{
    const box=document.createElement('div');box.append(cell.cloneNode(true));
    return quoteContent(box).runs
  };
  for(const table of $$('table',section)){
    if(!section.contains(table))continue;
    const rows=[...table.rows].map(tr=>[...tr.cells].map(cell=>({
      span:cell.colSpan,height:cell.rowSpan,heading:cell.localName==='th',
      runs:cellRuns(cell)
    })));
    if(!rows.length)continue;
    const caption=table.caption?.textContent.trim();
    table.replaceWith('\n'+(caption?caption+'\n':'')+'\uE002'+(tables.push({rows})-1)+'\uE003\n')
  }
  const runs=tables.length?quoteContent(section).runs.flatMap(r=>typeof r!=='string'?r:
    r.split(/(\uE002\d+\uE003)/).filter(Boolean).map(s=>s.startsWith('\uE002')?tables[+s.slice(1,-1)]:s)):null;
  return {runs,notes:[...notes.values()]}
}
function wordTable(rows,pictures){
  // En lodrät fortsättningscell behöver samma bredd som startcellen.
  const active=new Map();
  let columns=0;
  const tr=rows.map((cells,index)=>{
    let col=0,xml='';
    function cell(span,merge,content,bold=false){
      xml+='<w:tc><w:tcPr>'+(span>1?'<w:gridSpan w:val="'+span+'"/>':'')+
        (merge?'<w:vMerge w:val="'+merge+'"/>':'')+'</w:tcPr>'+
        wp(wordRuns(content,pictures),{b:bold,sz:18,after:40})+'</w:tc>';
      col+=span
    }
    function advance(){
      while(active.has(col)){
        const {span,end}=active.get(col);
        if(index+1>=end)active.delete(col);
        cell(span,'continue',[])
      }
    }
    for(const c of cells){
      advance();
      const end=Math.min(rows.length,c.height===0?rows.length:index+c.height);
      if(end>index+1)active.set(col,{span:c.span,end});
      cell(c.span,end>index+1?'restart':'',c.runs,c.heading)
    }
    advance();
    columns=Math.max(columns,col);
    return '<w:tr>'+xml+'</w:tr>'
  });
  const edges=['top','left','bottom','right','insideH','insideV'].map(k=>
    '<w:'+k+' w:val="single" w:sz="4" w:color="B6BCC1"/>').join('');
  const grid=('<w:gridCol w:w="'+Math.floor(9026/Math.max(1,columns))+'"/>').repeat(columns);
  return '<w:tbl><w:tblPr><w:tblW w:type="pct" w:w="5000"/><w:tblBorders>'+edges+
    '</w:tblBorders></w:tblPr><w:tblGrid>'+grid+'</w:tblGrid>'+tr.join('')+'</w:tbl>'
}
function blocksOfNode(node){
  const root=node.cloneNode(true);
  $$('.cp,.cpen,.chips,a.mod,.mod,button,.ph,.enside,.amd,.amold,.ecb-page',root).forEach(e=>e.remove());
  const decode=printNotation(root);
  $$('.an',root).forEach(a=>a.after(' – '));
  const out=[];let cur=null,curB=null,isL=false,depth=0,kind='';
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  const flush=()=>{if(cur!==null){out.push({t:cur,l:isL,d:depth,k:kind})}};
  while((n=w.nextNode())){const pe=n.parentElement;const b=pe.closest('tr')||pe.closest('caption,p,li,.pb,.pc,.pl,.pn,h3,.note,.rh,.gap');
    if(cur===null||b!==curB){flush();cur='';curB=b;isL=!!(b&&b.matches('.pl,.pn'));let d=0,x=b;while(x&&x!==root){if(x.classList&&x.classList.contains('pt'))d++;x=x.parentElement}depth=d;kind=b?(b.matches('.note')?'note':b.matches('h3')?'h':b.matches('tr')?'tr':''):''}
    cur+=n.nodeValue}
  flush();
  const res=[];let pend='';
  out.forEach(o=>{const s=o.t.replace(/[  \r\n]+/g,' ').replace(/^\s+|\s+$/g,'');if(!s)return;if(o.l){pend+=s+' ';return}res.push({t:pend+s,d:o.d,k:o.k});pend=''});
  if(pend.trim())res.push({t:pend.trim(),d:0,k:''});
  return res.map(o=>({...o,runs:decode(o.t).runs}));
}
function exportDocx(items,title,includePrivate=true){
  if(!items.length){toast('Inget att exportera');return}
  const body=[],pictures=wordPictures();
  body.push(wp(title,{b:true,sz:32,after:60}));
  const used=new Set(items.map(it=>asDoc(it.id)||it.sourceDoc).filter(Boolean));
  const versions=[...new Set(items.map(it=>it.version===undefined?(it.id&&splitId(it.id)?.doc==='crr'?CV:null):it.version).filter(v=>VLAB[v]))];
  const vtxt=versions.map(v=>'CRR-lydelse: '+VLAB[v].label+' (konsoliderad version '+VLAB[v].cons+')').concat([...used].filter(k=>DOC[k]&&k!=='gdod'&&k!=='crr').map(k=>SHORT[k]+' · '+DOC[k].version));
  body.push(wp(['Utdrag ur IRK-läsaren '+new Date().toLocaleString('sv-SE'),...vtxt].join('. ')+'.',{i:true,sz:18,c:'555555'}));
  body.push(wp('Kontrollera rättsakter på EUR-Lex och riktlinjer och handböcker hos EBA. Konsoliderade texter är dokumentationshjälpmedel utan rättslig verkan. Endast texterna i EUT är giltiga.',{i:true,sz:18,c:'555555',after:240}));
  items.forEach(it=>{
    const id=it.id; const sp=id&&splitId(id);
    const day=it.day??asAt;
    let runs=it.runs,warning=it.warning||'';
    let head=it.label||'', sub=it.sub||'', node=it.node||null;
    if(id&&sp){const v=it.version===undefined?CV:it.version;const fr=fragment(id,it.lang||'sv',it.contextVersion||v||CV,day);head=sp.doc==='gdod'?noteRef({id,day}):formalRef(id);head=head.charAt(0).toUpperCase()+head.slice(1);
      const u=byVersion(id,it.contextVersion||v||CV);const tt=u&&u.closest('.art')?((u.closest('.art').querySelector('.ast')||{}).textContent||''):'';
      sub=[tt,sp.doc==='crr'?(VLAB[v]?'Lydelse '+VLAB[v].label:'Lydelse anges i utdraget, om tillämplig'):(DOC[sp.doc]?DOC[sp.doc].version:(EXTD[sp.doc]?EXTD[sp.doc].version:''))].filter(Boolean).join(' · ');
      if(!node&&fr) node=fr.node;
      const status=sourceDate(sp.doc,day,it.contextVersion||v,id);
      warning=[status.warning,languageNotice(id,it.contextVersion||v)].filter(Boolean).join(' ');
      if(sp.doc==='gdod')sub=glLabel(earlier(day))+' · egen sammanställning';
      if(status.label)sub=[sub,status.label].filter(Boolean).join(' · ');
      if(sp.doc==='gdod'&&it.day!==undefined&&!it.node){
        const c=citation(id,v,'sv',day);node=null;
        if(c){head=c.ref;sub=c.edition+' · '+c.url;runs=c.runs}
        else sub='Text saknas för det sparade datumet'
      }
    }else if(it.sourceDoc){
      const status=sourceDate(it.sourceDoc,day,it.contextVersion||it.version);
      const edition=it.sourceDoc==='gdod'?glLabel(earlier(day)):it.sourceDoc==='crr'?'':DOC[it.sourceDoc]?.version;
      sub=[sub,edition,status.label].filter(Boolean).join(' · ');
      warning=status.warning
    }
    body.push(wp(head,{b:true,sz:24,before:200,after:40,keep:true}));
    if(sub) body.push(wp(sub,{i:true,sz:18,c:'555555',after:100,keep:true}));
    if(!id&&VLAB[it.version])body.push(wp('Lydelse '+VLAB[it.version].label,{i:true,sz:18,c:'555555'}));
    if(it.lang==='en') body.push(wp('Engelsk språkversion',{i:true,sz:18,c:'555555'}));
    if(warning)body.push(wp(warning,{b:true,sz:21,c:'853900',keep:true}));
    if(runs){
      let paragraph=[];
      const flush=(last=false)=>{
        if(paragraph.length)body.push(wp(wordRuns(paragraph,pictures),{sz:21,after:48,keep:last&&!!it.links}));
        paragraph=[]
      };
      const detail=wordExtras.get(runs);
      for(const r of detail?.runs||runs){
        if(r.rows){
          flush();
          // Word sammanfogar annars tabeller som ligger direkt intill varandra.
          if(body.at(-1)?.endsWith('</w:tbl>'))body.push(
            '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>'
          );
          body.push(wordTable(r.rows,pictures));continue
        }
        if(typeof r!=='string'){paragraph.push(r);continue}
        r.split('\n').forEach((line,i)=>{if(i)flush();if(line)paragraph.push(line)})
      }
      flush(true);
      if(detail?.notes.length){
        body.push(wp('Källans fotnoter',{b:true,sz:18,keep:true}));
        for(const note of detail.notes)body.push(wp(wordRuns(note,pictures),{sz:18,after:40}))
      }
    }
    if(it.links)it.links.forEach((link,i)=>body.push(wp(link,{sz:18,c:'355776',keep:i<it.links.length-1})));
    if(node) blocksOfNode(node).forEach(b=>{if(b.k==='h')return;
      const style=b.k==='note'?{i:true,sz:18,c:'7a5a00'}:{ind:b.d*425||null,sz:21,after:60};
      body.push(wp(wordRuns(b.runs,pictures),style))});
    const n=includePrivate&&(it.privateNote||(id&&it.version!==null&&noteFor(id,it.contextVersion||it.version||CV,day)));
    if(n){
      body.push(wp('Egen anteckning · '+noteInfo(n),{b:true,sz:19,before:80,ind:284,c:'1F3864',keep:true}));
      body.push(wp(n.t,{sz:21,ind:284,c:'1F3864'}))
    }
  });
  const doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body.join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:lang w:val="sv-SE"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>';
  const files=[
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+pictures.rels.join('')+'</Relationships>'],
    ['word/document.xml',doc],['word/styles.xml',styles],...pictures.files];
  const blob=zip(files); dl(blob,(title==='Anteckningar'?'anteckningar':'utdrag')+'-'+isoToday()+'.docx'); toast('Word-filen skapades');
  return blob;
}
function exportPins(){
  const items=$$('#pinlist .card').reverse().flatMap(c=>{const fr=c._fr||{};const b=c.querySelector('.pb2');const lang=c.dataset.lang||'sv';
    const version=fr.version,contextVersion=fr.contextVersion,day=c._quoteDay;
    if(fr.noteArticle)return sortedNotes(editionNotes(contextVersion,day).filter(n=>noteArt(n.id)===fr.noteArticle)).map(noteExport);
    if(fr.id&&(!String(fr.key||'').includes(':')||fr.key==='en:'+fr.id)&&!String(fr.key||'').includes('..'))return {id:fr.id,node:b,lang,version,contextVersion,day};
    return {label:fr.label||'',sub:fr.title||'',node:b,lang,version,contextVersion,day,sourceDoc:fr.sourceDoc||asDoc(fr.id||fr.ids?.[0])}});
  exportDocx(items,'Utdrag ur rättsakter');
}

/* ---------- svenska och engelska sida vid sida ---------- */
let pio=null;
function parOn(){return readingLang??(store.get('par','0')==='1')}
function unrenderPar(art){const a=art.querySelector(':scope>.enside');if(a)a.remove();$$('[data-pm]',art).forEach(e=>{e.style.marginTop='';delete e.dataset.pm});art.classList.remove('parv');art.style.minHeight=''}
function renderPar(art,v=CV){
  if(art.classList.contains('parv')||art.closest('.enside')) return;
  const html=enUnitHtml(originalId(art),v); if(!html) return;
  const aside=document.createElement('div');aside.className='enside';aside.setAttribute('lang','en');aside.innerHTML=html;addStycken(aside,v);linkEnglish(aside,art,v);
  if(art.closest('#spbody'))$$('[id]',aside).forEach(e=>{e.dataset.enid=e.id;e.removeAttribute('id')});
  const ea=aside.firstElementChild; if(!ea) return;
  art.classList.add('parv'); art.appendChild(aside);
  if(art.matches('.art'))markEnglishDefinitions(art,aside,art.closest('#spbody')?SPDefs?.defs:DEFS,v);
  for(const el of $$('.hasnote[id]',art))markEnglishNote(art,originalId(el));
  alignPar(art);
  layoutFix[art.closest('#spbody')?1:0]?.();
}
function alignPar(art){
  const aside=art.querySelector(':scope>.enside'); if(!aside) return; const ea=aside.firstElementChild;
  $$('[data-pm]',art).forEach(e=>{e.style.marginTop='';delete e.dataset.pm});
  art.style.minHeight='';
  // På smal skärm följer engelskan efter svenskan. Där ska stycken inte skjutas ned.
  if(getComputedStyle(aside).position==='static')return;
  const pairs=[]; const sh=art.querySelector(':scope>.at'), eh=ea.querySelector(':scope>.at'); if(sh&&eh) pairs.push([sh,eh]);
  Array.from(art.children).forEach(ch=>{if(ch===aside||!ch.id)return;const id='en_'+CSS.escape(originalId(ch));const e=ea.querySelector(':scope>[id="'+id+'"],:scope>[data-enid="'+id+'"]');if(e)pairs.push([ch,e])});
  const top=el=>el.getBoundingClientRect().top;
  pairs.forEach(([s,e])=>{const d=top(s)-top(e); if(Math.abs(d)<1) return; const t=d>0?e:s; const cur=parseFloat(getComputedStyle(t).marginTop)||0; t.style.marginTop=(cur+Math.abs(d))+'px'; t.dataset.pm='1'});
  art.style.minHeight=(aside.offsetHeight+8)+'px';
}
function observePar(){
  if(pio){pio.disconnect();pio=null}
  if(!parOn()){$$('.parv').forEach(unrenderPar);return}
  ensureEN().then(()=>{if(!parOn())return;pio?.disconnect();pio=new IntersectionObserver((es,io)=>es.forEach(e=>{if(e.isIntersecting&&parOn()){renderPar(e.target);io.unobserve(e.target)}}),{rootMargin:'600px 0px'});$$('.doc:not(.extdoc) .art,.doc:not(.extdoc) .rct').forEach(a=>{if(!a.classList.contains('parv'))pio.observe(a)})});
}
function parallelElement(el,right,render=true){
  const unit=el?.closest('.art,.rct');if(!unit)return null;
  if(render)renderPar(unit,right?SPV:CV);
  const host=unit.querySelector(':scope>.enside');if(!host)return null;
  const id=CSS.escape('en_'+originalId(el));
  return host.querySelector('[id="'+id+'"],[data-enid="'+id+'"]')||host.firstElementChild
}
function restoreReading(point,right=false){
  if(!point)return;
  const row=point.crd&&crdNow()&&crdRow(point.crd,right);
  if(row)return place(row,right,point.crd.offset);
  const el=right?spLookup(point.id):leftLookup(point.id);
  if(!el?.getClientRects().length)return;
  const lang=point.en&&parOn()&&parallelElement(el,right);
  place(lang||el,right,point.offset);
}
function setPar(v,persist=true){
  // Fånga båda läslägena före ändrad spaltbredd och den asynkrona textmonteringen.
  // Vid återläsning av en delad vy ansvarar restoreView för de nya målen.
  const a=persist&&DOC[active]&&readingPoint(),b=persist&&splitOn()&&readingPoint(true);
  readingLang=v;if(persist)store.set('par',v?'1':'0');
  document.body.classList.toggle('par',v);$('#bpar').setAttribute('aria-pressed',v);
  $$('.parv').forEach(unrenderPar);observePar();spObservers();
  restoreReading(a);restoreReading(b,true);
  toast(v?'Svenska och engelska sida vid sida':'Endast svenska')
}
// Vid ändrad fönsterbredd kan tusentals stycken ovanför läsläget få nya radbrytningar.
// Använd det senaste uppslaget, eller senast inlästa läge efter manuell skrollning.
let parRT=null,readWidth=innerWidth;
const positions=[null,null],pointTimers=[null,null];
function cachePosition(right){
 const i=+right;clearTimeout(pointTimers[i]);
 if(layoutFix[i]||innerWidth!==readWidth)return;
 pointTimers[i]=setTimeout(()=>{
   if(layoutFix[i]||innerWidth!==readWidth||!DOC[active]||(right&&!splitOn()))return;
   positions[i]=readingPoint(right);toolsUI?.cache()
 },160)
}
window.addEventListener('resize',()=>{
  if(readWidth===innerWidth)return;
  readWidth=innerWidth;
  clearTimeout(parRT);
  const tokens=navStop.slice();
  parRT=setTimeout(()=>{
    if(parOn())$$('.parv').forEach(alignPar);
    for(const i of [0,1]){
      if(tokens[i]!==navStop[i]||!DOC[active]||(i&&!splitOn()))continue;
      restoreReading(positions[i],!!i)
    }
  },180)
});

/* ---------- sökning i engelska texten ---------- */
let ENIDX=null, ENIDXV=null;
function enIndex(){
  if(ENIDX&&ENIDXV===CV) return ENIDX; ENIDXV=CV; ENIDX=[];
  for(const u of units()){
    const raw=englishSearchText(u.id,CV,asAt);
    if(raw)ENIDX.push({id:u.id,doc:u.doc,raw,low:raw.toLowerCase(),el:u.el})
  }
  return ENIDX;
}

/* ---------- popups ---------- */
const pops=[]; let openT=null, closeT=null;
function hoverOn(){return store.get('hover','on')==='on'}
function isExt(id){const sp=splitId(id);return !!(sp&&sp.doc[0]==='x')}
function extUrl(key){const e=EXTD[key];return e?'https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+(e.cons||e.celex):''}
function actName(c){const y=+c.slice(1,5),t=c[5],n=String(+c.slice(6,10));if(t==='L')return 'Direktiv '+y+'/'+n+'/'+(y<1993?'EEG':y<2010?'EG':'EU');const pre=y<2010?'(EG)':'(EU)';return y<2015?'Förordning '+pre+' nr '+n+'/'+y:'Förordning '+pre+' '+y+'/'+n}
function makeHead(fr,where){
  const h=document.createElement('div');h.className='ph';
  h.innerHTML='<span class="lbl"></span>';
  h.firstChild.textContent=fr.label; for(const line of [fr.title,fr.then])if(line){const s=document.createElement('small');s.textContent=line;h.firstChild.appendChild(s)}
  const mk=(t,f,tt)=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(tt)b.title=tt;b.onclick=f;h.appendChild(b);return b};
  if(fr.theme){
    mk('Stäng',dismissThemeRef,'Stäng förhandsvisningen').classList.add('tm-close');
    if(fr.jumpId)mk('Fäst',()=>{pinFr({...fr,theme:false});closePops()},'Fäst i sidopanelen');
    if(fr.jumpId)mk('Gå till',()=>{closePops(); if(location.hash==='#'+fr.jumpId)go(fr.jumpId);else location.hash=fr.jumpId},'Öppna bestämmelsen i rättsakten');
    if(fr.url)mk('EUR-Lex ↗',()=>window.open(fr.url,'_blank','noopener'));
    return h;
  }
  if(where==='pop'&&fr.alt) mk(fr.alt[0],()=>{
    const pop=h.parentElement,level=+pop.dataset.level,origin=pop._keyboardOrigin;
    showPop(prefLang(fr.alt[1],pop),pop.getBoundingClientRect(),level);
    if(origin&&pops[level])pops[level]._keyboardOrigin=origin
  },'Byt mellan dåtidens och den valda lydelsen');
  if(where==='pop') mk('Fäst',()=>{
    const pop=h.parentElement,lang=pop.dataset.lang||fr.lang||'sv';
    const node=$('.pb2',pop).firstElementChild;
    pinFr({...fr,node:node||fr.node,lang},{lang});closePops()
  },'Fäst i sidopanelen');
  const quoteDay=()=>h.parentElement?._quoteDay??asAt;
  if(legalID(fr.id,fr.contextVersion||CV)&&!fr.ids){
    mk('Källkedja',()=>researchLinks(fr.id,fr.contextVersion||CV),'Visa källor och hänvisningar');
    mk('Arbetsyta',()=>workDialog({id:fr.id,v:fr.contextVersion||CV,day:quoteDay(),lang:h.parentElement?.classList.contains('en')?'en':'sv'}),'Spara i arbetsyta');
    mk('Citat',()=>citationDialog(fr.id,fr.contextVersion||CV,h.parentElement?.classList.contains('en')?'en':'sv',null,quoteDay()),'Kopiera med källa');
    mk('Andra rutan',()=>otherSide(fr.id,fr.fromRight),'Öppna i motsatt läsruta')
  }
  if(fr.id) mk('Kopiera',()=>{
    const ref=fr.ids?fr.label:formalRef(fr.id);
    const day=quoteDay();
    const c=day&&citation(fr.id,fr.contextVersion||CV,'sv',day);
    copy(c?.warning?[c.warning,ref+' · '+c.edition].join('\n'):ref)
  },'Kopiera hänvisningen');
  if(fr.url) mk('EUR-Lex ↗',()=>window.open(fr.url,'_blank','noopener'),'Öppna hela rättsakten i EUR-Lex');
  if(fr.id&&!fr.ext&&!fr.nolang&&splitId(fr.id)&&!/-top$/.test(fr.id)&&!fr.ids){
    const button=mk('Anteckning',e=>{
      const r=e.currentTarget.getBoundingClientRect();
      openNote(fr.id,r.left-200,r.bottom,fr.contextVersion||CV,quoteDay())
    },'Skriv eller ändra din anteckning till den här lydelsen');
    button.classList.add('editNote')
  }
  if(fr.id && !fr.ext) mk('Gå till',()=>openPinnedTarget(fr,h.parentElement),'Gå till bestämmelsen i texten');
  return h;
}
function noteEl(t){const n=document.createElement('div');n.className='note';n.textContent=t;return n}
function rangeNodes(el1,el2){
  // returns list of elements from el1 to el2 (siblings), or null
  if(el1.parentElement!==el2.parentElement) return null;
  const out=[];let n=el1;
  const omitBoxes=el1.matches('#doc-hval .art:not(.glbox)')&&el2.matches('#doc-hval .art:not(.glbox)');
  while(n){
    if(n.nodeType===1&&(!omitBoxes||!n.classList.contains('glbox'))&&
       (n.classList.contains('art')||n.classList.contains('pt')||n.dataset.p!==undefined))out.push(n);
    if(n===el2){
      // "Avsnitten 3–6" slutar med den sista artikeln i avsnitt 6, inte vid dess rubrik.
      if(el2.matches('h2.hd'))for(n=n.nextElementSibling;n&&!(n.matches('h2.hd')&&!n.id.startsWith(el2.id+'.'));n=n.nextElementSibling)
        if(n.classList.contains('art'))out.push(n);
      return out
    }
    n=n.nextElementSibling;if(out.length>400)break
  }
  return null;
}
function incompleteLink(a){
  const v=contextVersionFor(a);
  if(a.dataset.precision&&referenceId(a,v)!==a.hash.slice(1))return true;
  return !!a.dataset.miss||[a.hash.slice(1),a.dataset.to].some(id=>{
    if(!id?.startsWith('crr-'))return false;
    const el=byVersion(id,v);return !el||!inVer(el,v)
  })
}
function footnoteFor(a,v=contextVersionFor(a)){
  const id=(a.getAttribute('href')||'').slice(1);
  const match=/^(\w+)-fn-(?:v\d{8}\.)?(.+)$/.exec(id);
  if(!match||a.closest('p.fn'))return null;
  const [,doc,code]=match,oj=code.startsWith('oj');
  const lang=a.dataset.footLang|| (doc==='hval'?'en':'sv');
  const number=a.textContent.replace(/[()\s]/g,'');
  const source=(doc==='crr'?v:doc)+lang;
  // I 2027 års konsolidering har stjärnnoten fått ett nytt löpnummer.
  const key=doc==='crr'&&v==='20270101'&&number==='*1'?'E0046':code;
  const text=oj&&lang==='en'?a.title:CHECKED.texts[CHECKED.notes[source]?.[key]];
  let node;
  const original=document.getElementById(id)?.closest('p');
  if(original&&(!text||original.textContent.replace(/\s/g,'')===text.replace(/\s/g,''))){
    node=stripIds(original.cloneNode(true));
    $$('a.fnr',node).forEach(n=>n.replaceWith(n.textContent))
  }else if(text){
    node=document.createElement('p');node.className='fn';node.textContent=text
  }else return null;
  node.lang=lang;
  const version=oj?'Grundakt · EUT':doc==='crr'?VLAB[v].label:'';
  return {key:'fn:'+lang+':'+id,label:SHORT[doc]+' · Fotnot '+number,title:[lang.toUpperCase(),version].filter(Boolean).join(' · '),
    sourceDoc:doc,contextVersion:v,day:a.closest('.pop,.card')?._quoteDay??asAt,oj,lang,nolang:true,node,url:/^(crr|d\w+)$/.test(doc)?sourceLink(doc+(oj?'-s1':'-1'),v,lang):''}
}
// Skäl, riktlinjer och vägledningar avser den lydelse som gällde när de antogs. En bindande
// artikel följer däremot den lydelse som läsaren visar. Underlaget skapas av tools/lydelser.py.
const BINDING=/^d(?:529|439|930|171|598|183)|^i100/;
function sourceGroup(a){
  const host=a.closest?.('.card,.pop'),el=a.closest?.('[data-enid],.art,.rct');
  const id=host?host._fr?.id:(el?.dataset.enid||el?.id||'').replace(/^(?:S_|en_)+/,''),unit=id&&(artOf(id)||id),then=window.irkLydelser;
  if(!unit||!then)return null;
  const doc=unit.split('-')[0];
  if(/^(?:crr|dcrd)$/.test(doc)&&!/^\w+-s\d/.test(unit))return null;
  if(doc==='gdod'&&originalGL.has(unit)&&!earlier(host?._quoteDay??asAt))return {group:'gdod-2026',unit};
  const group=then.enheter[unit]||doc;
  return then.utgava[group]?{group,unit}:null
}
function referredKey(a){
  const clean=x=>x.replace(/^\w+-/,'').replace(/(?<=\w)-0(?=-)/g,'');
  if(a.matches('.xe'))return [a.dataset.act,externalKeyOf(a,a.dataset.act)];
  const id=decodeURIComponent(a.hash.slice(1)),doc=id.split('-')[0],act=/^x3/.test(doc)?doc.slice(1):{crr:'32013R0575',dcrd:'32013L0036'}[doc];
  if(!act)return [];
  let key=clean(id),to=a.dataset.to?clean(a.dataset.to):'';
  if(to&&!/^[bh]/.test(key)){
    const x=key.split('-'),y=to.split('-');
    key=x[0]===y[0]?x.filter((part,i)=>part===y[i]).join('-'):x[0]+'..'+y[0]
  }
  return [act,key.replace(/^h-/,'h|')]
}
// Rutan med dåtidens text, och vägen mellan den och den valda lydelsen.
function wordingThen(a,now){
  const from=now&&a.matches?.('a.x,a.xa,a.xe')&&sourceGroup(a);if(!from)return now;
  const then=window.irkLydelser,[act,key]=referredKey(a);if(!act||!key)return now;
  const other=then.andra[from.group]?.[act]?.[key],edition=other||then.utgava[from.group][act];if(!edition)return now;
  const code=act+'@'+edition,marks=then.lika[code]?.[key],v=contextVersionFor(a),day=fmtD(then.dag[from.group]);
  const shown=act==='32013R0575'?Math.max(0,then.visas.indexOf(v)):act==='32013L0036'&&crdNow()?1:0;
  const binding=BINDING.test(from.group)&&!/-s\d/.test(from.unit);
  if(!marks||marks[shown]==='1')return Object.assign(now,{then:'Löd likadant när hänvisningen skrevs ('+day+')'});
  const note=/valts i läsaren/.test(a.dataset.reason||'')?'':a.dataset.reason;
  const old=externalText(a,{code,key,note});if(!old)return now;
  const why=other?'Beteckningen finns inte i lydelsen den '+day+'. Den sista lydelsen med den visas.':
    from.group==='ecb-crr2'?'Kapitlet avser CRR före ändringarna genom förordning (EU) 2024/1623.':
    'Lydelsen när hänvisningen skrevs ('+day+').';
  Object.assign(old,{pin:code+':'+key,title:editionTitle(code),then:why,fromRight:now.fromRight,day:now.day,contextVersion:now.contextVersion,alt:[binding?'Vald lydelse':'Nuvarande lydelse',now]});
  now.alt=['Tidigare lydelse',old];
  now.then=binding?'Hade en annan lydelse när hänvisningen skrevs ('+day+')':'Inte lydelsen när hänvisningen skrevs ('+day+')';
  return binding?now:old
}
function editionTitle(code){
  const [act,day]=code.split('@');
  return ({'32013R0575':'CRR','32013L0036':'CRD'}[act]||actName(act))+' · '+(day==='EUT'?'lydelse enligt EUT':'konsoliderad '+fmtD(day.replace(/(....)(..)(..)/,'$1-$2-$3')))
}
// En fäst äldre lydelse sparas i adressen med akt, utgåva och bestämmelse.
function pinnedWording(raw,lang='sv'){
  const [code,key='']=raw.split(':');
  if(!code.includes('@')||!window.irkExternal?.acts[code])return null;
  const a=document.createElement('a');a.dataset.act=code.split('@')[0];a.lang=lang;
  a.textContent=/^\d/.test(key)&&!key.includes('..')?label('crr-'+key):key?'Utdrag':actName(a.dataset.act);
  const f=externalText(a,{code,key});
  return f&&Object.assign(f,{pin:raw,title:editionTitle(code)})
}
function fragFor(a){return wordingThen(a,currentFrag(a))}
function currentFrag(a){
  const v=contextVersionFor(a),host=a.closest?.('.card,.pop');
  const fromRight=!!(a.closest?.('#spbody')||host?._fr?.fromRight);
  const day=host?._quoteDay??asAt;
  // a = link element or {id}
  const cls=a.classList||{contains:()=>false};
  if(cls.contains('fnr')){const f=footnoteFor(a,v);if(f)return f}
  if(cls.contains('chip')){const f=chipFrag(a,v);if(f){f.fromRight=fromRight;f.day=day}return f}
  if(cls.contains('dt')) return {...defFrag(a,day),day,fromRight};
  if(cls.contains('cpen')){const f=fragment(a.dataset.id,'en',v,day); if(!f) return null; f.fromRight=fromRight;f.day=day;f.key='en:'+a.dataset.id; f.svnode=null; return f}
  if(cls.contains('xm')){
    return {key:'xm:'+a.textContent,label:a.textContent.trim(),title:'Hänvisning som inte kan visas',node:noteEl(a.getAttribute('title')||'Bestämmelsen finns inte i denna lydelse.')};
  }
  if(cls.contains('xe')){
    const text=externalText(a);if(text)return text;
    if(a.dataset.sourceName)return externalReference(a);
    const c=a.dataset.act||'', art=a.dataset.art||'';
    const box=document.createElement('div');
    box.appendChild(noteEl((art?'Artikel '+art.replace(/\.([a-z])/g,' $1').replace(/^\./,'')+' i ':'')+actName(c)+' ingår inte i läsaren. Öppna rättsakten i EUR-Lex för att läsa texten.'));
    if(a.dataset.fix){const f=noteEl(a.dataset.fix);f.classList.add('fix');box.insertBefore(f,box.firstChild)}
    return {key:'xe:'+c+':'+art,label:(art?'Art. '+art.split('.')[0]+' · ':'')+actName(c),title:'Extern rättsakt',url:'https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+c,node:box};
  }
  const id=referenceId(a,v);
  const to=a.dataset&&a.dataset.to;
  if(id.startsWith('crr-')&&[id,to].filter(Boolean).some(k=>{const el=byVersion(k,v);return !el||!inVer(el,v)}))return outsideVersion(a,id,to,v);
  if(to){
    const el1=byVersion(id,v),el2=byVersion(to,v);
    if(!el1||!el2||el1.parentElement!==el2.parentElement){
      const f=fragment(id,'sv',v,day);if(!f)return null;
      f.day=day;f.fromRight=fromRight;
      f.node.prepend(noteEl('Hela intervallet '+a.textContent+' kan inte visas i vald lydelse. Kontrollera originalet. Endast startmålet visas.'));return sourceNote(a,f)
    }
    const sp=splitId(id);
    const rawList=rangeNodes(el1,el2);
    const list=rawList?.filter(x=>inVer(x,v))||null;
    const box=document.createElement('div');box.className='range';
    if(list?.[0]?.classList.contains('art')){
      if(list.length<=6){ list.forEach(x=>{const c=stripIds(x.cloneNode(true));c.classList.add('multi');box.appendChild(c)}) }
      else {
        box.appendChild(noteEl(list.length+' artiklar. Håll muspekaren över en rad för att läsa artikeln.'));
        const ul=document.createElement('div');ul.className='rlist';
        list.forEach(x=>{const t=(x.querySelector('.ast')||{}).textContent||'';const d=document.createElement('div');d.innerHTML='<a class="x" href="#'+x.id+'"></a>';d.firstChild.innerHTML='<b>Art. '+esc(x.dataset.n)+'</b> '+esc(t);ul.appendChild(d)});
        box.appendChild(ul);
      }
    } else if(list?.length){
      // I källpaketet kan slutpunktens fortsättning ligga i egna syskonnoder.
      const continuation=el2.dataset.ps?paraGroup(el2).slice(1):[];
      for(const x of [...list,...continuation])box.appendChild(stripIds(x.cloneNode(true)))
    }
    else {box.append(noteEl('Intervallet är ofullständigt. Kontrollera originalet.')); [fragment(id,'sv',v,day),fragment(to,'sv',v,day)].forEach(f=>{if(f){const h=document.createElement('div');h.className='rh';h.textContent=label(f.id);box.appendChild(h);box.appendChild(f.node)}}) }
    const ext=isExt(id);
    // Vid språkbyte hämtas varje punkt inklusive dess led. Ta inte med
    // ledets ID en gång till när det råkar ligga som syskon i HTML.
    const depth=id.split('-').length,sameLevel=to.split('-').length===depth;
    const heads=el1.matches('h2.hd')&&$$('h2.hd[id]',el1.parentElement).map(h=>h.id);
    const rids=heads?heads.slice(heads.indexOf(id),heads.indexOf(to)+1).filter(k=>k.split('.').length===id.split('.').length):list?.length?list.filter(x=>!x.dataset.stycke).map(x=>x.id)
      .filter(k=>k&&(!sameLevel||k.split('-').length===depth)):[id,to];
    return sourceNote(a,{id,ids:rids,key:id+'..'+to,day,fromRight,version:sp.doc==='crr'&&rids.every(x=>inVer(byVersion(x,v),v))?v:undefined,contextVersion:v,ext, url:ext?extUrl(sp.doc):'', label:(SHORT[sp.doc]||'')+' · '+label(id)+' – '+label(to).replace(/^Art\. /,''), title:'', node:box});
  }
  const fr=fragment(id,'sv',v,day);
  if(!fr&&splitId(id))return {key:'saknas:'+id,label:label(id),node:noteEl('Målet finns inte i den valda lydelsen. Kontrollera hänvisningen och originalets datum.'),nolang:true};
  if(!fr)return null;
  fr.key=id;fr.fromRight=fromRight;fr.day=day;
  if(a.dataset?.precision&&id===a.dataset.broader){
    fr.reason='Den angivna underindelningen kan inte avgränsas säkert i vald lydelse. '+label(id)+' visas som sammanhang.';
    fr.key+=':del:'+a.dataset.precision;fr.node.prepend(noteEl(fr.reason))
  }
  if(isExt(id)){fr.ext=true;fr.url=(a.dataset&&a.dataset.ext)||extUrl(splitId(id).doc)}
  if(a.dataset?.miss){
    fr.reason='Den angivna underindelningen ('+(a.dataset.printedParts||a.dataset.miss).replace(/\.([a-z])/g,' $1')+') kunde inte identifieras i den valda texten. '+label(id)+' visas som sammanhang. Kontrollera originalet.';
    fr.key+=':del:'+a.dataset.miss;fr.node.prepend(noteEl(fr.reason));
    if(id.startsWith('crr-'))fr.node.prepend(outsideVersion(a,id,null,v).node)
  }
  if(fr.ext){fr.node.insertBefore(noteEl('Förhandsvisning ur '+((EXTD[splitId(id).doc]||{}).version||'').replace(/^K/,'k').replace(/^U/,'u')+'. Läsaren innehåller bara de artiklar som det hänvisas till.'),fr.node.firstChild);fr.node.firstChild.classList.add('info')}
  if(a.dataset?.fix){fr.reason=a.dataset.fix;fr.node.prepend(noteEl(fr.reason))}
  return sourceNote(a,fr);
}
// Pekar läsaren på en hänvisning i engelsk text visas målet på engelska.
function prefersEnglish(a){
  const box=a?.closest?.('.enside,.pop,.card');
  return !!box&&(box.matches('.enside')||box.dataset.lang==='en')
}
function prefLang(fr,a){
  if(!fr||fr.nolang||fr.lang==='en'||store.get('lang','sv')!=='en'&&!prefersEnglish(a)||!Object.keys(ENP).length) return fr;
  if(!previewHasEN(fr)) return fr;
  const f=enFrag(fr,fr.day); if(!f) return fr;
  return Object.assign({},fr,{node:f.node,lang:'en',svnode:fr.node});
}
function attachLang(c,h,b,fr){
  if(fr.nolang||DOC[asDoc(fr.id)]?.lang==='en')return;
  const can=fr.lang==='en'||previewHasEN(fr)||(asDoc(fr.id)==='gdod'&&!!originalGL.get(artOf(fr.id)));
  if(!can) return;
  const btn=document.createElement('button');btn.type='button';btn.className='lng';
  let cur=fr.lang||'sv'; let svn=fr.lang==='en'?(fr.svnode||null):fr.node, enn=fr.lang==='en'?fr.node:null;
  const set=l=>{cur=l;btn.textContent=l==='en'?'SV':'EN';btn.title=l==='en'?'Visa svensk lydelse (E)':'Visa engelsk lydelse (E)';c.classList.toggle('en',l==='en');c.dataset.lang=l;
    if(c.isConnected)editionCaption(c);
    if(c.classList.contains('card')){toolsUI?.cache();if(c.isConnected)writeReadingAddress()}
  };
  btn.onclick=()=>{
    if(cur==='sv') ensureEN().then(()=>{if(!enn){const f=enFrag(fr,c._quoteDay);if(!f){toast('Engelsk text saknas för denna del');return}enn=f.node}b.replaceChildren(enn);set('en')});
    else {if(!svn){const f=fr.ids&&fr.ids.length>1?null:fragment(fr.id,'sv',fr.contextVersion||CV,c._quoteDay);svn=f?f.node:null} if(svn){b.replaceChildren(svn);set('sv')} else toast('Svensk text saknas')}
  };
  h.insertBefore(btn,h.children[1]||null); set(cur); c._toggleLang=()=>btn.click();
}
/* Reference previews for the editorial maps. Annex keys include part and section,
   since the imported text reuses some numbered IDs across sections. */
const themeAnnex=new Map();
/* Kontrollerade undantag. Låt alltid källans tryckta nummer stå kvar. */
const draftURL='https://www.eba.europa.eu/sites/default/files/documents/10180/1525916/e8373cbc-cc4b-4dd9-83b5-93c9657a39f0/Final%20Draft%20RTS%20on%20Assessment%20Methodology%20for%20IRB.pdf';
const downturnDraft='https://www.eba.europa.eu/sites/default/files/documents/10180/2459703/3136b895-0dfb-454f-8984-beddb888b8cc/EBA%20BS%202018%20xxx%20%28Final%20draft%20RTS%20on%20economic%20downturn%29_final%20%28002%29.pdf#page=22';
const concordance={
  15:['73'],17:['37','42'],21:['37-2'],28:['42-2'],59:['24-1-i'],69:['36'],72:['31-3-b'],
  82:['46-2'],85:['46-3'],86:['46-3-b'],91:['37'],125:['57'],130:['36'],
  176:['51-2-b'],188:['51-2-f'],189:['51-2-a'],191:['51-2-d','51-1-a'],193:['51-1-a'],196:['25-2-b'],208:['18']
};
/* 5.1. Rätta mål i läsaren utan att byta ut ordalydelsen i källpaketen. */
const lexURL=code=>'https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+code;
function referenceEdits(){
  splitDefaultPoints(document,'');
  const treaty='Fördraget om Europeiska unionens funktionssätt';
  const joint=['32010R1093','32010R1094','32010R1095'];
  const original='Hänvisningen står i grundaktens skäl. Kontrollera vilken lydelse som avses.';
  function external(a,code,name,why='',others=[]){
    a.className='xe';for(const k of ['miss','to','ext','art'])delete a.dataset[k];a.href=lexURL(code);a.target='_blank';a.rel='noopener';
    a.dataset.act=code;a.dataset.sourceName=name;a.dataset.explain=why;
    if(others.length)a.dataset.others=others.join(' ');
    a.title=name+(why?' · '+why:'');
  }
  function internal(a,target,end,why){
    a.className='x';a.setAttribute('href','#'+target);
    for(const k of ['miss','to','act','art','ext'])delete a.dataset[k];
    a.removeAttribute('title');a.removeAttribute('target');
    if(end)a.dataset.to=end;
    if(why){a.dataset.reason=why;a.title=why}
  }
  const wrap=wrapReference;
  // I jämförelsetabellerna har varje kolumn en egen rättsakt. En senare artikel
  // med samma nummer är inget belägg för den historiska motsvarigheten.
  for(const [id,code] of [['crr-bIV','32013R0575'],['dcrd-bII','32013L0036']]){
    const rows=$$('table tr',document.getElementById(id));
    const headings=Array.from(rows[0]?.cells||[],cell=>cell.textContent.trim());
    if(headings[1]!=='Direktiv 2006/48/EG'||headings[2]!=='Direktiv 2006/49/EG')continue;
    for(const tr of rows){
      if(tr.cells.length!==3)continue;
      for(const cell of tr.cells){
        const c=[code,'32006L0048','32006L0049'][cell.cellIndex];
        wrap(cell,/\bbilaga [IVX]+\b[^;\n]*/gi,a=>{
          external(a,c,actName(c),'Historisk jämförelsetabell. '+headings[cell.cellIndex]+'. Länken går till grundakten. Kontrollera bilagans lydelse vid jämförelsetidpunkten.')
        });
        wrap(cell,/\bartik(?:el(?:s|n)?|larna) +(\d+[a-z]*)(?:\.[0-9]+[a-z]*)*(?: (?:led(?:en)? )?[0-9]+[a-z]*(?:–\d+)?| [a-z]\b)?/gi,(a,m)=>{
          external(a,c,actName(c),'Historisk jämförelsetabell. Kolumnen avser '+actName(c)+'. Kontrollera lydelsen vid jämförelsetidpunkten. Länken går till grundakten.');
          if(cell.cellIndex===0&&/^\d+$/.test(m[1]))a.href=lexURL(c).replace('/TXT/','/TXT/HTML/')+'#art_'+m[1]
        })
      }
    }
  }
  const treatyRefs={'crr-s6':53,'crr-s7':114,'crr-s16':291,'crr-s17':296,'crr-s74':258,
    'crr-s124':290,'crr-s125':290,'crr-s126':290,'crr-s128':290,'crr-s130':291,'crr-s134':345,
    'dcrd-s10':132,'dcrd-s69':153,'dcrd-s92':290,'dcrd-s94':291,'dcrd-s96':290,
    'dcrd-48':218,'dcrd-50':258,'dcrd-54a':226,'dcrd-117':258,'dcrd-s104':5};
  for(const [src,num] of Object.entries(treatyRefs)){
    wrap(document.getElementById(src),new RegExp('\\bartikel '+num+'(?:\\.\\d+)?\\b','gi'),a=>{
      const eu=src==='dcrd-s104';
      external(a,'12016'+(eu?'M':'E')+String(num).padStart(3,'0'),eu?'Fördraget om Europeiska unionen':treaty,'EUR-Lex visar hela artikeln i 2016 års konsolidering.')
    })
  }
  for(const [src,n] of Object.entries({'crr-s30':81,'crr-s74':17,'crr-s128':10,'crr-s130':15,'dcrd-s10':16,'dcrd-s92':10,'dcrd-s94':15,'d529-s11':37,'d171-s13':37})){
    wrap(document.getElementById(src),n===10?/artiklarna 10–14/g:new RegExp('artikel '+n+'\\b','g'),a=>{
      const id='x32010R1093-'+n;
      if(document.getElementById(id))internal(a,id,n===10?'x32010R1093-14':null,original);
      else external(a,joint[0],actName(joint[0]),original)
    })
  }
  for(const id of ['crr-s135','dcrd-s106'])wrap(document.getElementById(id),/artikel 28\.2/g,a=>external(a,'32001R0045',actName('32001R0045'),original));
  const esrb=document.getElementById('dcrd-s87');
  wrap(esrb,/artikel 16\b/g,a=>internal(a,'x32010R1092-16',null,original));
  wrap(esrb,/artiklarna 3\.2|17(?= i den förordningen)/g,a=>external(a,'32010R1092',actName('32010R1092'),original));
  for(const id of ['dcrd-100','dcrd-120'])wrap(document.getElementById(id),/artikel 54|artiklarna 10–14/g,a=>external(a,joint[0], 'De tre europeiska tillsynsmyndigheternas förordningar','Hänvisningen avser samma artikelnummer i alla tre förordningarna. Välj rättsakt nedan.',joint));
  wrap($('#dcrd-66'),/artikel 25(?= i det direktivet)/g,a=>internal(a,'dcrd-25',null,'I svenskan står ”det direktivet”. Den engelska texten anger ”this Directive”. Artikel 25 i CRD behandlar avyttring av kvalificerade innehav.'));
  wrap($('#dcrd-150'),/bilaga I del II/g,a=>external(a,'32002L0087',actName('32002L0087'),'Hänvisningen ingår i ändringen av artikel 21a i direktiv 2002/87/EG.'));
  wrap($('#dcrd-150'),/\bpunkt [23](?= ska)/gi,a=>external(a,'32002L0087',actName('32002L0087'),
    'Ändringen gäller artikel 21a i direktiv 2002/87/EG. Välj den berörda lydelsen i versionshistoriken.'));
  for(const a of $$('#dcrd-8a a.x[href="#crr-4-1"]')){
    if(extendPrinted(a,/^ b iii(?= i )/))internal(a,'crr-4-1-1-b-iii',null,
      'Svenska texten anger artikel 4.1 b iii. Den engelska texten anger Article 4(1), point (1)(b)(iii). Kontrollera båda språkversionerna.')
  }
  for(const a of $$('#dcrd-66 a.x[href="#dcrd-27i"]')){
    if(extendPrinted(a,/^\.l(?= i detta direktiv)/))internal(a,'dcrd-27i-1',null,
      'Svenska texten har bokstaven l i 27i.l. Engelska texten anger Article 27i(1).')
  }
  for(const a of $$('#doc-hval a.x[href^="#hval-"]')){
    if(!/\[\d+$/.test(a.textContent))continue;
    const m=/^\.([a-z])\]/.exec(a.nextSibling?.data||'');
    if(!m)continue;
    const point=a.hash.slice(1)+'-0-'+m[1];
    if(document.getElementById(point)&&extendPrinted(a,/^\.[a-z]\]/))internal(a,point)
  }
  for(const a of $$('#d529-7a a.x[href="#d529-7a-1-c"]')){
    const suffix=extendPrinted(a,/^ (?:ii\b|i(?= (?:med och utan|utan utvidgningen)))/);
    if(suffix)internal(a,'d529-7a-1-c-'+suffix.trim())
  }
  for(const id of ['d171-s1','d171-s9']){
    for(const a of $$('a.x[href="#crr-178"]',document.getElementById(id))){
      if(extendPrinted(a,/^\.1 b(?= i )/))internal(a,'crr-178-1-b')
    }
  }
  for(const id of ['gpd-109','gpd-110'])wrap(document.getElementById(id),/punkterna 74|76(?= i $)/g,(a,m)=>internal(a,'crr-4-1-'+m[0].slice(-2)));
  wrap($('#gpd-193'),/punkterna i och ii/g,a=>internal(a,'gpd-193-0-b-i','gpd-193-0-b-ii'));
  wrap($('#hval-107'),/Article 218 \(a\)/g,a=>internal(a,'gpd-218-0-a',null,'Handboken skriver ”Article” och hänvisar till riktlinjerna om PD och LGD. Där är det punkt 218 a.'));
  wrap($('#hval-106'),/paragraphs 206 and 207/g,a=>internal(a,'gpd-206','gpd-207'));
  wrap($('#hval-21'),/paragraph 155(?= of the Guidelines on internal governance)/g,a=>{
    a.className='xe';a.target='_blank';a.rel='noopener';
    a.href='https://eba.europa.eu/sites/default/files/document_library/Publications/Guidelines/2021/1016721/Final%20report%20on%20Guidelines%20on%20internal%20governance%20under%20CRD.pdf#page=49';
    a.dataset.act='EBA/GL/2021/05';a.dataset.sourceName='EBA/GL/2021/05 · punkt 155';
    a.dataset.explain='Handbokens not 30 anger riktlinjerna om intern styrning. Öppna punkt 155 i EBA:s engelska slutrapport.'
  });
  const beforeIFRS=el=>{
    wrap(el,/punkt (?:5\.5\.[35]|4\.1\.2 A)(?= i (?:bilagan avseende )?IFRS 9)/g,
      a=>external(a,'32016R2067','IFRS 9 · förordning (EU) 2016/2067',
        'Jämför den historiska IFRS 9-texten i bilagan till ändringsförordningen. Kontrollera tillämplig lydelse för respektive rapportdag.'));
    wrap(el,/punkt 9(?= i IAS 39)/g,a=>external(a,'32008R1126','IAS 39 · förordning (EG) nr 1126/2008',
      'Jämför punkt 9 i IAS 39 i den äldre bilagan. Kontrollera tillämplig lydelse för respektive rapportdag.'))
  };
  wrap($('#d439-s5'),/punkt 8(?= i den artikeln)/g,a=>internal(a,'crr-20-8'));
  wrap($('#gdt-15'),/punkt 181 b/g,a=>internal(a,'crr-181',null,
    'Svenska och engelska riktlinjerna anger inte vilken numrerad punkt som avses. Jämför särskilt artikel 181.1 b om LGD vid ekonomisk nedgång.'));
  for(const a of $$('#gpd-8 a[href="#crr-142-1-1"]')){
    const text=a.nextSibling;
    if(text?.nodeType===Node.TEXT_NODE&&/^ punkt 1 i /.test(text.data)){
      a.append(text.data.slice(0,8));text.deleteData(0,8)
    }
  }
  wrap($('#hval-2'),/Article (?:8\(1\)\(aa\)|29\(2\))/g,a=>external(a,joint[0],actName(joint[0]),'Kontrollera handbokens hänvisning i den relevanta lydelsen av EBA-förordningen.'));
  const cases={
    'd439-70'(el){
      // I led i iii saknas underleden i alla inlagda CRR-lydelser. Behåll
      // hela den tryckta bestämningen, även det andra romerska ledet.
      for(const [key,re,part] of [['crr-152-2',/^ och \(ii\)/,'2.b.i'],['crr-152-4-b',/^ \(i\) och \(ii\)/,'4.b.i']]){
        for(const a of $$('a.x[href="#'+key+'"]',el)){
          const t=a.nextSibling,m=t?.nodeType===3&&re.exec(t.data);
          if(!m)continue;
          t.splitText(m[0].length);a.append(t);a.dataset.miss=part;
          a.dataset.printedParts=part.slice(0,-1)+'i–ii'
        }
      }
    },
    'crr-4'(el){
      for(const a of $$('a.xm',el))if(a.textContent==='artikel 17')external(a,'31978L0660','Fjärde direktivet 78/660/EEG','Hänvisningen avser första meningen i artikel 17 i det äldre redovisningsdirektivet.');
      for(const p of $$('p',el)){
        if($('a[href="#crr-4-5"]',p)&&$('a[href="#x32014L0065-top"]',p)){
          for(const a of $$('a.x',p))a.replaceWith(a.textContent);
          p.normalize();
          wrap(p,/punkterna 5, 6, 7, 9 och 10|punkt 4|avsnitt C punkt 11 i bilaga I/g,a=>external(a,'32014L0065','Direktiv 2014/65/EU','Se avsnitt C i bilaga I till direktivet om marknader för finansiella instrument.'))
        }
      }
      wrap(el,/punkterna 2–12|15(?= i bilaga I|, 16 och 17 i bilaga I)|16(?= och 17 i bilaga I)|17(?= i bilaga I)/g,(a,m)=>{
        if(m.input.includes('punkterna 2–12'))internal(a,'dcrd-bI-0-'+(m[0].startsWith('p')?'2':m[0]),m[0].startsWith('p')?'dcrd-bI-0-12':null)
      });
      wrap(el,/punkterna 5 och 6(?= i den artikeln)/g,a=>internal(a,'crr-104b-5','crr-104b-6'))
    },
    'crr-106':el=>wrap(el,/punkterna 1, 2 och 3(?= i den artikeln)/g,a=>internal(a,'crr-104b-1','crr-104b-3')),
    'crr-150'(el){
      for(const a of $$('a[data-act="32012R1093"]',el))internal(a,a.dataset.art?'x32010R1093-16':'x32010R1093-top',null,'Svensk text anger 1093/2012. Den engelska lydelsen av artikel 150.4 hänvisar till artikel 16 i EBA-förordningen 1093/2010.')
    },
    'crr-199'(el){
      for(const a of $$('a[data-miss="3.i"]',el)){
        const prev=a.previousElementSibling;
        if(prev?.getAttribute('href')!=='#crr-199-2'||a.nextElementSibling?.getAttribute('href')!=='#dcrd-bI')continue;
        internal(prev,'dcrd-bI-0-2');internal(a,'dcrd-bI-0-3');a.after(a.textContent.slice(1));a.textContent='3'
      }
    },
    'crr-231':el=>wrap(el,/punkterna 2 och 3/g,a=>internal(a,'crr-231-2','crr-231-3')),
    'crr-277':el=>wrap(el,/punkterna 1,2 och 3/g,a=>internal(a,'crr-277-1','crr-277-3')),
    'crr-281'(el){
      for(const a of $$('a[data-miss="3s"]',el)){
        internal(a,'crr-280a-3',null,'Engelskan anger artikel 280a.3. I svenskan följer ordet ”som” direkt efter siffran.');
        a.after(a.textContent.slice(-1));a.textContent=a.textContent.slice(0,-1)
      }
    },
    'crr-322':el=>wrap(el,/punkterna 3–6/g,a=>internal(a,'crr-322-3','crr-322-6')),
    'crr-426':el=>wrap(el,/punkterna 8, 9 och 10(?= i den artikeln)/g,a=>internal(a,'crr-422-8','crr-422-10')),
    'crr-428d'(el){
      for(const a of $$('a[data-miss="2.a"]',el)){
        const b=a.nextElementSibling;
        if(a.previousElementSibling?.getAttribute('href')!=='#crr-bII'||b?.dataset.miss!=='2.e')continue;
        internal(a,'crr-bII-2-a','crr-bII-2-e');internal(b,'crr-bII-2-e')
      }
    },
    'crr-430b'(el){for(const a of $$('a[data-miss="3.b.c"]',el))a.dataset.miss='3.c'},
    'crr-493'(el){
      for(const a of $$('a[href="#crr-495-2"]',el))external(a,'32013R0575','CRR · artikel 495.2','Hänvisningen avser den 31 december 2017. Den lydelsen saknas i läsaren. Välj rätt datum i versionshistoriken på EUR-Lex.')
    },
    'crr-325ba'(el){
      for(const a of $$('a.x[href="#crr-325"]',el)){
        if(extendPrinted(a,/^\.l b(?= för att beräkna)/))internal(a,'crr-325-1-b',null,
          'Svenska texten har bokstaven l i 325.l b. Engelska texten anger Article 325(1), point (b).')
      }
    },
    'crr-470'(el){
      for(const a of $$('a.x[href="#crr-36-1"]',el)){
        if(extendPrinted(a,/^ k ii–v(?= och l)/))internal(a,'crr-36-1-k-ii','crr-36-1-k-v')
      }
    },
    'crr-325s'(el){
      for(const a of $$('a.x[href="#crr-325"]',el)){
        if(extendPrinted(a,/^\.6,7 och 8\b/))internal(a,'crr-325-6','crr-325-8')
      }
    },
    'crr-520'(el){
      wrap(el,/artikel 308(?= i förordning)/g,a=>internal(a,'crr-308',null,'Ändringstext i artikel 520. Kontrollera den historiska lydelsen av CRR.'));
      let art='';
      for(const p of $$('p,.pb:not(:has(p.q))',el)){
        const title=/^Artikel (50[a-d])$/.exec(p.textContent.trim());
        if(title)art=title[1];
        if(!art||art==='50d')continue;
        wrap(p,/\bpunkt [1-3]\b/g,a=>external(a,'32012R0648',actName('32012R0648'),
          'Ändringstext i artikel 520 i CRR. Punkten avser artikel '+art+' i förordning (EU) nr 648/2012. Kontrollera den äldre lydelsen.'))
      }
    }
  };
  // Hänvisningar till bilagor i andra rättsakter. Beakta även punkterna före bilagans namn.
  function annexRefs(id,el){
    const attach=(a,code)=>external(a,code,actName(code),'Bilagehänvisningen avser '+actName(code)+'. Öppna rättsakten i EUR-Lex och kontrollera den relevanta lydelsen.');
    for(const a of $$('a.x[href$="-bI"]',el)){
      let last=a;
      if(id==='dcrd-8a')last=a.nextElementSibling?.nextElementSibling;
      const code=last?.nextElementSibling?.getAttribute('href')?.match(/^#x(32014L0065|32004L0039)-top$/)?.[1];
      if(!code)continue;
      if(id==='dcrd-8a'){
        if(last.getAttribute('href')!=='#dcrd-8a-6')continue;
        attach(a.nextElementSibling,code);attach(last,code)
      }
      if(['dcrd-14','dcrd-27','dcrd-109'].includes(id)){
        let prev=a.previousElementSibling;
        while(prev?.getAttribute('href')?.startsWith('#dcrd-bI-0-')){attach(prev,code);prev=prev.previousElementSibling}
      }
      attach(a,code)
    }
    const rules={
      'crr-4':[['32014L0065',/avsnitt A punkterna 3 och 6 i bilaga I/g],['32004L0039',/avsnitt C i bilaga I/g],['32021R0637',/mall 3 i bilaga XXXIX/g],['32006R1893',/avdelningarna B, C, D och G i bilaga I/g]],
      'crr-11':[['32014L0065',/avsnitt A punkterna 3 och 6/g]],
      'crr-95':[['32004L0039',/avsnitt A punkterna (?:3 och 6|2 och 4)/g]],
      'crr-97':[['32004L0039',/avsnitt A punkterna 2 och 4/g]],
      'crr-142':[['32004L0039',/bilaga I(?= till $)/g]],
      'crr-49':[['32002L0087',/bilaga I\b/g]],
      'crr-438':[['32002L0087',/bilaga I till det direktivet/g]],
      'crr-473a':[['32008R1126',/punkterna 63, 64, 65, 67, 68 och 70 i IAS 39/g]],
      'crr-493':[['32014L0065',/punkterna 5, 6, 7, 9, 10 och 11 i avsnitt C/g]],
      'crr-498':[['32014L0065',/punkterna 5, 6, 7, 9, 10 och 11 i avsnitt C i bilaga I/g]],
      'crr-bII':[['32014L0065',/punkterna 4–7, 9, 10 och 11 i avsnitt C/g]],
      'dcrd-bI':[['32004L0039',/bilaga I\b/g]]
    };
    for(const [code,re] of rules[id]||[])wrap(el,re,a=>attach(a,code));
    if(/^gdod-(49|54|59)$/.test(id))wrap(el,/(?:punkterna 163–167 och 172–174 i )?bilaga V/g,a=>attach(a,'32014R0680'))
  }
  for(const id of ['crr-4','crr-11','crr-49','crr-95','crr-97','crr-142','crr-299','crr-438','crr-473a','crr-493','crr-498','crr-bII','dcrd-8a','dcrd-14','dcrd-27','dcrd-109','dcrd-bI','gdod-49','gdod-54','gdod-59']){
    const prior=cases[id];cases[id]=el=>{prior?.(el);annexRefs(id,el)}
  }
  cases['crr-491']=el=>wrap(el,/punkterna 3 och 5|punkt [46](?= i de artiklarna)/g,a=>{
    internal(a,'crr-489','crr-490','Hänvisningen avser '+a.textContent+' i både artikel 489 och artikel 490. Båda artiklarna visas.')
  });
  cases['crr-472']=el=>{
    for(const a of $$('a[href="#crr-33"][data-miss="c"]',el))internal(a,'crr-33-1-c',null,'I svenskan står ”artikel 33 c”. Den engelska texten preciserar hänvisningen till artikel 33.1 c.')
  };
  // Prövade mot båda språkens lydelser. Koppla bara när hänvisningen
  // finns i texten och en lokal underindelning finns i samma utgåva.
  for(const [id,pattern,suffix] of [
    ['crr-124',/punkt 1a\b/g,'1a'],
    ['crr-124',/punkt3 a iii 2\b/g,'3-a-iii-2'],
    ['crr-231',/punkt 2(?= i enlighet med de relevanta)/g,'2'],
    ['crr-312',/punkt 3(?=\.)/g,'3'],
    ['crr-313',/punkt 3(?= är uppfyllda)/g,'3'],
    ['crr-383',/punkt 4(?=\.)/g,'4'],
    ['crr-510',/punkt 7(?= i den här artikeln)/g,'7']
  ]){
    const prior=cases[id];cases[id]=el=>{
      prior?.(el);
      const target=id+'-'+suffix;
      if($('#'+target,el))wrap(el,pattern,a=>internal(a,target));
      else if(target==='crr-124-3-a-iii-2')wrap(el,pattern,a=>{
        const code='02013R0575-20250101';
        external(a,code,'CRR · artikel 124.3 a iii 2',
          'Underledet saknas i den visade konsolideringen. Jämför samma hänvisning med konsolideringen den 1 januari 2025 och kontrollera tillämpningsdagen i EUT.');
        a.href=lexURL(code).replace('/TXT/','/TXT/HTML/')+'#art_124'
      })
    }
  }
  cases['crr-53']=el=>{
    wrap(el,/punkt 1 v(?= och o ska)/g,a=>internal(a,'crr-52-1-l-v',null,
      'I svenskan står ”1 v”. Engelska texten anger led l v i artikel 52.1. Kontrollera båda språkversionerna.'));
    wrap(el,/(?<= och )o(?= ska de bestämmelser som reglerar primärkapitaltillskott)/g,
      a=>internal(a,'crr-52-1-o'))
  };
  cases['crr-94']=el=>wrap(el,/punkt 3(?= i den bilagan)/g,a=>internal(a,'crr-bII-3'));
  cases['crr-197']=el=>wrap(el,/punkt 12(?=, i enlighet med de villkor)/g,a=>internal(a,'crr-bIII-12',null,
    'Svenska texten anger även del 3. Engelska texten anger punkt 12 i bilaga III.'));
  cases['crr-382a']=el=>wrap(el,/punkt 1(?= i den artikeln)/g,a=>internal(a,'crr-385-1'));
  wrap($('#dcrd-2'),/punkt 5\.3–5\.23/g,a=>internal(a,'dcrd-2-5-3','dcrd-2-5-23'));
  wrap($('#dcrd-23'),/punkt 22\.1/g,a=>internal(a,'dcrd-22-1',null,
    'Svenska texten anger ”punkt 22.1”. Engelska texten hänvisar till artikel 22.1.'));
  wrap($('#dcrd-21c'),/punkt 1(?= inte påverka)/g,a=>{
    const code='02013L0036-20270111';
    external(a,code,'CRD · artikel 21c.1',
      'I utgåvan den 11 juli 2026 finns endast punkt 5. Punkt 1 finns i konsolideringen den 11 januari 2027. Kontrollera tillämpningsdag och nationellt genomförande.');
    a.href=lexURL(code).replace('/TXT/','/TXT/HTML/')+'#art_21c'
  });
  // Ett äldre eller kommande nummer får inte leda till en annan bestämmelse i dagens text.
  for(const [id,code] of Object.entries({'crr-96':'32013L0036','crr-465':'32013R0575','crr-492':'32013R0575','crr-503':'32013R0575','dcrd-108':'32013R0575','dcrd-144':'32013R0575','dcrd-145':'32013L0036','dcrd-48k':'02013L0036-20270111'})){
    cases[id]=el=>{
      for(const a of $$('a.xm',el)){
        const n=a.title.match(/Artikel (\d+[a-z]*)/)?.[1];if(!n)continue;
        const future=id==='dcrd-48k',title=(code.includes('L0036')?'CRD':'CRR')+' · artikel '+n;
        const note=future?'Artikel 48h saknas i läsarens CRD-lydelse. Länken går till konsolideringen den 11 januari 2027.':
          'Målet saknas i läsarens lydelse. Länken går till grundakten. '+(id==='crr-465'?'Kontrollera särskilt den lydelse som var tillämplig den 27 juni 2021.':'Kontrollera vilken äldre lydelse som avses.');
        external(a,code,title,note);a.href=lexURL(code).replace('/TXT/','/TXT/HTML/')+'#art_'+n
      }
    }
  }
  // EUR-Lex skriver ihop ”medartikel” i svenskan. Behåll texten och
  // länka bara artikelhänvisningen, kontrollerad mot engelskan.
  for(const [id,pattern,key] of [
    ['crr-11',/(?<=med)artikel 21a\.6 d\b/g,'dcrd-21a-6-d'],
    ['crr-354',/(?<=med)artikel 15\b/g,'x32010R1093-15'],
    ['crr-422',/(?<=med)artikel 418\b/g,'crr-418']
  ]){
    const prior=cases[id];cases[id]=el=>{
      prior?.(el);wrap(el,pattern,a=>internal(a,key))
    }
  }
  const previous=cases['crr-473a'];cases['crr-473a']=el=>{previous?.(el);beforeIFRS(el)};
  // Aktens nummer är ett eget uppslag även när en föregående artikel
  // redan är länkad. Lämna EBA:s instruktioner om ärenderad i e-post orörda.
  const acts={'575/2013':'crr','2013/36/EU':'dcrd','EBA/GL/2017/16':'gpd'};
  for(const el of $$('#doc-crr .rct,#doc-dcrd .rct,#doc-d529 .rct,#doc-d171 .rct,#doc-d171 .art,#dcrd-100,#dcrd-120,#hval-5,#hval-127,#gdt-5,#gdt-13')){
    wrap(el,/\b(?:575\/2013|2013\/36\/EU|EBA\/GL\/2017\/16|109[345]\/2010)\b/g,(a,m)=>{
      const doc=acts[m[0]];
      if(doc){
        a.className='xa';a.href='#'+doc+'-top'
      }else{
        const code='32010R'+m[0].slice(0,4);
        if(document.getElementById('x'+code+'-top')){
          a.className='xa';a.href='#x'+code+'-top'
        }else external(a,code,actName(code),'Öppna grundakten och välj relevant lydelse på EUR-Lex.')
      }
    })
  }
  for(const [id,apply] of Object.entries(cases)){
    apply(document.getElementById(id));
    for(const map of Object.values(VMAP))if(map[id]){
      const t=document.createElement('template');t.innerHTML=map[id];apply(t.content);map[id]=t.innerHTML
    }
  }
}
// I EBA/GL/2016/07 är 79 b i och ii separata stycken med tryckt numrering
// i båda språken. Bevara textnoderna och eventuella länkar till 83–85.
function splitDefaultPoints(root,prefix){
  const id=prefix+'gdod-79-0-b';
  const paragraphs=$$('#'+id+' > .pc > p',root);
  if(paragraphs.length!==3||!['i','ii'].every((n,i)=>paragraphs[i+1].textContent.startsWith(n+'. ')))return;
  for(const [i,n] of ['i','ii'].entries()){
    const p=paragraphs[i+1],row=document.createElement('div'),num=document.createElement('span'),body=document.createElement('div');
    row.className='pt';row.id=id+'-'+n;num.className='pl';body.className='pc';
    num.textContent=n+'.';p.firstChild.deleteData(0,n.length+2);
    p.replaceWith(row);body.append(p);row.append(num,body)
  }
}
function extendPrinted(a,pattern){
  const tail=a.nextSibling;
  if(tail?.nodeType!==Node.TEXT_NODE)return '';
  const suffix=pattern.exec(tail.data.replaceAll('\u00a0',' '))?.[0];
  if(!suffix)return '';
  tail.splitText(suffix.length);a.append(tail);
  return suffix
}
// Avgränsa till en verifierad textenhet. Dela endast textnoder, aldrig befintliga länkar.
function wrapReference(el,pattern,link){
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];let n;
  while(n=w.nextNode())if(!n.parentElement.closest('a,button,.at,script,.enside,.amd,.chips'))nodes.push(n);
  for(const node of nodes){
    const matches=[...node.data.replaceAll('\u00a0',' ').matchAll(pattern)];
    for(const m of matches.reverse()){
      const part=node.splitText(m.index);part.splitText(m[0].length);
      const a=document.createElement('a');a.textContent=part.data;link(a,m);
      if(a.hasAttribute('href'))part.replaceWith(a)
    }
  }
}
// ”Leden a–e” kan avse en annan punkt. Knyt bara granskade förekomster
// till respektive överordnade punkt. Kontrollera båda ändar efter datumbyte.
const reviewedParts=[
  ['crr-4-1-27-l','a–k','crr-4-1-27'],['crr-28-1-l-vi','i–v','crr-28-1-l'],
  ['crr-49-1','a–e'],['crr-49-3-a','i–v'],['crr-52-1-e-vi','i-v','crr-52-1-e'],
  ['crr-63-0-e-vi','i-v','crr-63-0-e'],['crr-92-4','a–g'],['crr-92-3','a–f'],
  ['crr-104-3-f','a–d','crr-104-3'],['crr-104-3-g','a–f','crr-104-3'],
  ['crr-104-3-g','h–i','crr-104-3'],['crr-104-4','d–i','crr-104-2'],
  ['crr-154-4','a–e'],['crr-162-2','a–e'],['crr-166-8-st2','a–d','crr-166-8'],
  ['crr-283-1-st2','a–c','crr-283-1'],['crr-299-2-g-ii','c–f','crr-299-2'],
  ['crr-305-3','a–d','crr-305-2'],['crr-386-1','a–c'],['crr-429-4-st2','a–d','crr-429-4'],
  ['crr-429c-3-st2','a–e','crr-429c-3'],['crr-458-4-st2','a–f','crr-458-2'],
  ['crr-465-8-f','a–e','crr-465-8'],['crr-486-3','c–f'],['crr-486-4','a–d'],
  ['crr-486-4','e–h'],['crr-519d-2-e','a–d','crr-519d-2'],['crr-bII-2-f','a–e','crr-bII-2'],
  ['d439-10-3-f','a–e','d439-10-3'],['d439-10-4-f','a–e','d439-10-4'],
  ['d439-25-2-f','a–e','d439-25-2'],['d439-25-3','a–e','d439-25-2'],
  ['dcrd-136-7-st3','a–g','dcrd-136-7']
];
function linkReviewedParts(root,get,v){
  for(const [source,range,base=source] of reviewedParts){
    const el=get(source);
    if(!el||!root.contains(el)||!inVer(el,v))continue;
    const first=get(base+'-'+range[0]),last=get(base+'-'+range.at(-1));
    if(!first||!last||!inVer(first,v)||!inVer(last,v)||!rangeNodes(first,last))continue;
    const pattern=new RegExp((range==='h–i'?'(?<=och )':'\\bled(?:en)? ')+range+'\\b','g');
    wrapReference(el,pattern,a=>{a.className='x';a.href='#'+first.id;a.dataset.to=last.id})
  }
  const lead=get('crr-147-5a-st2'),target=get('crr-147-5a-b');
  if(lead&&target&&root.contains(lead)&&inVer(lead,v)&&inVer(target,v)){
    wrapReference(lead,/första stycket led b(?= tilllämpas)/g,a=>{a.className='x';a.href='#'+target.id})
  }
}
// Spara källpaketets uppgift så att även växling tillbaka till en äldre lydelse fungerar.
/* ---------- hänvisningar i engelsk text och till delar av en akt ----------
   Modulen lasning/hanvisningar.js läser ut hänvisningarna. Här avgörs vilka
   mål som finns i den lydelse som visas. */
let refTool=null,refGet=null;
const actIds=new Map(),headingPaths=new Map();
function readerAct(code){
  if(actIds.has(code))return actIds.get(code);
  const own=Object.entries(DOC).find(([k,d])=>d.celex&&('3'+d.celex.slice(1))===code&&document.getElementById(k+'-top'));
  const id=own?own[0]:document.getElementById('x'+code+'-top')?'x'+code:null;
  actIds.set(code,id);return id
}
// Rubrikens id anger redan del, avdelning, kapitel och avsnitt.
function headingPath(unit){
  if(!headingPaths.size)for(const doc of $$('#content .doc')){
    let path={};
    for(const el of $$('h2.hd[id],.art[id],.rct[id]',doc)){
      if(!el.matches('h2.hd')){headingPaths.set(el.id,path);continue}
      path=headingParts(el.id)
    }
  }
  return headingPaths.get(unit)||{}
}
function headingParts(id){
  const m=/^\w+-h-((?:prt|tis|cpt|sct|sbs)_.+)$/.exec(id);
  // Rubriken "DEL SJU A" har id prt_SJUA. Hänvisningen lyder del sju A eller Part Seven A.
  return m?Object.fromEntries(m[1].replace('prt_SJUA','prt_VIIA').split(/\.(?=(?:prt|tis|cpt|sct|sbs)_)/).map(x=>[x.slice(0,3),x.slice(4).replace(/_dup.*/,'')])):{}
}
const headingLists=new Map();
function docHeadings(doc){
  if(!headingLists.has(doc))headingLists.set(doc,$$('#doc-'+doc+' h2.hd[id]').map(h=>({id:h.id,path:headingParts(h.id)})));
  return headingLists.get(doc)
}
// Finns bestämmelsen i någon av läsarens lydelser av CRR?
let editionIds=null;
function inSomeEdition(id){
  if(!id.startsWith('crr-'))return false;
  if(!editionIds){
    editionIds=new Set($$('#doc-crr [id^="crr-"]').map(e=>e.id));
    for(const html of new Set([...Object.values(BASEHTML),...Object.values(VMAP).flatMap(m=>Object.values(m))]))
      for(const m of (html||'').matchAll(/id="(crr-[\w-]+)"/g))editionIds.add(m[1])
  }
  return editionIds.has(id)
}
// Led i ECB:s guide får id efter punkten de hör till, även när punkten fortsätter
// på nästa sida: ecb-credit-236-b och ecb-credit-236-f-i.
function numberGuide(){
  let point=null,letter=null;const all=$$('#doc-ecb p,#doc-ecb h4');
  const label=p=>/^\(([a-z]{1,4})\)$/.exec(p.firstElementChild?.matches('strong')&&!p.firstChild.data?.trim()?p.firstElementChild.textContent.trim():'')?.[1]||null;
  const next=i=>{for(let j=i+1;j<all.length&&!/^ecb-[a-z]+\d?-\d+$/.test(all[j].id);j++){const l=label(all[j]);if(l)return l}return null};
  all.forEach((p,i)=>{
    if(/^ecb-[a-z]+\d?-\d+$/.test(p.id)){point=p.id;letter=null;return}
    if(p.matches('h4')){point=null;return}
    const l=label(p);if(!l||!point)return;
    // "(i)" är en bokstav bara efter (h), när (ii) inte följer.
    const roman=/^[ivx]+$/.test(l)&&!(l==='i'&&letter==='h'&&next(i)!=='ii')&&!(l==='v'&&letter==='u')&&!(l==='x'&&letter==='w');
    if(!roman)letter=l;
    const id=[point,roman&&letter,l].filter(Boolean).join('-');
    p.dataset.ecbPart=id;const mark=p.firstElementChild;if(!mark.id&&!document.getElementById(id))mark.id=id
  })
}
function ecbPart(block,parts){
  const all=$$('#doc-ecb p,#doc-ecb h4'),at=block&&all.indexOf(block.closest('p'));if(!(at>=0)||!parts.length)return null;
  let here=null;
  for(let i=at;i>=0&&!here&&!all[i].matches('h4');i--)here=all[i].dataset.ecbPart||(/^ecb-[a-z]+\d?-\d+$/.test(all[i].id)?all[i].id:null);
  if(!here)return null;
  // Närmast omgivande nivå först.
  const path=here.split('-'),point=path.slice(0,3);
  for(let n=path.length;n>=3;n--){const id=[...path.slice(0,n),...parts].join('-');if(document.getElementById(id))return {id}}
  return null
}
const ecbChapters=[[8,'principles'],[37,'credit'],[161,'market2'],[232,'market3'],[306,'counterparty']];
// Punktnumren i ECB:s guide börjar om i varje kapitel.
function ecbReference(point,section,ctx,parts=[],rest=''){
  if(!point&&!section)return ecbPart(ctx.block,parts);
  const page=+(ctx.unit.match(/p(\d+)$/)?.[1]||0);
  const named=/^\s*(?:of|in) (?:the|this) ([\w -]{0,40}chapter(?: on [\w -]+)?)/i.exec(rest)?.[1]||'';
  let key=/^ecb-([a-z]+\d?)-/.exec(ctx.place)?.[1];
  if(!key||key==='sec'||/^p\d/.test(key))key=ecbChapters.filter(c=>c[0]<=page).at(-1)?.[1];
  if(/counterparty/i.test(named))key='counterparty';
  else if(/credit risk/i.test(named))key='credit';
  else if(/overarching|general/i.test(named))key='principles';
  else if(/market/i.test(named))key=/^market/.test(key)?key:null;
  if(!key)return null;
  const ids=section?['ecb-'+key+'-sec-'+section,'ecb-sec-'+section]:[['ecb',key,point,...parts].join('-'),'ecb-'+key+'-'+point];
  const id=ids.find(x=>document.getElementById(x));return id?{id}:null
}
// Utdrag ur akter som inte ingår i läsaren hämtas när en hänvisning öppnas.
function externalTarget(code,key){
  const act=window.irkExternal?.acts[code];
  if(!key)return act?{code,key:''}:null;
  if(!act)return null;
  const unit=key.startsWith('b')?key.split('|')[0]:key.startsWith('h|')?key:key.split('-')[0];
  return act.units.includes(unit)?{code,key}:null
}
function references(get){
  refTool??=window.irkReferences({get:id=>refGet(id),known:inSomeEdition,acts:readerAct,external:externalTarget,headingOf:headingPath,headings:docHeadings,ecbPoint:ecbReference});
  refGet=get;return refTool
}
// Fyra texter saknar läspunkter under artikeln. Ge punkter och led samma slags
// id som i övriga rättsakter, så att en hänvisning visar rätt del.
function numberParts(unit){
  const id=unit.id.replace(/^S_/,'');
  if(!/^(?:en_)?(?:d598|d183|i100|gcrm)-\d+$/.test(id)||unit.querySelector('.ipar'))return;
  const prefix=unit.id;let box=null,letter=null;
  for(const p of [...unit.children]){
    if(!p.matches('p')){if(!p.matches('.enside'))box=null;continue}
    const text=p.textContent.trim(),n=/^\(?(\d+[a-z]?)[.)]\s/.exec(text)?.[1];
    if(/^▼/.test(text)){box=null;continue}
    const mark=/^\(?([a-z]{1,4})[).]\s?/.exec(text)?.[1];
    if(n){box=document.createElement('div');box.className='ipar';box.id=prefix+'-'+n;box.dataset.p=n;p.before(box);letter=null}
    if(mark){
      const base=box?box.id:prefix+'-0',roman=/^(?:i{1,3}|iv|vi{0,3}|ix|x)$/.test(mark);
      const nested=roman&&letter&&!(mark.length===1&&letter.charCodeAt(0)===mark.charCodeAt(0)-1);
      const key=nested?base+'-'+letter+'-'+mark:base+'-'+mark;
      if(!unit.querySelector('#'+CSS.escape(key)))p.id=key;
      if(!nested)letter=mark
    }
    box?.append(p)
  }
}
// Svensk text, och engelska källor som saknar svensk version, länkas när
// enheten visas. Innehållsförteckning, sökindex och räkneverk påverkas inte.
function linkUnit(unit,v=CV,report){
  if(!unit||unit.dataset.refs||unit.closest('.enside,#enstage'))return;
  unit.dataset.refs='1';
  const id=originalId(unit),doc=splitId(id)?.doc||/^(x\w+)-/.exec(id)?.[1];if(!doc)return;
  references(t=>{const el=byVersion(t,v);return el&&inVer(el,v)?el:null}).link(unit,{lang:doc==='ecb'||doc==='hval'?'en':'sv',doc,unit:id,report})
}
let refObserver=null;
function watchReferences(root=document){
  refObserver??=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){
    refObserver.unobserve(e.target);if(e.target.isConnected)linkUnit(e.target,e.target.closest('#spbody')?SPV:CV)
  }},{rootMargin:'900px 0px'});
  for(const u of $$('.art,.rct',root))if(!u.dataset.refs&&!u.closest('.enside,#enstage,.pop,.card'))refObserver.observe(u)
}
function linkEnglish(root,unit,v,report){
  const id=originalId(unit),doc=splitId(id)?.doc;if(!doc)return;
  $$('.irk-unit[id]',root).forEach(numberParts);
  const reviewed=$$('a.x[href^="#"]',unit).filter(a=>!a.closest('.enside,.chips,.at,.amd')&&!a.dataset.auto).map(a=>({a,id:referenceId(a,v)}));
  reviewed.acts=Object.fromEntries($$('a.xa[data-reason]',unit).filter(a=>!a.closest('.enside')).map(a=>[a.getAttribute('href').slice(1).replace(/-top$/,''),a.dataset.reason]));
  references(t=>{const el=byVersion(t,v);return el&&inVer(el,v)?el:null}).link(root,{lang:'en',doc,unit:id,reviewed,report})
}
function alignReferences(root,get,v){
  linkReviewedParts(root,get,v);
  for(const a of $$('a.x[data-miss],a.x[data-base-ref],a.x[data-to="crr-166"]',root)){
    if(a.closest('.enside'))continue;
    const d=a.dataset;
    if(d.to==='crr-166'&&a.hash==='#crr-166-8'&&/166\.10$/.test(a.textContent)){d.to='crr-166-10';continue}
    if(!d.baseRef){d.baseRef=a.getAttribute('href').slice(1);d.part=d.miss}
    const unit=d.baseRef.split('-').slice(0,2).join('-'),suffix=d.part.replaceAll('.','-');
    // 0 betecknar led utan föregående numrerad punkt.
    const candidates=[unit+'-'+suffix,unit+'-0-'+suffix];
    const hit=candidates.find(id=>get(id));
    const range=a.textContent.match(/–([a-z])$/);
    const end=hit&&range&&hit.slice(0,-1)+range[1];
    if(hit&&(!range||get(end))){
      a.setAttribute('href','#'+hit);delete d.miss;
      if(end)d.to=end
    }else{
      a.setAttribute('href','#'+d.baseRef);d.miss=d.part;
      if(range)delete d.to
    }
  }
  refineReferences(root,get,v);
  // Vissa intervall har två separata källankare. Bevara slutlänken för
  // direktuppslag. Visa hela intervallet på startlänken om båda ändar
  // hör till samma dokument, nivå och förälder i den visade lydelsen.
  for(const a of $$('a.x[href^="#"]:not([data-to])',root)){
    const gap=a.nextSibling,b=a.nextElementSibling;
    if(gap?.nodeType!==Node.TEXT_NODE||gap.nextSibling!==b||
       !/^\s*(?:–|-|till|to|—)\s*$/i.test(gap.data)||!b?.matches('a.x[href^="#"]'))continue;
    if(a.closest('.enside,.extdoc,.amd,.amold,.chips,.at')||
       [a,b].some(e=>e.matches('[data-precision],[data-base-ref],[data-miss],[data-reason],[data-draft],[data-fix]')))continue;
    const id=a.getAttribute('href').slice(1),end=b.getAttribute('href').slice(1);
    if(id.slice(0,id.lastIndexOf('-'))!==end.slice(0,end.lastIndexOf('-')))continue;
    // Artikel 323.2 började tillämpas tidigare än den nya punkten 1.
    // Bevara intervallet i källan även när båda leden saknas. outsideVersion
    // visar tillämpningsdagarna i stället för en annan lydelses text.
    if(v==='20240709'&&id==='crr-323-1-a'&&end==='crr-323-1-h'&&a.closest('#crr-323-2')){
      a.dataset.to=end;continue
    }
    const left=get(id),right=get(end);
    const all=left&&right&&rangeNodes(left,right);
    if(all?.length>1&&all[0]===left&&all.at(-1)===right&&all.every(n=>inVer(n,v)))a.dataset.to=end
  }
}
// Ta med bestämningen på rätt sida om en befintlig länk. Flytta bara text,
// aldrig andra länkar, fotnoter eller ändringsmarkörer. Kontrollera målet på nytt
// i varje lydelse, även i den separata kopian för den högra rutan.
const ordinalAfter=new RegExp('^\\s+('+ordinals.join('|')+')\\s+stycket\\b','i');
const pointBefore=/\b(?:led(?:et)?|punkt(?:en)?)\s+(\d+[a-z]?|[a-z]|i{2,3}|iv)\)?\s+i\s+$/i;
function referenceId(a,v){
 const d=a.dataset;
 if(d?.precision){
   const el=byVersion(d.precision,v);
   return el&&inVer(el,v)?d.precision:d.broader
 }
 return a.getAttribute?decodeURIComponent((a.getAttribute('href')||'').slice(1)):a.id||''
}
// Ett tryckt led kan ligga omedelbart efter det importerade ankaret.
// Bokstaven i är också preposition. Kräv dubbelt i eller ett uttryckligt
// intervall. Dela inte en uppräkning av flera syskon eller ett helt stycke.
const followingPart=/^(?:\((i)\)|\s+((?:[a-hj-z](?:\s+(?:iii|ii|iv|i(?=\s+i\s)))?|iii|ii|i(?=\s+i\s|–)))(?=$|[\s.,;)–]))/;
const oldParts=new Set(['crr-325-3-a','crr-150-1-d-ii','crr-364-3-a','crr-186-0-a','crr-364-1-a-i']);
function finishReference(a,base,available){
  if(!/^(?:crr|dcrd|d529|d439|d171|d930|gdod|gdt|gpd)-\d+[a-z]*(?:-\w+)*$/.test(base))return;
  const tail=a.nextSibling;if(tail?.nodeType!==Node.TEXT_NODE)return;
  const text=tail.data.replaceAll('\u00a0',' '),m=followingPart.exec(text);
  if(!m)return;
  const part=(m[1]||m[2]).trim().replace(/\s+/g,'-');
  const id=base+(base.split('-').length===2?'-0-':'-')+part;
  if(!available(id)?.matches('.pt')&&!oldParts.has(id))return;
  const rest=text.slice(m[0].length);
  if(/^(?:,| och| eller)\s+[a-z](?=[\s,.]|$)/.test(rest))return;
  let take=m[0].length;
  if(rest.startsWith('–')){
    const range=/^–(?:[a-z] )?(iii|iv|v)(?=[\s,.]|$)/.exec(rest);
    if(!range)return;
    const end=id.slice(0,id.lastIndexOf('-')+1)+range[1];
    const first=available(id),last=available(end);
    if(!first||!last||first.parentElement!==last.parentElement||!rangeNodes(first,last)?.length)return;
    a.dataset.to=end;take+=range[0].length
  }
  tail.splitText(take);a.append(tail);a.dataset.printedParent=base;
  a.setAttribute('href','#'+id)
}
function refineReferences(root,get,v){
 const available=id=>{const el=get(id);return el&&inVer(el,v)?el:null};
 for(const a of $$('a.x[href^="#"]',root)){
   const d=a.dataset;
   if(d.to||d.baseRef||d.miss||d.fix||d.reason||d.printedParent||a.closest('.enside,.extdoc,.amd,.amold,.chips,.at'))continue;
   if(!d.precision){
     const base=a.getAttribute('href').slice(1);
     finishReference(a,base,available);
     if(d.printedParent)continue;
     if(!/^(?:crr|dcrd|d529|d439|d171|d930)-\d+[a-z]*(?:-\d+[a-z]?)?$/.test(base))continue;
     const before=a.previousSibling,after=a.nextSibling;
     const pre=before?.nodeType===3&&pointBefore.exec(before.data);
     const post=after?.nodeType===3&&ordinalAfter.exec(after.data);
     if(!pre&&!post||pre&&post)continue;
     let id;
     if(pre){
       const part=pre[1].toLowerCase();
       id=base+(base.split('-').length===2?'-0-':'-')+part;
       if(!available(id)?.matches('.pt'))continue;
       a.prepend(before.splitText(pre.index))
     }else{
       id=base+'-st'+(1+ordinals.indexOf(post[1].toLowerCase()));
       const stycke=available(id);
       if(!stycke?.dataset.stycke&&!get(base)?.matches('[data-ps],.art'))continue;
       let take=post[0].length;
       // En uppräkning ska förbli läsbar i sitt sammanhang. Ett ensamt led
       // får ett snävare mål endast om det tillhör just det angivna stycket.
       const part=/^\s+(?:led\s+)?([a-hj-z])\b(?:\s+(iii|ii|iv|v|i(?=\s+i\b))\b)?(?!\s*(?:,|och|eller)\s+[a-z]\b)/.exec(after.data.slice(take));
       if(part&&stycke){
         const suffix='-'+part[1]+(part[2]?'-'+part[2]:'');
         const sub=available(id+suffix)?id+suffix:base+suffix;
         const el=available(sub);
         if(el?.matches('.pt')&&styckeParts(stycke).some(n=>n.contains(el))){
           id=sub;take+=part[0].length
         }
       }
       // I 473a.1 andra stycket utgör a och b tillsammans hela uppräkningen.
       // Länka båda beräkningarna tillsammans när båda efterfrågas.
       if(id==='crr-473a-1-st2'&&stycke){
         const both=/^\s+a\s+och\s+b\b/.exec(after.data.slice(take));
         if(both)take+=both[0].length
       }
       after.splitText(take);a.append(after)
     }
     d.precision=id;d.broader=base
   }
   a.setAttribute('href','#'+(available(d.precision)?d.precision:d.broader));
 }
}
// Även en hämtad läsare ska öppna lokala jämförelser utan nät.
function editionLink(id,v){
  const url=new URL(linkFor({v,a:id},location.href));
  return url.protocol==='file:'?'#'+url.search+url.hash:url.href
}
function outsideVersion(a,id,to,v){
  const fallback=a.dataset.part||a.dataset.miss;
  const from=fallback?id.split('-').slice(0,2).join('-')+'-'+fallback.replaceAll('.','-'):a.dataset.precision||id;
  const editions=CRRV.list.filter(c=>[from,to].filter(Boolean).every(key=>{
    const unit=artOf(key),h=unit&&htmlFor(unit,c.v);
    if(!h)return false;
    // Styckemålen skapas efter att källpaketet har lästs in.
    if(styckeId.test(key)){
      const template=document.createElement('template');template.innerHTML=h;
      addStycken(template.content,c.v);
      const el=template.content.getElementById(key);return el&&inVer(el,c.v)
    }
    return h.includes('id="'+key+'"')
  }));
  const box=document.createElement('div'),desc=label(from)+(to?' – '+label(to):'');
  box.append(noteEl('CRR · '+desc+' kan inte visas i sin helhet i vald lydelse ('+VLAB[v].label+'). Kontrollera hänvisningen och bestämmelsens tillämpningstid.'));
  if(v==='20240709'&&/^crr-323-1-[ah]$/.test(from)){
    const row=noteEl('Redaktionell anmärkning · Artikel 2 i förordning (EU) 2024/1623 anger att artikel 1 led 155 i fråga om CRR 323.2 ska tillämpas från den 9 juli 2024. Punkt 1 i denna konsolidering saknar led a–h. Den nya punkten 1 med dessa led tillämpas från den 1 januari 2025. ');
    const comparison=document.createElement('a');
    comparison.href=editionLink('crr-323-1','20250101');comparison.textContent='Jämför hela punkt 1 den 1 januari 2025';
    const act=document.createElement('a');act.href='https://eur-lex.europa.eu/legal-content/SV/TXT/HTML/?uri=CELEX:32024R1623#art_2';
    act.target='_blank';act.rel='noopener';act.textContent='Ändringsaktens artikel 2 ↗';
    row.append(comparison,' · ',act);box.append(row)
  }
  if(v>='20250101'&&/^crr-(?:36[3-9]|37[0-7])(?:-|$)/.test(from)){
    const end=v<'20260101'?'2026':'2027';
    const row=noteEl('Marknadsrisk · Enligt artikel 520a i denna konsolidering ska del tre avdelning IV i lydelsen den 8 juli 2024 tillämpas fram till den 1 januari '+end+'. '+(v<'20260101'?'Fristen förlängdes därefter till den 1 januari 2027. ':v>='20270101'?'Den angivna övergångsperioden har löpt ut. ':''));
    const rule=document.createElement('a');rule.href=editionLink('crr-520a',v);rule.textContent='Artikel 520a';
    const act=document.createElement('a');act.href='https://eur-lex.europa.eu/eli/reg_del/2025/1496/oj/swe';
    act.textContent='Ändringsakt 2025/1496 ↗';act.target='_blank';act.rel='noopener';
    row.append(rule,' · ',act);box.append(row)
  }
  if(v>='20250101'&&/^crr-(?:155|18[6-8])(?:-|$)/.test(from)){
    const row=noteEl('Aktieexponeringar · Bestämmelsen har utgått genom förordning (EU) 2024/1623, artikel 1 led '+(from.startsWith('crr-155')?'80':'108')+'. Kontrollera övergångsreglerna för tidigare tillstånd och begränsningen för nya tillstånd. ');
    const rule=document.createElement('a');rule.href=editionLink('crr-495',v);rule.textContent='Artikel 495 i vald lydelse';
    row.append(rule);box.append(row)
  }
  if(id==='crr-461a-1'&&v==='20240109'){
    box.append(noteEl('Artikeln har ingen numrerad punkt 1 i denna lydelse. Läs hela artikel 461a. '));
    const l=document.createElement('a');l.href='#crr-461a';l.textContent='Öppna artikel 461a';box.append(l)
  }else if(editions.length){
    const row=noteEl('Samma nummer finns i följande konsolideringar. Innehållet kan ha ändrats. ');
    for(const c of editions){
      const link=document.createElement('a');link.textContent=fmtD(c.frm);link.href=editionLink(from,c.v);link.target='_blank';link.rel='noopener';row.append(link,' ')
    }
    box.append(row)
  }
  return sourceNote(a,{key:'utanför:'+from+'..'+(to||''),label:'CRR · '+desc,contextVersion:v,node:box,nolang:true,url:lexURL(VLAB[v].cons)})
}
/* ---------- utdrag ur akter utanför läsaren ----------
   data/externa innehåller källtexten på svenska och engelska. Den hämtas en
   gång per akt när läsaren pekar på den första hänvisningen till akten. */
const externalPacks=new Map();
function externalPack(code){
  if(!externalPacks.has(code))externalPacks.set(code,(async()=>{
    const own=window.irkExternalPacks?.[code];
    const bytes=own?Uint8Array.from(atob(own),c=>c.charCodeAt(0)):new Uint8Array(await fetchExternal(code));
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
  })().catch(e=>{externalPacks.delete(code);throw e}));
  return externalPacks.get(code)
}
async function fetchExternal(code){
  const r=await fetch(new URL('data/externa/'+code+'.json.gz?v='+window.irkExternal.version,document.baseURI));
  if(!r.ok)throw Error('Utdraget kunde inte hämtas');return r.arrayBuffer()
}
// Fördragens artiklar har egna Celexnummer men ligger i ett gemensamt paket.
const externalAct=code=>/^12016[EM]/.test(code||'')?code.slice(0,6):(code||'').replace(/^EBA\/(GL|RTS)\/(\d{4})\/(\d\d)$/,'EBA-$1-$2-$3');
function externalKeyOf(a,code){
  const d=a.dataset;if(d.ref)return d.ref;
  const nr=/^12016[EM](\d+)$/.exec(d.act||'')?.[1]||/#art_(\w+)$/.exec(a.getAttribute('href')||'')?.[1];
  const lang=a.closest('.enside,[lang=en]')?'en':'sv',tool=references(()=>null);
  const found=tool.analyse(a.textContent.replace(/\u00a0/g,' '),lang,{doc:'x',unit:'x',place:'x',before:[]}).refs[0];
  return (found&&tool.externalKey(found,found.items[0]))||(nr?String(+nr||nr):'')
}
// Välj den punkt och det led som hänvisningen anger. Hittas inte nivån visas
// hela artikeln, aldrig en gissad del.
function externalPart(body,key){
  const annex=key.startsWith('b');let rows=body,exact=true;
  const cut=(test,stop)=>{
    const i=rows.findIndex(([,t])=>test.test(t));if(i<0){exact=false;return false}
    let j=i+1;while(j<rows.length&&!stop(rows[j],rows[i]))j++;
    rows=rows.slice(i,j);return true
  };
  if(annex){
    const [,part,sect,pt]=key.split('|'),roman=['','I','II','III','IV','V','VI','VII','VIII'];
    const either=n=>/^\d+$/.test(n)?'(?:'+n+'|'+(roman[+n]||n)+')':'(?:'+n+(roman.indexOf(n)>0?'|'+roman.indexOf(n):'')+')';
    const head=(w,n)=>new RegExp('^(?:'+w+')\\s+'+either(n)+'(?![\\w])','i');
    if(part&&!cut(head('del|part',part),([,t])=>/^(?:del|part)\s+[IVX\d]+(?!\w)/i.test(t)&&t.length<120))return {rows,exact:false};
    // Bilaga II till direktiv 2014/65/EU har rubriker som "I. Kategorier av kunder".
    const roman1=/^[IVX]+$/.test(sect||'')&&rows.some(([,t])=>t.startsWith(sect+'. '));
    if(sect&&!cut(roman1?new RegExp('^'+sect+'\\.\\s'):head('avsnitt|section',sect),([,t])=>(roman1?/^[IVX]+\.\s/:/^(?:avsnitt|section)\s+(?:[A-D]|\d+)(?!\w)/i).test(t)&&t.length<120))return {rows,exact:false};
    if(/\./.test(pt||''))cut(new RegExp('^'+pt.replace('.','\\.')+'\\.?\\s'),([,t])=>/^\d+\.\d|^\d+\.\s[A-ZÅÄÖ]{4}/.test(t));
    else if(pt)cut(new RegExp('^\\(?'+pt+'[.)]\\s'),([d,t],[d0])=>(/^\d/.test(pt)?/^\(?\d+[a-z]?[.)]\s/:/^\(?[a-z]{1,2}[.)]\s/).test(t)&&d<=d0||d===-1)
  }else{
    const parts=key.split('-').slice(1).filter(x=>!/^st\d/.test(x));
    for(const x of parts){
      const digit=/^\d/.test(x);
      // "1." och "1)" är olika nivåer, till exempel i artikel 4.1.
      const style=t=>/^\(?\w+([.)])\s/.exec(t)?.[1];
      if(!cut(new RegExp('^\\(?'+x+'[.)]\\s'),([d,t],[d0,t0])=>d<=d0&&(digit?/^\(?\d+[a-z]?[.)]\s/.test(t)&&style(t)===style(t0):d<d0||/^\(?\w{1,4}[.)]\s/.test(t))))break
    }
  }
  return {rows,exact}
}
function externalRows(rows){
  const box=document.createElement('div');box.className='externalText';
  for(const [depth,text] of rows){
    const p=document.createElement('p');p.textContent=text;
    if(depth<0){p.className='externalHead'}else if(depth)p.style.marginLeft=Math.min(depth,4)*1.1+'em';
    box.append(p)
  }
  return box
}
function externalText(a,older){
  const code=older?.code||externalAct(a.dataset.act),act=window.irkExternal?.acts[code];if(!act)return null;
  let key=older?.key??externalKeyOf(a,code),unit=key.startsWith('b')?key.split('|')[0]:key.startsWith('h|')||key.includes('.')?key:key.split('-')[0];
  const whole=!key;if(whole)unit='1';
  if(!act.units.includes(unit))return null;
  const en=!!a.closest('.enside,[lang=en]')||prefersEnglish(a),d=a.dataset;
  const version=act.version||(act.source.startsWith('0')?'Konsoliderad '+fmtD(act.source.slice(-8,-4)+'-'+act.source.slice(-4,-2)+'-'+act.source.slice(-2)):code.startsWith('12016')?'2016 års konsolidering':'Lydelse enligt EUT');
  const url=act.url||'https://eur-lex.europa.eu/legal-content/'+(en?'EN':'SV')+'/TXT/?uri=CELEX:'+(code.startsWith('12016')?code+unit.padStart(3,'0'):act.source);
  const node=document.createElement('div'),status=noteEl('Hämtar texten …');node.append(status);
  // En hänvisning kan gälla samma artikel i flera rättsakter. Bara en av dem visas här.
  const others=d.others&&document.createElement('p');
  if(others){
    others.append('Hänvisningen gäller samma artikelnummer i '+d.others.split(' ').length+' förordningar. Här visas '+actName(code)+'. Öppna i EUR-Lex: ');
    d.others.split(' ').forEach((other,i)=>{
      const l=document.createElement('a');l.href=lexURL(other);l.target='_blank';l.rel='noopener';l.textContent=actName(other);
      others.append(i?' · ':'',l)
    });
    node.prepend(others)
  }
  const fr={key:'xe:'+code+':'+key,label:whole?actName(code):a.textContent.trim(),title:act.title[en?'en':'sv'],url,node,external:true};
  const lang=document.createElement('button');lang.type='button';lang.className='externalLang';
  let shown=en?'en':'sv',pack=null;
  const draw=()=>{
    const {rows,exact}=key.startsWith('h|')||key.includes('.')||whole?{rows:pack[shown][unit],exact:true}:externalPart(pack[shown][unit],key);
    node.replaceChildren(...(others?[others]:[]));
    if(d.fix)node.append(noteEl(d.fix));
    if(older?.note)node.append(noteEl(older.note));
    if(d.explain&&/27 juni 2021|31 december 2017|Ändringstext|tillämpningsdag/.test(d.explain))node.append(noteEl(d.explain));
    if(!exact)node.append(noteEl('Den angivna nivån kunde inte avgränsas i källan. Hela '+(unit[0]==='b'?'avsnittet':'artikeln')+' visas.'));
    if(whole)node.append(Object.assign(document.createElement('p'),{textContent:pack.title[shown],className:'externalHead'}));
    const text=externalRows(rows);text.lang=shown;node.append(text);
    lang.textContent=shown==='sv'?'English':'Svenska';
    const foot=document.createElement('p');foot.className='rh';foot.append(version+' · ',lang);node.append(foot)
  };
  lang.onclick=e=>{e.stopPropagation();shown=shown==='sv'?'en':'sv';draw()};
  fr.ready=externalPack(code).then(p=>{pack=p;if(!p.sv){shown='en';lang.hidden=true}draw()},()=>{status.textContent='Texten kunde inte hämtas. Öppna rättsakten i EUR-Lex.'});
  return fr
}
function externalReference(a){
  const d=a.dataset,box=document.createElement('div');
  box.append(noteEl(d.explain||'Hänvisningen finns i en extern rättsakt. Öppna EUR-Lex för att läsa texten.'));
  if(d.others)for(const code of d.others.split(' ')){
    const row=document.createElement('p'),l=document.createElement('a');
    l.href=lexURL(code);l.target='_blank';l.rel='noopener';l.textContent=actName(code);row.append(l);box.append(row)
  }
  return {key:'extern:'+d.act+':'+a.textContent+':'+d.explain,label:a.textContent.trim(),title:d.sourceName,node:box,nolang:true,url:d.others?'':a.href}
}


// EBA/GL/2016/07 s. 12. Bråkstrecket försvann vid PDF-utdraget.
const lossFormula='<p class="formula">L = (E − P) / E</p>';
function restoreHandbook(){
  const p=$('#hval-fn-110').closest('p'),fig=$('#hval-ib5 figure.glfig');
  const label=p.textContent.match(/Figure 2\s*:.*$/)?.[0];
  if(label&&fig){
    p.lastChild.data=p.lastChild.data.replace(/\s*Figure 2\s*:.*$/,'');
    const caption=document.createElement('figcaption');caption.textContent=label;
    fig.append(caption);$('img',fig).alt=label;
  }
  // Punkt 10, s. 12–13. Ersätt tre avklippta bilder och sammanblandade textspalter.
  const unit=$('#hval-10'),intro=$('p',unit);
  intro.lastChild.data=intro.lastChild.data.replace(/ a\. Performance of the rating system.*$/,'');
  const anchor=$('#hval-10-1');
  unit.replaceChildren($('h3',unit),intro);
  function table(title,rows){
    const t=document.createElement('table');t.className='t1 validation';t.lang='en';
    t.createCaption().textContent=title;
    for(const row of rows){
      const tr=t.insertRow();
      for(const [text,cols=1,span=1] of row){
        const header=typeof text==='string',cell=document.createElement(header?'th':'td');
        cell.colSpan=cols;cell.rowSpan=span;
        if(header)cell.textContent=text;
        else text.forEach((s,i)=>{
          const item=document.createElement('p');
          if(s.startsWith('Compare DR'))item.id=anchor.id;
          item.textContent=(i+1)+'. '+s;cell.append(item);
        });
        tr.append(cell)
      }
    }
    const box=document.createElement('div');box.className='table-scroll';box.tabIndex=0;
    box.setAttribute('role','region');box.setAttribute('aria-label',title);box.append(t);unit.append(box)
  }
  table('a. Performance of the rating system - Risk differentiation:',[
    [['Consistency and comprehensiveness of the rating assignment',2],[['Documentation for consistency','Comprehensiveness and conservatism for non-standard ratings'],2]],
    [['Accuracy of the rating assignment',1,5],[''],['Discriminatory power'],['Homogeneity & Heterogeneity']],
    [['Input data'],[['Data quality','Completeness of the RDS','Data preparation (including estimations)','Representativeness'],2]],
    [['Methodological choices'],[['Risk drivers','Functional forms and human judgment','Definition of grades or pools'],2]],
    [['Statistical tests'],[['Scope and level of application','Various economic conditions'],2]],
    [['Validation challengers'],[['Impact of overrides','Number of overrides','Stability of the ratings','Monotonicity of the DR','External data sources','Concentration in rating grades'],2]]
  ]);
  table('b. Performance of the rating system - Risk quantification',[
    [['Input data'],[['Data quality','Completeness of the RDS','Data preparation (review of the exclusions and realised LGD floored at 0%)','Representativeness (challenge adjustments)'],4]],
    [['Methodological choices',1,2],['PD'],['LGD'],['Conservatism'],['Downturn (DT)']],
    [[['General calibration methodology','Average DR (Overlapping windows only relevant for PD)','LRA (including for LGD treatment of Incomplete work-out)','Calibration segment and type','Appropriate adjustments'],2],[['180(1)(c) and 181(1)(c)(d) of the CRR','Quantification for each MoC category','Aggregation of MoC categories']],[['Period for the Economic DT','DT LGD']]],
    [['Validation challengers'],[['Compare DR with PD and similar analysis for LGD and CF – 185(b) CRR','Other quantitative validation tools (best estimates) – 185(c) CRR','External data sources'],4]]
  ]);
  table('c. Performance of the rating system - Other specific points',[
    [['Defaulted exposures'],[['RDS: reference dates, realised LGDs and data requirements','ELBE: MoC, economic conditions and SCRA','LGD in default: relation with LGD non defaulted and ELBE'],2]],
    [['CRM',1,4],[['RDS: source and allocation of cash flows, recoveries from collateral','Level of validation','Meaningful recognition (no double counting)'],2]],
    [['FCP'],['UFCP']],
    [[['On-balance sheet netting and master netting agreement','Adverse dependency']],[['Choice of the approach','Recognition of multiple CRM']]],
    [['Use of multiple CRM',2]],
    [['Slotting approach'],[['Assessment of the assignment process','Assessment of the input data','Assessment of the modelling choices','Quantitative and challenger analyses'],2]]
  ])
}
function restoreImages(html,fixes){
  if(!fixes)return html;
  let index=0;
  return html.replace(/(<img\b[^>]*?\bsrc=")[^"]+"/g,(s,prefix)=>{
    const src=fixes[index++];return src?prefix+src+'"':s
  })
}
function restorePrint(){
  restoreHandbook();
  // Publikationsbyrån, 02013R0575-20240709 SV, art_320. I just den
  // svenska konsolideringen står ordet "Article" i artikelrubriken.
  const july=VMAP['20240709'],id='crr-320';
  const title=july?.[id]||document.getElementById(id)?.outerHTML;
  if(july&&title?.includes('Undantagande av förluster')){
    july[id]=title.replace('>Artikel 320</a>','>Article 320</a>')
  }
  $('#gdod-44 > p:nth-of-type(2)').outerHTML=lossFormula+'<p>där</p>';
  for(const v of Object.keys(VMAP)){
    for(const [id,fixes] of Object.entries(CHECKED.images[v+'sv']||{})){
      VMAP[v][id]=restoreImages(VMAP[v][id]||document.getElementById(id).outerHTML,fixes)
    }
  }
}

function repairSources(){
  // Bara entydiga källor. I skälen återges ordalydelsen i grundakten.
  const recitals={
   'crr-s30':[['artiklarna 20','crr-20'],['21 i denna förordning','crr-21',null,'21']],
   'crr-s100':[['artikel 416.1 a–c','crr-416-1-a','crr-416-1-c']],
   'd529-s4':[['artikel 4.1 c ii','d529-4-1-c-ii']],
   'd529-s5':[['artikel 101','dcrd-101'],['artikel 20.8','crr-20-8']],
   'd529-s6':[['artiklarna 148','crr-148'],['150 i förordning','crr-150',null,'150'],['artikel 314','crr-314']],
   'd171-s10':[['artikel 148','crr-148'],['150 i förordning','crr-150',null,'150']],
   'gdt-30':[['artikel 2','d930-2']]
  };
  for(const [src,items] of Object.entries(recitals)){
    const root=document.getElementById(src);
    for(const [phrase,target,to,short] of items){
      const tree=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
      while((n=tree.nextNode())){
       if(n.parentElement.closest('a'))continue;
       const start=n.data.replaceAll(' ',' ').indexOf(phrase);if(start<0)continue;
       const t=n.splitText(start);t.splitText((short||phrase).length);
       const a=document.createElement('a');a.className='x';a.href='#'+target;if(to)a.dataset.to=to;
       a.textContent=t.data;a.dataset.reason=src==='gdt-30'?'Riktlinjen använder ett platshållarnummer. Jämför artikel 2 om relevanta indikatorer i den antagna förordningen 2021/930.':'Grundakten kan hänvisa till en äldre lydelse. Här visas den version som har valts i läsaren.';
       t.replaceWith(a);break
      }
    }
  }
  DOC.dcrd.version=DOC.dcrd.version.replace('gäller i dag; ','');
  DOC.d439.version=DOC.d439.version.replace(' (inga ändringar)','');
  for(const key of ['dcrd','d439'])$('#'+key+'-top .vtxt').textContent=DOC[key].version;
  for(const key of ORDER){
    const header=$('#'+key+'-top');
    const n=document.createElement('small');n.className='editionInfo';
    n.textContent='Källkontroll '+(DOC[key].unitLabels?'2026-12-20':DATES.checked)+'. Kontrollera senare ändringar och tillämpningsdag i originalet. · '+buildLabel;
    header.appendChild(n)
  }
  for(const a of $$('a[href="#crr-312-4"]',document.getElementById('d529-s10'))){a.href='#crr-312';a.dataset.reason='Historisk hänvisning. Kontrollera punkt 4 i den äldre lydelsen. Här visas artikeln.'}
  const FI='FI meddelade den 17 september 2026 att myndigheten avser att följa de uppdaterade riktlinjerna.';
  HOMEINFO.gdod.status=HOMEINFO.gdod.status.split(' EBA:s efterlevnadstabell')[0]+' '+FI;
  const fi=document.createElement('a');fi.href='https://fi.se/sv/publicerat/nyheter/2026/fi-foljer-eu-riktlinjer-om-tillampning-av-definitionen-av-fallissemang/';fi.target='_blank';fi.rel='noopener';fi.textContent=FI;$('#gdod-top').append(fi);
  const relink=(a,id,why='')=>{
    if(!document.getElementById(id))throw Error('Saknar mål '+id);
    a.href='#'+id; delete a.dataset.miss;
    if(why){a.dataset.reason=why;a.title=why}
  };
  for(const key of ['gpd','gdod','gdt'])relink($('#'+key+'-4 a[href="#'+key+'-16"]'),'x32010R1093-16-3','Artikel 16.3 i EBA-förordningen, se uppgiften om rapportering i riktlinjernas inledning.');
  relink($('#gpd-6 a[href="#gpd-143"]'),'crr-143-2');
  $$('#gpd-8 a[href="#gpd-142"]').forEach(a=>relink(a,'crr-142-1-1'));
  // EBA/GL/2019/03 använder platshållare för EBA/RTS/2018/04.
  // Utkastets artikel 3, s. 22–23, delades upp i den antagna texten.
  const source='Riktlinjen använder ett platshållarnummer. Redaktionell jämförelse med förordning (EU) 2021/930. ';
  wrapReference($('#gdt-30'),/förordning \(EU\) nr xx\/xxx \[teknisk standard för tillsyn vid en ekonomisk nedgång\]/g,
    a=>{a.className='x';a.href='#d930-top'});
  for(const a of $$('#doc-gdt a[href^="#d930-"]')){
    const severity=a.hash==='#d930-3';
    const why=severity?'Artikel 3 i utkastet behandlar allvarlighetsgraden. Jämför artikel 1.2 b i den antagna förordningen och artikel 3 om tidsspannet.':
      a.hash==='#d930-2'?'Jämför artikel 2 om relevanta indikatorer.':'Numrering och innehåll kan skilja sig från EBA:s utkast.';
    relink(a,severity?'d930-1-2-b':a.hash.slice(1),source+why);
    a.dataset.draft='downturn'
  }
  for(const [nr,targets] of Object.entries(concordance)){
    const list=$$('#gpd-'+nr+' a.x[href^="#gpd-"]').filter(a=>/^artik(?:el|larna)/i.test(a.textContent)||/tekniska standard/.test(a.nextSibling?.textContent?.slice(0,55)||''));
    targets.forEach((to,i)=>{
      const a=list[i],id='d439-'+to;
      const lead=nr==='208'?'Artiklarna 18–21':a.textContent;
      const why='Äldre hänvisning i EBA/GL/2017/16 ('+lead+'). Redaktionen har jämfört med EBA:s utkast från 2016. Se '+(nr==='208'?'artiklarna 18–21':label(id))+' i antagen förordning (EU) 2022/439. Numrering och innehåll kan skilja sig.'+(nr==='91'?' För statistiska modeller, se även artiklarna 38–40.':'')+(nr==='82'?' Se även artikel 45 om observationsperioden.':'');
      relink(a,id,why);a.dataset.draft='1';
      if(nr==='208'){a.textContent+=' till 21';a.nextSibling.textContent=a.nextSibling.textContent.replace(/^ till 21/,'');a.dataset.to='d439-21'}
    });
  }
  for(const n of [26,27])$('#d439-'+n+'-1 [data-to="crr-5"]').dataset.to='crr-178-5';
  $('#gpd-6 [data-to="crr-9"]').dataset.to='crr-151-9';
  const ranges={'d529-3-3':'d529-3-4','d529-4-2':'d529-4-3','d529-3-5':'d529-3-7','d439-2':'d439-2-4','d529-8-1':'d529-8-1-h'};
  for(const a of $$('a.tm-ref'))if(a.textContent.includes('–')){
    const id=a.hash.slice(1);if(ranges[id])a.dataset.to=ranges[id];
    if(id==='d439-2')a.href='#d439-2-3';if(id==='d529-8-1')a.href='#d529-8-1-a';
  }
  for(const node of $$('#gpd-21 p'))for(const t of node.childNodes)if(t.nodeType===3)t.data=t.data.replace('modellutvecklingenmed','modellutvecklingen med');
  const fix338=root=>$$('a[data-to="crr-338"][href="#crr-338-1"]',root).forEach(a=>a.dataset.to='crr-338-3');
  fix338(document);
  for(const map of Object.values(VMAP))for(const id of Object.keys(map))if(map[id].includes('data-to="crr-338"'))map[id]=map[id].replace('data-to="crr-338"','data-to="crr-338-3"');
}
function sourceNote(a,fr){
  if(fr&&a.dataset.reason){
    const n=noteEl(a.dataset.reason);
    if(a.dataset.draft){const l=document.createElement('a');l.href=a.dataset.draft==='downturn'?downturnDraft:draftURL;l.target='_blank';l.rel='noopener';l.textContent='EBA:s utkast (EN)';n.append(' ',l)}
    fr.node.prepend(n);fr.reason=a.dataset.reason;fr.key+=':källa:'+fr.reason;
  }
  return fr;
}
const annexNames=new Map(),annexTargets=new Map();
function nameAnnex(key){
 const [p,s,n,c,r]=key.split('-');
 if(n==='0')return 'Bilaga I, del '+p+', avsnitt '+s+', led '+c;
 return 'Bilaga I, del '+p+', avsnitt '+s+(n?', punkt '+[n,c,r].filter(Boolean).join(' '):'')
}
function mapAnnex(annex,en=false,number='I'){
 const targets=number==='I'?annexTargets:otherAnnexes[number];
 let part='',section='',point='';
 const put=(key,node)=>{
   let id=node.id.replace(/^en_/,'')||'d529-b'+number+'-'+key;
   if(en)id=targets.get(key)||id;
   node.id=(en?'en_':'')+id;
   if(!en){
     targets.set(key,id);annexNames.set(id,nameAnnex(key).replace('Bilaga I,','Bilaga '+number+','));
     if(number==='I')themeAnnex.set(key,node)
   }
 };
 for(const node of annex.children){
   const t=node.classList.contains('pt')?'':node.textContent.trim();
   const p=t.match(/^(?:DEL|PART)\s+(I|II)$/); if(p){part=p[1];section=point='';continue}
   const sec=t.match(/^(?:AVSNITT|SECTION)\s+([12])$/i);if(sec){section=sec[1];point='';put(part+'-'+section,node);continue}
   if(!part||!section)continue;
   const n=t.match(/^(\d+)\./);
   if(n){point=n[1];node.dataset.ps='1';put([part,section,point].join('-'),node);continue}
   const letter=node.querySelector(':scope > .pl')?.textContent.trim().match(/^\(?([a-z])\)/);
   if(!point&&number==='II'&&part==='I'&&section==='2'&&letter)point='0';
   if(!point||!node.classList.contains('pt')||!letter)continue;
   const key=[part,section,point,letter[1]].join('-');put(key,node);
   for(const nested of node.querySelectorAll('.pt')){
     const roman=nested.querySelector(':scope > .pl')?.textContent.trim().match(/^\(?([ivx]+)\)/i);
     if(roman)put(key+'-'+roman[1],nested)
   }
 }
}
const otherAnnexes={II:new Map(),III:new Map()};
function indexThemeAnnex(){
 mapAnnex($('#d529-bI'));
 for(const n of ['II','III'])mapAnnex($('#d529-b'+n),false,n);
 for(const a of $$('[data-annex]'))if(annexTargets.has(a.dataset.annex))a.href='#'+annexTargets.get(a.dataset.annex);
}
function annexSearch(q,doc){
 const named=/^(?:bilaga|bil\.?)\s*(iii|ii)\b/i.exec(q);
 const targets=named?otherAnnexes[named[1].toUpperCase()]:annexTargets;
 if(named)q='bilaga i'+q.slice(named[0].length);
 if(named&&/^bilaga i[ ,]+del i[ ,]+avsnitt 2[ ,]+led [ab]$/.test(q))q=q.replace(/led ([ab])$/,'0 $1');
 const m=/^(?:bilaga|bil\.?)\s*i\b[\s,]*(?:(?:del|part)\s*(ii|i)\b[\s,]*)?(?:(?:avsnitt|avd\.?)\s*([12])\b[\s,]*)?(?:(?:punkt|p\.?)?\s*(\d+)\s*(?:led\s*)?([a-z])?(?:\s+([ivx]+))?)?$/.exec(q);
 if(!m||(doc&&doc!=='d529')||!m.slice(1).some(Boolean))return;
 const ids=[...targets].filter(([key])=>{
    const a=key.split('-');return a.length===(m[5]?5:m[4]?4:m[3]?3:2)&&m.slice(1).every((v,i)=>!v||a[i]===(!i?v.toUpperCase():v))
 }).map(x=>x[1]);
 if(ids.length||doc==='d529'||m[1]||m[2])return {doc:'d529',kind:'annex529',ids}
}
function annexItems(ids){
 return ids.map(id=>({id,exact:true,lab:'529/2014 · '+label(id),sub:document.getElementById(id).textContent.trim().slice(0,130)}));
}
/* Positionera om vid sen layout, men avbryt genast vid egen skrollning. */
let navStop=[0,0], navLast=[null,null], layoutFix=[null,null];
function stopMoves(){navStop[0]++;navStop[1]++;layoutFix=[null,null]}
for(const type of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(type,stopMoves,{passive:true,capture:true});
function scrollRoot(right){return right?$('#spbody'):leftVisible()?$('#content'):window}
function anchorTop(right){
 const root=scrollRoot(right);
 return root===window?barH():root.getBoundingClientRect().top
}
// Webbläsaren kan beräkna ett leds läge i en lång artikel samtidigt som
// artikeln bara upptar en uppskattad höjd. Låt målets artikel ha full höjd
// även efter att användaren börjar skrolla. En artikel per läsruta räcker.
const readingUnits=[null,null];
function place(el,right=false,offset=11){
 const i=+right,token=++navStop[i],root=scrollRoot(right);
 const unit=el.closest('.art,.rct');
 if(readingUnits[i]!==unit){
   readingUnits[i]?.classList.remove('readingAnchor');
   unit?.classList.add('readingAnchor');
   readingUnits[i]=unit
 }
 const en=!!el.closest('.enside'),added=el.closest('.crdToday');
 let anchor=added?crdNeighbour(added):el.closest('[data-enid],[id]'),id;
 while(anchor){
   id=(anchor.dataset.enid||anchor.id).replace(/^(S_|en_)/,'');
   if(!en||(right?spLookup(id):leftLookup(id)))break;
   anchor=anchor.parentElement?.closest('[data-enid],[id]')
 }
 navLast[i]=id;
 const record=()=>{positions[i]={id,offset:anchor?anchor.getBoundingClientRect().top-el.getBoundingClientRect().top+offset:offset,en,...(added&&{crd:crdPoint(el,offset)})}};
 record();toolsUI?.cache();
 const adjust=()=>{
   if(token!==navStop[i]||!el.isConnected||!el.getClientRects().length)return;
   record();const dy=el.getBoundingClientRect().top-anchorTop(right)-offset;
   if(Math.abs(dy)>1)root.scrollBy({top:dy,behavior:'instant'})
 };
 layoutFix[i]=adjust;
 if(parOn()&&unit&&!unit.closest('.enside')){renderPar(unit,right?SPV:CV);ensureEN().then(()=>{if(navStop[i]===token&&unit.isConnected&&parOn()){renderPar(unit,right?SPV:CV);adjust()}})}
 if(root===window)el.scrollIntoView({block:'start',behavior:'instant'});
 adjust();requestAnimationFrame(adjust);for(const t of [70,200,460,900])setTimeout(adjust,t);
}
function readingPoint(right=false){
 const r=right?$('#spbody'):leftDoc();if(!r)return null;
 const y=anchorTop(right),x=r.getBoundingClientRect();
 const last=navLast[+right],el=last&&(right?spLookup(last):leftLookup(last));
 const saved=positions[+right],en=saved?.en&&saved.id===last&&parOn()&&parallelElement(el,right,false);
 const near=en||el;
 if(near){
   const offset=near.getBoundingClientRect().top-y;
   if(Math.abs(offset)<30||saved?.id===last&&Math.abs(offset-saved.offset)<3)return {id:last,offset,en:!!en,...(saved?.crd&&{crd:saved.crd})}
 }
 // I mobilens växlingsläge är båda texterna monterade men bara en träffas av pekaren.
 const pos=positions[+right];
 if(pos&&leftVisible()&&!splitDesktop.matches&&getComputedStyle(r).visibility==='hidden'){
   const stored=right?spLookup(pos.id):leftLookup(pos.id);
   if(stored&&stored.getClientRects().length)return {id:pos.id,offset:stored.getBoundingClientRect().top-y}
 }
  const a=document.elementsFromPoint(x.left+Math.min(x.width*.23,150),y+18).find(n=>r.contains(n));
 const added=a?.closest('.crdToday');
 if(added){
   const near=crdNeighbour(added),row=a.closest('h3,p')||added;
   return {id:originalId(near),offset:near.getBoundingClientRect().top-y,crd:crdPoint(row,row.getBoundingClientRect().top-y)}
 }
 if(a&&r.contains(a)&&a.closest('.enside')){
   const en=a.closest('[data-enid],[id^="en_"]'),id=(en?.dataset.enid||en?.id||'').slice(3);
   if(id&&(right?spLookup(id):leftLookup(id)))return {id,offset:en.getBoundingClientRect().top-y,en:true}
 }
 const p=a&&r.contains(a)&&a.closest('.pt[id],.np[id],p[id],[data-ps][id],.art[id],.rct[id],h2.hd[id],.dochead[id]');
 const hit=p&&!p.closest('.enside')?p:[...r.children].flatMap(e=>e.classList.contains('spdoc')?[...e.children]:[e]).find(e=>e.id&&e.offsetParent&&e.getBoundingClientRect().bottom>y+8);
 return hit?{id:originalId(hit),offset:hit.getBoundingClientRect().top-y}:null;
}

function themeRef(a){
  const href=a.getAttribute('href');
  const id=href.slice(1),key=a.dataset.annex;
  if(!key){
    const fr=fragFor(a);
    return fr?{...fr,theme:true,jumpId:fr.id?id:null}:null;
  }
  const node=themeAnnex.get(key);
  if(!node)return null;
  const [part,section,point,letter,roman]=key.split('-');
  const box=document.createElement('div');
  const copyNode=n=>box.append(stripIds(n.cloneNode(true)));
  copyNode(node);
  if(!letter){
    let next=node.nextElementSibling;
    while(next){
      const text=next.classList.contains('pt')?'':next.textContent.trim();
      if(/^(DEL I|AVSNITT )/.test(text)||(point&&/^\d+\./.test(text)))break;
      copyNode(next);next=next.nextElementSibling;
    }
  }
  const label='529/2014 · bilaga I · del '+part+' avsnitt '+section+(point?' punkt '+point:'')+(letter?' '+letter:'')+(roman?' '+roman:'');
  return {id,key:id,node:box,label,theme:true,nolang:!letter&&!point,jumpId:id,url:'https://eur-lex.europa.eu/eli/reg_del/2014/529/2015-07-09?locale=sv'};
}
function showThemeRef(a,locked){
  if(!a.isConnected||a.closest('[hidden]'))return;
  const fr=themeRef(a);
  if(!fr)return;
  clearTimeout(closeT);closePops();
  showPop(fr,a.getBoundingClientRect(),0);
  const pop=pops[0];pop.classList.add('tm-source');pop.dataset.locked=locked?'1':'0';
  if(locked){
    pop._themeOrigin=a;
    pop.setAttribute('role','dialog');pop.setAttribute('aria-label',fr.label);
    pop.querySelector('.tm-close').focus({preventScroll:true});
  }
}
function dismissThemeRef(){
  const origin=pops[0]?._themeOrigin;
  closePops();if(origin)origin.focus({preventScroll:true});
}

function openPop(a,level){
  const fr=prefLang(fragFor(a),a); if(!fr) return;
  showPop(fr,a.getBoundingClientRect(),level);
}
function showPop(fr,r,level){
  while(pops.length>level) pops.pop().remove();
  const p=document.createElement('div');p.className=fr.theme?'pop tm-source':'pop';p.dataset.level=level;
  const h=makeHead(fr,'pop'); p.appendChild(h); p._fr=fr;p._quoteDay=fr.day??asAt;
  const b=document.createElement('div');b.className='pb2';
  b.appendChild(fr.node);p.appendChild(b);
  attachLang(p,h,b,fr);editionCaption(p);if($('.editNote',p))noteButton($('.editNote',p));
  document.body.appendChild(p);pops.push(p);
  const position=()=>{
    const vw=innerWidth, vh=innerHeight, pw=p.offsetWidth, ph=p.offsetHeight;
    let left=Math.min(Math.max(8,r.left),vw-pw-8), top=r.bottom+6;
    if(top+ph>vh-8){top=r.top-ph-6; if(top<8) top=Math.max(8,vh-ph-8)}
    p.style.left=left+'px';p.style.top=top+'px'
  };
  position();fr.ready?.then(()=>{if(p.isConnected)position()});
  p.addEventListener('mouseenter',()=>clearTimeout(closeT));
  p.addEventListener('mouseleave',()=>{if(p.dataset.locked!=='1')schedClose()});
}
function closePops(){clearTimeout(openT);while(pops.length)pops.pop().remove()}
function schedClose(){clearTimeout(closeT);closeT=setTimeout(closePops,300)}
const LINKSEL='a.x,a.xa,a.fnr,a.xe,a.xm,button.cpen,button.chip[data-k][data-id],span.dt,a.tm-ref';
// Tab går mellan hänvisningar, F2 går in i kortet. En återställd
// fokuspunkt får inte öppna samma förhandsvisning en gång till.
let returningFocus=false,touchPointer=false;
// WebKit kan skapa mouseover före det syntetiska klicket vid tryck.
// En ny ruta under fingret får inte ta emot det klicket.
document.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch')touchPointer=true;
  else if(matchMedia('(any-hover:hover)').matches)touchPointer=false
},true);
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  touchPointer=false;
  if(!e.target.closest(LINKSEL))return;
  const i=e.target.closest('#spbody')?1:0;
  // En sen höjdjustering får inte flytta länken när användaren just
  // har pekat på den längre ned i artikeln.
  if(layoutFix[i]&&e.target.closest('#content,#spbody')){
    layoutFix[i]=null;navStop[i]++
  }
},{passive:true});
document.addEventListener('touchstart',()=>{
  touchPointer=true;clearTimeout(openT)
},{capture:true,passive:true});
document.addEventListener('keydown',()=>{touchPointer=false},true);
function dismissPreview(){
  const origin=pops[0]?._keyboardOrigin;
  closePops();
  if(origin?.isConnected){
    returningFocus=true;
    try{origin.focus({preventScroll:true})}finally{returningFocus=false}
  }
}
function previewKeyLink(a,enter=false){
  if(!a?.matches(LINKSEL)||a.matches('.tm-ref')||!a.closest('#content,#spbody'))return;
  if(a.matches('span.dt')&&document.body.classList.contains('nodefs'))return;
  const display=()=>{
    if(document.activeElement!==a||!a.isConnected)return;
    const fr=prefLang(fragFor(a));if(!fr)return;
    clearTimeout(closeT);closePops();showPop(fr,a.getBoundingClientRect(),0);
    const pop=pops[0];pop._keyboardOrigin=a;pop.dataset.locked='1';
    pop.setAttribute('role','dialog');pop.setAttribute('aria-label',fr.label);
    const close=document.createElement('button');
    close.textContent='Stäng';close.type='button';close.onclick=dismissPreview;
    $('.ph',pop).appendChild(close);
    if(enter)$('button',pop)?.focus({preventScroll:true})
  };
  if(a.matches('.cpen')||store.get('lang','sv')==='en')ensureEN().then(display);
  else display()
}
document.addEventListener('focusin',e=>{
  if(returningFocus||e.target.closest('.pop,dialog'))return;
  if(pops[0]?._keyboardOrigin)closePops();
  if(!touchPointer&&e.target.matches(':focus-visible'))previewKeyLink(e.target)
});
document.addEventListener('keydown',e=>{
  if(e.key==='F2'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.target.matches(LINKSEL)){
    e.preventDefault();previewKeyLink(e.target,true)
  }
  if(e.target.matches('span.dt')&&(e.key===' '||e.key==='Enter')){
    e.preventDefault();e.target.click()
  }
});
document.addEventListener('mouseover',e=>{
  const a=e.target.closest&&e.target.closest(LINKSEL); if(!a||touchPointer||e.sourceCapabilities?.firesTouchEvents||!hoverOn()) return;
  if(a.closest('#sugg,#results,.toc')||pops[0]?.dataset.locked==='1') return;
  if(a.classList.contains('tm-ref')){
    clearTimeout(closeT);clearTimeout(openT);openT=setTimeout(()=>showThemeRef(a,false),220);return;
  }
  clearTimeout(closeT);clearTimeout(openT);
  const host=a.closest('.pop'); const level=host?(+host.dataset.level+1):0;
  const needEN=a.classList.contains('cpen')||store.get('lang','sv')==='en';
  openT=setTimeout(()=>{if(needEN) ensureEN().then(()=>openPop(a,level)); else openPop(a,level)},240);
});
document.addEventListener('mouseout',e=>{
  const a=e.target.closest&&e.target.closest(LINKSEL); if(!a) return;
  if(pops[0]?.dataset.locked==='1')return;
  clearTimeout(openT); schedClose();
});
document.addEventListener('click',e=>{
  const ref=e.target.closest('a.fnr');
  if(ref&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
    const f=footnoteFor(ref);
    if(f){e.preventDefault();pinFr(f);closePops();return}
  }
  const tm=e.target.closest('a.tm-ref');
  if(tm&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();showThemeRef(tm,true);return}
  const cp=e.target.closest('.cp'); if(cp){e.preventDefault();citationDialog(cp.dataset.id,contextVersionFor(cp));return}
  const chp=e.target.closest('button.chip[data-k][data-id],span.dt'); if(chp){e.preventDefault();const f=fragFor(chp);if(f){pinFr(f);closePops()}return}
  const ce=e.target.closest('.cpen'); if(ce){e.preventDefault();ensureEN().then(()=>{const f=fragFor(ce);if(f){pinFr(f);closePops()}});return}
  const a=e.target.closest('a.x,a.xa,a.xe,a.xm'); if(!a||a.closest('#results,.toc,#sugg')) return;
  const pref=store.get('click','pin'); const alt=!touchPointer&&(e.ctrlKey||e.metaKey||e.shiftKey);
  const doPin=(pref==='pin')!==alt;
  if(a.classList.contains('xm')||incompleteLink(a)){e.preventDefault();pinFr(fragFor(a));closePops();return}
  if(a.classList.contains('xe')){ if(doPin){e.preventDefault();pinFr(fragFor(a));closePops()} return }
  const id=decodeURIComponent(a.getAttribute('href').slice(1));
  if(isExt(id) && !doPin){e.preventDefault();window.open(a.dataset.ext||extUrl(splitId(id).doc),'_blank','noopener');return}
  if(doPin||isExt(id)){e.preventDefault();pinFr(fragFor(a));closePops()}
  else closePops();
});
let lastMouse={x:0,y:0,t:null};
document.addEventListener('mousemove',e=>{lastMouse={x:e.clientX,y:e.clientY,t:e.target}},{passive:true});
document.addEventListener('mousedown',e=>{if(pops.length&&!e.target.closest('.pop')&&!e.target.closest(LINKSEL))closePops()});
function enKey(){
  const t=lastMouse.t; if(!t||!t.closest) return;
  const host=t.closest('.pop,.card'); if(host){if(host._toggleLang) host._toggleLang(); else toast('Engelsk text saknas för denna del'); return}
  let el=t.closest('[id]');
  while(el && !(splitId(el.id.replace(/^S_/,'')) && !/-fn-|-top$|^en_/.test(el.id) && el.closest('.art,.rct'))) el=el.parentElement&&el.parentElement.closest('[id]');
  if(!el){toast('Peka på en artikel, punkt eller ett led och tryck E');return}
  const id=el.id.replace(/^S_/,''), pos={left:lastMouse.x,right:lastMouse.x,top:lastMouse.y-2,bottom:lastMouse.y+14};
  const v=contextVersionFor(t);ensureEN().then(()=>{const f=fragment(id,'en',v); if(!f){toast('Engelsk text saknas för '+label(id));return}
    f.key='en:'+id; f.fromRight=!!t.closest('#spbody'); f.ext=isExt(id); f.svnode=null; clearTimeout(closeT); closePops(); showPop(f,pos,0)});
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(pops[0]?._themeOrigin)dismissThemeRef();else dismissPreview();hideSugg()}
  if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)&&!$('#action').open){
    e.preventDefault();noteAtPointer(lastMouse.t);return
  }
  if((e.key==='e'||e.key==='E') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();enKey();return}
  if(e.key==='/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();(leftVisible()?$('#lpq'):$('#q')).focus();(leftVisible()?$('#lpq'):$('#q')).select()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();(leftVisible()?$('#lpqf'):$('#qf')).focus();(leftVisible()?$('#lpqf'):$('#qf')).select()}
});

/* ---------- pins ---------- */
function pin(id){const el=document.getElementById(id); if(!el) return; pinFr(fragFor({id,getAttribute:()=> '#'+id,dataset:{},classList:{contains:()=>false}}))}
/* En fäst bestämmelse har egen lydelse, eget språk och eget frågedatum.
   Äldre läslänkar med endast id och CRR-version läses fortfarande. */
function pinTarget(id,v,day){
 if(!Object.hasOwn(VLAB,v)||!id||id.length>=160||!/^[\w.-]+$/.test(id)||!DOC[asDoc(id)])return null;
 const el=asDoc(id)==='gdod'?glUnit(id,day):byVersion(id,v);
 return el&&inVer(el,v)?el:null
}
function parsePin(raw,defaultDay=''){
 const fields=raw.split('~');
 const [id,v,lang='sv',day=defaultDay,side='l']=fields;
 if(fields.length>5||!['sv','en'].includes(lang)||!['l','r'].includes(side)||day&&!dateVersion(day))return null;
 const old=id.includes('@');
 if(old?!Object.hasOwn(VLAB,v)||!pinnedWording(id):!pinTarget(id,v,day))return null;
 return {id,v,lang,day,right:side==='r',old}
}
function encodePin(card){
 const f=card._fr,v=f.contextVersion||CV,day=card._quoteDay;
 if(f.pin)return [f.pin,v,card.dataset.lang||'sv',day,f.fromRight?'r':'l'].join('~');
 if(f.ids||f.key?.startsWith('notes:')||!pinTarget(f.id,v,day))return '';
 return [f.id,v,card.dataset.lang||'sv',day,f.fromRight?'r':'l'].join('~')
}
function restorePin(raw,day){
 const p=parsePin(raw,day);if(!p)return;
 if(p.old)return pinFr(Object.assign(pinnedWording(p.id,p.lang),{fromRight:p.right,day:p.day,contextVersion:p.v}),{day:p.day,lang:p.lang,restoring:true});
 const lang=DOC[asDoc(p.id)].lang==='en'?'sv':p.lang;
 const f=fragment(p.id,lang,p.v,p.day);
 if(!f)return toast('Den fästa språkversionen saknas. Kontrollera originalet.');
 f.fromRight=p.right;
 pinFr(f,{day:p.day,lang,restoring:true})
}
// Skillnader som har kontrollerats mot ändringsakten. Visa ordalydelsens
// mål först. Lägg läsanvisningen utanför rättstext, sökindex och citat.
const referenceChanges=[
 {ids:['crr-125-2-st1','crr-126-2-st1'],point:'55',
  text:'Första stycket hänvisar till tabell 1. Tabellen står efter andra stycket. Öppna hela punkten för att läsa riskvikterna.',
  whole:true},
 {ids:['crr-468-4-st2','crr-472-1'],all:true,act:'2020/873',point:'6',history:'468',
  text:'Artikel 472.1 gäller åren 2014–2017. Då avsåg artikel 468.4 vinster och förluster på derivatskulder. År 2020 ersattes artikel 468. I läsarens lydelser reglerar stycket hur kraven ska räknas om.'},
 {ids:['crr-72e-4-st2'],all:true,act:'2022/2036',point:'5',
  text:'Hänvisningen i artikel 477a.2 b avser dotterföretagets avdrag. Undantaget i artikel 477a.1 var tidsbegränsat till och med den 31 december 2024.',
  targets:[['crr-477a-1','477a.1 · tidsgräns']]},
 {ids:['crr-473a-1-st2','crr-473a-1-st2-a','crr-473a-1-st2-b'],all:true,act:'2020/873',point:'7',
  text:'Andra stycket innehåller beräkningarna. Kontrollera övergångsperioderna och reglerna för avvikande räkenskapsår i punkterna 6 och 6a.',
  targets:[['crr-473a-6','Punkt 6 · faktor f₁'],['crr-473a-6a','Punkt 6a · faktor f₂']]},
 {ids:['crr-325bf-6-st2'],point:'183 a',
  text:'Artikel 325az.9 hänvisar till undantaget i andra stycket. Kontrollera även vilken lydelse av marknadsriskreglerna som ska tillämpas enligt artikel 520a.',
  targets:[['crr-520a','520a · övergångsregel']]},
 {ids:['crr-152-2','crr-152-4','crr-152-4-a','crr-152-4-b'],all:true,act:'2019/876',point:'65',history:'152',
  text:'Artikel 70 led i iii i 2022/439 anger äldre nummer för multiplikationsfaktorer och tredjepartsberäkningar. Den nya lydelsen av artikel 152 började tillämpas 2021. Jämför punkt 8, där villkoren och faktorn skiljer sig från den äldre lydelsen.',
  targets:[['crr-152-8','152.8 · tredjepartsberäkningar']]},
 {ids:['crr-4-1-55'],point:'1 a xv',
  text:'Definitionen av LGD omfattar nu bland annat ett särskilt referensdatum efter fallissemanget och förlust vid utspädning. Kontrollera beräkningsunderlaget när äldre riktlinjer används.'},
 {ids:['crr-4-1-78'],point:'1 a xxi',
  text:'Definitionen av ettårig fallissemangskvot anger nu även hur kreditfaciliteter ska räknas vid fallissemang på facilitetsnivå. Nämnaren avser riskklassen.',
  targets:[['crr-178-1-st2','178.1 andra stycket · hushållsexponeringar']]},
 {ids:['crr-143-3','crr-143-4'],point:'70 b–c och 241',
  text:'Tillstånds- och anmälningsreglerna i punkterna 3 och 4 gäller riskklassificeringssystem. Den tidigare hänvisningen till interna modeller för aktieexponeringar har tagits bort.',
  targets:[['crr-495','495 · aktieexponeringar']]},
 {ids:['crr-144-1-f','crr-144-1-h'],point:'71 a och 241',
  text:'Kraven på validering i led f och klassificering i led h nämner inte längre interna modeller för aktieexponeringar. För äldre tillstånd behöver även artikel 495 kontrolleras.',
  targets:[['crr-495','495 · aktieexponeringar']]},
 {ids:['crr-147-2-c','crr-147-2-d','crr-147-7'],point:'72',
  text:'Artikel 61 i 2022/439 utgår från en äldre klassindelning. Företags- och hushållsexponeringar delas nu in i flera klasser enligt artikel 147.2 c och d.',
  targets:[['crr-147-2-c','Företag'],['crr-147-2-d','Hushåll'],['crr-147-7','Punkt 7']]},
 {ids:['crr-148'],point:'73 b och 241',prior:'crr-148-5',
  text:'Punkt 5 om aktieexponeringar, som artikel 7 i 2022/439 hänvisar till, har utgått. Kontrollera de tidsbegränsade reglerna för tidigare tillstånd.',
  targets:[['crr-150-1-a','150.1 a · schablonmetoden'],['crr-495','495 · övergångsregler']]},
 {ids:['crr-150-1'],point:'75 a',prior:'crr-150-1-c',
  text:'Led c i artikel 150.1, som artikel 8.2 i 2022/439 hänvisar till, har utgått. Andra stycket behandlar nu vissa exponeringstyper av mindre betydelse inom en exponeringsklass. Villkoren har ändrats.',
  targets:[['crr-150-1-st2','150.1 andra stycket']]},
 {ids:['crr-151-8'],point:'76',
  text:'Kontrollera vilken exponeringsklass som avses. Punkt 8 skiljer nu mellan exponeringarna i första stycket och dem för vilka egna skattningar kan tillåtas enligt andra stycket och punkt 9.',
  targets:[['crr-151-8-st2','Andra stycket'],['crr-151-9','Punkt 9']]},
 {ids:['crr-153'],point:'78 d',prior:'crr-153-3',
  text:'Punkt 3 om justering av det riskvägda exponeringsbeloppet har utgått. Hänvisningarna i artiklarna 57, 64 och 70 i 2022/439 avser den äldre formeln.'},
 {ids:['crr-154-3'],point:'79 c',
  text:'Korrelationen 0,15 avser nu hushållsexponeringar som inte är fallerande och som är helt eller delvis säkrade genom bostadsfastighet. Beakta avgränsningen vid läsning av artikel 62.4 b i 2022/439.'},
 {ids:['crr-154-4','d439-62'],point:'72 f och 79 d',prior:'crr-154-4',
  text:'Artikel 62.4 a i 2022/439 anger 154.4 d och e. De leden har utgått. Jämför villkoren för kvalificerade revolverande hushållsexponeringar i 147.5a d och e. Artikel 154.4 reglerar bland annat korrelationen.',
  targets:[['crr-147-5a-d','147.5a d · volatilitet'],['crr-147-5a-e','147.5a e · riskegenskaper']]},
 {ids:['crr-160-1','crr-163-1'],point:'86 a och 89 a',
  text:'Det tidigare PD-golvet på 0,03 procent har ersatts. Kontrollera exponeringsklass och beräkningsändamål samt undantagen i artikel 159a.',
  targets:[['crr-159a','159a · indatagolv']]},
 {ids:['crr-161-3','crr-164-2'],point:'87 b och 90 a',
  text:'För att beakta obetalt kreditriskskydd i LGD behöver institutet bland annat använda egna LGD-skattningar för jämförbara direkta exponeringar mot den som tillhandahåller skyddet.',
  targets:[['crr-183','183 · obetalt kreditriskskydd']]},
 {ids:['crr-172-1-d'],point:'97 b–c',
  text:'Led d gäller individuell bedömning. Kravet på en policy för enskilda gäldenärer och grupper av kunder med inbördes anknytning står nu i andra stycket.',
  targets:[['crr-172-1-st2','Andra stycket · policy']]},
 {ids:['crr-174-0-a'],point:'99 b–c',
  text:'Led a gäller prognosförmåga och kapitalbaskrav. Kraven på ingående variabler och systematiska fel finns nu i andra stycket, som även kräver ett funktionellt samband mellan indata och utdata.',
  targets:[['crr-174-st2','Andra stycket · modellkrav']]},
 {ids:['crr-178-3-d'],point:'102 c',
  text:'Led d avser nu en anståndsåtgärd enligt artikel 47b. I den äldre lydelsen stod det framtvingad omförhandling. Kontrollera också villkoret om minskad finansiell förpliktelse.',
  targets:[['crr-47b','47b · anståndsåtgärder']]},
 {ids:['crr-179-1-f'],point:'103',
  text:'I led f anges nu uttryckligen att institutet i möjligaste mån ska justera skattningarna för att undvika systematiska fel innan det lägger till en försiktighetsmarginal.'},
 {ids:['crr-180-1-h'],point:'104 a iii och v',
  text:'Led h anger minimitiden fem år för minst en källa. Andra stycket behandlar längre tidsserier, bra och dåliga år samt möjligheten att med tillstånd använda en kortare period.',
  targets:[['crr-180-1-st2','Andra stycket · observationsperiod']]},
 {ids:['crr-180-2-a'],point:'104 b i och iii',
  text:'Läs även tredje stycket om vilken historisk fallissemangskvot som ska ligga till grund för PD.',
  targets:[['crr-180-2-st3','Tredje stycket · ettårig fallissemangskvot']]},
 {ids:['crr-181-1-c'],point:'105 a i och iii',
  text:'Kravet på försiktig behandling vid en betydande grad av beroende står nu i tredje stycket. Läs det tillsammans med led c.',
  targets:[['crr-181-1-st3','Tredje stycket · beroende']]},
 {ids:['crr-181-1-f'],point:'105 a i',
  text:'Led f avser nu uttryckligen betalt kreditriskskydd och gör undantag för ramavtal om nettning samt nettning inom balansräkningen av lån och insättningar.'},
 {ids:['crr-182-1-c'],point:'106 a i och iii',
  text:'Led c gäller ytterligare utnyttjanden. Kravet på större försiktighetsmarginal vid förväntad starkare positiv korrelation finns nu i tredje stycket.',
  targets:[['crr-182-1-st3','Tredje stycket · försiktighetsmarginal']]},
 {ids:['crr-181-2-st2','crr-181-2-st3','crr-181-2','d439-47','gpd-147'],point:'105 b ii–iii',
  text:'Artikel 47 i 2022/439 och punkt 147 a och e i EBA/GL/2017/16 anger andra stycket i CRR 181.2. I vald lydelse gäller andra stycket ytterligare utnyttjanden. Observationsperioden regleras i tredje stycket.',
  targets:[['crr-181-2-st2','Andra stycket · enligt hänvisningen'],['crr-181-2-st3','Tredje stycket · observationsperiod']]},
 {ids:['crr-180-2-e'],point:'104 b ii–iii',
  text:'Kravet på fem år står i led e. Läs också fjärde stycket om längre tidsserier och möjligheten att använda en kortare period.',
  targets:[['crr-180-2-st4','Fjärde stycket · observationsperiod']]},
 {ids:['crr-178-1-b'],point:'102 b',
  text:'I den här lydelsen anger led b 90 dagar. Den tidigare möjligheten att i vissa fall ersätta 90 med 180 dagar finns inte kvar i ledet.'},
 {ids:['crr-164-4','crr-164-5'],point:'90 c',
  text:'Artikel 70 e i 2022/439 avser ett exponeringsvägt genomsnitt. I vald lydelse anger CRR 164.4 LGD-golv för enskilda exponeringar.',prior:'crr-164-4'},
 {ids:['crr-150-1-a','crr-150-1-b'],point:'75 a',
  text:'Artikel 8.1 i 2022/439 hänvisar till en äldre indelning av exponeringar. Innehållet i CRR 150.1 a och b har ändrats.',prior:'crr-150-1'}
];
function referenceAdvice(card,f,v){
 if(card.querySelector(':scope>.refNotice'))return;
 const rule=referenceChanges.find(r=>r.ids.includes(f.id));
 if(!rule||!rule.all&&v<'20250101')return;
 const note=document.createElement('aside');note.className='refNotice';
 const title=document.createElement('b');title.textContent='Redaktionell anmärkning';
 const src=document.createElement('a');src.target='_blank';src.rel='noopener noreferrer';
 const act=rule.act||'2024/1623';
 src.href='https://eur-lex.europa.eu/eli/reg/'+act+'/oj/swe';
 src.textContent=act+', artikel 1 led '+rule.point+' ↗';
 note.append(title,' · ',rule.text,' ',src);
 if(rule.history){
   const old=document.createElement('a');old.href=lexURL('02013R0575-20160719');
   old.textContent='Artikel '+rule.history+' den 19 juli 2016 (EUR-Lex) ↗';
   old.target='_blank';old.rel='noopener noreferrer';note.append(' · ',old)
 }
 const row=document.createElement('div');note.append(row);
 function action(text,fn){
   const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;row.append(b)
 }
 const targets=rule.whole?[[styckeId.exec(f.id)[1],'Punkt 2 med tabell 1']]:rule.targets;
 for(const [id,text] of targets||[]){
   if(!pinTarget(id,v,card._quoteDay))continue;
   action(text,()=>openSourceTarget(id,v,card._quoteDay,!!(f.fromRight&&splitOn()),card.classList.contains('en')))
 }
 if(!rule.all&&(!targets||rule.prior)){
   action('Fäst '+label(rule.prior||f.id).toLowerCase()+' · 9 januari 2024',()=>{
     const older=fragment(rule.prior||f.id,card.classList.contains('en')?'en':'sv','20240109','');
     if(older){older.day='';older.fromRight=f.fromRight;pinFr(older);closePops()}
   })
 }
 $('.ph',card).after(note)
}
function editionCaption(card){
 const f=card._fr,doc=asDoc(f.id)||f.sourceDoc;
 if(!DOC[doc]||f.key?.startsWith('diff:'))return;
 const day=card._quoteDay,v=f.contextVersion||CV;
 const edition=editionName(doc,v,day,f.id,f.oj);
 const lang=DOC[doc].lang==='en'?'en':card.dataset.lang||f.lang||'sv';
 const status=sourceDate(doc,day,v,f.id);
 const label=$('.ph .lbl',card);
 let tag=$('.sourceEdition',label);
 if(!tag){
   tag=document.createElement('span');tag.className='sourceEdition';
   if(card.classList.contains('card'))tag.classList.add('pinEdition');
   label.append(tag)
 }
 tag.textContent=[lang.toUpperCase(),edition,status.label].filter(Boolean).join(' · ');
 if(status.issue||status.late)addEditionWarning(tag,[status.issue,status.late].filter(Boolean).join(' '));
 referenceAdvice(card,f,v)
}
function openPinnedTarget(fr,host){
 const en=host.classList.contains('en')&&DOC[asDoc(fr.id)]?.lang!=='en';
 openSourceTarget(fr.id,fr.contextVersion||CV,host._quoteDay??asAt,!!(fr.fromRight&&splitOn()),en)
}
function openSourceTarget(id,v,day,right,en){
 const k=asDoc(id);
 if(locks[+right])return toast('Lås upp läsrutan först.');
 if(!pinTarget(id,v,day))return toast('Bestämmelsen saknas i den sparade lydelsen.');
 const changeDay=day!==asAt&&(k==='gdod'||!!day||k!=='crr');
 if(changeDay&&locks.some(Boolean))return toast('Lås upp läsrutorna för att byta frågedatum.');
 closePops();showPins(false);
 if(changeDay&&!pickDate(day))return;
 if(k==='crr'&&right){SPWanted=v;if(SPK==='crr'&&SPV!==v){rightSearch.reset();spRender('crr',null)}}
 if(k==='crr'&&!right&&CV!==v)setVersion(v,!day);
 if(en)enableParallel(right);
 if(right)spGo(id);else go(id);
 const point={id,offset:11,en};
 if(en)restoreReading(point,right);
 writeReadingAddress(right?null:point,right?point:null);
 if(k==='crr')toast('Öppnade '+label(id)+' · '+fmtD(VLAB[v].frm)+(en?' · EN':''))
}
function pinFr(fr,settings={}){
  if(!fr) return;
  const day=settings.day??fr.day??asAt;
  fr=settings.lang?fr:prefLang(fr);
  const key=(fr.key||fr.id)+(fr.contextVersion?'|'+fr.contextVersion:'')+'|'+day+(fr.fromRight?'|r':'|l');
  const lang=DOC[asDoc(fr.id)]?.lang==='en'?'en':fr.lang||'sv';
  const existing=$$('#pinlist .card').find(x=>x.dataset.key===key&&x.dataset.lang===lang);
  if(existing){
    $('#pinlist').prepend(existing);existing.classList.remove('collapsed');showPins(true);
    if(!settings.restoring)writeReadingAddress();
    return
  }
  const c=document.createElement('div');c.className='card';c.dataset.key=key;
  c._fr=fr;c._quoteDay=day;
  c.dataset.lang=lang;
  const h=makeHead(fr,'pin');
  const col=document.createElement('button');col.type='button';col.textContent='–';col.title='Fäll ihop';col.onclick=()=>c.classList.toggle('collapsed');h.appendChild(col);
  const x=document.createElement('button');x.type='button';x.textContent='✕';x.title='Ta bort';x.onclick=()=>{c.remove();updPins();writeReadingAddress()};h.appendChild(x);
  c.appendChild(h);
  const b=document.createElement('div');b.className='pb2';b.appendChild(fr.node);c.appendChild(b);
  attachLang(c,h,b,fr);editionCaption(c);if($('.editNote',c))noteButton($('.editNote',c));
  const e=$('#pinlist .empty'); if(e) e.remove();
  $('#pinlist').prepend(c); updPins(); showPins(true);
  $('#pins').scrollTop=0;
  if(!settings.restoring&&encodePin(c))writeReadingAddress();
}
function updPins(){
 const count=$$('#pinlist .card').length;
 $('#npins').textContent=count;toolsUI?.cache();
 if(!count)$('#pinlist').innerHTML='<p class="empty">Inga fästa bestämmelser.</p>'
}
function clearPins(){$('#pinlist').replaceChildren();updPins()}
function showPins(v){
 const pins=$('#pins');if(pins.hidden===!v)return;
 const pos=!splitOn()&&DOC[active]&&readingPoint();
 pins.hidden=!v;toolsUI?.cache();
 if(pos)restoreReading(pos)
}
$('#bpins').onclick=()=>{showPins($('#pins').hidden);writeReadingAddress()};
$('#pinclose').onclick=()=>{showPins(false);writeReadingAddress()};
$('#pinclear').onclick=()=>{clearPins();writeReadingAddress()};

/* ---------- innehållsförteckningar ---------- */
function expandBranch(li,on){
  li.classList.toggle('open',on);
  li.querySelector(':scope>.branch')?.setAttribute('aria-expanded',on)
}
function initToc(){
  for(const a of $$('#tocs li.tg>a')){
    const li=a.parentElement;
    if(!li.querySelector(':scope>ul>li'))continue;
    const b=document.createElement('button');
    b.type='button';b.className='branch';
    b.setAttribute('aria-label','Underavsnitt i '+a.textContent.trim());
    li.prepend(b);expandBranch(li,false)
  }
  for(const right of [false,true]){
    const panel=$(right?'#rightSide':'#side');
    const toggle=()=>$(right?'#sptoc':leftVisible()?'#lptoc':'#btoc');
    const close=()=>{toggleToc(right,false);toggle().focus({preventScroll:true})};
    $(right?'#hideRight':'#hideLeft').onclick=close;
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}});
    panel.addEventListener('click',e=>{
      const branch=e.target.closest('.branch');
      if(branch){const li=branch.parentElement;expandBranch(li,!li.classList.contains('open'));return}
      if(!splitDesktop.matches&&e.target.closest('#results .r'))showLeftSide(false);
      const a=e.target.closest('.toc a');
      if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      if(locks[+right])return toast('Lås upp rutan för att byta läsposition');
      const li=a.parentElement,id=a.hash.slice(1);
      const group=li.querySelector(':scope>.branch');
      if(group)expandBranch(li,true);
      if(!group&&!splitDesktop.matches){
        if(right)spSetToc(false);else showLeftSide(false);
        toggle().focus({preventScroll:true})
      }
      if(right)spScroll(id);
      else if(location.hash===a.hash)go(id);
      else location.hash=a.hash
    })
  }
}
// Endast panelens egen rullningslist får flyttas när ett nytt avsnitt markeras.
function revealToc(a){
  if(!a||!a.getClientRects().length)return;
  const panel=a.closest('.toc-panel'),r=a.getBoundingClientRect();
  const top=$('.toc-head',panel).getBoundingClientRect().bottom+4;
  const bottom=panel.getBoundingClientRect().bottom-8;
  if(r.top<top)panel.scrollTop+=r.top-top;
  else if(r.bottom>bottom)panel.scrollTop+=r.bottom-bottom
}
function highlightToc(right,id,entry=id){
  const nav=right?$('#sptocs'):$('#toc-'+active);
  const old=$('a.cur',nav),a=$('a[href="#'+CSS.escape(entry)+'"]',nav);
  if(old){old.classList.remove('cur');old.removeAttribute('aria-current')}
  const crumb=[SHORT[right?SPK:active]];
  if(a){
    a.classList.add('cur');a.setAttribute('aria-current','location');
    const anc=[];
    for(let li=a.parentElement.parentElement.closest('li');li;li=li.parentElement.closest('li')){
      expandBranch(li,true);
      const title=li.querySelector(':scope>a b');if(title)anc.unshift(title.textContent)
    }
    crumb.push(...anc,a.querySelector('b')?.textContent||a.textContent);
    revealToc(a)
  }
  if(!right)$('#crumb').textContent=crumb.join(' › ');
  toolsUI?.trail(right,crumb.join(' › '),id)
}
const tocObservers=[null,null],tocTimers=[null,null];
function observe(right=false){
  const i=+right;
  tocObservers[i]?.disconnect();tocObservers[i]=null;clearTimeout(tocTimers[i]);
  if(right ? !splitOn() : !DOC[active])return;
  const root=scrollRoot(right),doc=right?$('#spbody'):leftDoc(),visible=new Set();
  const io=new IntersectionObserver(entries=>{
    if(io!==tocObservers[i])return;
    for(const e of entries)if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target);
    clearTimeout(tocTimers[i]);
    tocTimers[i]=setTimeout(()=>{
      let first=null,y=Infinity;
      for(const el of visible){
        const top=el.getBoundingClientRect().top;
        if(top<y){first=el;y=top}
      }
      if(first?.matches('.crdToday')){
        const near=crdNeighbour(first);
        highlightToc(right,originalId(near),near.matches('.crdPast')?undefined:'crd2027-'+first.dataset.article)
      }else if(first)highlightToc(right,originalId(first))
    },80)
  // place() lämnar normalt 11 px före målet. Mät innanför målet så
  // att de sista pixlarna i föregående artikel inte styr markeringen.
  },{root:root===window?null:root,rootMargin:'-'+(root===window?barH()+16:16)+'px 0px 0px 0px'});
  tocObservers[i]=io;
  for(const el of $$('.art[id],.rct[id],h2.hd[id],.dochead[id],.crdToday',doc))io.observe(el)
}
function showLeftSide(on){
  document.body.classList.toggle('notoc',!on);
  for(const b of [$('#btoc'),$('#lptoc')])b.setAttribute('aria-expanded',on&&!$('#tocs').hidden)
}
function toggleToc(right,on){
  toggleControls(()=>{
    if(right)spSetToc(on);
    else{
      if(on&&$('#tocs').hidden)$('#backtoc').click();
      showLeftSide(on);
      if(splitDesktop.matches)store.set('toc',on?'1':'0')
    }
  });
  if(on){
    const current=$(right?'#sptocs .cur':'#toc-'+active+' .cur');
    revealToc(current);
    if(document.activeElement.matches('#btoc:focus-visible,#lptoc:focus-visible,#sptoc:focus-visible')){
      (current?.getClientRects().length?current:$(right?'#hideRight':'#hideLeft')).focus({preventScroll:true})
    }
  }
}
function barH(){return $('#bar').offsetHeight}
function setBarH(){
 const style=document.documentElement.style,height=barH()+'px';
 if(style.getPropertyValue('--barh')!==height)style.setProperty('--barh',height)
}
window.addEventListener('resize',setBarH);
function toggleControls(change){
 const a=DOC[active]&&readingPoint(),b=splitOn()&&readingPoint(true);
 change();setBarH();
 if(a)observe();
 restoreReading(a);restoreReading(b,true)
}
$('#btoc').onclick=$('#lptoc').onclick=()=>toggleToc(false,$('#btoc').getAttribute('aria-expanded')!=='true');
$('#sptoc').onclick=()=>toggleToc(true,$('#rightSide').hidden);

/* ---------- article search ---------- */
const ALIASES=[[/^(crr|tillsynsförordningen|575\/2013|575)\b/,'crr'],[/^(529\/2014|529)\b/,'d529'],[/^(2022\/439|439)\b/,'d439'],[/^(crd|kapitaltäckningsdirektivet|2013\/36(?:\/eu)?)\b/,'dcrd'],[/^(gl|eba gl|eba\/gl\/2016\/07|riktlinjerna)\b/,'gdod'],[/^(2021\/930|930)\b/,'d930'],[/^(eba\/gl\/2017\/16|2017\/16)\b/,'gpd'],[/^(eba\/gl\/2019\/03|2019\/03)\b/,'gdt'],[/^(handbok|handboken)\b/,'hval']];
/* EBA/GL/2026/05. Kontroll mot svenska originalet s. 2–7 och den engelska
   rapportens riktlinjer s. 25–30 den 15.12.2026. SV hoppar över punkt 5.
   Varje rad anger ändringspunkt SV/EN, mål i grundtexten och PDF-sidor. */
const changePDF={
  sv:'https://eba.europa.eu/sites/default/files/2026-07/35b162ff-9373-4fdb-87f2-7b775e1c2cfd/Amending%20GL%20on%20Definition%20of%20Default%20%28EBA%20GL%202026%2005%29_SV.pdf',
  en:'https://eba.europa.eu/sites/default/files/2026-05/35b162ff-9373-4fdb-87f2-7b775e1c2cfd/Amending%20Guidelines%20on%20definition%20of%20default.pdf'
};
const glPDF={
  sv:'https://www.eba.europa.eu/sites/default/files/documents/10180/1721448/1a298568-8651-476c-90cb-4d4f0395a35b/Guidelines%20on%20default%20definition%20%28EBA-GL-2016-07%29_SV.pdf',
  en:'https://www.eba.europa.eu/documents/10180/1721448/052c260f-da9a-4c86-8f0a-09a1d8ae56e7/Guidelines%20on%20default%20definition%20%28EBA-GL-2016-07%29_EN.pdf'
};
const glChanges=[
 [1,1,null,2,25,'Riktlinjernas status'],[2,2,null,2,25,'Riktlinjernas status'],
 [3,3,null,2,25,'Rapportering'],[4,4,null,2,25,'Rapportering'],
 [6,5,null,3,26,'Målgrupp'],[7,6,null,4,27,'Tillämpningsdag'],
 [8,7,null,5,28,'Ändringar i EBA/GL/2016/07'],
 [9,8,'23-0-d',5,28],[10,9,'31',5,28],[11,10,'32',5,28,'Utgår'],
 [12,11,'39-0-a',5,28,'Utgår'],[13,12,'h-sct_5.sbs_4',5,28,'Rubriken efter punkt 48'],
 [14,13,'49',5,28,'Utgår'],[15,14,'50',5,28,'Utgår'],[16,15,'52',5,28],
 [17,16,'53',6,29],[18,17,'54',6,29],[19,18,'55',6,29],[20,19,'59-0-h',6,29],
 [21,20,'72',6,29],[22,21,'73-0-f',7,30],[23,22,'83-0-b',7,30,'Utgår'],[24,23,'107',7,30]
].map(([sv,en,key,svPage,enPage,info])=>({sv,en,id:key?'gdod-'+key:null,svPage,enPage,info}));
function amendmentQuery(q){
  const m=/(?:^|\s)(?:eba\s*\/?\s*)?(?:gl\s*\/?\s*)?2026\s*\/\s*05(?=$|[\s,:.])/.exec(q);
  if(!m||/\brts\b/.test(q))return null;
  let rest=q.replace(m[0],' ').replace(/[,:]/g,' ').replace(/\s+/g,' ').trim();
  const lang=/\b(?:en|english|engelska|engelsk|paragraph|para|point)\b/.test(rest)&&!/\b(?:sv|svenska)\b/.test(rest)?'en':'sv';
  rest=rest.replace(/\b(?:en|english|engelska|engelsk|sv|svenska|svensk|punkt|punkten|paragraph|para|point|p|i|in|of)\b\.?/g,'').trim();
  const n=rest===''?0:/^\d+\.?$/.test(rest)?parseInt(rest,10)||-1:-1;
  return {doc:'gdod',kind:'amendment',lang,n}
}
function changeLabel(row){
  const dest=row.id&&!row.id.startsWith('gdod-h-')?'EBA/GL/2016/07 '+label(row.id).toLowerCase():'';
  return [dest,row.info||'Ersätts'].filter(Boolean).join(' · ')
}
function amendmentItems(p){
  const row=glChanges.find(r=>r[p.lang]===p.n);
  if(!row&&p.n!==0)return [];
  const lang=p.lang.toUpperCase(),other=p.lang==='sv'?'en':'sv';
  return [{amendment:true,row,lang:p.lang,id:row?.id||'',exact:true,
    lab:'EBA/GL/2026/05 · '+lang+(row?' punkt '+row[p.lang]+' ↔ '+other.toUpperCase()+' punkt '+row[other]:' · Ändringsdokument'),
    sub:row?changeLabel(row):'Visa ändringspunkterna och öppna originalen på svenska eller engelska.'}]
}
function amendmentHint(p){
  return p.lang==='sv'&&p.n===5?'I det svenska originalet följer punkt 6 efter punkt 4. Engelska punkt 5 motsvarar svenska punkt 6.':
    'Ingen sådan ändringspunkt. Sök på EBA/GL/2026/05 för att se förteckningen. Ange EN för engelsk numrering.'
}
function pdfLinks(host,row){
  for(const lang of ['sv','en']){
    const a=document.createElement('a'),page=row?row[lang+'Page']:lang==='sv'?1:24;
    a.textContent=lang.toUpperCase()+' · PDF s. '+page;
    a.href=changePDF[lang]+'#page='+page;a.target='_blank';a.rel='noopener';
    host.append(a)
  }
}
function clearAmendment(){
  const trail=$('#amendmentTrail');
  if(trail){trail.remove();setBarH()}
}
function openAmendment(item,right=false){
  const row=item.row;
  if(!row?.id||oldGL){
    const page=modal('EBA/GL/2026/05','<p>Ändringarna av EBA/GL/2016/07 tillämpas från 19.10.2026. Svensk punkt 5 saknas i EBA:s original. Numren nedan avser respektive språkversion.</p>');
    const links=document.createElement('div');links.className='row';pdfLinks(links,row);page.append(links);
    if(row){
      const what=document.createElement('p');what.textContent=item.lab+' · '+item.sub;page.prepend(what);
      if(!row.id)return;
      const b=document.createElement('button');b.textContent='Byt frågedatum till 19.10.2026 och visa ändringen';
      b.onclick=()=>{if(!pickDate('2026-10-19'))return toast('Lås upp läsrutorna först.');
        $('#action').close();openAmendment(item,right)};
      page.append(b);return
    }
    for(const entry of glChanges){
      const line=document.createElement('div');line.className='row';
      const b=document.createElement('button');b.textContent='SV '+entry.sv+' ↔ EN '+entry.en+' · '+changeLabel(entry);
      b.onclick=()=>{$('#action').close();openAmendment(amendmentItems({lang:item.lang,n:entry[item.lang]})[0],right)};
      line.append(b);page.append(line)
    }
    return
  }
  if(locks[+right])return toast('Lås upp rutan först.');
  clearAmendment();
  if(right)spGo(row.id);else leftGo(row.id);
  if(!(right?spLookup(row.id):leftLookup(row.id)))return;
  toggleControls(()=>{
    const trail=document.createElement('div');trail.id='amendmentTrail';trail.className='row';trail.setAttribute('role','status');
    trail.append(item.lab+' → '+item.sub+' · fr.o.m. 19.10.2026 ');pdfLinks(trail,row);
    const close=document.createElement('button');close.type='button';close.textContent='Stäng';
    close.onclick=()=>toggleControls(clearAmendment);trail.append(close);$('#bar').append(trail)
  });
  const view=onlyView();view[right?'b':'a']=row.id;
  replaceViewURL(view);
  if(item.lang==='en'&&!row.id.startsWith('gdod-h-')){
    ensureEN().then(()=>{
      if(!$('#amendmentTrail'))return;
      const f=fragment(row.id,'en',right?SPV:CV);
      if(f){f.fromRight=right;pinFr(f)}
    })
  }
}


function parseQuery(raw){
  let q=raw.toLowerCase().replace(/ /g,' ').replace(/\(\s*(?:eu|eg|eeg)\s*\)/g,' ').replace(/\bi\s*\)/g,'\uE001').replace(/[()]/g,' ').replace(/\s+/g,' ').trim();
  const am=amendmentQuery(q);if(am)return am;
  let doc=null;
  const take=re=>{const m=re.exec(q);if(m){
    // Ta bort prepositionen bara framför en identifierad källa. Ett fristående
    // slutled i (eller i med högerparentes) hör till bestämmelsens numrering.
    const before=q.slice(0,m.index).replace(/(?:^|\s)(?:i|ur|enligt)\s*$/,'');
    q=(before+' '+q.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim();return true
  }return false};
  const FULL=[[/(^|\s)(?:2018\/171|171(?=\s+\d))(?=\s|$)/,'d171'],[/(^|\s)(?:förordning\s+)?(?:\(eu\)\s*)?(?:nr\s*)?(575\/2013|crr|tillsynsförordningen)(?=\s|$)/,'crr'],[/(^|\s)(?:förordning\s+)?(?:\(eu\)\s*)?(?:nr\s*)?(529\/2014)(?=\s|$)/,'d529'],[/(^|\s)(?:förordning\s+)?(?:\(eu\)\s*)?(2022\/439)(?=\s|$)/,'d439'],[/(^|\s)(?:direktiv\s+)?(2013\/36(?:\/eu)?|crd|kapitaltäckningsdirektivet)(?=\s|$)/,'dcrd'],[/(^|\s)(?:förordning\s+)?(?:\(eu\)\s*)?(2021\/930)(?=\s|$)/,'d930'],[/(^|\s)(eba\s*\/?\s*gl\/2017\/16|gl\/2017\/16|2017\/16|gl\s+pd(?:\/lgd)?|gl\s+lgd)(?=\s|$)/,'gpd'],[/(^|\s)(eba\s*\/?\s*gl\/2019\/03|gl\/2019\/03|2019\/03|gl\s+nedgång(?:s-lgd)?|gl\s+downturn)(?=\s|$)/,'gdt'],[/(^|\s)(handboken|handbok|valideringshandboken|eba\/rep\/2023\/29)(?=\s|$)/,'hval'],[/(^|\s)(eba\s*\/?\s*gl(?:\/2016\/07)?|gl|fallissemangsriktlinjerna)(?=\s|$)/,'gdod']];
  FULL.unshift([/(^|\s)2021\/598(?=\s|$)/,'d598'],[/(^|\s)183\/2014(?=\s|$)/,'d183'],
    [/(^|\s)2016\/100(?=\s|$)/,'i100'],[/(^|\s)(?:eba\s*\/?\s*gl\/2020\/05|2020\/05|gl crm)(?=\s|$)/,'gcrm'],
    [/(^|\s)ecb(?: guide to internal models)?(?=\s|$)/,'ecb']);
  for(const [re,k] of FULL){ if(!doc && re.test(q)){take(re);doc=k} }
  q=q.replace(/\uE001/g,'i');
  if(!doc){const m=/^(575|529|439|930)\s+(?=\S)/.exec(q); if(m && !/^(575|529|439|930)\s+(punkt|led|stycket|[a-z]\b)/.test(q)){doc={575:'crr',529:'d529',439:'d439',930:'d930'}[m[1]];q=q.slice(m[0].length)}}
  if(!doc||doc==='hval'){
    const bm=/^(focus|context|interaction|fokus|kontext|interaktion|fb|cb|ib)\s*(?:box|ruta|rutan)?\s*(\d{1,2})(?:[.,\s]+(?:(?:punkt|point|led)\s+)?(\d+|[a-z]))?$/.exec(q);
    if(bm)return {doc:'hval',kind:'art',art:{f:'fb',c:'cb',k:'cb',i:'ib'}[bm[1][0]]+bm[2],subs:bm[3]?[bm[3]]:[]};
  }
  q=q.replace(/(^|\s)(rts|delegerad|delegerade|förordning|förordningen|kommissionens)(?=\s|$)/g,' ').replace(/\s+/g,' ').trim();
  if(PUNKT.has(doc)) q=q.replace(/^(punkterna|punkten|punkt|paragraph|p\.)\s*/,'');
  else q=q.replace(/^(punkterna|punkten|punkt|paragraph|p\.)\s+(?=\d)/,'');
  q=q.replace(/^(?:artiklarna|artikeln|artikel|art\.?|a\.)\s*/,'').replace(/^\s*i\s+/,'').trim();
  let m;
  if(doc==='ecb'||(!doc&&active==='ecb')){
    const page=/^(?:(?:pdf-?)?(?:sida|s\.|page)\s*)?(\d{1,3})$/.exec(q);
    if(page)return {doc:'ecb',kind:'art',art:'p'+page[1],subs:[]};
  }
  if(doc==='d598'||(!doc&&active==='d598')){
    const annex=/^bilaga\s+(i{1,3}|iv|[1-4])$/.exec(q);
    if(annex)return {doc:'d598',kind:'art',art:'bil'+(Number(annex[1])||['','i','ii','iii','iv'].indexOf(annex[1])),subs:[]};
  }
  const ax=annexSearch(q,doc);if(ax)return ax;
  if((m=/^(?:bilaga|bil\.?)\s*([ivx]+)\b(?:\s*(?:punkt|p\.?)?\s*(\d+[a-z]?))?(.*)$/.exec(q))) return {doc,kind:'anx',num:m[1].toUpperCase(),subs:m[2]?[m[2],...m[3].trim().split(/[\s.,]+/).filter(Boolean)]:[]};
  if((m=/^(?:skäl|skal|recital)\s*(\d+)$/.exec(q))) return {doc,kind:'rct',num:m[1]};
  if((m=/^(\d{1,3}[a-z]{0,2})(?=$|[\s.,])(.*)$/.exec(q))){
    let rest=m[2].replace(/\b(punkt|punkten|led|leden)\b/g,' ');
    const stycke=/(?:^|[\s.,])([a-zåäö]+|\d+(?::[ae])?)\s+stycket\b|\bstycke\s+(\d+)\b/.exec(rest);
    if(stycke){
      const ord=stycke[1]||stycke[2],n=parseInt(ord)||ordinals.indexOf(ord)+1;
      rest=rest.replace(stycke[0],' st'+n+' ')
    }
    const subs=rest.split(/[\s.,]+/).filter(Boolean).map(s=>s.replace(/\)$/,''));
    return {doc,kind:'art',art:m[1],subs};
  }
  // Felaktiga beteckningar får inte omtolkas till rubriksökningar.
  if(/^(?:\d|(?:skäl|skal|recital|bilaga|bil\.|focus box|context box|interaction box)\s)/.test(q))return {doc,kind:'invalid'};
  return {doc,kind:'text',text:q};
}
function resolveIn(doc,p,lookup=id=>document.getElementById(id)){
  if(p.kind==='invalid')return null;
  let base;
  if(p.kind==='anx') base=doc+'-b'+p.num;
  else if(p.kind==='rct') base=doc+'-s'+p.num;
  else {
    let art=p.art, subs=p.subs.slice();
    if(!lookup(doc+'-'+art)){
      // "178a" may mean art 178 point a when 178a does not exist
      const mm=/^(\d+)([a-z])$/.exec(art);
      if(mm && lookup(doc+'-'+mm[1])){art=mm[1];subs=[mm[2],...subs]}
      else return null;
    }
    base=doc+'-'+art; p={...p,subs};
  }
  if(!lookup(base)) return null;
  const subs=p.subs||[];
  if(!subs.length) return {id:base,exact:true};
  if(/^st\d+$/.test(subs[0])){
    const id=base+'-'+subs[0],anchor=lookup(id);
    if(!anchor)return {id:base,exact:false};
    if(subs.length===1)return {id,exact:true};
    const part=lookup(base+'-0-'+subs.slice(1).join('-'));
    if(part&&styckeParts(anchor).some(n=>n.contains(part)))return {id:originalId(part),exact:true};
    return {id,exact:false}
  }
  // Behåll ett efterföljande led när det verkligen ligger i det sökta stycket.
  if(/^st\d+$/.test(subs[1])&&subs.length>2){
    const point=base+'-'+subs[0],anchor=lookup(point+'-'+subs[1]);
    if(anchor){
      const suffix='-'+subs.slice(2).join('-'),full=point+'-'+subs[1]+suffix;
      const id=lookup(full)?full:point+suffix,part=lookup(id);
      if(part&&styckeParts(anchor).some(n=>n.contains(part)))return {id,exact:true};
      return {id:point+'-'+subs[1],exact:false}
    }
  }
  const para=/^\d+[a-z]?$/.test(subs[0])?subs[0]:null; const rest=para?subs.slice(1):subs;
  const cands=[];
  // Nollan i ett id markerar att stycket saknar nummer. Även numrerade
  // listor kan ligga direkt i ett sådant stycke.
  for(let k=rest.length;k>=(para?0:1);k--){
    const parts=rest.slice(0,k);
    if(para)cands.push([base,para,...parts].join('-'));
    cands.push([base,'0',...(para?[para]:[]),...parts].join('-'));
    for(const id of cands)if(lookup(id))return {id,exact:k===rest.length};
    cands.length=0
  }
  return {id:base,exact:false};
}
let ARTS=null;
function artList(){ if(ARTS) return ARTS; ARTS=$$('.doc:not(.extdoc) .art').filter(el=>!el.closest('.enside')&&inVer(el)).map(a=>({id:a.id,doc:a.dataset.doc,n:a.dataset.n,t:((a.querySelector('.ast')||{}).textContent||''),tl:((a.querySelector('.ast')||{}).textContent||'').toLowerCase()})); return ARTS}
function suggestions(raw){
  const ecb=ecbMap?.search(raw);
  if(ecb)return ecb;
  const list=listSearch.get(listNorm(raw).replace(/^(crr|crd|529\/2014) artikel /,'$1 '));
  if(list){
    const items=[];
    for(const id of list){
      const node=document.getElementById(id);if(!node||!inVer(node))continue;
      if(id.startsWith('dcrd-')&&asAt>='2027-01-11'&&CRD27.sv[id.split('-')[1]]?.reuse){
        items.push({id:'crd2027-'+id.slice(5),exact:true,lab:label(id)+' · 11.1.2027',sub:'CRD · jämförelse'})
      }
      items.push({id,exact:true,lab:label(id),sub:titleOf(node)})
    }
    return {p:{kind:'list'},items}
  }
  const p=parseQuery(raw); const out=[];if(p.kind==='amendment')return {p,items:amendmentItems(p)};
  if(p.kind==='annex529')return {p,items:annexItems(p.ids)};
  if(p.kind==='text'&&p.text){
    const words=p.text.split(' ').filter(w=>w.length>1); if(!words.length) return {items:[],p};
    artList().forEach(a=>{ if((!p.doc||a.doc===p.doc||(p.doc==='crr'&&a.doc==='c27')) && words.every(w=>a.tl.includes(w))) out.push({id:a.id,exact:true,sub:a.t,lab:SHORT[a.doc]+' · '+(DOC[a.doc]?.unitLabels?label(a.id):a.n.startsWith('Bilaga')?a.n:/^(fb|cb|ib)\d/.test(a.n)?label(a.id):(PUNKT.has(a.doc)?'Punkt ':'Art. ')+a.n)})});
    out.sort((x,y)=>ORDER.indexOf(splitId(x.id).doc)-ORDER.indexOf(splitId(y.id).doc));
    return {items:out.slice(0,14),p,titleSearch:true};
  }
  const docs=p.kind==='text'?[]:p.doc?[p.doc]:[active==='c27'?'crr':active,...ORDER.filter(k=>k!==active&&k!=='c27')];
  const seen=new Set();
  if((p.kind==='art'||p.kind==='anx')&&(p.doc==='dcrd'||!p.doc&&active==='dcrd')){
    const alt=crdAlternative(p);
    if(alt?.only)return {items:alt.items,p};
    if(alt)out.push(...alt.items)
  }
  const bare=raw.trim().toLowerCase();
  const DOCQ={'2018/171':'d171','crr':'crr','575':'crr','575/2013':'crr','529':'d529','529/2014':'d529','439':'d439','2022/439':'d439','crd':'dcrd','2013/36/eu':'dcrd','2013/36':'dcrd','gl':'gdod','eba gl':'gdod','eba/gl/2016/07':'gdod','930':'d930','2021/930':'d930','eba/gl/2017/16':'gpd','2017/16':'gpd','gl pd':'gpd','eba/gl/2019/03':'gdt','2019/03':'gdt','handbok':'hval','handboken':'hval'};
  const whole=DOCQ[bare]||(p.kind==='text'&&!p.text?p.doc:null);if(whole){seen.add(whole+'-top');out.push({id:whole+'-top',exact:true,lab:DOC[whole].tab+' · hela rättsakten',sub:DOC[whole].full})}
  docs.forEach(k=>{const r=resolveIn(k,p); if(r && !seen.has(r.id)){seen.add(r.id); const el=document.getElementById(r.id); out.push({id:r.id,exact:r.exact,lab:SHORT[splitId(r.id).doc]+' · '+label(r.id)+(el&&!inVer(el)?' (ingår inte i vald lydelse)':''),sub:titleOf(el)||(el&&el.classList.contains('rct')?el.textContent.trim().slice(0,90):'')})}});
  return {items:out,p};
}
let sel=0, cur=[];
function renderSugg(){
  const q=$('#q').value.trim(); const box=$('#sugg');
  if(mode!=='art'||!q){hideSugg();return}
  const r=suggestions(q); cur=r.items; sel=0;
  if(!cur.length&&r.p.kind==='amendment'){box.textContent=amendmentHint(r.p);box.hidden=false;return}
  if(!cur.length){box.innerHTML='<div class="hint">Ingen träff. Prova t.ex. <b>178</b>, <b>CRR 178.1 b</b>, <b>529 art 3</b>, <b>bilaga II</b>, <b>skäl 5</b> eller ett ord ur en artikelrubrik. Skriv i <b>Fritext</b> för att söka i hela texten.</div>';box.hidden=false;return}
  box.innerHTML=cur.map((s,i)=>'<div class="s'+(i===0?' on':'')+'" data-i="'+i+'"><b></b>'+(s.exact?'':' <span style="color:var(--warn);font-size:12px">(närmaste befintliga nivå)</span>')+'<small></small></div>').join('')+(r.titleSearch?'<div class="hint">Träffar i artikelrubriker. Skriv i Fritext för att söka i hela texten.</div>':'');
  $$('.s',box).forEach((d,i)=>{
    d.querySelector('b').textContent=cur[i].lab;d.querySelector('small').textContent=cur[i].sub||'';
    if(!cur[i].amendment)resultEdition(d,cur[i].id,CV);
    d.onmousedown=ev=>{ev.preventDefault();pick(i)}
  });
  box.hidden=false;
}
function hideSugg(){$('#sugg').hidden=true}
function pick(i){const s=cur[i]; if(!s) return; hideSugg(); $('#q').blur(); if(s.amendment)return openAmendment(s); if(!s.exact)toast('Exakt träff saknas. Visar '+label(s.id)+'.'); if(decodeURIComponent(location.hash.slice(1))===s.id) go(s.id); else location.hash=s.id}
const mode='art';
let ftT=null, ftLast='';
function ftRun(force){const v=$('#qf').value.trim();if(!v){$('#bresults').hidden=true;ftLast='';ftRunId++;$('#results').replaceChildren();if(!$('#results').hidden)$('#backtoc').click();return}
  if(!force&&(v===ftLast||v.replace(/"/g,'').length<3))return;ftLast=v;fulltext(v)}
$('#qf').addEventListener('input',()=>{clearTimeout(ftT);ftT=setTimeout(()=>ftRun(false),450)});
$('#qf').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(ftT);ftRun(true)}});
$('#q').addEventListener('input',()=>{if(mode==='art')renderSugg()});
$('#q').addEventListener('focus',()=>{if(mode==='art'&&$('#q').value.trim())renderSugg()});
$('#q').addEventListener('blur',()=>setTimeout(hideSugg,150));
$('#q').addEventListener('keydown',e=>{
  if(mode==='art'){
    const items=$$('#sugg .s');
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!items.length)return;sel=(sel+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items.forEach((d,i)=>d.classList.toggle('on',i===sel));items[sel].scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'){e.preventDefault();if($('#sugg').hidden)renderSugg();if(cur.length)pick(sel)}
  } else if(e.key==='Enter'){e.preventDefault();fulltext($('#q').value)}
});

/* ---------- full text search ---------- */
let UNITS=null;
const textOf=el=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement?.closest('.cp,.mod,.at,.enside,.chips,.amd,.amold,.ecb-page')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});const out=[];let n,prev=null;while((n=w.nextNode())){const blk=n.parentElement.closest('p,td,.pl,.pn,div');out.push(prev&&blk!==prev?' ':'');out.push(n.nodeValue);prev=blk}return out.join('')};
// Samma avgränsning i det allmänna indexet, vardera rutan och Sök i båda.
// Ett infällt jämförelsestycke hör inte till den monterade lydelsen.
const searchTemplate=document.createElement('template');
function englishSearchText(id,v,day=asAt,heading=false){
  const html=enUnitHtml(id,v,day);if(!html)return '';
  searchTemplate.innerHTML=html;
  const root=searchTemplate.content;
  const title=heading?root.querySelector('.ast')?.textContent:'';
  return ((title||'')+' '+textOf(root)).replace(/\s+/g,' ').trim()
}
function units(){ if(UNITS)return UNITS;
  UNITS=$$('.doc:not(.extdoc) .art,.doc:not(.extdoc) .rct').filter(el=>!el.closest('.enside')&&inVer(el)).map(el=>({el,id:el.id,doc:el.closest('.doc').dataset.doc,raw:textOf(el).replace(/[\s ]+/g,' ')})).map(u=>(u.low=u.raw.toLowerCase(),u));
  return UNITS}
// Samma mellanrum i frågan och sökindexet. Bevara både originaltexten och markeringarnas positioner.
document.addEventListener('paste',e=>{
 const field=e.target;
 if(!field.matches?.('#qf,#lpqf,#spqf,#allQuery')||e.defaultPrevented)return;
 const text=e.clipboardData?.getData('text/plain');
 // Ett enradigt inmatningsfält skulle annars slå ihop orden vid en radbrytning.
 if(!text||!/[\r\n]/.test(text))return;
 e.preventDefault();
 const room=field.maxLength<0?text.length:Math.max(0,field.maxLength-field.value.length+field.selectionEnd-field.selectionStart);
 field.setRangeText(text.replace(/\s+/g,' ').slice(0,room),field.selectionStart,field.selectionEnd,'end');
 field.dispatchEvent(new Event('input',{bubbles:true}))
});
function querySpec(q){
 q=q.replace(/\s+/g,' ').trim();
 const groups=[[]],exclude=[];let near=0;
 for(const token of q.match(/-?"[^"]+"|\S+/g)||[]){
  if(/^(OR|ELLER|\|)$/i.test(token)){groups.push([]);continue}
  const dist=/^(?:NEAR|NÄRA)\/(\d+)$/i.exec(token);if(dist){near=Math.min(500,Number(dist[1]));continue}
  const t=token.replace(/^-|"/g,'').toLowerCase().trim();if(!t)continue;
  if(token.startsWith('-'))exclude.push(t);else groups.at(-1).push(t)
 }
 const parts=groups.filter(g=>g.length);
 return {parts,exclude,near,terms:[...new Set(parts.flat())]}
}
function matchText(low,spec){
 if(spec.exclude.some(t=>low.includes(t)))return false;
 return spec.parts.some(g=>{
   if(!g.every(t=>low.includes(t)))return false;
   if(!spec.near||g.length<2)return true;
   const words=low.split(/\s+/);return words.some((_,i)=>{const span=words.slice(i,i+spec.near+1).join(' ');return g.every(t=>span.includes(t))})
 })
}
function terms(q){return querySpec(q).terms}
let ftRunId=0,searchDoc='',searchFilter={range:'',type:'',where:'both',docs:[]},markCursor=0;
function stepOccurrence(delta){
 const a=marked.filter(e=>e.isConnected&&!e._continuation);if(!a.length)return toast('Välj först en träff i listan');
 marked.forEach(e=>e.classList.remove('currentHit'));markCursor=(markCursor+delta+a.length)%a.length;
 for(const part of a[markCursor]._parts)part.classList.add('currentHit');place(a[markCursor],false,Math.max(30,(innerHeight-anchorTop(false))*.35));
 toast((markCursor+1)+' av '+a.length+' i bestämmelsen')
}
function resultPanel(){
 $('#tocs').hidden=true;showLeftSide(true);$('#sview').hidden=true;$('#results').hidden=false;$('#backtoc').hidden=false;$('#sidetitle').textContent='Sökresultat'
}
async function fulltext(q,keep=false){
 const run=++ftRunId, box=$('#results'), spec=querySpec(q),ts=spec.terms;
 if(!keep)searchDoc=DOC[active]?active:'crr';if(!DOC[active])showDoc(searchDoc);
 resultPanel();$('#bresults').hidden=false;
 const f=searchFilter,lang=store.get('ften','0')==='1',one=store.get('scope','all')==='doc';
 const filter='<details id="moreSearch"><summary>Sökfilter och söktips</summary><p>Alternativ med OR, uteslut med -ord, exakt fras med citattecken. Sök nära med <b>modell NÄRA/10 validering</b>.</p><div class="row"><select id="ftType" aria-label="Rättskälletyp"><option value="">Alla typer</option><option value="bind">Förordningar</option><option value="dir">Direktiv</option><option value="soft">EBA och ECB</option></select><select id="ftWhere" aria-label="Sök i"><option value="both">Rubrik och text</option><option value="body">Brödtext</option><option value="head">Rubrik</option></select></div><label>Artikelintervall <input id="ftRange" size="11" placeholder="142–191"></label><p>Välj källor eller lämna alla tomma.</p>'+META.map(m=>'<label class="sourcePick"><input type="checkbox" value="'+m.key+'" '+(f.docs.includes(m.key)?'checked':'')+'>'+esc(m.tab)+'</label>').join('')+'<button id="applySearch">Tillämpa</button> <button id="resetSearch">Nollställ</button></details>';
 const wasOpen=$('#moreSearch')?.open;
 box.innerHTML='<div class="rinfo">'+filter+'<label><input id="scopechk" type="checkbox" '+(one?'checked':'')+'> Bara '+esc(SHORT[searchDoc])+'</label> · <label><input id="enchk" type="checkbox" '+(lang?'checked':'')+'> Även EN</label><p id="ftTotal" role="status">Söker …</p><div class="row"><button id="prevHit">Föregående</button><button id="nextHit">Nästa förekomst</button></div></div><div id="matches"></div>';
 $('#moreSearch').open=!!wasOpen;$('#ftRange').value=f.range;$('#ftType').value=f.type;$('#ftWhere').value=f.where;
 $('#prevHit').onclick=()=>stepOccurrence(-1);$('#nextHit').onclick=()=>stepOccurrence(1);
 $('#applySearch').onclick=()=>{f.type=$('#ftType').value;f.where=$('#ftWhere').value;f.range=$('#ftRange').value.trim();f.docs=$$('.sourcePick input:checked').map(e=>e.value);if(f.docs.length)store.set('scope','all');$('#moreSearch').open=false;fulltext(q,true)};
 $('#resetSearch').onclick=()=>{store.set('scope','all');searchFilter={range:'',type:'',where:'both',docs:[]};fulltext(q,true)};
 $('#scopechk').onchange=e=>{store.set('scope',e.target.checked?'doc':'all');fulltext(q,true)};
 $('#enchk').onchange=e=>{store.set('ften',e.target.checked?'1':'0');fulltext(q,true)};
 const m=/^(\d+)\s*(?:[–-]\s*(\d+))?$/.exec(f.range);
 if(!ts.length||f.range&&!m){$('#ftTotal').textContent=!ts.length?'Ange minst ett sökord.':'Ange ett intervall, exempelvis 142–191.';return}
 const res=[];
 function collect(list,en){
  for(const u of list){
   if(!u.doc||!u.id||!DOC[u.doc]||(one?u.doc!==searchDoc:f.docs.length&&!f.docs.includes(u.doc)))continue;
   if(f.type&&f.type!==(EBAD.has(u.doc)||u.doc==='ecb'?'soft':u.doc==='dcrd'?'dir':'bind'))continue;
   const nr=parseInt(u.id.split('-')[1].replace(/^p(?=\d)/,''));if(m&&!(nr>=+m[1]&&nr<=+(m[2]||m[1])))continue;
   const heading=en?(enUnitHtml(u.id)?.match(/class="ast">([^<]+)/)?.[1]||''):titleOf(u.el)||'';
   const raw=f.where==='head'?heading.replace(/\s+/g,' '):f.where==='both'?(heading+' '+u.raw).replace(/\s+/g,' '):u.raw;
   const low=raw.toLowerCase();if(!matchText(low,spec))continue;
   const at=Math.min(...ts.map(t=>low.indexOf(t)).filter(i=>i>=0));
   res.push({u,en,raw,at})
  }
 }
 collect(units(),false);
 if(lang){await ensureEN();if(run!==ftRunId)return;collect(enIndex(),true)}
 res.sort((a,b)=>ORDER.indexOf(a.u.doc)-ORDER.indexOf(b.u.doc));
 if(run!==ftRunId)return;
 $('#ftTotal').textContent=res.length+' träffar på bestämmelsenivå'+(f.type||f.docs.length||f.range||f.where!=='both'?' · filtrerat':'');
 let shown=0;const host=$('#matches');
 crdTodayHits(spec,one?[searchDoc]:f.docs,f,lang);
 const more=()=>{host.querySelector('.moreHits')?.remove();
   for(const {u,en,raw,at} of res.slice(shown,shown+80)){
     const row=document.createElement('button');row.className='r';row.dataset.id=u.id;
     const sample=raw.slice(Math.max(0,at-52),at+136);
     row.innerHTML='<div class="rl">'+esc(SHORT[u.doc]+' · '+label(u.id)+(en?' (EN)':''))+'</div><div class="rs">'+esc(sample).replace(new RegExp(ts.map(t=>escRe(esc(t))).join('|'),'gi'),m=>'<mark>'+m+'</mark>')+'</div>';
     resultEdition(row,u.id,CV);
     row.onclick=()=>{$$('.r.selected',box).forEach(b=>b.classList.remove('selected'));row.classList.add('selected');markCursor=0;
       if(location.hash!=='#'+u.id)history.pushState(null,'','#'+u.id);
       clearMarks();go(u.id,en?{}:{mark:ts});
       if(en){if(!splitDesktop.matches)showLeftSide(false);openEnglishHit(u.id,false,ts,marked)}
       else if(legalID(u.id))writeReadingAddress()
     };host.append(row)
   }
   shown+=80;if(shown<res.length){const b=document.createElement('button');b.className='moreHits';b.textContent='Visa fler ('+(res.length-shown)+' kvar)';b.onclick=more;host.append(b)}
 };more()
}


$('#backtoc').onclick=()=>{$('#sview').hidden=true;$('#sview').dataset.view='';$('#tocs').hidden=false;$('#results').hidden=true;$('#backtoc').hidden=true;$('#sidetitle').textContent='Innehåll';showLeftSide(!document.body.classList.contains('notoc'));clearMarks();revealToc($('#toc-'+active+' .cur'))};
let marked=[];
function clearMarks(){marked.forEach(m=>{const p=m.parentNode;if(p){m.replaceWith(document.createTextNode(m.textContent));p.normalize()}});marked=[]}
/* Markera även en engelsk fras som går över länkar eller betoning.
   Använd samma styckegränser som sökindexet och behåll själva länkarna. */
function markMatches(root,ts,bag,english=false){
 const words=ts.filter(Boolean).sort((a,b)=>b.length-a.length);
 if(!words.length)return;
 const re=new RegExp(words.map(t=>escRe(t).replace(/\s+/g,'\\s+')).join('|'),'gi');
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),runs=[];
 let text='',prev=null,n;
 while(n=walk.nextNode()){
   const el=n.parentElement;
   if(!english&&el.closest('.enside'))continue;
   if(el.closest('.cp,.mod,.chips,.amd,.amold,button,.ecb-page')||el.closest('.at')&&!el.closest('.ast'))continue;
   const block=el.closest('p,td,.pl,.pn,div,.ast');
   if(prev&&prev!==block)text+=' ';
   runs.push({node:n,start:text.length});text+=n.data;prev=block
 }
 const matches=[...text.matchAll(re)];let i=0,first;
 for(const {node,start} of runs){
   const end=start+node.length;
   while(matches[i]&&matches[i].index+matches[i][0].length<=start)i++;
   if(!matches[i]||matches[i].index>=end)continue;
   const f=document.createDocumentFragment();let pos=0;
   for(let j=i;matches[j]?.index<end;j++){
     const hit=matches[j],a=Math.max(0,hit.index-start),b=Math.min(node.length,hit.index+hit[0].length-start);
     const mark=document.createElement('mark');mark.className='ft';mark.textContent=node.data.slice(a,b);
     mark._parts=hit.parts??=[];mark._continuation=!!hit.parts.length;hit.parts.push(mark);
     f.append(node.data.slice(pos,a),mark);pos=b;bag.push(mark);
     if(!first)first=mark
   }
   f.append(node.data.slice(pos));node.replaceWith(f)
 }
 return first
}
function enableParallel(right){
 if(parOn())return;
 const other=splitOn()&&readingPoint(!right);
 setPar(true,false);restoreReading(other,!right)
}
function openEnglishHit(id,right,ts,bag){
 const unit=right?spLookup(id):leftLookup(id);
 if(!unit||locks[+right])return;
 showPins(false);
 enableParallel(right);
 const en=parallelElement(unit,right);
 if(!en)return toast('Den engelska texten saknas i den valda lydelsen.');
 const mark=markMatches(en,ts,bag,true);
 if(mark){
   for(const part of mark._parts)part.classList.add('currentHit');
   for(let d=mark.closest('details');d;d=d.parentElement.closest('details'))d.open=true
 }
 place(mark||en,right,20);
 writeReadingAddress();
 if(!mark)toast('Engelsk text visas. Träffen kunde inte markeras.')
}

function markTerms(root,ts,bag=null){
  if(!bag)clearMarks();if(!root)return;
  const first=markMatches(root,ts,bag||marked);
  if(first&&!bag)place(first,false,Math.max(32,(innerHeight-anchorTop(false))*.33));
  return first
}

/* ---------- misc ---------- */
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function escRe(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
let toastT=null;
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,2200)}
function copy(t){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Kopierat: '+t)).catch(()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Kopierat: '+t)}catch(e){toast(t)}ta.remove()})}
function addButtonsTo(art,isRight=false){const h=art.querySelector(':scope>.at'); if(!h||h.querySelector('.cp')) return;
  if((isRight||!art.closest('.extdoc'))&&(DOC[art.dataset.doc]||{}).lang!=='en'){const e=document.createElement('button');e.type='button';e.className='cpen';e.textContent='EN';e.title='Engelsk lydelse (håll muspekaren över knappen, eller tryck E över valfri del av texten)';e.dataset.id=art.id;h.querySelector('.an').after(e)}
  const b=document.createElement('button');b.type='button';b.className='cp';b.textContent='Kopiera …';b.dataset.id=art.id;h.appendChild(b);
  const star=document.createElement('button');star.type='button';star.className='starButton';star.title='Bokmärk artikeln';star.setAttribute('aria-label',star.title);star.dataset.id=art.id;h.querySelector('.an').after(star)}
function addCopyButtons(){$$('.doc .art').forEach(addButtonsTo)}

/* settings */
// Bara utseendet skiljs åt. Bokmärken, anteckningar och lydelser använder alltid store.
const portalView=()=>document.documentElement.hasAttribute('data-bankratt');
const portalKeys={theme:'fmr:v1:theme',font2:'fmr:v1:crr:font',size:'fmr:v1:crr:size'};
const portalDefaults={theme:'light',font2:'serif',size:''};
const irkDefaults={theme:'ringen',font2:'easy',size:''};
const temporaryStyle={};
function readStyle(key){
  if(!portalView())return store.get(key,irkDefaults[key]);
  if(key in temporaryStyle)return temporaryStyle[key];
  try{return localStorage.getItem(portalKeys[key])??portalDefaults[key]}
  catch{return portalDefaults[key]}
}
function writeStyle(key,value){
  if(!portalView())return store.set(key,value);
  try{localStorage.setItem(portalKeys[key],value);delete temporaryStyle[key]}
  catch{temporaryStyle[key]=value}
}
let selectedTheme;
function effectiveTheme(){
  if(portalView())return readStyle('theme')==='dark'?'dark':'light';
  const requested=new URLSearchParams(location.search).get('tema');
  return selectedTheme ?? (['ringen','jul'].includes(requested)?requested:readStyle('theme'));
}
function applySettings(){
  document.body.classList.toggle('showmod',store.get('mod','0')==='1');
  document.body.classList.toggle('nodefs',store.get('defs','on')==='off');
  if(document.body.classList.contains('nodefs')){
    stripDefMarks($('#content'));stripDefMarks($('#spbody'))
  }
  applyAppearance();
  if(active==='home') window.irkJul?.render(store);
}
function applyAppearance(){
  const fnt=readStyle('font2'),size=readStyle('size');
  document.body.classList.toggle('f-serif',fnt==='serif');
  document.body.classList.toggle('easy',fnt==='easy');
  ['s','l','xl'].forEach(z=>document.body.classList.toggle('fs-'+z,size===z));
  const th=effectiveTheme(); if(th) document.documentElement.setAttribute('data-theme',th); else document.documentElement.removeAttribute('data-theme');
  if(portalView()){
    const label=th==='dark'?'Använd ljust läge':'Använd mörkt läge';
    $('#bankTheme').title=label;
    $('#bankTheme').setAttribute('aria-label',label);
  }
}
const irkThemes=[...$('#opttheme').options],irkFonts=[...$('#optfont').options];
$('#bset').onclick=()=>{
  if(portalView()){
    $('#opttheme').replaceChildren(new Option('Ljust','light'),new Option('Mörkt','dark'));
    $('#optfont').replaceChildren(new Option('Lagtext (Georgia, standard)','serif'),
      new Option('Sans serif (Manrope)','sans'),new Option('Lättläst (Verdana)','easy'));
  }else{
    $('#opttheme').replaceChildren(...irkThemes);
    $('#optfont').replaceChildren(...irkFonts);
  }
  $('#optdefs').value=store.get('defs','on');$('#optlang').value=store.get('lang','sv');
  $('#optfont').value=readStyle('font2');$('#optsize').value=readStyle('size');
  $('#optmod').checked=store.get('mod','0')==='1';$('#optclick').value=store.get('click','pin');
  $('#opthover').value=store.get('hover','on');$('#opttheme').value=effectiveTheme();
  $('#dset').showModal()
};
$('#optdefs').onchange=e=>{store.set('defs',e.target.value);applySettings();if(e.target.value==='on'){observeDefs();spObservers()}};
$('#optlang').onchange=e=>{store.set('lang',e.target.value);if(e.target.value==='en')ensureEN()};
$('#optfont').onchange=e=>{writeStyle('font2',e.target.value);applyAppearance();if(parOn())setTimeout(()=>$$('.parv').forEach(alignPar),100)};
$('#optsize').onchange=e=>{writeStyle('size',e.target.value);applyAppearance();if(parOn())setTimeout(()=>$$('.parv').forEach(alignPar),100)};
$('#optmod').onchange=e=>{store.set('mod',e.target.checked?'1':'0');applySettings()};
$('#optclick').onchange=e=>store.set('click',e.target.value);
$('#opthover').onchange=e=>store.set('hover',e.target.value);
function chooseTheme(value){
  const url=new URL(location.href);
  if(['ringen','jul'].includes(url.searchParams.get('tema'))){
    url.searchParams.delete('tema');history.replaceState(history.state,'',url);
  }
  if(!portalView())selectedTheme=value;
  writeStyle('theme',value);applySettings();setBarH();
}
$('#bankTheme').onclick=()=>chooseTheme(effectiveTheme()==='dark'?'light':'dark');
if(bankratt){
  window.addEventListener('pageshow',e=>{if(e.persisted&&portalView())applyAppearance()});
  window.addEventListener('storage',e=>{
    if(portalView()&&e.key===portalKeys.theme){
      applyAppearance();
      $('#opttheme').value=effectiveTheme();
    }
  });
}
$('#opttheme').onchange=e=>chooseTheme(e.target.value);
$('#bytjul').onclick=()=>{
  chooseTheme('jul');
  const title=$('#doc-home .hero h1');
  if(title){
    title.tabIndex=-1;
    title.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
};
$$('dialog [data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#binfo').onclick=()=>$('#dinfo').showModal();
function buildInfo(){
  const rows=META.map(m=>'<tr><td><b>'+esc(m.card||m.tab)+'</b><br>'+esc(m.full)+'</td><td>'+esc(m.version)+'</td><td>'+(m.cons?'<a href="https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+m.cons+'" target="_blank" rel="noopener">'+m.cons+'</a><br>':'')+(m.celex?'<a href="https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+m.celex+'" target="_blank" rel="noopener">'+m.celex+' (EUT)</a>':m.key==='ecb'?'ECB (ingen CELEX)':'EBA (ingen CELEX)')+'</td></tr>').join('');
  $('#infobody').innerHTML=
  '<h3>Källor</h3><table><tr><th>Rättsakt</th><th>Lydelse</th><th>CELEX</th></tr>'+rows+'</table>'+
  '<p>EBA/GL/2017/16 använder de svenska och engelska riktlinjerna från 23 april 2018, kontrollerade 12 december 2026. Grundpaketet hämtades från Publikationsbyrån den <b>3 december 2026</b>. Tillägg den 12 december från EUR-Lex omfattar 2018/171 samt skälen i grundakterna till CRD, CRR och 529/2014 på svenska och engelska. Skälen är desamma oavsett vald konsolidering. Konsoliderade texter är dokumentationshjälpmedel utan rättslig verkan. Endast texterna i EUT är giltiga. EBA:s riktlinjer och handbok är tolkade ur EBA:s PDF-filer (svenska och engelska riktlinjer; handboken finns bara på engelska). Kontrollera mot PDF-filerna vid citat.</p>'+
  '<h3>Sök</h3><ul><li><b>Artikel</b> (vänstra sökrutan): skriv t.ex. <kbd>178</kbd>, <kbd>CRR 178.1 b</kbd>, <kbd>178(1)(b)</kbd>, <kbd>529 art 3</kbd>, <kbd>2022/439 artikel 12</kbd>, <kbd>bilaga II</kbd>, <kbd>439 skäl 5</kbd>, <kbd>930 art 2</kbd>, <kbd>GL PD punkt 36</kbd>, <kbd>2019/03 punkt 27</kbd>, <kbd>handbok 17</kbd>, <kbd>focus box 3</kbd> eller ett ord ur en artikelrubrik. Utan angiven rättsakt söks först i den flik som är öppen.</li><li><b>Fritext</b> (högra sökrutan): sökningen startar medan du skriver (minst tre tecken) eller med Enter. Som standard måste alla ord finnas i samma artikel eller punkt. Använd citattecken för exakt fras, OR för alternativ, -ord för att utesluta och NÄRA/10 för ord inom tio steg. Välj Sökfilter för att avgränsa sökningen. Båda rutorna kan användas när som helst.</li><li>Snabbtangenter: <kbd>/</kbd> för artikelsök, <kbd>Ctrl</kbd>+<kbd>K</kbd> för fritextsök, <kbd>Esc</kbd> stänger förhandsvisningar. Webbläsarens bakåtknapp går tillbaka efter ett hopp.</li></ul>'+
  '<h3>Arbetsverktyg</h3><p>Välj Kopiera … vid artikeln eller Alt+C vid det led du pekar på. Kontrollera förhandsvisningen. Spara / dela återger en läsvy utan anteckningar. Skift+klick på en artikelhänvisning öppnar den i andra rutan. Synka följer samma id i två versioner av en källa. Följ i RTS tar första automatiska träffen i 2022/439 vid hopp i CRR. Träffen kan gälla en annan fråga i artikeln.</p>'+
  '<h3>Hänvisningar</h3><ul><li>Hänvisningar till artiklar, punkter, led och bilagor är länkade inom och mellan rättsakterna. Peka eller gå till länken med Tab för att förhandsvisa. Tryck F2 för att använda kortets knappar och Esc för att gå tillbaka. Klick fäster bestämmelsen i sidopanelen (ändras under Inställningar).</li><li>Streckad understrykning betyder att hänvisningen pekar på något som inte finns i den aktuella lydelsen. Gäller det en punkt eller ett led visas närmaste befintliga nivå. Gäller det en hel artikel (t.ex. en artikel som strukits genom CRR3) finns ingen länk, men en förklaring visas när du håller muspekaren över texten.</li><li>Hänvisningar till andra rättsakter förhandsvisas också, utan internetanslutning. Källpaketet innehåller '+EXTM.length+' externa rättsakter i urval. Kontrollera datum och omfattning per utdrag. För upphävda rättsakter visas den senast tillgängliga lydelsen och en upplysning om att akten inte längre är i kraft. Ctrl/⌘-klick öppnar rättsakten i EUR-Lex.</li><li>På tre ställen innehåller den svenska texten felaktiga rättsaktsnummer (CRR artikel 2.5: ”direktiv (EU) 2019/2033” och ”förordning (EU) 2019/2034”, CRR artikel 520: ”förordning (EU) nr 36/2013”). Den engelska språkversionen anger rätt rättsakter. Länkarna går till den rättsakt som avses och förhandsvisningen förklarar rättelsen.</li></ul>'+
  '<h3>CRR-lydelse</h3><ul><li>Välj lydelse uppe till höger. Valet påverkar texten, innehållsförteckningen, sökningen och alla förhandsvisningar av CRR. Vid start visas paketets konsolidering för datorns datum, om du inte tidigare valt en annan; en avvikande lydelse markeras med orange ram.</li><li>Lydelser enligt EUR-Lex per 1 december 2026: '+CRRV.list.map(c=>'<b>'+esc(c.label)+'</b> (konsoliderad version '+esc(c.cons)+')').join(', ')+'. Använd <b>Jämför med</b> för att se ändringar mellan två lydelser.</li><li>En bestämmelse som inte ingår i vald lydelse visas ändå i förhandsvisningen, med en orange upplysning om vilken lydelse den tillhör.</li><li>Observera att även en konsoliderad lydelse kan innehålla bestämmelser med egna senare tillämpningsdatum eller övergångsregler (t.ex. i del tio). Versionsvalet ersätter inte den kontrollen.</li><li>529/2014, 2022/439 och de externa rättsakterna har en lydelse var.</li></ul>'+
  '<h3>Analysverktyg</h3><ul><li><b>Hänvisas hit:</b> vid varje artikelrubrik visas hur många bestämmelser som hänvisar till artikeln. Håll muspekaren över knappen för en lista med citat ur varje hänvisande bestämmelse; varje rad kan i sin tur förhandsvisas.</li><li><b>RTS 2022/439:</b> vid CRR-artiklar som bedömningsmetoden i 2022/439 hänvisar till visas en egen knapp. I 2022/439 visar <b>Avser CRR</b> vilka CRR-bestämmelser artikeln hänvisar till. <b>Granskningskarta</b> i verktygsfältet listar alla kopplingar. Fetstil betyder att hänvisningen står i en mening om bedömning eller om att kraven ska vara uppfyllda. Kopplingen bygger på uttryckliga hänvisningar i texten och görs automatiskt.</li><li><b>Övergång/datum:</b> visas vid CRR-artiklar som det hänvisas till från bestämmelser med övergångsregler, undantag eller särskilda tillämpningsdatum (del tio, artikel 521 och bestämmelser med datum och ord som ”tillämpas från”). Urvalet är automatiskt och ersätter inte en egen kontroll.</li><li><b>Definitioner:</b> begrepp som definieras i en artikel med rubriken Definitioner markeras med prickad understrykning första gången de förekommer i en artikel, om de förekommer inom definitionens tillämpningsområde (förordningen, delen, avdelningen, kapitlet eller avsnittet enligt inledningen). Riktlinjernas tabeller i punkt 8 kan slås upp direkt. Även definitioner från andra rättsakter visas som läshjälp. Kontrollera vilken som gäller i sammanhanget. Matchningen av ordformer är automatisk; kontrollera att ordet används i den definierade betydelsen. Kan stängas av under Inställningar.</li><li><b>Jämför med:</b> välj en annan lydelse så markeras ändrade, nya och utgångna artiklar i texten och innehållsförteckningen. Håll muspekaren över markeringen för att se ändringarna ord för ord. <b>Ändringslista</b> visar alla ändringar mellan lydelserna. Fotnotsnummer och ändringsmarkeringar jämförs inte. Rubrikstrukturen följer lydelsen 26.6.2026; äldre artiklar placeras där de stod i sin egen lydelse.</li></ul>'+
  '<h3>Anteckningar och export</h3><ul><li>Tryck <kbd>N</kbd> med muspekaren över en artikel, punkt eller ett led (eller i en förhandsvisning) för att skriva en anteckning. Knappen <b>Anteckning</b> finns också i varje förhandsvisning och fäst bestämmelse. Bestämmelser med anteckning får en blå markering i vänsterkanten och en knapp ✎ vid artikelrubriken.</li><li>Anteckningarna sparas bara i den här webbläsaren på den här datorn och skickas ingenstans. Rensas webbläsardata försvinner de, så använd <b>Säkerhetskopiera</b> under Anteckningar. En säkerhetskopia kan läsas in på en annan dator.</li><li><b>Word:</b> i sidopanelen Fästa bestämmelser exporteras alla fästa kort, i den ordning de fästes, med formell hänvisning, rubrik, lydelse, text och eventuell anteckning. Under Anteckningar exporteras alla anteckningar tillsammans med bestämmelsernas text. Formler (bilder) ersätts med en hänvisning till EUR-Lex.</li></ul>'+
  '<h3>Två källor</h3><ul><li><b>Två källor</b> i verktygsfältet öppnar en andra ruta till höger där du väljer en annan rättskälla, t.ex. CRR till vänster och EBA:s riktlinjer till höger. Båda rutorna har egen rullningslist och egna sökfält. Välj <b>Innehåll</b> i respektive ruta för att fälla ut innehållsförteckningen till vänster eller höger. Vid läsning av en källa finns knappen i det övre verktygsfältet. Hänvisningar i den högra rutan förhandsvisas och fästs som vanligt; med inställningen ”går till bestämmelsen” (eller Ctrl/⌘-klick) visas målet i den högra rutan. <b>Byt plats</b> växlar källorna mellan rutorna. På smala skärmar visas rutan ovanpå texten.</li></ul>'+
  '<h3>Sida vid sida</h3><ul><li><b>SV | EN</b> i verktygsfältet visar den engelska texten bredvid den svenska, stycke för stycke. Standard är endast svenska. På smala skärmar visas den engelska texten under varje artikel.</li><li>Fritextsökningen kan också söka i den engelska texten (kryssruta i sökresultatet). Engelska träffar öppnar den engelska texten.</li></ul>'+
  '<h3>Läsbarhet</h3><ul><li>Standard är ett lättläst läge med Verdana, ett teckensnitt konstruerat för skärmläsning med stor x-höjd och tydligt åtskilda tecken, mörk text mot svagt bruten vit bakgrund (kontrast cirka 17:1, långt över WCAG:s krav 7:1 för nivå AAA), radavstånd 1,7 och högst cirka 75 tecken per rad. Länkar markeras med tunn heldragen understrykning i stället för prickad. Under Inställningar finns även hög kontrast (svart på vitt), andra teckensnitt och textstorlekar.</li></ul>'+
  '<h3>Engelsk lydelse</h3><ul><li>Håll muspekaren över <b>EN</b> vid artikelrubriken, eller tryck <kbd>E</kbd> när muspekaren är över en artikel, punkt eller ett led, så visas den engelska lydelsen av just den delen.</li><li>I en förhandsvisning eller fäst bestämmelse växlar knappen <b>EN</b>/<b>SV</b> (eller <kbd>E</kbd>) mellan språken.</li><li>Under Inställningar kan förhandsvisningar visas på engelska som standard.</li><li>Den engelska texten är samma konsoliderade version som den svenska och ingår i filen. Hänvisningar i den engelska texten är inte länkade.</li><li>Intervall som ”artiklarna 10–14” är en länk. Upp till sex artiklar visas i sin helhet, längre intervall som en lista där varje rad kan förhandsvisas.</li><li>Kända begränsningar: hänvisningar utan nummer (”den artikeln”, ”första stycket”, ”led a” utan punkt) länkas inte. Jämförelsetabellen i CRR bilaga IV är inte länkad eftersom den avser upphävda direktiv. Tolkningen är automatisk och kan i enstaka fall träffa fel; kontrollera mot texten.</li></ul>';
}

/* ---------- två källor ---------- */
let SPK=null,SPV=null,SPWanted=null,SPDefs={defs:[],re:null},spDefIO=null,spParIO=null;
let SPLinks=null, leftSearch, rightSearch;
const spLookup=id=>document.getElementById('S_'+id);
function splitOn(){return !$('#split').hidden}
function spTop(){const b=$('#spbody'),top=b.getBoundingClientRect().top;
  const u=$$('.art,.rct,h2.hd,.dochead',b).find(e=>e.offsetParent&&e.getBoundingClientRect().bottom>top+4);
  return u?originalId(u):null}
function spVersion(k=SPK){return k==='crr'?(SPWanted||CV):CV}
function contextVersionFor(el){return el?.closest?.('#spbody')?spVersion():el?.closest?.('.pop,.card')?._fr?.contextVersion||CV}
function mainTop(){const d=active&&document.getElementById('doc-'+active);if(!d)return null;
  const bh=anchorTop(false),u=$$('.art,.rct,h2.hd,.dochead',d).find(e=>e.offsetParent&&e.getBoundingClientRect().bottom>bh+4);
  return u?u.id:null}
function spObservers(){
  spDefIO?.disconnect();spParIO?.disconnect();if(!splitOn()||!SPK)return;
  const root=$('#spbody'),articles=$$('.art',root),version=SPV;
  if(!document.body.classList.contains('nodefs')&&SPDefs.re){
    const idx=SPDefs;
    spDefIO=new IntersectionObserver((es,io)=>es.forEach(e=>{if(e.isIntersecting&&root.contains(e.target)){markDefs(e.target,idx.defs,idx.re);io.unobserve(e.target)}}),{root,rootMargin:'350px 0px'});
    articles.forEach(a=>{if(!dmarked.has(a))spDefIO.observe(a)})
  }
  if(parOn())ensureEN().then(()=>{
    if(!parOn()||!splitOn()||SPV!==version||!articles[0]?.isConnected)return;
    spParIO?.disconnect();spParIO=new IntersectionObserver((es,io)=>es.forEach(e=>{if(e.isIntersecting&&root.contains(e.target)){renderPar(e.target,version);io.unobserve(e.target)}}),{root,rootMargin:'380px 0px'});
    $$('.art,.rct',root).filter(a=>!a.classList.contains('parv')).forEach(a=>spParIO.observe(a))
  })
}
function spDecorate(){
  if(!splitOn()||!SPK)return;
  ecbMap?.exactTargets(true);
  for(const a of $$('#spbody .art')){
    const id=originalId(a),h=a.querySelector(':scope>.at');if(!h)continue;
    h.querySelector(':scope>.chips')?.remove();
    const src=document.getElementById(id)?.querySelector('.at>.chips');
    const chips=src?src.cloneNode(true):document.createElement('span');chips.className='chips';
    $$('.kchg,.knew,.kgone,.kno',chips).forEach(e=>e.remove());
    if(SPK==='crr'&&SPV!==CV){
      $$('.kall,.ktr,.k439,.kgl',chips).forEach(e=>e.remove());
      const refs=blFor(id,null,SPV);
      for(const [key,name,match] of [['439','RTS 2022/439',r=>r.sa.dataset.doc==='d439'],['gl','EBA',r=>EBAD.has(r.sa.dataset.doc)],['tr','Övergång/datum',isTrans],['all','Hänvisas hit',()=>true]]){
        const n=refs.filter(match).length;if(n||key==='all'&&indexes(SPV).prior[id])chips.appendChild(mkChip(key,id,name+' ('+n+')'))
      }
    }
    if(SPK==='crr'&&CMP&&CMP!==SPV&&(VMAP[CMP]?.[id]||VMAP[SPV]?.[id]||document.getElementById(id)?.dataset.vn)){
      const a=htmlFor(id,SPV),b=htmlFor(id,CMP),k=!a&&b?'new':a&&!b?'gone':a&&b&&linesOf(a).join('\n')!==linesOf(b).join('\n')?'chg':null;
      if(k)chips.appendChild(mkChip(k,id,{chg:'Ändrad',new:'Ny',gone:'Utgår'}[k],'Jämför med '+VLAB[CMP].label))
    }
    showLanguageNotice(chips,id,SPV);
    const after=h.querySelector('.cpen')||h.querySelector('.an');if(after&&chips.childElementCount)after.after(chips);
  }
  if(noteStore)markNotes(true)
}
function buildRightToc(k){
  const src=$('#toc-'+k),nav=$('#sptocs');nav.replaceChildren();if(!src)return;
  const tree=src.firstElementChild.cloneNode(true);
  // Den vänstra rutans CSS för data-vn får inte dölja den högra rutans valda lydelse.
  for(const el of $$('[data-vn]',tree)){
    if(inVer(el,SPV))el.removeAttribute('data-vn');else el.remove()
  }
  for(const a of $$('a[href^="#"]',tree)){
    const li=a.parentElement;
    a.classList.remove('cur');a.removeAttribute('aria-current');
    li.classList.remove('tchg','treeOff');delete li.dataset.wasOpen
    if(!a.dataset.crd&&!spLookup(a.hash.slice(1))){
      if(li.querySelector('ul'))li.replaceWith(...li.querySelector('ul').children);else li.remove()
    }else if(li.classList.contains('tg'))expandBranch(li,false)
  }
  nav.appendChild(tree);$('#rightSide').scrollTop=0
}
function spRender(k,id,force=false){
  clearAmendment();
  const body=$('#spbody'),src=document.getElementById('doc-'+k),v=spVersion(k);if(!src)return;
  if(force||SPK!==k||SPV!==v){
    const c=(k==='crr'?crrRoot(v):src).cloneNode(true);c.hidden=false;c.removeAttribute('id');c.className='doc extdoc spdoc';c.dataset.doc=k;
    $$('.enside,.noted,.pop',c).forEach(e=>e.remove());$$('.parv',c).forEach(e=>{e.classList.remove('parv');e.style.minHeight=''});
    $$('[data-pm]',c).forEach(e=>{e.style.marginTop='';delete e.dataset.pm});
    $$('.hlt,.readingAnchor',c).forEach(e=>e.classList.remove('hlt','readingAnchor'));
    for(const m of $$('mark.ft',c)){const p=m.parentNode;m.replaceWith(m.textContent);p.normalize()}
    stripDefMarks(c);
    // Materialize the selected right edition before prefixing IDs. CSS body edition classes belong to the left pane.
    $$('[data-vn]',c).forEach(e=>{if(!inVer(e,v))e.remove();else e.removeAttribute('data-vn')});
    $$('.art',c).forEach(a=>addButtonsTo(a,true));
    $$('[id]',c).forEach(e=>{e.id='S_'+e.id});
    body.replaceChildren(c);SPK=k;SPV=v;store.set('spdoc',k);
    SPDefs=definitionIndex(v);SPLinks=v===CV?null:linkIndex(v);watchReferences(body);spDecorate();buildRightToc(k);spObservers();observe(true);
  }
  $('#spdoc').value=k;$('#spver').hidden=k!=='crr';$('#spver').value=v;
  toolsUI?.refresh();if(id)spScroll(id);else body.scrollTop=0;dateNotice()
}
function spScroll(id,offset=11){
  clearAmendment();
  if(locks[1])return toast('Lås upp den andra rutan för att byta läsposition');
  const body=$('#spbody'),el=spLookup(id);if(!el){toast(label(id)+' finns inte i den andra rutan i vald lydelse');return false}
  let det=el.closest('details');while(det){det.open=true;det=det.parentElement.closest('details')}
  const today=crdTodayTarget(el);
  if(crdPast(id)&&!today)unitOf(el)?.classList.add('crdOpen');
  toolsUI?.switchPane(1);remember(1,id,offset);place(today||el,true,offset);
  const group=today?[$('h3',today)||today]:paraGroup(el);
  group.forEach(e=>e.classList.add('hlt'));
  setTimeout(()=>group.forEach(e=>e.classList.remove('hlt')),2600);return true
}
function spGo(id){if(locks[1])return toast('Lås upp den andra rutan för att byta läsposition');const sp=splitId(id);if(!sp)return;
  const k=sp.doc==='c27'?'crr':sp.doc;
  if(!DOC[k]){pinFr(fragment(id,'sv',spVersion()));return}
  if(k===SPK)spScroll(id);else {rightSearch.reset();spRender(k,id)}
}
function spRefresh(){
  if(!splitOn()||!SPK)return;
  if(spVersion()!==SPV)spRender(SPK,spTop());
  else {SPLinks=SPV===CV?null:linkIndex(SPV);spDecorate()}
}
function spSetToc(on){$('#rightSide').hidden=!on;$('#sptoc').setAttribute('aria-expanded',on)}
const splitDesktop=matchMedia('(min-width:1101px)');
function leftVisible(){return splitOn()&&!!DOC[active]}
function leftDoc(){return document.getElementById('doc-'+active)}
function leftLookup(id){const el=document.getElementById(id);return el?.closest('.doc')===leftDoc()&&inVer(el)?el:null}
function leftGo(id){
  const found=go(id);
  if(found&&legalID(id))writeReadingAddress({id,offset:11});
  return found
}
function syncLeftPane(reset=false){
  if(!leftSearch)return;
  $('#lefttools').hidden=!leftVisible();
  if(leftVisible())$('#content').tabIndex=0;
  else $('#content').removeAttribute('tabindex');
  if(reset)leftSearch.reset();
  toolsUI?.refresh();
  $('#lpdoc').value=active;$('#lpver').hidden=active!=='crr';$('#lpver').value=CV;
}
function setSplit(v,k,restoring=false){
  clearAmendment();
  const before=DOC[active]&&splitOn()!==v&&readingPoint();
  if(!v){layoutFix[1]=null;navStop[1]++}
  if(!v){$$('.paneTools [aria-pressed=true]').forEach(b=>b.click());syncScroll=false;$('#bsync').setAttribute('aria-pressed','false')}
  $('#split').hidden=!v;document.body.classList.toggle('split',v);$('#bsplit').setAttribute('aria-pressed',v);store.set('split',v?'1':'0');
  if(v){
    if(!restoring&&before)remember(0,before.id,before.offset);
    if(!splitDesktop.matches){
      showPins(false);showLeftSide(false);
      document.body.classList.remove('moreTools');$('#bmore').setAttribute('aria-expanded','false')
    }
    if(active==='home')showDoc('crr');
    const saved=store.get('spdoc',''), want=k||SPK||(DOC[saved]?saved:(active==='crr'?'gdod':'crr'));
    spRender(DOC[want]?want:'crr',null);
    toolsUI?.switchPane(1)
  }else{spDefIO?.disconnect();spParIO?.disconnect();observe(true);rightSearch.reset();spSetToc(false);$('#sptocs').replaceChildren();$('#spbody').replaceChildren();SPK=null;SPV=null}
  syncLeftPane(true);
  dateNotice();setBarH();observe();restoreReading(before)
}
function spResultButton(id,title,detail,action,v){
  const b=document.createElement('button');b.type='button';b.dataset.id=id;b.textContent=title;
  if(v)resultEdition(b,id,v);
  if(detail){const small=document.createElement('small');small.textContent=detail;b.appendChild(small)}
  b.addEventListener('click',action);return b
}
function paneSearch(prefix,source,version,root,find,move,setting,hideOnPick=false){
const q=$('#'+prefix+'q'), qf=$('#'+prefix+'qf'), sugg=$('#'+prefix+'sugg'), results=$('#'+prefix+'results');
let matches=[], picked=0, marks=[], generation=0, timer;
function clearMarks(){for(const e of marks){const p=e.parentNode;if(p){e.replaceWith(e.textContent);p.normalize()}}marks=[]}
function article(){
  const raw=q.value.trim(),box=sugg;box.replaceChildren();matches=[];picked=0;if(!raw){box.hidden=true;return}
  const p=parseQuery(raw),k=source();box.hidden=false;
  if(p.doc&&p.doc!==k){box.textContent='Välj rättsakten först i listan ovan.';return}
  if(p.kind==='amendment')matches=amendmentItems(p);
  else if(p.kind==='annex529')matches=annexItems(p.ids);
  else if(p.kind==='text'){
    if(!p.text){if(find(k+'-top'))matches=[{id:k+'-top',exact:true}]}
    else {const words=p.text.split(/\s+/).filter(Boolean);
      matches=$$('.art',root()).filter(a=>find(originalId(a))&&words.every(w=>a.querySelector('.ast')?.textContent.toLowerCase().includes(w))).slice(0,14).map(a=>({id:originalId(a),exact:true}))}
  }else{
    const alt=k==='dcrd'&&(p.kind==='art'||p.kind==='anx')?crdAlternative(p):null;
    if(alt)matches.push(...alt.items);
    if(!alt?.only){const found=resolveIn(k,p,find);if(found)matches.push(found)}
  }
  if(!matches.length){box.textContent=p.kind==='amendment'?amendmentHint(p):'Ingen artikel, punkt eller rubrik matchar.';return}
  matches.forEach(({id,exact,lab,sub},i)=>{
    const b=spResultButton(id,lab||label(id)+(exact?'':' (närmaste befintliga nivå)'),sub||(annexNames.has(id)?find(id).textContent.slice(0,120):titleOf(find(id))),()=>pickResult(i),matches[i].amendment?null:version());box.appendChild(b)
  });
  box.firstElementChild.classList.add('on');
}
function pickResult(i){const item=matches[i];if(!item)return;sugg.hidden=true;q.blur();if(item.amendment)return openAmendment(item,prefix==='sp');if(item.id.startsWith('crd2027-')){location.hash=item.id;return}if(!item.exact)toast('Exakt träff saknas. Visar '+label(item.id)+'.');move(item.id)}
function full(){
  const run=++generation,ts=terms(qf.value.trim()),box=results,v=version();box.replaceChildren();
  if(!ts.length){clearMarks();box.hidden=true;return}
  box.hidden=false;const info=document.createElement('p');info.className='sp-status';
  const sw=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=store.get(setting,'0')==='1';
  check.onchange=()=>{store.set(setting,check.checked?'1':'0');full()};sw.append(check,' även engelska texten');
  const units=$$('.art,.rct',root()).filter(e=>!e.closest('.enside')&&find(originalId(e)));
  const display=(list,lang)=>{
    const head=document.createElement('p');head.className='sp-status';head.textContent=list.length+(lang==='en'?' träffar i engelsk text':' träffar i rättsakten');box.appendChild(head);
    list.forEach(({id,text})=>{
      const i=Math.min(...ts.map(t=>text.toLowerCase().indexOf(t)).filter(n=>n>=0)),snip=text.slice(Math.max(0,i-45),i+ts[0].length+85);
      box.appendChild(spResultButton(id,label(id)+(lang==='en'?' (EN)':''),snip,()=>{
        const right=prefix==='sp';
        if(locks[+right])return toast('Lås upp rutan först.');
        clearMarks();if(hideOnPick||lang==='en')box.hidden=true;
        move(id);
        if(lang==='en')openEnglishHit(id,right,ts,marks);
        else{
          const first=markTerms(find(id),ts,marks);
          if(first)place(first,right,28)
        }
      },v))
    })
  };
  const spec=querySpec(qf.value),lookup=texts=>texts.filter(o=>matchText(o.text.toLowerCase(),spec));
  info.append(sw);box.append(info);
  display(lookup(units.map(e=>({id:originalId(e),text:textOf(e).replace(/\s+/g,' ')}))),'sv');
  if(check.checked)ensureEN().then(()=>{
    if(run!==generation||box.hidden||version()!==v)return;
    const texts=units.map(e=>{const id=originalId(e);return {id,text:englishSearchText(id,v)}});
    display(lookup(texts),'en')
  })
}
  q.addEventListener('input',article);
  q.addEventListener('focus',()=>{if(q.value)article()});
  q.addEventListener('keydown',e=>{
    if(e.key==='Escape'){sugg.hidden=true;return}
    if(e.key==='Enter'){e.preventDefault();pickResult(picked);return}
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&matches.length){e.preventDefault();
      picked=(picked+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;
      $$('button',sugg).forEach((b,i)=>b.classList.toggle('on',i===picked))
    }
  });
  qf.addEventListener('focus',()=>{if(qf.value.trim()&&results.childElementCount)results.hidden=false});
  qf.addEventListener('input',()=>{clearTimeout(timer);if(!qf.value.trim())full();else timer=setTimeout(full,350)});
  qf.addEventListener('keydown',e=>{
    if(e.key==='Escape'){results.hidden=true;return}
    if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);full()}
  });
  return {reset(){clearMarks();generation++;clearTimeout(timer);matches=[];picked=0;
    q.value=qf.value='';for(const el of [sugg,results]){el.hidden=true;el.replaceChildren()}}};
}
function initSplit(){
  const sel=$('#spdoc'),ver=$('#spver');
  leftSearch=paneSearch('lp',()=>active,()=>CV,leftDoc,leftLookup,leftGo,'lpften',true);
  rightSearch=paneSearch('sp',()=>SPK,()=>SPV,()=>$('#spbody'),spLookup,spScroll,'spften');
  const ls=$('#lpdoc'),lv=$('#lpver');
  META.forEach(m=>ls.add(new Option(m.tab,m.key)));
  for(const opt of $('#ver').options)lv.add(opt.cloneNode(true));
  ls.onchange=()=>{const id=ls.value+'-top';showDoc(ls.value);leftGo(id)};
  lv.onchange=()=>setVersion(lv.value,true);
  $('#lpclose').onclick=()=>{setSplit(false);$('#bsplit').focus()};
  $('#lpswap').onclick=()=>$('#spswap').click();
  splitDesktop.addEventListener('change',()=>{
    showLeftSide(splitDesktop.matches&&store.get('toc','1')!=='0');
    if(!splitDesktop.matches)spSetToc(false);
    syncLeftPane(true);setBarH();observe()
  });
  SPWanted=savedVersion('spver');
  META.forEach(m=>sel.add(new Option(m.tab,m.key)));
  CRRV.list.forEach(v=>ver.add(new Option(v.label,v.v)));
  sel.onchange=()=>{rightSearch.reset();spRender(sel.value,null)};
  ver.onchange=()=>changeRightVersion(ver.value);
  $('#bsplit').onclick=()=>setSplit(!splitOn());$('#spclose').onclick=()=>setSplit(false);
  $('#spswap').onclick=()=>{
    if(!SPK||!DOC[active])return;
    if(locks.some(Boolean))return toast('Lås upp båda rutorna före byte');
    const a=active,pa=readingPoint(),pb=readingPoint(true),at=pa?.id||mainTop(),b=SPK,bt=pb?.id||spTop(),lv=CV,rv=SPV;
    rightSearch.reset();
    if(b==='crr'&&rv!==CV)setVersion(rv,true,false);
    if(a==='crr'){SPWanted=lv;saveVersion('spver',lv)}
    spRender(a==='c27'?'crr':a,at);showDoc(b);
    const dest=bt||b+'-top';history.replaceState(null,'','#'+dest);go(dest,{offset:pb?.offset});if(at)spScroll(at,pa?.offset);
    if(pb?.en)restoreReading(pb);if(pa?.en)restoreReading(pa,true);
    writeReadingAddress(pb,pa)
  };
  $('#spbody').addEventListener('click',e=>{
    if(!e.target.closest('#spbody'))return;
    $('#spsugg').hidden=true;$('#spresults').hidden=true;
    const a=e.target.closest('a.x,a.xa,a.fnr,a.an');if(!a)return;
    const id=decodeURIComponent((a.getAttribute('href')||'').slice(1)),sp=splitId(id);if(!sp||isExt(id))return;
    const pref=store.get('click','pin'),alt=e.ctrlKey||e.metaKey||e.shiftKey,doPin=(pref==='pin')!==alt;
    if(incompleteLink(a)||a.classList.contains('fnr')&&footnoteFor(a))return;
    if(a.classList.contains('fnr')||a.classList.contains('an')||!doPin){e.preventDefault();e.stopPropagation();closePops();spGo(id)}
  },true);
}


/* Delning använder bara kontrollerade rättskälle-id:n. Inga sökord, anteckningar eller lokala namn. */
const publicRoot='https://intenze1337.github.io/crr-rts-lasare/';
const asDoc=id=>splitId(id||'')?.doc;
const legalID=(id,v=CV)=>typeof id==='string'&&id.length<160&&/^[\w.-]+$/.test(id)&&!!DOC[asDoc(id)]&&!!byVersion(id,v)?.closest('.doc:not(.extdoc)');
function modal(title,body){
 const box=$('#action');$('#actionTitle').textContent=title;
 const page=$('#actionBody');page.innerHTML=body;
 if(!box.open)box.showModal();
 page.scrollTop=0;return page
}
const ebaNames={hval:'EBA/REP/2023/29',gdod2016:'EBA/GL/2016/07',gdod2026:'EBA/GL/2026/05',
  gdt:'EBA/GL/2019/03',gpd:'EBA/GL/2017/16'};
function ebaLinks(){
 for(const [doc,items] of Object.entries({
   hval:[['hval-en-4','Executive summary'],['hval-en-6','Abbreviations'],['hval-en-2','Contents']],
   gdod:[['gdod2016-sv-2','Grundtext 2016'],['gdod2026-sv-2','Ändringsriktlinjer 2026 · efterlevnad, målgrupp och tillämpning']],
   gdt:[['gdt-sv-2','Svenska'],['gdt-en-39','English']],
   gpd:[['gpd-sv-2','Svenska'],['gpd-en-2','English']]
 })){
   const row=document.createElement('p');row.className='ebaLinks';row.append('EBA:s PDF-text · ');
   items.forEach(([target,title],i)=>{
     if(i)row.append(' · ');
     const a=document.createElement('a');a.href='#ebapdf-'+target;a.textContent=title;row.append(a)
   });
   document.getElementById(doc+'-top').append(row)
 }
}
function ebaView(id){
 const parsed=/^ebapdf-([a-z0-9]+)-(en|sv)-([1-9]\d*)$/.exec(id);
 const name=parsed?.[1],lang=parsed?.[2],key=name+'-'+lang,data=EBAPDF[key];
 let page=parsed?.[3];
 if(!data?.pages[page]){toast('Den PDF-sidan ingår inte i EBA-utdraget.');return false}
 const doc=name.startsWith('gdod')?'gdod':name;
 if(!DOC[active])go(doc+'-top');
 const pages=Object.keys(data.pages),title=ebaNames[name];
 const limitation='Maskinellt extraherad PDF-text. Radbrytningar, tabellkolumner, noter och formler kan avvika. Bilder visas i originalet. Kontrollera alltid originalsidan före användning.';
 const host=modal(title+' · PDF-text','<div id="ebaPages">'+
    '<div class="row"><select id="ebaLanguage" aria-label="Dokument och språk"></select>'+
    '<a id="ebaSource" target="_blank" rel="noopener noreferrer"></a></div>'+
    '<p class="caveat" id="ebaWarning"></p>'+
    '<div class="row"><input type="search" id="ebaSearch" aria-label="Sök på PDF-sidorna" placeholder="Sök i PDF-texten">'+
    '<button id="ebaPrev" aria-label="Föregående PDF-sida">←</button>'+
    '<select id="ebaNumber" aria-label="PDF-sida"></select>'+
    '<button id="ebaNext" aria-label="Nästa PDF-sida">→</button></div>'+
    '<p id="ebaCount" role="status"></p><div id="ebaText" tabindex="0"></div>'+
    '<div class="row"><button id="ebaCopy">Kopiera sidtext</button><button id="ebaWord">Word</button>'+
    '<button id="ebaLink">Kopiera länk</button></div></div>');
 const language=$('#ebaLanguage'),number=$('#ebaNumber'),body=$('#ebaText'),source=$('#ebaSource');
 const query=$('#ebaSearch'),previous=$('#ebaPrev'),next=$('#ebaNext');
 body.lang=lang;
 const note=name==='gdod2026'?'Ändringsdokument med egen numrering. Tillämpningsdagen anges i punkt 7 på svenska och 6 på engelska. Språkbyte följer sidordningen, inte punktnumren. ':name==='gdod2016'?'Ursprungliga riktlinjer utan senare ändringar. ':'';
 $('#ebaWarning').textContent=note+limitation;
 for(const k of Object.keys(EBAPDF).filter(k=>k.startsWith(doc+'-')||doc==='gdod'&&k.startsWith(doc))){
   const [name,lang]=k.split('-');language.add(new Option(ebaNames[name]+' · '+lang.toUpperCase(),k))
 }
 language.value=key;language.disabled=language.length===1;
 language.onchange=()=>{
   const chosen=language.value,first=Object.keys(EBAPDF[chosen].pages)[0];
   const related=name==='gdod2026'&&chosen.startsWith('gdod2026-');
   const to=related?Number(first)+Number(page)-Number(pages[0]):first;
   location.hash='ebapdf-'+chosen+'-'+to
 };
 let choices=pages,citationForPage;
 const content=p=>data.pages[p].map(([, ...t])=>t.join('\t')).join('\n\n');
 function draw(){
   const pattern=query.value.trim(),needle=pattern.toLocaleLowerCase(lang);
   choices=pages.filter(p=>content(p).toLocaleLowerCase(lang).includes(needle));
   number.replaceChildren();body.replaceChildren();
   for(const p of choices)number.add(new Option('PDF-sida '+p,p));
   if(choices.length&&!choices.includes(page))page=choices[0];
   for(const control of [number,$('#ebaCopy'),$('#ebaWord'),$('#ebaLink')])control.disabled=!choices.length;
   const index=choices.indexOf(page);
   previous.disabled=index<=0;next.disabled=index<0||index>=choices.length-1;
   source.hidden=!choices.length;
   $('#ebaCount').textContent=choices.length?
      (needle?choices.length+' sidor med träff. ':'')+'PDF-sidor '+pages[0]+'–'+pages.at(-1)+
      (name==='hval'&&+page>1?' · Tryckt sida '+(+page-1):''):'Inga sidor med träff.';
   if(!choices.length)return;
   number.value=page;
   const anchor='ebapdf-'+key+'-'+page;
   if(location.hash.startsWith('#ebapdf-')&&location.hash!=='#'+anchor)history.replaceState(null,'','#'+anchor);
   source.href=data.url+'#page='+page;
   source.textContent='Original hos EBA · PDF-sida '+page+' ↗';
   body.setAttribute('aria-label',title+' · PDF-sida '+page);
   const append=(el,t)=>{
     let start=0;
     if(needle){
       const lower=t.toLocaleLowerCase(lang);
       for(let at=lower.indexOf(needle);at>=0;at=lower.indexOf(needle,start)){
         const mark=document.createElement('mark');
         mark.textContent=t.slice(at,at+pattern.length);
         el.append(t.slice(start,at),mark);start=at+pattern.length
       }
     }
     el.append(t.slice(start))
   };
   for(const [type,t,right] of data.pages[page]){
     const line=document.createElement(type==='h'?'h3':'p');
     if(type==='term'){
       const term=document.createElement('strong');append(term,t);line.append(term,' ');append(line,right)
     }else append(line,t);
     if(type==='note')line.className='foot';
     body.append(line)
   }
   body.scrollTop=0;
   const hit=$('mark',body);
   if(hit)body.scrollTop+=hit.getBoundingClientRect().top-body.getBoundingClientRect().top-18;
   const text=content(page);
   citationForPage={ref:title+' · PDF-sida '+page,edition:'PDF-text',text,runs:[text],lang,warning:note+limitation,
      source:source.href,url:linkFor({a:anchor})}
 }
 query.oninput=draw;
 previous.onclick=()=>{page=choices[choices.indexOf(page)-1];draw()};
 next.onclick=()=>{page=choices[choices.indexOf(page)+1];draw()};
 number.onchange=()=>{page=number.value;draw()};
 $('#ebaWord').onclick=()=>exportDocx([citationItem(citationForPage)],'PDF-text från EBA',false);
 $('#ebaCopy').onclick=async()=>{
   try{await copyFormatted(citationText(citationForPage),citationHTML(citationForPage));toast('Sidtexten är kopierad.')}
   catch{toast('Urklippet är inte åtkomligt. Använd Word eller markera texten.')}
 };
 $('#ebaLink').onclick=()=>copy(citationForPage.url);
 draw();host.scrollTop=0;return true
}
// Den senare konsolideringen ligger i en egen namnrymd. Ett befintligt
// dcrd-ankare avser den 11 juli 2026 och öppnar från den 11 januari 2027
// den gällande texten, med den äldre utfällbar direkt under.
function crdLabel(key){
 const [article,...rest]=key.split('-');
 if(CRD27.sv[article]?.reuse)return label('dcrd-'+key);
 return 'Artikel '+article+rest.map(p=>/^\d/.test(p)?'.'+p:' '+p).join('')
}
function crdAlternative(p){
 const article=p.kind==='anx'?'b'+p.num:p.art,a=CRD27.sv[article];
 if(!a)return null;
 let key;
 if(a.reuse){
   if(asAt<'2027-01-11')return null;
   const hit=resolveIn('dcrd',p);
   if(!hit?.exact)return null;
   key=hit.id.slice(5)
 }else{
   key=[article,...p.subs].join('-');
   if(!a.rows.some(([id])=>id===key))return a.added?{only:true,items:[]}:null
 }
 const only=a.added||!document.getElementById('dcrd-'+key)||!a.reuse&&crdNow();
 if(!only&&asAt<CRDDAY)return null;
 const item={id:'crd2027-'+key,exact:true,lab:'CRD · '+crdLabel(key)+' · 11.1.2027',sub:a.title+' · jämförelse'};
 return {only,items:[item]}
}
function crdTargets(article){
 const data=CRD27.sv[article];
 if(!data)return [];
 if(!data.reuse)return [...new Set(data.rows.map(([id])=>id))];
 const unit=document.getElementById('dcrd-'+article);
 if(!unit)return [];
 const parts=$$('[id]',unit).filter(n=>n.id.startsWith(unit.id+'-')&&!n.closest('.enside,.amd,.chips,.amold,.fnr'));
 return [article,...parts.map(n=>n.id.slice(5))]
}
function crdMarkup(c){
 const structured=wordExtras.get(c.runs)?.runs;
 if(!structured)return richText(c.runs);
 return structured.map(r=>!r.rows?richText([r]):'<table><tbody>'+r.rows.map(row=>'<tr>'+row.map(cell=>{
   const tag=cell.heading?'th':'td';
   return '<'+tag+' colspan="'+cell.span+'" rowspan="'+cell.height+'">'+richText(cell.runs)+'</'+tag+'>'
 }).join('')+'</tr>').join('')+'</tbody></table>').join('')
}
function crdSource(article,code,lang){
 const anchor=article.startsWith('b')?'#anx_'+article.slice(1):'#art_'+article;
 return 'https://eur-lex.europa.eu/legal-content/'+lang.toUpperCase()+'/TXT/HTML/?uri=CELEX:'+code+anchor
}
// Samma avgränsning i jämförelsen, i sökningen och vid export från Anteckningar.
function crdCitation(key,lang){
 const article=key.split('-')[0],data=CRD27[lang][article];
 if(!data)return null;
 let c;
 if(data.reuse){
   c=citation('dcrd-'+key,CV,lang,'2026-07-11',data);
   if(!c)return null
 }else{
   const text=data.rows.filter(([id])=>id===key||id.startsWith(key+'-')).map(([,s])=>s).join('\n');
   if(!text)return null;
   c={ref:crdLabel(key)+' i direktiv 2013/36/EU',text,runs:[text],lang};
   const attached=Object.entries(data.notes).filter(([id])=>text.replace(/\s+/g,'').includes('('+id+')'));
   if(attached.length)wordExtras.set(c.runs,{notes:attached.map(([,s])=>[s])})
 }
 c.edition='Konsoliderad 11.1.2027 · '+CRD27.celex;
 c.source=crdSource(article,CRD27.celex,lang);c.url=linkFor({a:'crd2027-'+key});
 c.warning='Direktiv. Kontrollera nationellt genomförande.';
 return c
}
const crdSearchCache=new Map();
function crdSearch(form,pair,navigate,state){
 const query=$('input',form),lang=$('select',form),result=$('output',form);
 const prev=$('[data-step="-1"]',form),next=$('[data-step="1"]',form);
 const normalize=s=>s.toLocaleLowerCase('sv').replace(/\s+/g,' ').trim();
 let seq=0;
 const clear=()=>{
   for(const m of $$('mark.ft',pair))m.replaceWith(m.textContent);
   pair.normalize();result.textContent='';prev.disabled=next.disabled=true;state=null;seq++
 };
 function move(delta){
   if(!state)return;
   const {hits,term,language}=state;
   state.pos=(state.pos+delta+hits.length)%hits.length;
   const [id,n]=hits[state.pos];
   if($('#crdPart').value!==id)return navigate(id,state);
   const body=$$('.crdText',pair).findLast(e=>e.lang===language);
   if(!body)return;
   const bag=[];
   for(const m of $$('mark.ft',body))m.replaceWith(m.textContent);
   body.normalize();markMatches(body,[term],bag,true);
   const item=bag.filter(m=>!m._continuation)[n];
   result.textContent=(state.pos+1)+' av '+hits.length+' · '+crdLabel(id);
   if(item){
     for(const m of item._parts)m.classList.add('crdCurrent');
     item.scrollIntoView({block:'center',inline:'nearest'})
   }else result.textContent+=' · kontrollera träffen i artikeln';
   prev.disabled=next.disabled=hits.length<2
 }
 form.onsubmit=async e=>{
   e.preventDefault();clear();
   const current=seq,term=normalize(query.value.replace(/^"(.+)"$/,'$1')),language=lang.value;
   if(!term)return;
   result.textContent='Söker …';
   if(language==='en')await ensureEN();
   if(!form.isConnected||current!==seq)return;
   if(!crdSearchCache.has(language)){
     const index=[];
     for(const id of CRD27.order){
       const c=crdCitation(id,language);
       if(!c){result.textContent='Texten saknas för '+crdLabel(id);return}
       const notes=Object.values(CRD27[language][id].notes).join(' ');
       index.push([id,normalize(c.text+' '+notes)])
     }
     crdSearchCache.set(language,index)
   }
   const hits=[];
   for(const [id,text] of crdSearchCache.get(language)){
     let n=0;
     for(let i=text.indexOf(term);i>=0;i=text.indexOf(term,i+term.length))hits.push([id,n++])
   }
   if(!hits.length){result.textContent='Ingen träff i artiklarna eller bilagorna.';return}
   navigate(hits[0][0],{hits,term,language,pos:0})
 };
 query.oninput=lang.onchange=clear;
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);
 form.onkeydown=e=>{
   if(e.key==='F3'&&state){e.preventDefault();e.stopPropagation();move(e.shiftKey?-1:1)}
 };
 if(state){
   query.value=state.term;lang.value=state.language;
   requestAnimationFrame(()=>{if(form.isConnected)move(0)})
 }
 return clear
}
// Från den 11 januari 2027 visas de tre ändrade och sexton nya artiklarna i den
// löpande texten. Ankaret dcrd-47 avser fortfarande den äldre texten, som kan
// fällas ut. Citat och anteckningar på den nya lydelsen görs i jämförelsen.
function crdLines(data){
 const lines=[];
 for(const [id,t] of data.rows){
   const last=lines.at(-1);
   if(last?.[0]===id)last[1]+=(/^(?:\(?[a-z0-9]+\)|\d+\.)$/.test(last[1])?' ':'\n')+t;
   else lines.push([id,t])
 }
 return lines
}
let crdBuilt=false;
function crdTodayText(lang,article){
 const data=CRD27[lang][article],box=document.createElement('div');
 box.className='crdLang';box.lang=lang;
 // De två första raderna är artikelnumret och rubriken.
 const [number,title,...rows]=data.rows,h=document.createElement('h3');
 h.append(number[1],document.createElement('span'));h.lastChild.textContent=title[1];box.append(h);
 for(const [id,line] of crdLines({rows})){
   const p=document.createElement('p');p.dataset.crd=id;p.textContent=line;
   p.style.setProperty('--level',Math.max(0,id.split('-').length-2));box.append(p)
 }
 for(const note of Object.values(data.notes)){
   const p=document.createElement('p');p.className='crdTodayNote';p.textContent=note;box.append(p)
 }
 return box
}
function crdTodayBuild(){
 crdBuilt=true;
 let after=null,entry=null;
 for(const article of CRD27.order){
   const data=CRD27.sv[article],old=document.getElementById('dcrd-'+article);
   const item=$('#toc-dcrd a[href="#dcrd-'+article+'"]')?.parentElement;
   if(data.reuse){after=old||after;entry=item||entry;continue}
   const s=document.createElement('section'),name='<b>Art. '+esc(article)+'</b> '+esc(data.title);
   s.className='crdToday';s.dataset.article=article;
   s.innerHTML='<p class="crdTodayInfo">'+(old?'Ändrad':'Ny')+' från den 11 januari 2027 · <a href="#crd2027-'+article+'">'+(old?'Jämför, citera eller anteckna':'Citera eller anteckna')+'</a></p>';
   s.append(crdTodayText('sv',article),crdTodayText('en',article));
   if(old){
     old.before(s);old.classList.add('crdPast');after=old;
     const b=document.createElement('button');b.type='button';b.className='mod crdPastHead';
     b.innerHTML='<span class="crdShow">Visa</span><span class="crdHide">Dölj</span> artikel '+article+' till och med den 10 januari 2027';
     old.prepend(b);
     if(item){
       const a=$('a',item);
       a.innerHTML='<span class="crdBefore">'+a.innerHTML+'</span><span class="crdAfter">'+name+'</span>';entry=item
     }
   }else{
     after.after(s);after=s;
     const li=document.createElement('li');li.className='ta lv2 crdAfter';
     li.innerHTML='<a href="#crd2027-'+article+'" data-crd="'+article+'">'+name+'</a>';
     entry?.after(li);entry=li
   }
 }
 const p=document.createElement('p');p.className='crdTodayHead';
 p.innerHTML='Lydelse från den 11 januari 2027 · svensk språkversion. Artiklarna 21c, 47 och 48 är ändrade och 48a–48j och 48m–48r är nya. Övriga artiklar har samma ordalydelse som den 11 juli 2026. De nya kapitelrubrikerna i avdelning VI finns på <a href="https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+CRD27.celex+'" target="_blank" rel="noopener">EUR-Lex</a>.';
 const version=$('#dcrd-top .ver'),link=$('#dcrd-top .links a[href*="'+CRD27.prior+'"]');
 version.classList.add('crdBefore');version.after(p);
 const current=link.cloneNode(true);
 current.href=link.href.replace(CRD27.prior,CRD27.celex);current.className='crdAfter';
 link.classList.add('crdBefore');link.after(current);
 document.addEventListener('click',e=>{
   const b=e.target.closest?.('.crdPastHead'),a=e.target.closest?.('a[data-crd]');
   if(b)b.closest('.art').classList.toggle('crdOpen');
   if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();e.stopPropagation();
   const right=!!a.closest('#rightSide');
   if(locks[+right])return toast('Lås upp läsrutan först.');
   place($(right?'#spbody':'#doc-dcrd').querySelector('.crdToday[data-article="'+a.dataset.crd+'"]'),right);
   if(!splitDesktop.matches)right?spSetToc(false):showLeftSide(false)
 },true)
}
function crdTodaySync(){
 const now=crdNow();
 if(now&&!crdBuilt){
   crdTodayBuild();
   if(splitOn()&&SPK==='dcrd')spRender('dcrd',spTop(),true)
 }
 document.body.classList.toggle('crdnow',now)
}
// Målet i den nya lydelsen. Punkter som bara finns i den äldre texten öppnas där.
function crdTodayTarget(el){
 if(!crdNow()||!crdPast(el.id))return null;
 const key=originalId(el).slice(5),s=el.closest('.art')?.previousElementSibling;
 if(!s?.matches('.crdToday'))return null;
 return key===s.dataset.article?s:$('[data-crd="'+CSS.escape(key)+'"]',s)
}
// Läsläget i de nya artiklarna följer med när spaltbredden ändras.
function crdPoint(el,offset){
 const s=el.closest('.crdToday');
 return {article:s.dataset.article,row:$$('h3,p',s).indexOf(el),offset}
}
function crdRow({article,row},right){
 const s=$(right?'#spbody':'#doc-dcrd')?.querySelector('.crdToday[data-article="'+article+'"]');
 return s&&($$('h3,p',s)[row]||s)
}
function crdNeighbour(section){
 if(section.nextElementSibling?.matches('.crdPast'))return section.nextElementSibling;
 let n=section;
 while(n&&!n.matches('.art'))n=n.previousElementSibling;
 return n
}
function crdTodayHits(spec,docs,filter,english){
 if(!crdNow()||docs.length&&!docs.includes('dcrd')||filter.type&&filter.type!=='dir'||filter.range)return;
 const found=CRD27.order.filter(a=>!CRD27.sv[a].reuse&&(english?['sv','en']:['sv']).some(l=>{
   const data=CRD27[l][a],body=data.rows.map(([,s])=>s).join(' ');
   const part=filter.where==='head'?data.title:filter.where==='both'?data.title+' '+body:body;
   return matchText(part.replace(/\s+/g,' ').toLowerCase(),spec)
 }));
 if(!found.length)return;
 const p=document.createElement('p');p.className='crdTodayHits';
 p.innerHTML='CRD från den 11 januari 2027 · träff i artikel '+found.map(a=>'<a href="#crd2027-'+a+'">'+a+'</a>').join(', ');
 $('#ftTotal').after(p)
}
function showCrdComparison(key,search=null){
 const article=key.split('-')[0],targets=crdTargets(article);
 if(!targets.includes(key)){
   toast('Det målet finns inte i CRD-jämförelsen. Kontrollera konsolideringen 11.1.2027 på EUR-Lex.');return false
 }
 if(!DOC[active])go('dcrd-top');
 const page=modal('CRD · direktiv 2013/36/EU','<div id="crdCompare">'+
   '<div class="row"><select id="crdArticle" aria-label="Artikel eller bilaga"></select>'+
   '<select id="crdPart" aria-label="Punkt eller led"></select>'+
   '<select id="crdLanguage" aria-label="Språk"><option value="sv">Svenska</option><option value="en">Engelska</option><option value="both">SV och EN 2027</option></select></div>'+
   '<details id="crdTools"><summary>Sök i CRD 2027 och anteckna</summary>'+
   '<form class="row"><input type="search" maxlength="300" aria-label="Ord eller fras i CRD 2027" placeholder="Ord eller fras">'+
   '<select aria-label="Sökspråk"><option value="sv">SV</option><option value="en">EN</option></select>'+
   '<button>Sök</button><button type="button" data-step="-1" disabled>Föregående</button>'+
   '<button type="button" data-step="1" disabled>Nästa</button><output aria-live="polite"></output></form>'+
   '<button type="button" id="crdNote"></button></details>'+
   '<p id="crdInfo"></p><div class="crdPair"></div>'+
   '<p class="caveat">Artiklar och bilagor ur konsolideringen den 11 januari 2027. Kontrollera tillämpningsdag och nationellt genomförande. '+
   '<a href="https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:32024L1619" target="_blank" rel="noopener">Ändringsdirektiv (EU) 2024/1619</a>.</p>'+
   '<details><summary>Vad ingår?</summary>Jämförelsen omfattar 206 artiklar och två bilagor. Sedan 11 juli 2026 har 16 artiklar tillkommit och tre ändrats. '+
   'Enbart notnumren har ändrats i artikel '+CRD27.renumbered.filter(a=>a!=='bI').join(', ')+' och bilaga I. '+
   '<a href="https://eur-lex.europa.eu/legal-content/SV/TXT/HTML/?uri=CELEX:'+CRD27.celex+'" target="_blank" rel="noopener">Hela texten på EUR-Lex</a>.</details></div>');
 const art=$('#crdArticle'),part=$('#crdPart'),language=$('#crdLanguage'),pair=$('.crdPair',page);
 for(const a of CRD27.order)art.add(new Option((a.startsWith('b')?'':a+' · ')+CRD27.sv[a].title,a));
 art.value=article;
 for(const id of targets)part.add(new Option(crdLabel(id),id));
 part.value=key;
 const {added,reuse,renumbered}=CRD27.sv[article];
 language.value=search?'both':added?'both':'sv';
 const source=(code,lang)=>crdSource(article,code,lang);
 const note={id:'dcrd-'+key,edition:'source:'+CRD27.celex,day:'2027-01-11',v:''};
 const annotate=$('#crdNote');
 annotate.dataset.key=noteStore.key(note);
 annotate.textContent=NOTES[annotate.dataset.key]?'Redigera anteckning · 2027':'Anteckna · 2027';
 annotate.onclick=()=>openNote(note.id,annotate.getBoundingClientRect().left,84,CV,note.day,note);
 function column(lang,future){
   const section=document.createElement('section'),tag=lang.toUpperCase();
   const date=future?'11.1.2027':'11.7.2026',celex=future?CRD27.celex:CRD27.prior;
   section.innerHTML='<h3>'+date+' · '+tag+'</h3><div class="crdText" tabindex="0" lang="'+lang+'"></div>'+
     '<div class="row"><a href="'+source(celex,lang)+'" target="_blank" rel="noopener">EUR-Lex '+tag+'</a></div>';
   pair.append(section);
   const body=$('.crdText',section),buttons=$('.row',section);
   body.setAttribute('aria-label','CRD '+date+' '+tag);
   const line=(t,marked=false)=>{
     const p=document.createElement('p');p.textContent=t;if(marked)p.className='selected';body.append(p)
   };
   const data=CRD27[lang][article];
   if(reuse){
     const render=()=>{
       if(!body.isConnected)return;
       const c=future?crdCitation(key,lang):citation('dcrd-'+key,CV,lang,'2026-07-11');
       if(!c){line('Texten saknas. Öppna originalet.');return}
       const out=document.createElement('div');
       out.innerHTML=crdMarkup(c);
       if(key!==article)out.className='selected';
       body.append(out);
       for(const runs of wordExtras.get(c.runs)?.notes||[]){
         const note=document.createElement('p');note.innerHTML=richText(runs);body.append(note)
       }
       if(future)actions(c)
     };
     if(lang==='en'&&!ENP.dcrd)ensureEN().then(render);else render();
     return
   }
   if(!future){
     const render=()=>{
       if(!body.isConnected)return;
       const c=citation('dcrd-'+article,CV,lang,'2026-07-11');
       line(c?.text||'Texten saknas. Öppna originalet.')
     };
     if(lang==='en')ensureEN().then(render);else render();
     return
   }
   const match=id=>id===key||id.startsWith(key+'-');
   for(const [id,text] of crdLines(data))line(text,key!==article&&match(id));
   const notes=Object.values(data.notes);
   for(const note of notes)line(note);
   requestAnimationFrame(()=>{
     const p=$('.selected',body);
     if(p)body.scrollTop+=p.getBoundingClientRect().top-body.getBoundingClientRect().top-10
   });
   actions(crdCitation(key,lang));
   function actions(c){
     const action=(title,fn)=>{
       const b=document.createElement('button');b.textContent=title;b.onclick=fn;buttons.append(b)
     };
     action('Kopiera citat',async()=>{
       try{await copyFormatted(citationText(c),citationHTML(c));toast('Citatet är kopierat.')}
       catch{toast('Urklippet är inte åtkomligt. Använd Word eller markera texten.')}
     });
     action('Word',()=>exportDocx([citationItem(c)],'Citat ur rättskälla',false))
   }
 }
 function draw(){
   pair.replaceChildren();
   const both=language.value==='both',lang=language.value;
   $('#crdInfo').textContent=crdLabel(key)+(added?' finns inte i konsolideringen den 11 juli 2026.':
     both?' · Två språk i samma lydelse.':renumbered?' · Ändrad notnumrering.':
     reuse?' · Samma ordalydelse.':' · Den äldre lydelsen visas på artikelnivå.')+
     ' Kopiera och Word gäller vald nivå den 11 januari 2027.';
   if(both){column('sv',true);column('en',true)}
   else{if(!added)column(lang,false);column(lang,true)}
 }
 function navigate(value,state=null){
   const lang=language.value;
   history.replaceState(null,'','#crd2027-'+value);
   showCrdComparison(value,state);
   if(state){
     $('#crdTools').open=true;$('#crdTools input').focus({preventScroll:true});return
   }
   const select=$('#crdLanguage');if(select.value!==lang){select.value=lang;select.onchange()}
   $('#crdPart').focus({preventScroll:true})
 }
 draw();
 const clear=crdSearch($('#crdTools form'),pair,navigate,search);
 art.onchange=()=>navigate(art.value);part.onchange=()=>navigate(part.value);language.onchange=()=>{clear();draw()};
 return true
}
function onlyView(){
 const left=readingPoint(),right=splitOn()?readingPoint(true):null;
 const view={v:CV,a:legalID(left?.id)?left.id:DOC[active]?active+'-top':'start',sv:parOn()?1:0};
 if(right&&legalID(right.id,SPV)){view.b=right.id;view.w=SPV}
 if(CMP)view.c=CMP;if(asAt)view.d=asAt;
 if(view.sv&&(left?.en||right?.en))view.en=(left?.en?'l':'')+(right?.en?'r':'');
 const pinKeys=$$('#pinlist .card').reverse().map(encodePin).filter(Boolean);
 if(pinKeys.length)view.p=pinKeys.join(',');
 if(DOC[active])toolsUI?.describe(view,left,right);
 return view
}
function linkFor(view,root=publicRoot){
 const u=new URL(root);u.search='';u.hash=view.a==='start'?'start':view.a;
 if(bankratt&&(root===location.href||Object.hasOwn(portalActs,splitId(view.a)?.doc)))u.searchParams.set('portal','bankratt');
 for(const k of ['v','sv','b','w','c','p','en','d','lx','rx','ui','ol','or'])if(view[k]!==undefined&&view[k]!=='')u.searchParams.set(k,view[k]);
 if(view.d&&dateVersion(view.d)&&dateVersion(view.d).v!==view.v)u.searchParams.set('compareDay','1');
 return u.href
}
function parseView(url){
 let u,id;try{
   u=new URL(url,publicRoot);
   if(u.protocol==='file:'&&u.hash.startsWith('#?'))u=new URL(u.hash.slice(1),u);
   id=decodeURIComponent(u.hash.slice(1))
 }catch{return null}
 const p=u.searchParams;
 if(!p.has('v')||!Object.hasOwn(VLAB,p.get('v')))return null;
 const v={a:id||'start',v:p.get('v'),sv:p.get('sv')==='1'?1:0};
 if(dateVersion(p.get('d'))&&(dateVersion(p.get('d')).v===v.v||p.get('compareDay')==='1'))v.d=p.get('d');
 if(v.a!=='start'&&!legalID(v.a,v.v)&&!(asDoc(v.a)==='gdod'&&glUnit(v.a,v.d||'')))return null;
 if(legalID(p.get('b'),Object.hasOwn(VLAB,p.get('w'))?p.get('w'):v.v)||(asDoc(p.get('b'))==='gdod'&&glUnit(p.get('b'),v.d||''))){v.b=p.get('b');v.w=Object.hasOwn(VLAB,p.get('w'))?p.get('w'):v.v}
 if(Object.hasOwn(VLAB,p.get('c')))v.c=p.get('c');
 if(v.sv&&['l','r','lr'].includes(p.get('en')))v.en=p.get('en');
 if(p.has('p'))v.p=p.get('p').split(',').filter(x=>parsePin(x,v.d)).join(',');
 toolsUI?.validate(v,p);return v
}
let readingLang=null;
let viewSequence=0;
function restoreView(v,loaded=false){
 if(!v)return;
 const request=++viewSequence;
 if(!loaded&&(v.p?.includes('~en~')||v.en)&&!ENP.crr){
   return ensureEN().then(()=>{if(request===viewSequence)restoreView(v,true)})
 }
 if(splitOn())setSplit(false);
 clearPins();showPins(false);
 $('#linkRTS').checked=false;
 const changing=asAt!==(v.d||'');asAt=v.d||'';swapGL(earlier(asAt));$('#bdate').textContent=asAt?fmtD(asAt)+' · datum':'Datum';
 if(v.v!==CV||changing){
   setVersion(v.v);
   if($('#qf').value.trim()&&!$('#bresults').hidden){
     const hidden=$('#results').hidden;ftRun(true);if(hidden)$('#backtoc').click()
   }
 }
 dateNotice();
 if(v.c!==CMP)setCompare(v.c||'');
 if(parOn()!==!!v.sv)setPar(!!v.sv,false);
 if(v.a==='start')openStart();else showDoc(asDoc(v.a));
 if(v.b){SPWanted=v.w;setSplit(true,asDoc(v.b),true)}
 if(v.p)for(const item of v.p.split(','))restorePin(item,v.d);
 toolsUI?.layout(v);
 if(v.a!=='start')go(v.a,{offset:v.lx??11});
 if(v.b)spScroll(v.b,v.rx??11);
 if(v.en?.includes('l'))restoreReading({id:v.a,offset:v.lx??11,en:true});
 if(v.b&&v.en?.includes('r'))restoreReading({id:v.b,offset:v.rx??11,en:true},true);
 toolsUI?.restored(v);dateNotice()
}
function shareDialog(){
 const view=onlyView(),u=linkFor(view);
 const m=modal('Spara eller dela läsvy','<p>Länken innehåller läspositioner, lydelser, språk, panelval och fästa enskilda bestämmelser. Radbrytningar kan skilja sig mellan skärmar. Anteckningar, bokmärken och sökord stannar på enheten.</p><p id="who"></p><label>Direktlänk<textarea id="linkValue" rows="4" readonly></textarea></label><div class="row"><button id="copyView">Kopiera länk</button><button id="saveView">Spara på enheten</button></div><div id="viewList"></div>');
 $('#who').textContent=[view.a,view.b].filter(Boolean).map(id=>id==='start'?'Startsidan':SHORT[asDoc(id)]+' · '+label(id)).join('  |  ');
 $('#linkValue').value=u;$('#copyView').onclick=()=>copy(u);
 let vs;try{vs=JSON.parse(store.get('views','[]'));if(!Array.isArray(vs))throw Error()}catch{$('#saveView').disabled=true;$('#viewList').textContent='Gamla vyer kunde inte läsas. Inget har skrivits över.';return}function list(){
   const root=$('#viewList');root.replaceChildren();
   vs.forEach((url,i)=>{const a=parseView(url);if(!a)return;
    const r=document.createElement('p'),b=document.createElement('button'),x=document.createElement('button');
    b.textContent=(SHORT[asDoc(a.a)]||'Start')+' '+(a.a==='start'?'':label(a.a))+' · '+VLAB[a.v].label+(a.d?' · '+fmtD(a.d):'')+(a.b?' | '+SHORT[asDoc(a.b)]+' '+label(a.b):'');
    b.onclick=()=>{$('#action').close();restoreView(a);replaceViewURL(a)};
    x.textContent='Ta bort';x.onclick=()=>{vs.splice(i,1);store.set('views',JSON.stringify(vs));list()};r.append(b,' ',x);root.append(r)
   })
 }
 $('#saveView').onclick=()=>{if(!vs.includes(u))vs.unshift(u);if(!store.set('views',JSON.stringify(vs)))return toast('Kunde inte spara');list()};list()
}
function originalJournal(id){
 return /^[^-]+-s\d+$/.test(id)||/^(?:d183|d598|i100)-(?:ingress|beslut|noter|slut)$/.test(id)
}
function sourceLink(id,v,lang,day=asAt){
 if(asDoc(id)==='gdod')return DATES.glurl+(earlier(day)?'?version=2016':'');
 const k=asDoc(id),m=DOC[k]||EXTD[k],oj=originalJournal(id);
 if(!m)return '';
 if(k==='ecb'){
   const page=/^ecb-p(\d+)/.exec(artOf(id)||id);
   return $('#ecb-top a[href^="https:"]').href+(page?'#page='+page[1]:'');
 }
 const celex=oj?m.celex:k==='crr'?VLAB[v].cons:m.cons||m.celex;
 return celex?'https://eur-lex.europa.eu/legal-content/'+lang.toUpperCase()+'/TXT/?uri=CELEX:'+celex:($$('#'+k+'-top a[href^="https:"]')[lang==='en'&&m.lang!=='en'&&k!=='gdod'?1:0]?.href||document.querySelector('#'+k+'-top a[href^="https:"]')?.href||'')
}
function dateGap(k,day){
 const period=DATES.info[k];
 return !!(day&&period&&(day<period[0]||period[1]&&day>period[1]))
}
function sourceDate(k,day,v,id){
 const past=crdPast(id)&&crdNow(day)?'Texten gällde till och med den 10 januari 2027. Artikeln är ändrad från den 11 januari 2027.':'';
 if(!day||!DATES.info[k])return {label:'',issue:past,late:'',warning:past};
 const label='Frågedatum '+fmtD(day);
 const same=crdArticle(id)?.reuse&&crdNow(day);
 const gap=dateGap(k,day)&&!same,mismatch=k==='crr'&&v&&v!==dateVersion(day)?.v;
 const issue=past?past:gap?'Rätt lydelse saknas för '+fmtD(day)+'. Texten återges endast som referensmaterial.':
   mismatch?'Den valda CRR-lydelsen avviker från frågedatumet. Texten återges endast som referensmaterial.':'';
 const checkDay=DOC[k]?.unitLabels?'2026-12-20':DATES.checked;
 const late=day>checkDay?'Efter kontrolldagen '+fmtD(checkDay)+'. Kontrollera senare ändringar.':'';
 const directive=k==='dcrd'?'Direktiv. Kontrollera nationellt genomförande.':'';
 return {label,issue,late,warning:[issue,late,directive].filter(Boolean).join(' ')}
}
function editionName(k,v,day,id,oj=false){
 if(oj||originalJournal(id))return 'Grundakt · EUT';
 if(k==='crr')return 'CRR · '+fmtD(VLAB[v].frm);
 if(k==='gdod')return earlier(day)?'Före 19.10.2026':'Från 19.10.2026';
 return DOC[k].version.split(' (')[0]
}
function addEditionWarning(host,text){
 const tag=document.createElement('span');tag.className='editionWarning';tag.textContent=text;
 host.insertBefore(tag,host.querySelector(':scope > .rs,:scope > small,:scope > .sn'))
}
// Måltexten kan höra till en annan källa eller CRR-lydelse än den öppna artikeln.
function resultEdition(host,id,v,day=asAt){
 const k=asDoc(id);
 if(!DOC[k])return;
 const status=sourceDate(k,day,v,id);
 if(!status.issue&&!status.late)return;
 const edition=editionName(k,v,day,id);
 const shown=[edition,k==='crr'?status.label:''].filter(Boolean).join(' · ');
 addEditionWarning(host,[status.issue,shown.replace(/\.?$/,'.'),status.late].filter(Boolean).join(' '))
}
function citationText(c){
 const head=c.ref+' · '+c.edition+' · '+c.lang.toUpperCase();
 return (c.warning?c.warning+'\n\n':'')+[c.text,'',head,...citationLinks(c)].join('\n')
}
function citationLinks(c){return [c.source,c.amendment,c.url].filter(Boolean)}
function citationItem(c){
 return {label:c.ref,sub:c.edition+' · '+c.lang.toUpperCase(),warning:c.warning,runs:c.runs,links:citationLinks(c)}
}
function citationHTML(c,onlyText=false){
 const warning=c.warning?'<p class="quoteWarning"><strong>'+esc(c.warning)+'</strong></p>':'';
 const quote='<blockquote>'+richText(c.runs)+'</blockquote>';
 const meta='<p><strong>'+esc(c.ref)+'</strong> · '+esc(c.edition)+' · '+c.lang.toUpperCase()+'</p>';
 const links='<p><a href="'+esc(c.source)+'" target="_blank" rel="noopener">Original</a> · '+
   (c.amendment?'<a href="'+esc(c.amendment)+'" target="_blank" rel="noopener">Ändringspunkt</a> · ':'')+
   '<a href="'+esc(c.url)+'" target="_blank" rel="noopener">Läsaren</a></p>';
 return warning+quote+(onlyText&&!c.warning?'':meta+links)
}
async function copyFormatted(text,html){
 if(html&&window.ClipboardItem&&navigator.clipboard?.write){
   await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);
   return true
 }
 await navigator.clipboard.writeText(text);
 return false
}
function citation(id,v=CV,lang='sv',day=asAt,comparison=null){
 if(!id||!DOC[asDoc(id)])return null;
 const k=asDoc(id),m=DOC[k]||EXTD[k],oj=originalJournal(id);
 const actual=m.lang==='en'?'en':lang,base=k==='gdod'?glUnit(id,day):byVersion(id,v);
 if(!base||!inVer(base,v)||!base.closest('.art,.rct'))return null;
 const en=actual==='en'&&m.lang!=='en'?enEl(id,v,day):null;
 if(actual==='en'&&m.lang!=='en'&&!en?.exact)return null;
 const el=en?.el||base;
 const section=document.createElement('div');
 const blocks=ecbMap?.points.get(id)?.blocks||paraGroup(el);
 blocks.forEach(n=>section.append(stripIds(n.cloneNode(true))));
 $$('[data-vn]',section).filter(e=>!inVer(e,v)).forEach(e=>e.remove());
 $$('.cp,.cpen,.chips,button,.mod,.enside,.note,.ctxp,.citation-tool,.amd,.amold,.ecb-page',section).forEach(e=>e.remove());
 const structure=section.querySelector('table,a.fnr')?citationStructure(section,v,comparison):null;
 const content=quoteContent(section),status=sourceDate(k,day,v,id);
 if(structure)wordExtras.set(content.runs,structure);
 const version=k==='gdod'?glLabel(earlier(day))+' · egen sammanställning':oj?'Grundakt · EUT '+m.celex:k==='crr'?'Konsoliderad '+fmtD(VLAB[v].frm)+' · '+VLAB[v].cons:m.version;
 const edition=[version,status.label].filter(Boolean).join(' · ');
 const ref=k==='gdod'?formalRef(id).replace(FORMAL.gdod,earlier(day)?glRef.replace(', ändrade genom EBA/GL/2026/05',''):glRef):formalRef(id);
 const dated=dateVersion(day)?.v,linkVersion=k==='crr'?v:dated||v;
 const source=k==='gdod'?glPDF[actual]:sourceLink(id,v,actual,day);
 const url=linkFor({a:id,v:linkVersion,sv:actual==='en'?1:0,en:actual==='en'?'l':'',d:dated?day:''});
 const change=k==='gdod'&&!earlier(day)&&glChanges.find(r=>r.id&&(
   id===r.id||id.startsWith(r.id+'-')||r.id.startsWith(id+'-')));
 const amendment=change?changePDF[actual]+'#page='+change[actual+'Page']:'';
 const deleted=change?.info==='Utgår'&&/\[(Utgår|Deleted)\]/.test(content.text)?
   'Markeringen inom hakparentes är redaktionell. Se punkt '+change[actual]+' i ändringsriktlinjerna ('+actual.toUpperCase()+').':'';
 const warning=[status.warning,languageNotice(id,v),deleted].filter(Boolean).join(' ');
 const c={...content,ref,edition,source,amendment,url,lang:actual,warning};
 c.full=citationText(c);return c
}
async function citationDialog(id,v=CV,lang='sv',selection=null,day=selection?.day??asAt){
 if(!id||!DOC[asDoc(id)])return;
 await ensureEN();const base=asDoc(id)==='gdod'?glUnit(id,day):byVersion(id,v);
 if(!base)return toast('Målet saknas i den valda lydelsen');
 const art=base.closest('.art,.rct');if(!art)return toast('Välj en artikel, ett skäl eller en punkt');
 const page=modal('Kopiera bestämmelse','<div class="row"><select aria-label="Bestämmelse" id="citeId"></select><select id="citeLang" aria-label="Språk"><option value="sv">SV</option><option value="en">EN</option></select></div><textarea rows="9" readonly aria-label="Förhandsvisning" id="citePreview"></textarea><div hidden tabindex="0" aria-label="Förhandsvisning med formatering" id="citeRich"></div><div class="row" id="citeActions"></div><p id="citeWarn" role="status"></p>');
 const sel=$('#citeId'),l=$('#citeLang');if(DOC[asDoc(id)]?.lang==='en'){l.value='en';l.disabled=true;lang='en'}
 for(const e of [art,...$$('[id]',art)])if(splitId(e.id)&&!e.closest('.enside')&&!e.id.includes('-fn-')&&inVer(e,v))sel.add(new Option(label(e.id),e.id));
 sel.value=id;l.value=lang;
 const redraw=()=>{
   const c=citation(sel.value,v,l.value,day),box=$('#citeActions');box.replaceChildren();
   if(c)toolsUI?.format(c,sel.value,v,selection);
   const plain=$('#citePreview'),rich=$('#citeRich'),warn=$('#citeWarn');
   const formatted=c?.warning||c?.runs.some(r=>r.src||r.script),pictures=c?.runs.some(r=>r.src);
   plain.value=c?.full||'Exakt text saknas i valt språk eller vald lydelse. Kontrollera originalet.';
   rich.hidden=!formatted;plain.hidden=!!formatted;
   rich.innerHTML=formatted?citationHTML(c):'';
   const hint=pictures?'Formler och figurer är bilder. Hämta Word-filen för att bevara dem. I ren text markeras deras plats.':EBAD.has(asDoc(id))?'Kontrollera citatet mot EBA:s original.':art.querySelector('img,table')?'Kontrollera tabeller och formler mot originalet.':'';
   warn.textContent=[hint,wordExtras.get(c?.runs)?.notes.length?'Källans fotnoter följer med efter texten i Word.':''].filter(Boolean).join(' ');
   if(!c)return;
   const reference=c.warning?[c.warning,c.ref+' · '+c.edition].join('\n'):c.ref;
   for(const [name,value] of [['Hänvisning',reference],['Ordalydelse',c.warning?c.full:c.text],['Citat med källa',c.full],['Direktlänk',c.url],['Till Word',c.full]]){
     const b=document.createElement('button');b.textContent=name;box.append(b);
     b.onclick=async()=>{try{
       const html=name==='Till Word'||formatted&&['Citat med källa','Ordalydelse'].includes(name);
       const richCopy=await copyFormatted(value,html?citationHTML(c,name==='Ordalydelse'):'');
       warn.textContent='Kopierat • '+name+(html&&!richCopy&&pictures?'. Endast ren text kopierades.': '')+(pictures?' '+hint:'')
     }catch{
       rich.hidden=true;plain.hidden=false;plain.value=value;plain.select();
       warn.textContent='Kopiera den markerade texten manuellt. '+hint
     }}
   }
   const download=document.createElement('button');download.id='citeDocx';download.textContent='Hämta Word-fil';
   download.onclick=()=>exportDocx([citationItem(c)],'Citat ur rättskälla',false);box.append(download);
   for(const [name,fn] of [['Till arbetsyta',()=>{
     const excerpt=selection&&c.runs===selection.runs?c.text:'';
     if(excerpt&&!workExcerpt(citation(sel.value,v,l.value,day),excerpt)){
       warn.textContent='Markeringen går inte att verifiera i källan. Välj ett sammanhängande textavsnitt.';return
     }
     workDialog({id:sel.value,v,day,lang:c.lang,excerpt})
    }],['Källkedja',()=>researchLinks(sel.value,v)]]){
    const b=document.createElement('button');b.textContent=name;b.onclick=fn;box.append(b)
   }
 };sel.onchange=l.onchange=redraw;
 toolsUI?.citeOptions(page,sel,l,v,redraw,selection,day);redraw()
}
const paneJournal=[[],[]],cursor=[-1,-1],locks=[false,false];let travel=false;
function remember(i,id,offset=11){
 const v=i?spVersion():CV,last=paneJournal[i][cursor[i]],day=asAt;
 if(travel||!legalID(id,v)||!inVer(byVersion(id,v),v))return;
 if(last?.id===id&&last.v===v&&last.day===day&&last.offset===offset)return;
 paneJournal[i].splice(++cursor[i]);paneJournal[i].push({id,v,offset,day});
 if(paneJournal[i].length>120){paneJournal[i].shift();cursor[i]--}
 toolsUI?.cache();
}
function jumpHistory(i,delta){
 const n=cursor[i]+delta,entry=paneJournal[i][n];if(!entry||locks[i])return;
 cursor[i]=n;travel=true;
 try{
   if(asDoc(entry.id)==='gdod'&&earlier(asAt)!==earlier(entry.day)&&!pickDate(entry.day))return;
   if(i){SPWanted=entry.v;spRender(asDoc(entry.id),null);spScroll(entry.id,entry.offset)}
   else{if(entry.v!==CV)setVersion(entry.v,true,false);go(entry.id,{offset:entry.offset})}
   writeReadingAddress()
 }finally{travel=false}
}
function otherSide(id,right){
 if(!legalID(id))return toast('Målet finns inte i den här utgåvan.');
 if(!splitOn())setSplit(true,asDoc(id));
 if(right)leftGo(id);else spGo(id)
}
let syncScroll=false,syncTimer=0;
function pairScroll(right){
 if(!syncScroll||!splitOn()||active!==SPK||locks.some(Boolean)||performance.now()<syncTimer)return;
 const p=readingPoint(right);if(!p)return;
 const el=right?leftLookup(p.id):spLookup(p.id);if(!el)return;
 const dy=el.getBoundingClientRect().top-anchorTop(!right)-p.offset;
 if(Math.abs(dy)<2)return;syncTimer=performance.now()+120;
 scrollRoot(!right).scrollBy({top:dy,behavior:'instant'})
}
function deskInit(){
 document.body.insertAdjacentHTML('beforeend','<dialog id="action" aria-labelledby="actionTitle"><div class="dh"><b id="actionTitle"></b><button class="x2" type="button" id="actionClose">Stäng</button></div><div class="dbody" id="actionBody"></div></dialog>');
 document.addEventListener('click',e=>{const a=e.target.closest('a.x[href^="#"]');if(touchPointer||!e.shiftKey||!a||!legalID(a.hash.slice(1)))return;e.preventDefault();e.stopImmediatePropagation();otherSide(a.hash.slice(1),!!a.closest('#spbody'))},true);
 $('#actionClose').onclick=()=>$('#action').close();
 $('#action').addEventListener('close',()=>{
   if($('#crdCompare')&&location.hash.startsWith('#crd2027-'))replaceViewURL(onlyView())
   if($('#ebaPages')&&location.hash.startsWith('#ebapdf-'))replaceViewURL(onlyView())
   if(location.hash.startsWith('#ecb-find-')&&$('#action :is(#ecb-topic,#ecb-map)'))replaceViewURL(onlyView())
 });
 $('#dcrd-top .links').insertAdjacentHTML('beforeend',' · <a href="#crd2027-21c">Jämför med 11.1.2027 · 206 artiklar och två bilagor</a>');
 $('#bshare').onclick=shareDialog;
 $('#bwork').onclick=()=>workDialog();
 $('#bresearch').onclick=()=>researchLinks(DOC[active]?readingPoint()?.id||'':'');
 $('#infobody').insertAdjacentHTML('afterbegin','<div class="row"><button id="infoDates">Datum och kommande regler</button><button id="infoQuality">Kvalitetsrapport</button><button id="infoResearch">Källregister</button></div><p>Under Verktyg hittar du Arbetsytor. Deras säkerhetskopior är separata från Anteckningar. Välj Bara rättskällor för export utan egna uppgifter.</p>');
 $('#infoQuality').onclick=()=>{$('#dinfo').close();quality()};
 $('#infoResearch').onclick=()=>{$('#dinfo').close();researchLinks()};
 $('#bcite').onclick=()=>{const p=readingPoint();const id=p?.id||decodeURIComponent(location.hash.slice(1));if(!legalID(id)||!byVersion(id)?.closest('.art,.rct'))return toast('Öppna en bestämmelse först');citationDialog(id)};
 $('#bmore').onclick=()=>toggleControls(()=>{const b=$('#bmore'),on=document.body.classList.toggle('moreTools');b.setAttribute('aria-expanded',on)});
 // Undvik att i samma layoutpass observera och ändra en höjd som påverkar
 // läsrutorna. Mät efter ändrade knappar, läsläge eller färdigladdade typsnitt.
 let heightFrame=0;
 const refreshHeight=()=>{
   if(!heightFrame)heightFrame=requestAnimationFrame(()=>{heightFrame=0;setBarH()})
 };
 const barChanges=new MutationObserver(refreshHeight);
 barChanges.observe($('#bar'),{subtree:true,attributes:true,childList:true,characterData:true});
 barChanges.observe(document.body,{attributes:true,attributeFilter:['class']});
 document.fonts?.addEventListener('loadingdone',refreshHeight);
 for(const [i,head] of [$('#lefttools .sphead'),$('#split .sphead')].entries()){
   const tools=document.createElement('div');tools.className='paneTools';
   for(const [name,title,fn] of [['←','Tillbaka',()=>jumpHistory(i,-1)],['→','Framåt',()=>jumpHistory(i,1)],['Lås','Lås läsposition',b=>{locks[i]=!locks[i];b.textContent=locks[i]?'Lås upp':'Lås';b.setAttribute('aria-pressed',locks[i]);document.body.classList.toggle(i?'lockR':'lockL',locks[i]);for(const x of $$(i?'#spdoc,#spver,#spq,#spqf':'#lpdoc,#lpver,#lpq,#lpqf'))x.disabled=locks[i]}],['Citat','Kopiera vid läsposition',()=>{const p=readingPoint(!!i);if(p)citationDialog(p.id,i?SPV:CV)}]]){
     const b=document.createElement('button');b.textContent=name;b.title=title;b.setAttribute('aria-label',title);b.onclick=()=>fn(b);tools.append(b)
   }
   $('.paneActions',head).append(tools)
 }
 $('#bsync').onclick=()=>{syncScroll=!syncScroll;$('#bsync').setAttribute('aria-pressed',syncScroll);if(syncScroll&&active!==SPK)toast('Synkronisering kräver samma rättskälla i båda rutorna.')};
 $('#ratio').oninput=e=>{const a=Number(e.target.value);document.body.style.setProperty('--first',a+'fr');document.body.style.setProperty('--second',(100-a)+'fr')};
 for(const root of [window,$('#content')])root.addEventListener('scroll',()=>{
   if(root===scrollRoot(false)){pairScroll(false);cachePosition(false)}
 },{passive:true});
 $('#spbody').addEventListener('scroll',()=>{pairScroll(true);cachePosition(true)},{passive:true});
 document.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='c'&&!e.target.closest('input,textarea')){const t=lastMouse.t,id=pointedId(t);if(id){e.preventDefault();citationDialog(id,contextVersionFor(t))}}});
}


/* Fördjupningar och källkedjor. Alla texter i registret är redaktionella. */
// Behåll granskade data oförändrade i arkivet. Den gamla navigeringsanvisningen ersätts av en länk i guiden.
const maps=RESEARCH.maps.map(([key,title,summary,...steps])=>[key,title,summary,
 ...steps.map(([name,reason,...refs])=>[name,reason.replace(' Se huvudkartan för beräkning och övriga utfall.',''),...refs])]);
const {sources}=RESEARCH, dateNote='Kontrollerat 12 december 2026';
const srcTag=key=>{const [kind,title,when,note,url]=sources[key];return '<p class="sourceRow"><small>'+esc(kind)+' · '+esc(when)+'</small><br><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+' ↗</a><br>'+esc(note)+'</p>'};
const actLabel=id=>(SHORT[asDoc(id)]||EXTD[asDoc(id)]?.name||'')+' '+label(id);
const tmLink=id=>'<a class="tm-ref" href="#'+id+'">'+esc(actLabel(id))+'</a>';
function mapEdition(v){
  const current=v==='20260626'&&(!asAt||asAt==='2026-12-12');
  for(const p of $$('#doc-tema .mapEdition')){
    p.hidden=current;
    p.textContent='Guidens bedömning avser 12 december 2026. Du läser CRR i konsolideringen '+fmtD(VLAB[v].frm)+(asAt?' med valt datum '+fmtD(asAt):'')+'. Länkarna följer ditt val. Kontrollera tillämpligheten separat.';
  }
}
function researchMaps(){
 window.irkGuides.mount({maps,sources,srcTag,tmLink,esc,actLabel,nameAnnex,annexTargets,artOf,publicRoot,
   jump(id){if(location.hash==='#'+id)go(id);else location.hash=id},
   report({heading,memo,ids},action){
     // En vanlig arbetsytepost med versionsbundna källor. Valen ligger endast i den egna texten.
     const valid=ids.filter(id=>legalID(id)&&inVer(byVersion(id))&&citation(id,CV,'sv',asAt));
     if(!valid.length)return toast('Källor saknas i vald lydelse. Kontrollera datumet.');
     const view={v:CV,a:valid[0],sv:0,d:asAt,p:valid.slice(1).map(id=>id+'~'+CV).join(',')};
     const missing=ids.filter(id=>!valid.includes(id));
     if(missing.length)memo+='\nSaknas i vald lydelse · '+missing.map(actLabel).join(' · ');
     const entry={url:linkFor(view),heading,memo};
     if(action==='word')workExport({name:'Rättsfrågor om IRK',question:'Egen preliminär bedömning',entries:[entry]},true);
     else workDialog({entry})
   }
 });
}
function researchLinks(id='',v=CV){
 const key=artOf(id)||id;
 const page=modal('Källkedjor och källregister','<div class="row"><button id="allRefs">Alla källkort</button><button id="showAudit">Kvalitetsrapport</button></div><p class="caveat">Egna urval och sammanfattningar. Frågesvar och tillsynspraxis ger tolkningsstöd. Kontrollera regelversion, datum och sakomständigheter i originalet. '+dateNote+'.</p><div id="chains"></div><label>Sök i registret <input type="search" id="refFilter" placeholder="Nummer, myndighet eller ord"></label><div id="sourceRows"></div>');
 const roots=$('#chains'),list=$('#sourceRows');
 const ed=v||CV;
 function jump(target){
   $('#action').close();
   if(CV!==ed)setVersion(ed,true,false);
   history.pushState(null,'','#'+target);go(target);writeReadingAddress()
 }
 function add(parent,target,caption){
   const b=document.createElement('button');const el=byVersion(target,ed);
   b.textContent=caption||actLabel(target);
   if(!el||!inVer(el,ed)){b.disabled=true;b.textContent+=' · saknas i vald lydelse'}
   else b.onclick=()=>jump(target);parent.append(b)
 }
 const show=(host,ids)=>{const row=document.createElement('div');row.className='row';host.append(row);for(const target of new Set(ids))add(row,target)};
 const selected=k=>!key||sources[k][5].split(' ').includes(key);
 if(key){
  roots.innerHTML='<h3>'+esc(actLabel(id))+' · CRR '+esc(VLAB[ed].label)+'</h3><p>Redaktionellt urval med koppling på artikelnivå</p>';
  ecbMap?.attach(roots,id,ed);
  const related=window.irkGuides.related(id,key);
  const links=document.createElement('div');links.className='row';roots.append(links);
  for(const [target,caption] of related){
    const button=document.createElement('button');button.textContent=caption;
    button.onclick=()=>jump(target);links.append(button);
  }
  let count=0;
  for(const m of supplements){
    if(m.key!==asDoc(key)&&!m.related.includes(key))continue;
    const section=document.createElement('section'),title=document.createElement('h3');
    title.textContent=m.tab+' · '+m.short;
    section.append(title);
    if(m.key==='ecb'){
      section.classList.add('ecb-editorial');
      section.append(ecbMap.badge('AI har valt lästips för guiden som helhet. Pröva om de är relevanta för den valda bestämmelsen.',true));
    }
    show(section,[m.key+'-top',...m.related]);
    roots.append(section);count++;
  }
  for(const [k,title,outcome,...steps] of maps)for(const [name,reason,refs] of steps){
    const ids=refs.split(' ').filter(Boolean);if(!ids.some(t=>artOf(t)===key||t===key))continue;
    count++;const det=document.createElement('details');det.open=count===1;det.innerHTML='<summary>'+esc(title+' · '+name)+'</summary><p>'+esc(reason)+'</p>';
    show(det,ids);add(det,'tema-'+k,'Öppna prövningsguiden');roots.append(det)
  }
  if(!count&&!related.length)roots.append('Inget särskilt urval för denna artikel.');
  const fwd=indexes(ed).forward;
  const incoming=blFor(key,'all',ed).map(x=>splitId(x.src.id)?x.src.id:x.sa.id),out=(fwd[key]||[]).map(r=>r.tid);
  for(const [name,ids] of [['Hänvisar till',out],['Hänvisas hit',incoming]]){
   const det=document.createElement('details'),targets=[...new Set(ids.filter(t=>splitId(t)))];
   det.innerHTML='<summary>'+name+' · '+targets.length+' automatiska mål</summary><p>Bygger på märkta hänvisningar. En träff kan avse ett annat led och är ingen bedömning av rättsligt stöd.</p>';
   det.ontoggle=()=>{if(det.open&&!det.querySelector('.row'))show(det,targets)};roots.append(det)
  }
 }
 const redraw=()=>{
   const q=$('#refFilter').value.toLowerCase().trim();list.replaceChildren();
   for(const [k,row] of Object.entries(sources)){
     const ids=row[5].split(' ');
     if(!selected(k)||!q.split(/\s+/).every(t=>(row.join(' ')+' '+ids.map(actLabel).join(' ')).toLowerCase().includes(t)))continue;
     const section=document.createElement('section');section.innerHTML=srcTag(k);show(section,ids);list.append(section)
   }
   if(!list.children.length)list.textContent='Inga matchande källkort i urvalet.'
 };
 $('#refFilter').oninput=redraw;$('#allRefs').onclick=()=>researchLinks();$('#showAudit').onclick=quality;redraw()
}
// Jämför läsarens adresserbara delar i läsordning. Formatering och
// konsolideringsmarkörer kan skilja sig utan att numreringen skiljer sig.
function languageParts(root){
 const parts=[root,...root.querySelectorAll('[id]')].filter(e=>e.id&&!e.dataset.stycke&&!e.id.includes('-fn-')&&!e.closest('.enside,.chips,.amold'));
 return parts.map(e=>{
   const id=e.id.replace(/^en_/,'');
   const marker=(e.querySelector(':scope>.pl,:scope>.pn')?.textContent||e.dataset.p||'')
     .trim().replace(/^►C\d+\s+/,'').replace(/[().\s]/g,'');
   const parent=e.closest('.pt')?.parentElement?.closest('.pt')?.id||e.closest('[data-p]')?.dataset.p||'';
   return [id,marker,parent.replace(/^en_/,'')].join('|')
 })
}
function languageCheck(list=units()){
 const tmp=document.createElement('template'),issues=[],counts={};let total=0;
 for(const {id,doc,el} of list){
   if(DOC[doc]?.lang==='en')continue;
   const src=enUnitHtml(id);
   if(!src){issues.push([id,'Engelsk text saknas']);continue}
   tmp.innerHTML=src;
   if(id==='crr-473a'||id==='crr-325bf'||tmp.content.querySelector('.art .pt:not([id])'))addStycken(tmp.content,CV);
   $$('.irk-unit[id]',tmp.content).forEach(numberParts);
   const en=tmp.content.firstElementChild,svParts=languageParts(el),enParts=en?languageParts(en):[];
   const unique=parts=>new Set(parts.map(p=>p.split('|')[0])).size===parts.length;
   const tail=root=>$$('.pt ~ p',root).filter(e=>!e.closest('.amold,.enside')).length;
   if(!unique(svParts)||!unique(enParts))issues.push([id,'Dubblerat mål']);
   else if(svParts.length!==enParts.length||svParts.some((p,i)=>p!==enParts[i])){
     const j=svParts.findIndex((p,i)=>p!==enParts[i]),pos=j<0?svParts.length:j;
     issues.push([id,'Olika indelning vid '+(svParts[pos]||enParts[pos]).split('|')[0]])
   }else if(['gpd','gdod','gdt'].includes(doc)&&tail(el)!==tail(en))issues.push([id,'Olika styckegränser efter en uppräkning']);
   else {total+=svParts.length;counts[doc]=(counts[doc]||0)+svParts.length}
 }
 return {total,counts,issues}
}


function quality(){
 const m=modal('Kvalitetsrapport','<p>Kontroll av det inlästa paketet • CRR '+esc(VLAB[CV].label)+'. Antalen nedan beräknas vid öppning. Mål utanför vald lydelse kan finnas i andra konsolideringar. Avvikelser omfattar även redaktionella förklaringar och hänvisningar som bara kan visas på en överordnad nivå.</p><div id="qualityReport" role="status">Kontrollerar …</div>');
 ensureEN().then(()=>{
 const where=$('#qualityReport');if(!where)return;
 const unitsNow=units(),links=$$('.doc:not(.extdoc) a.x').filter(a=>!a.dataset.auto&&!a.closest('.enside')&&inVer(a)),missing=[],historical=[],fallback=[],uncertain=[];
 for(const a of links){
   const target=(a.getAttribute('href')||'').slice(1),e=document.getElementById(target),src=a.closest('.art,.rct')?.id||a.closest('.doc')?.dataset.doc+'-top';
   if(a.dataset.to){
     const end=document.getElementById(a.dataset.to);
     if(!end){
       const endID=a.dataset.to,key=artOf(endID);
       if(key&&CRRV.list.some(c=>htmlFor(key,c.v)?.includes('id="'+endID+'"')))historical.push([src,endID]);
       else missing.push([src,endID])
     }
     else if(!inVer(end))historical.push([src,a.dataset.to]);
     else if(e&&inVer(e)&&!rangeNodes(e,end))fallback.push([src,target+' – '+a.dataset.to]);
   }
   if(!src)continue;
   if(e&&!inVer(e))historical.push([src,target]);
   else if(!e){
     const key=artOf(target),art=key&&document.getElementById(key);
     if(art&&(!inVer(art)||CRRV.list.some(c=>htmlFor(key,c.v)?.includes('id="'+target+'"'))))historical.push([src,target]);
     else missing.push([src,target])
   }
   if(a.dataset.miss!==undefined||a.dataset.reason||a.dataset.draft||a.dataset.fix)fallback.push([src,target+(a.dataset.miss?' · underindelning '+a.dataset.miss:' · '+(a.dataset.reason||a.dataset.fix||'Jämförelse'))]);
 }
 const pairs=languageCheck(unitsNow);
 const rows=META.map(({key,tab,lang})=>{
   const us=unitsNow.filter(u=>u.doc===key),rec=us.filter(u=>u.el.matches('.rct')).length;
   const english=us.filter(u=>lang==='en'||enUnitHtml(u.id)).length;
   return '<tr><td>'+esc(tab)+'</td><td>'+(us.length-rec)+'</td><td>'+rec+'</td><td>'+english+' / '+us.length+'</td></tr>'
 }).join('');
 const suspects=/\b(?:artik(?:el|larna)|articles?)\s*\d+/i;
 for(const u of unitsNow){
  const tree=document.createTreeWalker(u.el,NodeFilter.SHOW_TEXT);let n;
  while((n=tree.nextNode()))if(!n.parentElement.closest('a,button,.at,.chips,.enside')&&!(u.id==='crr-520'&&/^Artikel 50[a-d]$/.test(n.data.trim())&&n.parentElement.matches('p.q'))&&suspects.test(n.data)){uncertain.push([u.id,n.data.match(suspects)[0]]);break}
 }
 const examples=(name,pairs)=>'<details><summary>'+name+' · '+pairs.length+'</summary>'+pairs.map(([s,t])=>'<button data-src="'+esc(s)+'">'+esc(actLabel(s)+' → '+t)+'</button>').join(' ')+'</details>';
 where.innerHTML='<table><thead><tr><th>Källa</th><th>Övriga textenheter</th><th>Skäl</th><th>EN inkl. skäl</th></tr></thead><tbody>'+rows+'</tbody></table><p>EN visar antalet textenheter med engelsk text. Handboken och ECB:s guide finns enbart på engelska. Varje PDF-sida i ECB:s guide räknas som en enhet.</p><p>'+links.length+' interna hänvisningar och länkar till inlästa utdrag. Båda ändpunkterna i intervall kontrolleras. Urvalen kan överlappa. Externa länkar till EUR-Lex kontrolleras inte här.</p>'+examples('Mål som inte hittas exakt',missing)+examples('Mål utanför vald CRR-lydelse',historical)+examples('Avvikelse eller förklaring',fallback)+examples('Enheter med möjlig olänkad artikelhänvisning',uncertain)+examples('Avvikelser i indelningen SV och EN',pairs.issues)+'<p id="languageCount" data-count="'+pairs.total+'">'+pairs.total+' mål i huvudtexterna har samma indelning på svenska och engelska. Kontrollen jämför adresser, ordningsföljd, beteckningar och överordnade punkter i vald lydelse. Den omfattar inte fotnoter, utdrag ur andra rättsakter, handboken eller ECB:s guide. Den avgör inte om texterna har samma innebörd.</p><p>Kontrollen söker efter artikelnummer på svenska och engelska i huvudtexterna. Rubrikerna till artiklarna 50a–50d i ändringstexten i CRR artikel 520 är inte hänvisningar. Jämförelsetabellerna i bilaga IV till CRR och bilaga II till CRD länkar till respektive kolumns grundakt. Ett befintligt mål kan ändå vara materiellt fel. Intervall och uppräkningar kan missas. Hänvisas hit bygger på länkade mål. Övergång/datum använder ord och placering, inte en fullständig rättslig prövning av tillämplighet.</p><p>Grundpaket 3 december 2026. EUT-tillägg och redaktionell genomgång 12 december 2026. IRK-tillägg 20 december 2026. Kontrollera PDF-utdrag, formler och äldre lydelser i originalen. Se även <a href="https://github.com/IntenZe1337/crr-rts-lasare/tree/main/tests" target="_blank" rel="noopener">testunderlag</a>.</p>';
 where.onclick=e=>{const id=e.target.dataset.src;if(id){$('#action').close();history.pushState(null,'','#'+id);go(id);writeReadingAddress()}}
 })
}

/* Arbetsytorna har eget versionsmärkt format. Originalanteckningar ändras aldrig av importen. */
// En markering är en avgränsning i den officiella texten. Återskapa alltid
// formatering och bilder ur källpaketet, aldrig ur en inläst arbetsyta.
function workExcerpt(c,text){
 if(!c||!text)return null;
 const start=c.text.indexOf(text);if(start<0)return null;
 const end=start+text.length,runs=[];let pos=0;
 for(const r of c.runs){
   const value=typeof r==='string'?r:r.text,stop=pos+value.length;
   if(start<stop&&end>pos){
     if(start<=pos&&stop<=end)runs.push(r);
     else if(typeof r==='string')runs.push(r.slice(Math.max(0,start-pos),end-pos));
     else return null
   }
   pos=stop
 }
 return {runs,text}
}
function workLang(view,side){
 return DOC[asDoc(side==='l'?view.a:view.b)]?.lang==='en'||view.en?.includes(side)?'en':'sv'
}
async function openWorkEntry(entry,v){
 $('#action').close();replaceViewURL(v);await restoreView(v);
 if(!entry.excerpt)return;
 const lang=workLang(v,'l'),day=v.d||'',id=v.a;
 const excerpt=workExcerpt(citation(id,v.v,lang,day),entry.excerpt);
 if(!excerpt)return toast('Markeringen kunde inte verifieras i källan. Kontrollera originalet.');
 return citationDialog(id,v.v,lang,{...excerpt,id,v:v.v,lang,day},day)
}

function readWork(raw=store.get('workspaces','{"format":"irk-1","spaces":[]}')){
 const doc=JSON.parse(raw);
 if(doc?.format!=='irk-1'||!Array.isArray(doc.spaces))throw Error('Okänt format. Ingenting sparades.');
 const clean=(x,max)=>{if(typeof x!=='string'||x.length>max)throw Error('Ogiltigt fält.');return x};
 return doc.spaces.map(s=>{
   if(!Array.isArray(s.entries)||!s.name?.trim())throw Error('Ofullständig arbetsyta.');
   return {name:clean(s.name,120),question:clean(s.question,4000),entries:s.entries.map(e=>{
      const v=parseView(clean(e.url,12000));
      if(!v||v.a==='start')throw Error('Läspositionen saknas. Kontrollera källpaket och version.');
      const entry={url:linkFor(v),heading:clean(e.heading,250),memo:clean(e.memo,12000)};
      if(e.excerpt!==undefined){
        if(!e.excerpt||v.b||v.p)throw Error('Ogiltig avgränsning av citat.');
        entry.excerpt=clean(e.excerpt,200000)
      }
      return entry
   })}
 })
}
const workJSON=spaces=>JSON.stringify({format:'irk-1',spaces},null,1);
function workExport(s,personal=false){
 if(!ENP.crr)return ensureEN().then(()=>ENP.crr?workExport(s,personal):toast('Engelsk text saknas. Kontrollera källpaketet.'));
 const items=[];
 if(personal)items.push({label:s.name,sub:s.question});
 for(const e of s.entries){
   const v=parseView(e.url);if(!v)continue;
   if(personal&&(e.heading||e.memo)){
     const node=document.createElement('div');
     for(const line of e.memo.split('\n')){const p=document.createElement('p');p.textContent=line;node.append(p)}
     items.push({label:e.heading||'Arbetsnotering',node})
   }
   const list=[{id:v.a,v:v.v,lang:workLang(v,'l')},{id:v.b,v:v.w,lang:workLang(v,'r')},...(v.p||'').split(',').map(p=>parsePin(p,v.d)).filter(Boolean)];
   for(const {id,v:ed,lang='sv',day=v.d||''} of list)if(id){
     const c=citation(id,ed,lang,day);
     if(!c){items.push({label:actLabel(id),sub:'Kontrollera original. '+linkFor({a:id,v:ed}),warning:'Text saknas i vald lydelse.'+(v.d?' Frågedatum '+fmtD(v.d)+'.':'')});continue}
     if(e.excerpt){
       const excerpt=workExcerpt(c,e.excerpt);
       if(!excerpt){
         items.push({label:c.ref,sub:c.edition+' · '+lang.toUpperCase(),warning:'Markerat utdrag kunde inte verifieras i källan. Kontrollera originalet. '+c.warning,links:[c.source,c.url]});
         continue
       }
       Object.assign(c,excerpt);c.edition+=' · markerat utdrag'
     }
     items.push(citationItem(c))
   }
 }
 exportDocx(items,personal?'Arbetsmaterial med egna uppgifter':'Källutdrag utan egna uppgifter',false)
}
function workDialog(target){
 let view=onlyView();
 if(target?.id){
   view={};
   const english=target.lang==='en'||DOC[asDoc(target.id)]?.lang==='en';
   Object.assign(view,{a:target.id,v:target.v,sv:+english,en:english?'l':''});
   if(target.day!==undefined){
     view.d=target.day;
     if(asDoc(target.id)!=='crr')view.v=dateVersion(view.d)?.v||target.v
   }
 }
 let spaces;
 try{spaces=readWork()}catch(e){modal('Arbetsytor','<p>Lokala uppgifter kunde inte tolkas. Inget har skrivits över.</p><button id="recover">Hämta ursprungsfil</button>');$('#recover').onclick=()=>dl(new Blob([store.get('workspaces','')]),'arbetsytor-original.json');return}
 let current=Math.max(0,spaces.length-1),baseline=store.get('workspaces','');
 const m=modal('Arbetsytor','<p>Lokalt på den här enheten. Använd inga sekretessbelagda uppgifter. Säkerhetskopian innehåller egna texter. Anteckningar till bestämmelser säkerhetskopieras separat under Anteckningar.</p><div class="row"><input id="wsName" maxlength="120" placeholder="Namn på ny arbetsyta" aria-label="Namn på ny arbetsyta"><button id="wsNew">Skapa</button></div><p role="status" id="wsStatus"></p><div id="wsBody"></div><hr><div class="row"><button id="wsBackup">Säkerhetskopiera alla</button><button id="wsImport">Läs in kopia</button><input id="wsFile" type="file" accept=".json" hidden></div>');
 let report=target?.entry;
 if(report){
   $('#wsName').value=report.heading;
   $('#wsName').parentElement.insertAdjacentHTML('beforebegin','<p id="wsGuide">Välj eller skapa en arbetsyta och tryck sedan på Lägg till prövningen. Svaren ingår i egna texter. Delade läslänkar innehåller bara rättskällorna.</p>');
 }
 const msg=t=>$('#wsStatus').textContent=t;
 const save=(refresh=false)=>{
   if(store.get('workspaces','')!==baseline){msg('En annan flik har ändrat arbetsytorna. Spara en kopia och öppna igen.');return false}
   const next=workJSON(spaces);
   try{readWork(next)}catch(e){msg(e.message);return false}
   if(!store.set('workspaces',next)){msg('Kunde inte spara. Hämta en säkerhetskopia.');return false}
   baseline=next;if(refresh)draw();msg('Sparat lokalt.');return true
 };
 function draw(){
  const host=$('#wsBody'),s=spaces[current];host.replaceChildren();
  if(!s)return;
  host.innerHTML='<select id="wsPick" aria-label="Arbetsyta"></select> <button id="wsDelete">Ta bort arbetsytan</button><label><textarea rows="2" id="wsQuestion" maxlength="4000" placeholder="Rättsfråga eller disposition" aria-label="Rättsfråga"></textarea></label><button id="wsAdd"></button><div id="wsSections"></div><h3>Word-export</h3><div class="row"><button id="wsPublic">Bara rättskällor</button><button id="wsPrivate">Med arbetsytans egna texter</button></div><p>Exporten tar med bestämmelser från båda rutorna och enskilda fästa mål. Anteckningar utanför arbetsytan följer aldrig med.</p>';
  const list=$('#wsPick');spaces.forEach((s,i)=>list.add(new Option(s.name,String(i))));list.selectedIndex=current;list.onchange=()=>{current=list.selectedIndex;draw()};
  const q=$('#wsQuestion');q.value=s.question;q.oninput=()=>{s.question=q.value;save()};
  const del=$('#wsDelete');del.onclick=()=>{if(!confirm('Ta bort den här arbetsytan och dess egna texter?'))return;spaces.splice(current,1);current=Math.max(0,current-1);save(true)};
  const add=$('#wsAdd');add.disabled=!report&&view.a==='start';add.textContent=report?'Lägg till prövningen · '+report.heading:add.disabled?'Öppna en bestämmelse för att lägga till den':'Lägg till '+[view.a,view.b].filter(Boolean).map(actLabel).join(' och ');
  if(target?.id)add.textContent+=' · '+workLang(view,'l').toUpperCase()+(target.excerpt?' · markerat utdrag':'');
  add.onclick=()=>{
    s.entries.push(report||{url:linkFor(view),heading:'',memo:'',...(target?.excerpt?{excerpt:target.excerpt}:{})});
    if(!save()){s.entries.pop();return}
    if(report){report=null;$('#wsGuide').remove();msg('Prövningen har sparats i '+s.name+'.')}
    draw()
  };
  s.entries.forEach((entry,i)=>{
   const el=document.createElement('section'),a=parseView(entry.url);
   el.innerHTML='<input aria-label="Rubrik" maxlength="250" placeholder="Rubrik"><p></p><div class="row"></div><textarea rows="2" maxlength="12000" placeholder="Egen bedömning" aria-label="Egen bedömning"></textarea>';
   for(const [tag,k] of [['input','heading'],['textarea','memo']]){const field=$(tag,el);field.value=entry[k];field.oninput=()=>{entry[k]=field.value;save()}}
   $('p',el).textContent=[a.a,a.b,...(a.p||'').split(',').map(p=>p.split('~')[0])].filter(Boolean).map(actLabel).join(' | ')+' · CRR '+VLAB[a.v].label+(a.w&&a.w!==a.v?' / '+VLAB[a.w].label:'');
   const status=sourceDate(asDoc(a.a),a.d,a.v,a.a);
   $('p',el).textContent+=' · '+workLang(a,'l').toUpperCase()+(a.b?' / '+workLang(a,'r').toUpperCase():'')+(a.d?' · '+status.label:'')+(entry.excerpt?' · markerat utdrag':'');
   const warnings=new Set([status.warning,languageNotice(a.a,a.v),a.b&&sourceDate(asDoc(a.b),a.d,a.w,a.b).warning,languageNotice(a.b,a.w)].filter(Boolean));
   if(warnings.size){
     const n=document.createElement('strong');n.className='quoteWarning';n.textContent=' '+[...warnings].join(' ');$('p',el).append(n)
   }
   const move=to=>{s.entries.splice(to,0,...s.entries.splice(i,1));save(true)};
   for(const [name,fn,disabled] of [['Öppna',()=>openWorkEntry(entry,a)],['Kopiera läslänk',()=>copy(entry.url)],['↑',()=>move(i-1),i===0],['↓',()=>move(i+1),i===s.entries.length-1],['Ta bort',()=>{if(entry.memo&&!confirm('Ta bort källan och din text?'))return;s.entries.splice(i,1);save(true)}]]){
    const b=document.createElement('button');b.textContent=name;b.onclick=fn;b.disabled=!!disabled;$('.row',el).append(b)
   }
   $('#wsSections').append(el)
  });
  $('#wsPublic').onclick=()=>workExport(s);$('#wsPrivate').onclick=()=>workExport(s,true)
 }
 $('#wsNew').onclick=()=>{const name=$('#wsName').value.trim();if(!name)return msg('Skriv ett namn.');spaces.push({name,question:'',entries:[]});current=spaces.length-1;$('#wsName').value='';save(true)};
 $('#wsBackup').onclick=()=>dl(new Blob([workJSON(spaces)],{type:'application/json'}),'IRK-arbetsytor-'+isoToday()+'.json');
 $('#wsImport').onclick=()=>$('#wsFile').click();
 $('#wsFile').onchange=async e=>{try{
   const f=e.target.files[0];if(!f)return;
   const incoming=readWork(await f.text());if(!incoming.length)return msg('Tom kopia.');
   for(const item of incoming){if(spaces.some(s=>JSON.stringify(s)===JSON.stringify(item)))continue;
    if(spaces.some(s=>s.name===item.name))item.name=item.name.slice(0,108)+' (inläst)';
    spaces.push(item)
   }
   current=Math.max(0,spaces.length-1);save(true)
 }catch(err){msg('Kunde inte läsa säkerhetskopian. Inga uppgifter ersattes.')}finally{e.target.value=''}};
 draw()
}

/* Frågedatum styr CRR och de två redaktionella versionerna av fallissemangsriktlinjerna. */
let asAt='',oldGL=false;
// Sista dagen av den tidigare GL-lydelsen används för reproducerbara länkar
// när ett utdrag har markerats i ett utfällt jämförelsestycke utan valt datum.
const priorGLDay='2026-10-18';
function oldSelectionId(art,details,host){
 const unit=(art.dataset.enid||art.id).replace(/^(?:S_|en_)/,'');
 if(!originalGL.has(unit))return null;
 const partial=glChanges.find(row=>row.id?.startsWith(unit+'-0-'));
 if(partial)return partial.id;
 const pt=host.closest('.pt');
 if(pt&&details.contains(pt)){
   const letter=pt.querySelector(':scope>.pl')?.textContent.replace(/[^a-z]/gi,'');
   const id=unit+'-0-'+letter;
   if(letter&&glUnit(id,priorGLDay))return id
 }
 return unit
}
const originalGL=new Map(),glEnglish=new Map(),glTitle='gdod-h-sct_5.sbs_4';
let glHeading='',glHeader='',glFull='',glRef='',glVersion='';
const earlier=day=>!!day&&day>='2021-01-01'&&day<'2026-10-19';
function dateVersion(day){
 if(!/^\d{4}-\d\d-\d\d$/.test(day||'')||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)return null;
 return CRRV.list.find(c=>c.frm<=day&&(!c.to||day<=c.to))||null
}
const glLabel=prior=>prior?'EBA/GL/2016/07 · före 19.10.2026':'EBA/GL/2016/07 med ändringar enligt EBA/GL/2026/05 · från 19.10.2026';
function previousGL(node){
 const id=node.id,old=$('details.amold',node);if(!old)return node;
 const parts=[...old.children].slice(1),num=id.split('-')[1],letter=({23:'d',39:'a',59:'h',73:'f',83:'b'})[num];
 if(letter){
   const key=id+'-0-'+letter,el=$('[id="'+key+'"]',node);
   if(!el||parts.length!==1)throw Error('Fel på led '+key);
   parts[0].id=key;el.replaceWith(parts[0]);$('.amd',node).remove()
 }else{
   for(const el of parts)if(el.matches('.pt')){
     const l=$('.pl',el).textContent.replace(/[^a-z]/gi,'');if(l)el.id=id+'-0-'+l
   }
   node.replaceChildren($('.at',node),...parts)
 }
 return node
}
function glUnit(id,day=asAt){
 const unit=artOf(id),saved=originalGL.get(unit);
 if(!saved||earlier(day)===oldGL)return document.getElementById(id);
 const copy=saved.cloneNode(true),a=earlier(day)?previousGL(copy):copy;
 return id===unit?a:a.querySelector('[id="'+CSS.escape(id)+'"]')
}
function glEn(id,html,prior=oldGL){
 if(!html||!originalGL.has(id)||!prior)return html;
 if(!glEnglish.has(id)){
  const t=document.createElement('template');t.innerHTML=html;
  glEnglish.set(id,previousGL(t.content.firstElementChild).outerHTML)
 }
 return glEnglish.get(id)
}
function setupCalendar(){
 const hdr=$('#gdod-top');glHeading=document.getElementById(glTitle).textContent;glHeader=hdr.innerHTML;
 glFull=DOC.gdod.full;glVersion=DOC.gdod.version;glRef=FORMAL.gdod;
 for(const d of $$('#doc-gdod details.amold')){
   const a=d.closest('.art');originalGL.set(a.id,a.cloneNode(true))
 }
 if(originalGL.size!==15)throw Error('Ofullständigt GL-underlag');
 $('#bdate').onclick=dateDialog;
}
function swapGL(prior){
 if(prior===oldGL)return;
 oldGL=prior;
 for(const [id,saved] of originalGL){
   const node=saved.cloneNode(true);
   document.getElementById(id).replaceWith(prior?previousGL(node):node)
 }
 const heading=prior?'Framtvingad omförhandling':glHeading;
 document.getElementById(glTitle).textContent=heading;
 for(const a of $$('a[href="#'+glTitle+'"]',$('#toc-gdod')))a.textContent=heading;
 const hdr=$('#gdod-top');hdr.innerHTML=glHeader;
 DOC.gdod.full=prior?glFull.split(', ändrade genom')[0]:glFull;
 DOC.gdod.version=prior?'Ursprunglig lydelse. Tillämpas från 1.1.2021 till 18.10.2026.':glVersion;
 FORMAL.gdod=prior?glRef.replace(', ändrade genom EBA/GL/2026/05',''):glRef;
 if(prior){
   $('h1,h2',hdr).textContent=DOC.gdod.full;
   $('.ver',hdr).textContent=DOC.gdod.version+' Svenska • egen sammanställning';
   $('.warn',hdr).textContent='Äldre riktlinjer. Kontrollera citat mot EBA:s original. Riktlinjerna är inte rättsligt bindande.';
   for(const x of $$(':scope > a',hdr))x.remove()
 }
 const row=$$('#infobody table tr')[1+ORDER.indexOf('gdod')];
 if(row){row.cells[0].textContent=DOC.gdod.full;row.cells[1].textContent=DOC.gdod.version}
 $('#enstage').querySelectorAll('div[data-k*="|gdod-"]').forEach(e=>e.remove());
 UNITS=null;ENIDX=null;ARTS=null;
 if(SPK==='gdod')spRender('gdod',null,true);

}
function pickDate(day,points=DOC[active]?editionPoints():null){
 const c=day?dateVersion(day):VLAB[todayV()];if(!c)return false;
 if(locks.some(Boolean))return false;
 asAt=day||'';swapGL(earlier(day));
 $('#bdate').textContent=asAt?fmtD(asAt)+' · datum':'Datum';
 if(splitOn()&&SPK==='crr')SPWanted=null;
 setVersion(c.v);
 if($('#qf').value.trim()&&!$('#bresults').hidden){const hidden=$('#results').hidden;ftRun(true);if(hidden)$('#backtoc').click()}
 if($('#spq').value||$('#spqf').value)rightSearch.reset();
 if(active==='home')renderHome();
 dateNotice();
 if(points)restoreEditionPoints(points);
 return true
}
function dateNotice(){
 crdTodaySync();
 const el=$('#dateAlert');if(!el)return;
 const list=splitOn()?[active,SPK]:[active],notes=[];
 if(asAt){
   for(const [i,k] of list.entries()){
     if(!DOC[k])continue;
     const v=i?SPV:CV,status=sourceDate(k,asAt,v);
     if(!status.issue||k==='dcrd'&&crdNow())continue;
     const where=(splitOn()?'Ruta '+(i+1)+' · ':'')+(k==='crr'?'':SHORT[k]+' · ');
     notes.push(where+editionName(k,v,asAt)+' · '+status.issue)
   }
   const late=sourceDate('crr',asAt,CV).late;
   if(late)notes.push(late);
   if(list.includes('dcrd'))notes.push('Direktiv. Kontrollera nationellt genomförande.')
 }
 el.textContent=notes.join(' ');el.hidden=!notes.length;
 if(list.includes('dcrd')&&asAt>='2027-01-11'){
   el.insertAdjacentHTML('beforeend',' Ändrade och nya CRD-artiklar visas i lydelsen från den 11 januari 2027. <a href="#crd2027-21c">Jämför med den äldre lydelsen.</a>')
 }
}
function dateDialog(){
 // När dialogen är öppen kan webbläsaren inte träffa texten under den.
 const points=DOC[active]?editionPoints():null;
 const m=modal('Datum och kommande regler','<div class="row"><label>Frågedatum <input type="date" id="asAt"></label><button id="applyDay">Använd datum</button><button id="resetDay">I dag</button></div><p id="dateHint" role="status"></p><details open><summary>Täckning per källa</summary><div id="coverage"></div></details><div id="future"></div>');
 const input=$('#asAt');input.value=asAt||isoToday();
 const refresh=()=>{
   const date=input.value,c=dateVersion(date);
   $('#applyDay').disabled=!c||locks.some(Boolean);
   $('#dateHint').textContent=locks.some(Boolean)?'Lås upp båda rutorna för att byta datum.':!c?'CRR-lydelse saknas för datumet. Läsaren byter inte utgåva.':('CRR '+c.cons+' och '+glLabel(earlier(date))+'. Från den 11 januari 2027 visas ändrade och nya CRD-artiklar i den lydelsen. Övriga källor har en inlagd version. Kontrollera enskilda tillämpnings- och övergångsregler.'+(date>DATES.checked?' Datumet ligger efter kontrollen 12 december 2026.':''));
   $('#coverage').innerHTML=META.map(m=>{
     const [from,to,info]=DATES.info[m.key],gap=!date||dateGap(m.key,date)&&!(m.key==='dcrd'&&crdNow(date));
     const status=m.key==='dcrd'&&crdNow(date)?'11.1.2027 för ändrade och nya artiklar':gap?'Rätt lydelse saknas':m.key==='crr'?c.cons:m.key==='gdod'?glLabel(earlier(date)):m.key==='ecb'?'Vägledning · EN':m.lang==='en'?'Handbok · EN':'En inlagd utgåva';
     const link=m.key==='gdod'?DATES.glurl+(earlier(date)?'?version=2016':''):sourceLink(m.key+'-top',c?.v||CV,m.lang);
     const url=gap&&m.celex?'https://eur-lex.europa.eu/legal-content/SV/ALL/?uri=CELEX:'+m.celex:link;
     return '<section><b>'+esc(m.tab)+'</b> · <strong class="'+(gap?'gap':'')+'">'+esc(status)+'</strong><br>'+esc(info)+' <a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">Källa ↗</a></section>'
   }).join('')
 };
 input.oninput=refresh;refresh();
 const apply=day=>{if(pickDate(day,points)){$('#action').close()}else refresh()};
 $('#applyDay').onclick=()=>apply(input.value);$('#resetDay').onclick=()=>apply('');
 $('#future').innerHTML='<h3>Kommande lydelser</h3><p><b>1 januari 2027</b> · CRR <a href="https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013R0575-20270101" target="_blank" rel="noopener">02013R0575-20270101</a> finns i läsaren. <button id="compareJan">Jämför med 26.6.2026</button></p><p><b>11 januari 2027</b> · CRD, bland annat filialer från tredjeland. <a href="https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013L0036-20270111" target="_blank" rel="noopener">Ny konsolidering hos EUR-Lex</a>. Kontrollera artikel 2 i <a href="https://eur-lex.europa.eu/eli/dir/2024/1619/oj/swe" target="_blank" rel="noopener">2024/1619</a> och nationell lagstiftning.</p><h3>Modelländringar • EBA/RTS/2026/05</h3><p>Slutligt utkast den 30 mars 2026. <a href="'+esc(DATES.rts)+'" target="_blank" rel="noopener">EBA:s status</a> vid kontrollen den 12 december 2026 var ännu inte tillämplig. <a href="'+esc(DATES.pdf)+'" target="_blank" rel="noopener">Rapport på engelska</a>. Egen jämförelse. Kontrollera antagande, EUT och tillämpningsdag på nytt innan förslaget används.</p><div class="futureGrid"><b>Inlagda regler</b><b>Förslag</b>'+DATES.comparison.map(([subject,now,then,id])=>'<div><strong>'+esc(subject)+'</strong><p>'+esc(now)+'</p><button data-law="'+id+'">'+esc(actLabel(id))+'</button></div><div>'+esc(then)+'</div>').join('')+'</div>';
 $('#compareJan').onclick=()=>{if(!pickDate('2027-01-01'))return;$('#action').close();setCompare('20260626');leftGo('crr-top');openChgList()};
 $('#future p:nth-of-type(2)').insertAdjacentHTML('beforeend',' <a href="#crd2027-21c">Jämför 206 artiklar och två bilagor i läsaren</a>');
 $('#future a[href="#crd2027-21c"]').onclick=()=>$('#action').close();
 for(const b of $$('[data-law]',m))b.onclick=()=>{$('#action').close();leftGo(b.dataset.law)}
}

/* ---------- init ---------- */
const buildLabel='Byggversion: '+new Date('2026-12-25T03:10:13+01:00').toLocaleString('sv-SE');
async function init(){
  // Använd hänvisningarna i EUT-rubriken även i flikens och dokumenthuvudets titel.
  const title930=$$('#doc-d930 .dtitle p.dt').slice(0,3).map(p=>p.textContent.trim()).join(' ').replace(/\s+/g,' ');
  if(title930.includes('181.1 b')&&title930.includes('182.1 b')){
    DOC.d930.full=title930.replace('KOMMISSIONENS DELEGERADE FÖRORDNING','Kommissionens delegerade förordning');
    $('#d930-top h1').textContent=DOC.d930.full
  }
  buildTabs(); initToc(); addCopyButtons(); indexThemeAnnex();
  try{await loadVars()}catch(e){console.error(e);$('#loading').textContent='Webbläsaren kunde inte packa upp lydelserna (kräver en aktuell version av Chrome, Edge, Firefox eller Safari).';return}
  restorePrint();$$('.irk-unit[id]').forEach(numberParts);repairSources();referenceEdits();researchMaps();buildInfo();captureBase();
  for(const doc of $$('.doc:not(.extdoc):not(#doc-crr)'))addStycken(doc);
  ecbMap=window.irkEcbMap({
    $, $$,store,modal,citation,exportDocx,artOf,actLabel,sourceLink,contextVersionFor,
    wordDiff,asOf:()=>asAt,glChanges,changePDF,pdfs:EBAPDF,dateVersion,
    jump(id,v,day){
      if(locks[0]&&splitOn())return toast('Lås upp den första rutan för att byta läsposition');
      if(day){
        $('#action').close();
        return openSourceTarget(id,dateVersion(day)?.v||v,day,false,false);
      }
      if(!legalID(id,v))return toast('Målet saknas i vald lydelse');
      $('#action').close();
      if(v!==CV)setVersion(v,true,false);
      history.pushState(null,'','#'+id);go(id);writeReadingAddress()
    }
  });
  numberGuide();
  buildVerSel(); buildCmpSel(); setVersion(savedVersion('ver')||todayV()); applySettings(); setBarH();
  ebaLinks();setupCalendar();buildBL(); refreshChips(); buildDefs(); observeDefs();
  loadNotes();updNoteCount();
  $('#bnotes').onclick=openNotesView; $('#pinword').onclick=exportPins;
  $('#bpar').onclick=()=>setPar(!parOn()); if(parOn()){document.body.classList.add('par');$('#bpar').setAttribute('aria-pressed','true');observePar()}
  $('#bmap').onclick=()=>{showSideView('Granskningskarta: CRR och RTS 2022/439',gmapHtml());$('#sview').dataset.view='map'};
  setTimeout(ensureEN,1200);
  showLeftSide(splitDesktop.matches&&store.get('toc','1')!=='0');
  initSplit();deskInit();refreshNoteMarks();
  $('#infoDates').onclick=()=>{$('#dinfo').close();dateDialog()};
  toolsUI=window.irkReading({
    get state(){return {active,CV,SPV,SPK,CMP,asAt,syncScroll}},
    noteIds:v=>editionNotes(v).map(n=>n.id),
    $, $$, DOC, SHORT, VLAB, store, label, artOf, asDoc, legalID, byVersion, inVer,
    leftDoc,splitOn,splitDesktop,readingPoint,restoreReading,scrollRoot,anchorTop,
    go,leftGo,spGo,spScroll,setSplit,showLeftSide,spSetToc,expandBranch,showPins,showPop,
    closePops,prefLang,fragment,pinFr,incompleteLink,hoverOn,contextVersionFor,
    onlyView,linkFor,parseView,restoreView,toggleControls,openEnglishHit,writeReadingAddress,replaceViewURL,setBarH,observe,locks,remember,paneJournal,cursor,jumpHistory,
    modal,toast,copy,exportDocx,ensureEN,englishSearchText,citation,citationDialog,sourceLink,fmtD,earlier,
    quoteContent,citationText,citationItem,citationHTML,copyFormatted,richText,sourceDate,resultEdition,
    querySpec,matchText,markTerms,textOf,titleOf,htmlFor,linesOf,myers,actName,pickDate,priorGLDay,dateVersion,oldSelectionId,glUnit,
    setSync(on){syncScroll=on;$('#bsync').setAttribute('aria-pressed',on)},
    setEdition(v,right){if(right){SPWanted=v;spRender('crr',null)}else setVersion(v,true)},
    setRatio(value){document.body.style.setProperty('--first',value+'fr');document.body.style.setProperty('--second',(100-value)+'fr');$('#ratio').value=value}
  });$('#bresults').onclick=resultPanel;
  const h=decodeURIComponent(location.hash.slice(1)); const sp=splitId(h);
  const shared=h&&parseView(location.href);if(shared){recordHistory(shared);Promise.resolve(restoreView(shared)).finally(()=>$('#loading').remove());return}
  if(!h||h==='start')openStart();else showDoc(sp&&DOC[sp.doc]?sp.doc:'home');
  $('#loading').remove();
  if(h&&h!=='start')go(h);
  if(DOC[active]&&store.get('split','0')==='1'&&splitDesktop.matches)setSplit(true);
  toolsUI.refresh();
  if(!h||h==='start'||legalID(h))recordHistory({...onlyView(),a:h||'start'});
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
window.__rl={referredKey,currentFrag,ecbLedger:()=>ecbMap.ledger(CV),themeRef,footnoteFor,enUnitHtml,languageCheck,linkEnglish,linkUnit,headingPath,references,pickDate,dateVersion,glUnit,readWork,workJSON,workExport,researchLinks,quality,workDialog,saveNotes,citation,citationDialog,onlyView,linkFor,parseView,querySpec,matchText,restoreView,parseQuery,suggestions,units,artList,enIndex,rangeNodes,formalRef,annexTargets,concordance,go,spScroll,themeKeys:()=>[...themeAnnex.keys()],fragFor,fragment,enFrag,ensureEN,setVersion,hasEN,dbg:()=>({defs:DEFS&&DEFS.length,re:DEFRE&&DEFRE.source.length,sample:DEFS&&DEFS.slice(0,5).map(d=>d.term+"|"+d.sc.txt),sid:Object.keys(SIDOF).length}),markDefs};
})();
