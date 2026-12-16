/* Delar alltid källor, markerade lydelser och exportkod med läsaren. */
window.irkReading = function(api){
'use strict';
const { $, $$, DOC, SHORT, VLAB, store, label, artOf, asDoc, legalID, byVersion, inVer,
    leftDoc,splitOn,splitDesktop,readingPoint,restoreReading,scrollRoot,anchorTop,
    go,leftGo,spGo,spScroll,setSplit,showLeftSide,spSetToc,expandBranch,showPins,showPop,
    closePops,prefLang,fragment,pinFr,incompleteLink,hoverOn,contextVersionFor,
    onlyView,linkFor,parseView,restoreView,toggleControls,openEnglishHit,writeReadingAddress,replaceViewURL,setBarH,observe,locks,remember,paneJournal,cursor,jumpHistory,
    modal,toast,copy,exportDocx,ensureEN,englishSearchText,citation,citationDialog,sourceLink,fmtD,earlier,
    quoteContent,citationText,citationItem,citationHTML,copyFormatted,richText,sourceDate,resultEdition,
    querySpec,matchText,markTerms,textOf,titleOf,htmlFor,linesOf,myers,actName,pickDate,priorGLDay,dateVersion,oldSelectionId,glUnit,setSync,setEdition,setRatio }=api;
const state=()=>api.state,body=document.body,docKey=r=>r?state().SPK:state().active,edition=r=>r?state().SPV:state().CV;
const pair=()=>splitOn()&&!!DOC[docKey(0)], current=r=>readingPoint(!!r)?.id||docKey(r)+'-top';
const nav=r=>r?$('#sptocs'):$('#toc-'+docKey(r)), panel=r=>$(r?'#rightSide':'#side');
const name=id=>(SHORT[asDoc(id)]||'')+' · '+label(id);
const valid=(id,v)=>!!VLAB[v]&&legalID(id,v)&&inVer(byVersion(id,v),v);
const link=(id,v=state().CV)=>linkFor({a:id,v,sv:0,d:state().asAt||''});
const close=()=>$('#action').close();
function btn(title,fn,tip=''){
  const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;
  if(tip){b.title=tip;b.setAttribute('aria-label',tip)}return b
}
function line(parent,cls='row',tag='div'){
  const e=document.createElement(tag);e.className=cls;parent.append(e);return e
}
function dialog(title,html=''){
  const p=modal(title,html);$('#action').classList.add('readerDialog');return p
}
$('#action').addEventListener('close',e=>{
  if(!e.target.open)e.target.classList.remove('readerDialog','wideDialog')
});
function localList(key,check){
  try{const a=JSON.parse(store.get(key,'[]'));if(Array.isArray(a)&&a.every(check))return a}catch{}
  return null
}
function write(key,items){
  if(store.set(key,JSON.stringify(items)))return true;
  toast('Webbläsaren kunde inte spara på enheten.');return false
}
function selectBox(title,options,selected){
  const sel=document.createElement('select');sel.setAttribute('aria-label',title);
  for(const [v,t] of options)sel.add(new Option(t,v));sel.value=selected;return sel
}
function clickable(id,title,fn,container){
  const b=btn(title,fn);b.id=id;container.append(b);return b
}
function move(id,r,v,offset=11){
  if(!valid(id,v))return toast('Målet saknas i den valda lydelsen.');
  if(locks[+r])return toast('Lås upp rutan först.');
  if(!DOC[docKey(0)]&&r)leftGo('crr-top');
  if(r&&!splitOn())setSplit(true,asDoc(id));
  const changed=asDoc(id)==='crr'&&edition(r)!==v;
  if(changed)setEdition(v,r);
  if(r){spGo(id);if(offset!==11)spScroll(id,offset)}
  else{history.replaceState(null,'','#'+id);go(id,{offset})}
  if(changed)writeReadingAddress()
}
const menu=$('#irk-menu'),bar=$('#bar'),tools=$('#bar .tools');
const reading=clickable('reading','Läsläge',()=>focusMode(!body.classList.contains('reading')),tools);
reading.title='Fäll undan verktygen · Alt+L';reading.setAttribute('aria-pressed','false');
const both=clickable('searchOpen','Sök i båda',()=>searchDialog(),tools);
const shelf=clickable('shelf','Bokmärken',()=>bookmarks(),tools);
const journal=clickable('journal','Historik',()=>historyDialog(),tools);
const options=clickable('readerOptions','Läsmeny',()=>toolMenu(),tools);
$('#bmore').before(reading,both,options);
const homeMarks=clickable('homeMarks','Bokmärken',()=>bookmarks(),menu);
const resume=clickable('resumeView','Fortsätt läsa',()=>{
  const v=parseView(store.get('lastReading',''));
  if(!v)return toast('Den sparade läspositionen saknas.');
  restoreView(v);replaceViewURL(v)
},menu);
function toolMenu(){
  const p=dialog('Läsverktyg','<div class="toolGrid"></div>'),g=$('.toolGrid',p);
  for(const [title,fn] of [
    ['Läsläge · Alt+L',()=>focusMode(true)],['Bokmärken',()=>bookmarks()],['Historik',()=>historyDialog()],
    [pair()?'Sök i båda':'Sök i källan',()=>searchDialog()],['Jämför CRR-lydelser',()=>compareDialog()],
    ['Citatsamling',collection],['Spara eller dela',()=>$('#bshare').click()],['Spara läsposition',()=>saveLast(true)]
  ])g.append(btn(title,()=>{close();fn()}))
}
function focusMode(value){
  if(!DOC[docKey(0)])value=false;
  toggleControls(()=>{
    body.classList.toggle('reading',value);reading.textContent=value?'Avsluta läsläge':'Läsläge';
    reading.setAttribute('aria-pressed',value);
    if(value){showPins(false);$('#first').classList.remove('expanded');$('#split').classList.remove('expanded')}
    refresh()
  })
}
function trail(r,text,id){
  const e=$(r?'#trailR':'#trailL');if(!e)return;
  e.textContent=text.split(' › ').slice(1).reverse().join(' ‹ ');e.title=text;e.dataset.id=id
}
function makeStrip(r){
  const host=r?$('#split'):$('#first'),strip=document.createElement('div');strip.className='compactHead';
  const toc=btn('Innehåll',()=>$(r?'#sptoc':'#lptoc').click());
  toc.setAttribute('aria-controls',panel(r).id);
  const title=line(strip,'compactTitle');
  line(title,'miniSource','b');line(title,'miniTrail','span').id=r?'trailR':'trailL';
  const expand=btn('Verktyg',()=>toggleControls(()=>host.classList.toggle('expanded')),'Visa eller dölj sökfält och verktyg');
  const star=btn('☆',()=>addMark(current(r),edition(r)),'Bokmärk läspositionen');
  strip.prepend(toc);strip.append(star,expand);host.prepend(strip)
}
makeStrip(false);makeStrip(true);
const singleLine=line(bar,'compactTitle','div');singleLine.id='soloTitle';
function titleFor(r){
  const k=docKey(r);if(!DOC[k])return '';
  return SHORT[k]+' · '+(k==='crr'?VLAB[edition(r)]?.label:k==='gdod'?(earlier(state().asAt)?'äldre lydelse':'från 19.10.2026'):DOC[k].version)
}
function leaving(k){
  if(DOC[docKey(0)]&&(k==='home'||k==='tema')){
    saveLast();body.classList.remove('reading');reading.textContent='Läsläge';reading.setAttribute('aria-pressed','false')
  }
}
function refresh(){
  const isDoc=!!DOC[docKey(0)];
  body.classList.toggle('paired',!!pair());
  body.classList.toggle('legalText',isDoc);
  resume.hidden=!store.get('lastReading','');
  singleLine.textContent=titleFor(false);
  for(const r of [false,true]){
    const labelElem=$(r?'#split .miniSource':'#first .miniSource');
    labelElem.textContent=titleFor(r);
    const controls=$(r?'#rightSide .treeControls':'#side .treeControls');
    const key=docKey(r)+'-'+edition(r);
    if(controls&&key!==controls.dataset.key){
      controls.dataset.key=key;
      $('input',controls).value='';$('select',controls).value='';
      const irk=$('.irkOnly',controls);irk.hidden=docKey(r)!=='crr';irk.setAttribute('aria-pressed','false');
      if(nav(r))applyTree(r)
    }
  }
  mobileLayout();badges();cache();
  if(searchKey&&searchKey!==searchContext())clearHits()
}

/* Sidopanelerna arbetar mot den monterade innehållsförteckningen för respektive lydelse. */
function badges(){
  for(const r of [false,true]){
    const tree=nav(r);if(!tree)continue;
    const doc=r?$('#spbody'):leftDoc();
    if(doc)for(const e of $$('.starButton.saved',doc))e.classList.remove('saved');
    for(const a of $$('.hasMark,.hasMemo',tree))a.classList.remove('hasMark','hasMemo');
    const mark=(id,cls)=>{
      if(asDoc(id)!==docKey(r))return;
      const a=$('a[href="#'+CSS.escape(artOf(id)||id)+'"]',tree);if(a)a.classList.add(cls);
      if(cls==='hasMark'&&doc)$('#'+CSS.escape((r?'S_':'')+(artOf(id)||id))+' .starButton',doc)?.classList.add('saved')
    };
    for(const k of api.noteIds(edition(r)))mark(k,'hasMemo');
    for(const m of savedMarks||[])if((asDoc(m.id)!=='crr'||m.v===edition(r))&&(asDoc(m.id)!=='gdod'||earlier(m.day)===earlier(state().asAt)))mark(m.id,'hasMark')
  }
}
function applyTree(r){
  const t=nav(r),c=$('.treeControls',panel(r));if(!t||!c)return;
  const q=$('input',c).value.toLowerCase().trim(),irk=$('.irkOnly',c).getAttribute('aria-pressed')==='true';
  const level=$('select',c).value,branch=$('a[href="#crr-h-prt_III.tis_II.cpt_3"]',t)?.parentElement;
  const filtered=!!q||irk;
  for(const li of $$('li',t).reverse()){
    const a=li.querySelector(':scope>a');if(!a)continue;
    const belongs=!irk||!!branch?.contains(li);
    const own=belongs&&(!q||a.textContent.toLowerCase().includes(q)||a.hash.slice(1).toLowerCase().includes(q));
    const child=!!li.querySelector(':scope>ul>li:not(.treeOff)');
    const depth=+(li.className.match(/\blv(\d+)/)?.[1]||1);
    li.classList.toggle('treeOff',(!own&&!child)||!!(level&&!q&&(depth>+level||li.classList.contains('ta'))));
    if(li.classList.contains('tg')){
      if(filtered||level){
        if(!li.hasAttribute('data-was-open'))li.dataset.wasOpen=li.classList.contains('open')?'1':'0';
        expandBranch(li,child)
      }else if(li.hasAttribute('data-was-open')){
        expandBranch(li,li.dataset.wasOpen==='1');delete li.dataset.wasOpen
      }
    }
  }
  const msg=$('.treeMsg',c);
  msg.hidden=!!$('li:not(.treeOff)',t);
  if(filtered||level)panel(r).scrollTop=0
}
function treeControls(r){
  const side=panel(r),head=$('.toc-head',side),c=line(head,'treeControls');
  c.innerHTML=`<input type="search" aria-label="Filtrera innehållet" placeholder="Filtrera innehållet"><div class="treeRow">
  <select aria-label="Rubrikdjup"><option value="">Alla nivåer</option>${[1,2,3,4,5,6].map(n=>'<option value="'+n+'">Rubriker 1–'+n+'</option>').join('')}</select>
  <button class="irkOnly" type="button" aria-pressed="false" title="Bara kapitlet om internmetoden i CRR">IRK</button>
  <button type="button" class="unfold" aria-label="Fäll ut alla" title="Fäll ut alla">＋</button><button type="button" class="fold" aria-label="Fäll in alla" title="Fäll in alla">−</button></div><small class="treeMsg" hidden>Inga träffar</small>`;
  $('input',c).oninput=$('select',c).onchange=()=>applyTree(r);
  $('.irkOnly',c).onclick=e=>{const b=e.currentTarget;b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');applyTree(r)};
  for(const expand of [true,false])$(expand?'.unfold':'.fold',c).onclick=()=>{
    if(expand){$('select',c).value='';applyTree(r)}
    for(const li of $$('li.tg',nav(r)))expandBranch(li,expand)
  };
  const drag=line(head,'treeGrip');drag.tabIndex=0;
  drag.setAttribute('role','separator');drag.setAttribute('aria-orientation','vertical');
  drag.setAttribute('aria-label','Ändra bredd på innehållsförteckningen');
  const w=r?'--treeR':'--treeL',key=r?'rightWidth':'leftWidth';
  function width(v){
    const value=Math.round(Math.min(500,Math.max(210,v)));
    body.style.setProperty(w,value+'px');drag.setAttribute('aria-valuenow',value);store.set(key,String(value))
  }
  drag.setAttribute('aria-valuemin',210);drag.setAttribute('aria-valuemax',500);
  if(+store.get(key,0))width(+store.get(key,0));
  drag.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();
    toggleControls(()=>width(side.offsetWidth+(e.key==='ArrowRight'!==r?16:-16)))
  };
  drag.onpointerdown=e=>{
    const a=readingPoint(),b=pair()&&readingPoint(true),start=e.clientX,sz=side.offsetWidth;
    drag.setPointerCapture(e.pointerId);
    drag.onpointermove=ev=>width(sz+(ev.clientX-start)*(r?-1:1));
    drag.onlostpointercapture=()=>{drag.onpointermove=null;restoreReading(a);restoreReading(b,true);cache()}
  };
  let timer;
  side.addEventListener('mouseover',e=>{
    const a=e.target.closest('.toc li.ta>a');if(!a||!hoverOn()||e.sourceCapabilities?.firesTouchEvents)return;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(!a.matches(':hover'))return;
      const fr=fragment(a.hash.slice(1),'sv',edition(r));if(!fr)return;
      fr.fromRight=r;
      showPop(prefLang(fr),a.getBoundingClientRect(),0)
    },400)
  });
  side.addEventListener('mouseout',e=>{
    if(!e.target.closest('.toc a'))return;
    clearTimeout(timer);timer=setTimeout(()=>{if(!$('.pop:hover')&&!$('.pop[data-locked="1"]'))closePops()},290)
  });
  side.addEventListener('scroll',()=>{clearTimeout(timer);if(!$('.pop:hover'))closePops()},{passive:true})
}

/* Samma monterade texter behåller läspositionerna vid byte av mobilvy. */
const layouts=[['switch','Växla'],['stack','Stapla'],['columns','Kolumner']];
const modes=line(bar,'','div');modes.id='mobileModes';
const choice=selectBox('Placering av rättskällor',layouts,store.get('layout','switch'));
let pane=0;
const switches=[0,1].map(i=>clickable('pane'+i,'',()=>switchPane(i),modes));
modes.append(choice,btn('Stäng',()=>setSplit(false),'Avsluta två källor'));
choice.onchange=()=>toggleControls(()=>{store.set('layout',choice.value);mobileLayout();cache()});
function mobileLayout(){
  body.dataset.layout=choice.value||'switch';body.dataset.pane=pane;
  switches.forEach((b,i)=>{
    b.textContent=(i+1)+' '+(SHORT[docKey(i)]||'');b.setAttribute('aria-pressed',pane===i);
    b.title=titleFor(i)
  })
}
function switchPane(i){
  pane=i;mobileLayout();
  if(!splitDesktop.matches&&pair()){
    if(i)showLeftSide(false);else spSetToc(false)
  }
  cache()
}
splitDesktop.addEventListener('change',()=>{mobileLayout();setBarH();observe()});
const openGroups=r=>$$('li.tg',nav(r)||panel(r)).map((li,i)=>li.classList.contains('open')?i:'').filter(n=>n!=='').join('.')||'-';
function describe(v,a,b){
  const n=prop=>parseInt(body.style.getPropertyValue(prop))||0;
  if(a)v.lx=Math.round(a.offset);
  if(b)v.rx=Math.round(b.offset);
  const left=$('#btoc').getAttribute('aria-expanded')==='true',right=pair()&&!$('#rightSide').hidden;
  v.ui=[$('#ratio').value,+state().syncScroll,+left,+right,+body.classList.contains('reading'),
    Math.max(0,choice.selectedIndex),pane,n('--treeL'),n('--treeR'),+!$('#pins').hidden].join('.');
  v.ol=openGroups(false);if(b)v.or=openGroups(true)
}
function validate(v,p){
  for(const key of ['lx','rx']){
    const s=p.get(key);if(/^-?\d{1,6}$/.test(s)&&+s<=5000)v[key]=+s
  }
  const u=p.get('ui');
  if(!/^\d\d\.[01]\.[01]\.[01]\.[01]\.[012]\.[01]\.(?:\d{3}|0)\.(?:\d{3}|0)\.[01]$/.test(u))return;
  const a=u.split('.').map(Number);
  if(a[0]<32||a[0]>68||a.slice(7,9).some(x=>x&&(x<210||x>500)))return;
  v.ui=u;
  for(const k of ['ol','or'])if(/^(?:-|\d{1,4}(?:\.\d{1,4}){0,999})$/.test(p.get(k)))v[k]=p.get(k)
}
function layout(v){
  if(v.a==='start')return;
  setSync(false);
  if(!v.ui)return;
  const [ratio,,left,right,focus,layoutIndex,,lw,rw,pins]=v.ui.split('.').map(Number);
  setRatio(ratio);choice.selectedIndex=layoutIndex;mobileLayout();
  for(const r of [0,1]){
    if(!docKey(r))continue;
    const c=$('.treeControls',panel(r));$('input',c).value='';$('select',c).value='';
    $('.irkOnly',c).setAttribute('aria-pressed','false');applyTree(r)
  }
  for(const [w,k] of [[lw,'--treeL'],[rw,'--treeR']])body.style.setProperty(k,w?w+'px':'');
  if($('#tocs').hidden)$('#backtoc').click();
  showLeftSide(!!left);spSetToc(!!right&&!!v.b);showPins(!!(v.p&&pins));
  body.classList.toggle('reading',!!focus);reading.textContent=focus?'Avsluta läsläge':'Läsläge';
  reading.setAttribute('aria-pressed',!!focus);
  setBarH();observe()
}
let restoring=0;
function restored(v){
  if(!v.ui)return;
  const u=v.ui.split('.').map(Number);
  pane=v.b?u[6]:0;mobileLayout();
  const id=++restoring;
  function reset(){
    if(restoring!==id)return;
    for(const [r,key] of [[false,'ol'],[true,'or']]){
      if(!v[key]||!nav(r))continue;
      const open=new Set(v[key].split('.'));
      $$('li.tg',nav(r)).forEach((li,i)=>expandBranch(li,open.has(String(i))))
    }
  }
  reset();setTimeout(reset,310);
  setTimeout(()=>{if(restoring===id&&pair()&&v.b&&u[1])setSync(true)},500)
}
let saveTimer;
function saveLast(explicit=false){
  if(!DOC[docKey(0)])return;
  const url=linkFor(onlyView());const ok=store.set('lastReading',url);
  resume.hidden=!ok;
  if(explicit)toast(ok?'Läspositionen finns på startsidan.':'Läspositionen kunde inte sparas.')
}
function cache(){clearTimeout(saveTimer);if(DOC[docKey(0)])saveTimer=setTimeout(saveLast,650)}
window.addEventListener('pagehide',()=>saveLast());
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveLast()});
bar.addEventListener('input',cache);document.addEventListener('click',cache);

/* Lokala bokmärken, fristående från anteckningar. */
function visitMark(m,r){
  if(asDoc(m.id)==='gdod'&&earlier(state().asAt)!==earlier(m.day)){
    if(!pickDate(m.day||''))return toast('Byt frågedatum innan du öppnar bokmärket.')
  }
  move(m.id,r,m.v)
}
const savedMarks=localList('bookmarks',m=>m&&typeof m.id==='string'&&typeof m.folder==='string'&&typeof m.v==='string');
function addMark(id,v,citedDay=state().asAt){
  if(!(asDoc(id)==='gdod'?glUnit(id,citedDay):valid(id,v)))return toast('Välj en bestämmelse i rättskällan.');
  if(!savedMarks)return toast('Bokmärkena har ett okänt format. Inget har skrivits över.');
  const day=asDoc(id)==='gdod'?citedDay:'';
  const item=savedMarks.find(m=>m.id===id&&m.v===v&&earlier(m.day)===earlier(day));
  const p=dialog(item?'Redigera bokmärke':'Nytt bokmärke','<strong></strong><p><label>Mapp <input list="folders" maxlength="80" placeholder="Favoriter"></label><datalist id="folders"></datalist></p>');
  $('strong',p).textContent=name(id);const input=$('input',p);input.value=item?.folder||'';
  for(const f of new Set(savedMarks.map(m=>m.folder)))$('datalist',p).append(new Option(f,f));
  const save=clickable('saveMark','Spara',()=>{
    const m={id,v,day,folder:input.value.trim()||'Favoriter'};
    const list=item?savedMarks.map(o=>o===item?m:o):[...savedMarks,m];
    if(saveMarks(list)){close();toast('Bokmärket har sparats.')}
  },p);
  input.onkeydown=e=>{if(e.key==='Enter')save.click()};input.focus();
  if(item)p.append(btn('Ta bort',()=>{if(saveMarks(savedMarks.filter(x=>x!==item)))close()}))
}
function saveMarks(list){
  if(!write('bookmarks',list))return false;
  savedMarks.splice(0,savedMarks.length,...list);badges();quickMarks();return true
}
for(const [button,d] of [[homeMarks,'M6 3h12v18l-6-4-6 4z'],[resume,'M3 12a9 9 0 1 0 3-6L3 9m0-6v6h6m3-2v5l3 2']]){
  button.insertAdjacentHTML('afterbegin','<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>')
}
const quick=line(menu,'quickMarks');
function quickMarks(){
  quick.replaceChildren();
  for(const m of (savedMarks||[]).filter(o=>o.folder==='Favoriter').slice(0,3)){
    quick.append(btn('★ '+name(m.id),()=>visitMark(m,false)))
  }
}
function bookmarks(){
  const p=dialog('Bokmärken','<p>Sparas bara i den här webbläsaren. De tre första i Favoriter visas på startsidan.</p>');
  if(!savedMarks){p.textContent='Okänt format. Dina bokmärken har inte ändrats.';return}
  const actions=line(p);
  for(const r of [0,1])if(DOC[docKey(r)])actions.append(btn('Bokmärk '+name(current(r)),()=>addMark(current(r),edition(r))));
  if(!savedMarks.length){line(p).textContent='Inga sparade bokmärken.';return}
  const folders=selectBox('Visa mapp',[['','Alla mappar'],...Array.from(new Set(savedMarks.map(m=>m.folder)),f=>[f,f])],'');
  p.append(folders);const list=line(p,'bookmarkList');let dragged;
  function draw(){
    list.replaceChildren();const items=savedMarks.filter(m=>!folders.value||folders.value===m.folder);
    function sort(from,to){
      if(!to||!from||from===to)return;
      const a=savedMarks.slice();a.splice(a.indexOf(to),0,...a.splice(a.indexOf(from),1));
      if(saveMarks(a))draw()
    }
    items.forEach((m,i)=>{
      const row=line(list,'bookmarkRow row');row.draggable=true;
      row.ondragstart=e=>{dragged=m;e.dataTransfer.setData('text/plain',m.id)};
      row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();sort(dragged,m);dragged=null};
      const d=line(row,'bookmarkLabel');line(d,'','b').textContent=name(m.id);
      line(d,'','small').textContent=m.folder+(asDoc(m.id)==='crr'?' · '+(VLAB[m.v]?.label||m.v):m.day?' · '+fmtD(m.day):'');
      for(const r of [0,1])row.append(btn('Ruta '+(r+1),()=>{close();visitMark(m,r)}));
      row.append(btn('↑',()=>sort(m,items[i-1]),'Flytta upp'),btn('↓',()=>sort(m,items[i+1]),'Flytta ned'),btn('Ändra',()=>addMark(m.id,m.v)))
    })
  }
  folders.onchange=draw;draw()
}
function historyDialog(){
  const p=dialog('Läshistorik');
  for(const i of pair()?[0,1]:[0]){
    const a=paneJournal[i];
    line(p,'','h3').textContent='Ruta '+(i+1);
    const row=line(p,'row pathRow');
    if(!a.length){row.textContent='Inga tidigare uppslag.';continue}
    const jump=n=>{close();jumpHistory(i,n-cursor[i])};
    row.append(btn('Till utgångspunkten',()=>jump(0)));
    a.forEach((item,n)=>{
      const b=btn(name(item.id),()=>jump(n),name(item.id)+' · '+VLAB[item.v].label);
      if(n===cursor[i])b.setAttribute('aria-current','step');
      row.append(' › ',b)
    })
  }
}
function origin(r){
  const p=readingPoint(r);if(!p)return;
  const last=paneJournal[+r][cursor[+r]];
  if(last?.id!==p.id||last.v!==edition(r)||Math.abs(last.offset-p.offset)>2)remember(+r,p.id,Math.round(p.offset))
}
document.addEventListener('click',e=>{
  if(e.target.closest('.doc a.x,.toc a,.pop a.x,.card a.x')&&DOC[docKey(0)])origin(!!e.target.closest('#spbody,#sptocs'))
},true);
document.addEventListener('contextmenu',e=>{
  const a=e.target.closest('.doc a.x,.toc a[href^="#"],.pop a.x,.card a.x');
  if(!a||incompleteLink(a)||getSelection()?.toString().trim()||!DOC[docKey(0)])return;
  const r=!!a.closest('#spbody,#sptocs'),v=r?edition(1):contextVersionFor(a);
  const id=a.hash?.slice(1);if(!valid(id,v))return;
  e.preventDefault();closePops();const p=dialog(name(id)),row=line(p);
  for(const [title,fn] of [
    ['Gå till',()=>{origin(r);move(id,r,v)}],['Öppna i andra rutan',()=>move(id,!r,v)],
    ['Fäst',()=>{const f=fragment(id,'sv',v);if(f){f.fromRight=r;pinFr(f)}}],['Bokmärk',()=>addMark(id,v)],
    ['Kopiera direktlänk',()=>copy(link(id,v))],['Kopiera bestämmelse',()=>citationDialog(id,v)]
  ])row.append(btn(title,()=>{close();fn()}))
});


/* Utdrag lagras bara i fliken. Ett citat får aldrig ärva en annan språkversion. */
let quotes=[],pendingQuote;
const pick=line(body,'readerFloat');pick.id='readingSelection';pick.hidden=true;
pick.onpointerdown=e=>{if(e.pointerType==='mouse')e.preventDefault()};
pick.append(btn('Citera markering',()=>{
  const q=pendingQuote;if(!q)return;pick.hidden=true;getSelection().removeAllRanges();
  citationDialog(q.id,q.v,q.lang,q)
}),btn('Bokmärk',()=>{if(pendingQuote)addMark(pendingQuote.id,pendingQuote.v,pendingQuote.day)}));
const pickWarning=line(body,'readerFloat');
pickWarning.id='selectionWarning';pickWarning.setAttribute('role','status');pickWarning.hidden=true;
function invalidSelection(){
  pickWarning.textContent='Markera enbart rättstext ur en lydelse och ett språk åt gången.';
  pickWarning.hidden=false;return null
}
function selectedText(){
  pickWarning.hidden=true;
  const sel=getSelection();if(!sel?.rangeCount||sel.isCollapsed||$('#action').open)return;
  const range=sel.getRangeAt(0),ancestor=range.commonAncestorContainer;
  const host=ancestor.nodeType===1?ancestor:ancestor.parentElement;
  const art=host.closest('.art,.rct');
  if(!art||!art.closest('#content .doc,#spbody .doc'))return;
  const r=!!art.closest('#spbody'),old=host.closest('details.amold');
  const content=range.cloneContents();
  if(host.closest('.amd summary,.amn')||content.querySelector('.enside,.amd,.amold,.amn,summary')||
     (host.closest('.amd')&&!old))return invalidSelection();
  const el=host.closest('[data-enid],[id]');if(!el)return;
  const id=old?oldSelectionId(art,old,host):(el.dataset.enid||el.id).replace(/^(?:S_|en_)/,'');
  const day=old?priorGLDay:state().asAt;
  const v=old?dateVersion(day)?.v:edition(r);
  if(!id||!v||!(old?glUnit(id,day):valid(id,v)))return invalidSelection();
  const lang=host.closest('.enside')||DOC[docKey(r)].lang==='en'?'en':'sv';
  $$('button,.cp,.chips,.amd,.mod,.note',content).forEach(n=>n.remove());
  // Om markeringen ligger helt i ett index följer inte själva elementet med.
  const script=host.closest('sup,sub');
  if(script&&!script.closest('.fnr')){
    const wrap=document.createElement(script.localName);wrap.append(content);content.append(wrap)
  }
  const quote=quoteContent(content);
  if(quote.text)return {id,v,lang,...quote,day,historical:!!old}
}
let selectionTime;
document.addEventListener('selectionchange',()=>{
  clearTimeout(selectionTime);
  selectionTime=setTimeout(()=>{pendingQuote=selectedText();pick.hidden=!pendingQuote},140)
});
function format(c,id,v,selection){
  if($('#citeShort')?.checked)c.ref=name(id);
  if($('#useSelection')?.checked&&selection&&selection.id===id&&selection.v===v&&selection.lang===c.lang){
    c.text=selection.text;c.runs=selection.runs
  }
  c.full=citationText(c)
}
function citeOptions(page,sel,l,v,redraw,selection,day){
  const settings=line(page);$('#citePreview').before(settings);
  settings.innerHTML='<label><input id="citeShort" type="checkbox"> Kort hänvisning</label>';
  if(selection)settings.insertAdjacentHTML('beforeend','<label><input type="checkbox" id="useSelection" checked> Bara markerad text</label>');
  if(selection?.historical){
    const info=line(page,'','p');info.id='oldQuote';
    info.textContent='Du citerar lydelsen före 19.10.2026. Direktlänken öppnar den 18.10.2026, sista dagen med denna lydelse.';
    page.prepend(info)
  }
  const use=$('#useSelection');
  const update=()=>{
    if(use){
      use.disabled=sel.value!==selection.id||l.value!==selection.lang;
      use.parentElement.hidden=use.disabled
    }
    redraw()
  };
  sel.onchange=l.onchange=settings.onchange=update;
  settings.append(btn('Bokmärk',()=>addMark(sel.value,v,day)));
  const row=line(page);
  clickable('quoteAdd','Lägg till i citatsamling',()=>{
    const c=citation(sel.value,v,l.value,day);if(!c)return;
    format(c,sel.value,v,selection);quotes.push(c);
    $('#citeWarn').textContent='Tillagt i citatsamlingen ('+quotes.length+'). '+$('#citeWarn').textContent
  },row);
  row.append(btn('Visa citatsamling',collection))
}
function wordItem(label,sub,text){
  const node=document.createElement('div');
  for(const s of text.split('\n'))line(node,'','p').textContent=s;
  return {label,sub,node}
}
function collection(){
  const p=dialog('Citatsamling','<p>Markera text inom en artikel eller välj Kopiera. Citaten finns kvar tills du laddar om eller stänger fliken. Kontrollera tabeller och formler mot originalet.</p>');
  if(!quotes.length)return;
  const row=line(p);
  clickable('quoteWord','Exportera till Word',()=>exportDocx(quotes.map(citationItem),'Citat ur rättskällor',false),row);
  row.append(btn('Kopiera alla',async()=>{
    const text=quotes.map(c=>c.full).join('\n\n');
    try{await copyFormatted(text,quotes.map(c=>citationHTML(c)).join('<hr>'));toast('Citat kopierade')}
    catch{copy(text)}
  }));
  quotes.forEach((c,i)=>{
    const part=line(p,'quotePart');line(part,'','b').textContent=c.ref;
    line(part,'','small').textContent=c.edition+' · '+c.lang.toUpperCase();
    if(c.warning)line(part,'quoteWarning','strong').textContent=c.warning;
    line(part,'','p').innerHTML=richText(c.runs);
    part.append(btn('Ta bort',()=>{quotes.splice(i,1);collection()}))
  })
}
document.addEventListener('click',e=>{
  const star=e.target.closest('.starButton');
  if(star)addMark(star.dataset.id,contextVersionFor(star))
});

/* Sök i de monterade källorna. Utvidgningarna är sökord, inte definitioner. */
const groups=[
  ['IRK','internmetod','intern riskklassificering','IRB','internal ratings based','internal ratings-based'],
  ['fallissemang','default'],['PD','sannolikhet för fallissemang','probability of default'],
  ['LGD','förlust vid fallissemang','loss given default'],['EAD','exponering vid fallissemang','exposure at default'],
  ['konverteringsfaktor','conversion factor','CCF'],['riskvägt exponeringsbelopp','riskvägda exponeringsbelopp','risk weighted exposure','RWA'],
  ['väsentlig ändring','väsentliga ändringar','material change'],['riskklassificeringssystem','rating system'],
  ['validering','validation'],['representativitet','representativeness'],['förhandsanmälan','prior notification']
];
const storedQueries=localList('queries',o=>o&&typeof o.q==='string'&&Array.isArray(o.scope));
let searchKey='',hits=[],earlierHits=[],marks=[],selected=-1,terms=[],request=0,searchState={q:'',scope:[]};
const resultsBar=line(body,'readerFloat');resultsBar.id='matched';resultsBar.hidden=true;
const ticks=[0,1].map(()=>{const t=line(body,'hitTrack');t.hidden=true;return t});
const searchContext=()=>[docKey(0),edition(0),docKey(1),edition(1),state().asAt].join('|');
function unmark(){
  for(const m of marks){const p=m.parentNode;if(p){m.replaceWith(m.textContent);p.normalize()}}
  marks=[]
}
function clearHits(){
  unmark();hits=[];earlierHits=[];searchKey='';resultsBar.hidden=true;selected=-1;
  ticks.forEach(t=>{t.hidden=true;t.replaceChildren()})
}
function drawTicks(){
  if(!hits.length)return;
  for(const r of [0,1]){
    const track=ticks[r],items=hits.filter(h=>h.r===r);
    track.hidden=!items.length||(!splitDesktop.matches&&body.dataset.layout==='switch'&&pair()&&pane!==r);
    if(track.hidden)continue;
    const root=scrollRoot(r),win=root===window,sc=win?document.scrollingElement:root;
    const top=anchorTop(r),rect=win?{right:innerWidth,bottom:innerHeight}:root.getBoundingClientRect();
    const h=rect.bottom-top,dist=sc.scrollHeight,scroll=sc.scrollTop;
    const ys=items.map(o=>100*(o.el.getBoundingClientRect().top+scroll-(win?0:top))/dist);
    track.style.cssText=`top:${top}px;height:${h}px;right:${Math.max(1,innerWidth-rect.right+1)}px`;
    track.replaceChildren();
    items.forEach((o,j)=>{
      const b=btn('',()=>openHit(o),name(o.id));b.tabIndex=-1;b.style.top=Math.max(0,Math.min(99,ys[j]))+'%';
      track.append(b)
    })
  }
}
let paint;
function redrawTicks(){if(!hits.length)return;clearTimeout(paint);paint=setTimeout(drawTicks,170)}
window.addEventListener('resize',redrawTicks);
document.addEventListener('click',redrawTicks);
function openHit(o){
  if(!o||searchContext()!==searchKey||!o.el.isConnected)return clearHits();
  if(locks[o.r])return toast('Lås upp rutan först.');
  if($('#action').open)close();
  unmark();selected=hits.indexOf(o);origin(o.r);move(o.id,o.r,o.v);
  if(o.en)openEnglishHit(o.id,!!o.r,terms,marks);
  else{
    markTerms(o.el,terms,marks);
    const para=marks[0]?.closest('.pt[id],.np[id],p[id],[data-ps][id]');
    if(para)restoreReading({id:para.id.replace(/^S_/,''),offset:22},!!o.r)
  }
  resultsBar.replaceChildren(btn('‹',()=>step(-1),'Föregående träff · Skift+F3'),
    btn((selected+1)+' / '+hits.length+' · Träfflista',()=>searchDialog(searchState,true)),
    btn('›',()=>step(1),'Nästa träff · F3'),btn('×',clearHits,'Avsluta sökning'));
  resultsBar.hidden=false;redrawTicks()
}
function step(n){if(hits.length)openHit(hits[(selected+n+hits.length)%hits.length])}
function listHits(box){
  box.replaceChildren();
  if(!hits.length&&!earlierHits.length){box.textContent='Inga träffar i urvalet.';return}
  for(const r of [0,1]){
    const group=hits.filter(o=>o.r===r);if(!group.length)continue;
    line(box,'','h3').textContent='Ruta '+(r+1)+' · '+titleFor(r)+' · '+group.length;
    const list=line(box,'hitGroup');
    for(const o of group){
      const b=btn((o.en?'EN · ':'')+label(o.id)+' '+o.title,()=>openHit(o));
      resultEdition(b,o.id,o.v,o.day);
      b.dataset.id=o.id;line(b,'','small').textContent=o.excerpt;list.append(b)
    }
  }
  for(const group of earlierHits){
    const details=line(box,'olderHits','details');
    line(details,'','summary').textContent='Ruta '+(group.r+1)+' · Äldre lydelse · '+group.title+' · '+group.list.length;
    if(!group.day)resultEdition(details.firstElementChild,group.list[0].id,group.v);
    const list=line(details,'hitGroup');
    for(const o of group.list){
      const b=btn((o.en?'EN · ':'')+label(o.id)+' '+o.title,()=>openOlder(o));
      b.dataset.id=o.id;
      line(b,'','small').textContent=o.excerpt;list.append(b)
    }
  }
}
function olderEditions(r){
  const k=docKey(r),v=edition(r);
  if(k==='crr')return Object.keys(VLAB).filter(key=>key<v).sort().reverse().map(key=>({
    r,v:key,day:'',title:'CRR · '+VLAB[key].label
  }));
  if(k==='gdod'&&!earlier(state().asAt))return [{r,v:dateVersion(priorGLDay).v,day:priorGLDay,title:'EBA/GL/2016/07 · före 19.10.2026'}];
  return []
}
function openOlder(o){
  if(locks[o.r]||(o.day&&locks.some(Boolean)))return toast('Lås upp läsrutorna först.');
  const ts=terms.slice();close();origin(o.r);
  if(o.day&&!pickDate(o.day))return;
  move(o.id,o.r,o.v);
  const el=document.getElementById((o.r?'S_':'')+o.id);
  if(!el)return;
  if(o.en){
    unmark();return openEnglishHit(o.id,!!o.r,ts,marks)
  }else{
    unmark();markTerms(el,ts,marks);
    const para=marks[0]?.closest('.pt[id],.np[id],p[id],[data-ps][id]');
    if(para)restoreReading({id:para.id.replace(/^S_/,''),offset:22},!!o.r)
  }
  const view=onlyView();view[o.r?'b':'a']=o.id;
  delete view[o.r?'rx':'lx'];
  replaceViewURL(view)
}
function searchDialog(init=searchState,back=false){
  const p=dialog(pair()?'Sök i båda källorna':'Sök i källan',`<form id="allForm">
    <div class="row"><input type="search" aria-label="Sökord" id="allQuery" placeholder="Sökord eller exakt fras inom citattecken" required maxlength="250"><button>Sök</button></div>
    <div id="allScope"></div>
    <div class="row"><label><input type="checkbox" id="extended"> Närliggande sökord</label>
    <label><input type="checkbox" id="english"> Sök även i engelsk text</label>
    <label id="olderLabel"><input type="checkbox" id="includeOlder"> Sök även i äldre lydelser</label></div>
    <small id="olderNote" hidden>Äldre CRR-lydelser och tidigare fallissemangsriktlinjer visas separat per lydelse. Klick på en äldre träff byter lydelse. För riktlinjerna byts frågedatum till 18.10.2026 i båda rutorna.</small>
    <small>ELLER, -ord och NÄRA/5 kan kombineras. Närliggande ord utökar enskilda IRK-begrepp, t.ex. PD.</small></form>
    <div class="row" id="savedQueries"></div><div role="status" id="allStatus"></div><div id="allHits"></div>`);
  const q=$('#allQuery'),ext=$('#extended'),en=$('#english'),out=$('#allHits'),msg=$('#allStatus');
  const old=$('#includeOlder'),available=!!(olderEditions(0).length||pair()&&olderEditions(1).length);
  $('#olderLabel').hidden=!available;
  old.checked=available&&!!init.older;old.onchange=()=>{$('#olderNote').hidden=!old.checked};old.onchange();
  q.value=init.q;ext.checked=!!init.ext;en.checked=!!init.en;
  const scopes=(pair()?[0,1]:[0]).map(r=>{
    const row=line($('#allScope'),'scopeLine');
    line(row,'','small').textContent=(r+1)+' · '+titleFor(r);
    const items=$$('li.tg>a',nav(r)).filter(a=>!a.closest('[data-vn]')||inVer(a,edition(r)));
    const s=selectBox('Avsnitt i ruta '+(r+1),[['','Hela källan'],...items.map(a=>[a.hash.slice(1),a.textContent.trim()])],init.scope[r]||'');
    if(s.selectedIndex<0)s.selectedIndex=0;
    s.hidden=!items.length;row.append(s);return s
  });
  const read=()=>({q:q.value.trim(),ext:ext.checked,en:en.checked,older:old.checked,scope:scopes.map(s=>s.value),context:searchContext()});
  const controls=$('#savedQueries');
  if(storedQueries){
    clickable('saveQuery','Spara sökning',()=>{
      const x=read();if(!x.q)return;
      const list=[x,...storedQueries.filter(y=>JSON.stringify(y)!==JSON.stringify(x))];
      if(write('queries',list)){storedQueries.splice(0,storedQueries.length,...list);searchDialog(x)}
    },controls);
    if(storedQueries.length){
      const s=selectBox('Sparade sökningar',[['','Sparade sökningar'],...storedQueries.map((x,i)=>[i,x.q])],'');
      s.id='storedQuery';controls.append(s,btn('Hämta',()=>{if(s.value!=='')searchDialog(storedQueries[+s.value])}),
        btn('Ta bort',()=>{if(s.value!==''&&write('queries',storedQueries.filter((x,i)=>i!==+s.value))){storedQueries.splice(+s.value,1);searchDialog(read())}}))
    }
  }
  if(init.context&&init.context!==searchContext())msg.textContent='Sökningen görs i de öppna källorna. Kontrollera avsnitten.';
  if(back)listHits(out);
  $('#allForm').onsubmit=async e=>{
    e.preventDefault();const n=++request,x=read();
    let spec=querySpec(x.q);
    const expand=x.ext&&groups.find(g=>g.some(t=>t.toLowerCase()===x.q.toLowerCase()));
    if(expand)spec=querySpec(expand.map(t=>'"'+t+'"').join(' OR '));
    if(!spec.terms.length){msg.textContent='Ange minst ett sökord.';return}
    msg.textContent='Söker …';out.replaceChildren();
    await new Promise(resolve=>setTimeout(resolve,30));
    if(x.en)await ensureEN();
    if(!out.isConnected||n!==request||x.context!==searchContext())return;
    clearHits();searchState=x;searchKey=searchContext();terms=spec.terms;
    const currentHits=[],archive=[],tmp=document.createElement('template');
    function collect(list,el,id,r,v,day,archived){
      const title=titleOf(el);
      let raw=(title+' '+textOf(el)).replace(/\s+/g,' '),english=false;
      if(!matchText(raw.toLowerCase(),spec)){
        if(!x.en||DOC[docKey(r)].lang==='en')return;
        raw=englishSearchText(id,v,day,true);
        if(!matchText(raw.toLowerCase(),spec))return;
        english=true
      }
      const low=raw.toLowerCase(),i=Math.max(0,Math.min(...spec.terms.map(t=>low.indexOf(t)).filter(k=>k>=0))-45);
      list.push({r,id,el:archived?null:el,title,v,day,en:english,excerpt:(i?'…':'')+raw.slice(i,i+155)+'…'})
    }
    const obsolete=()=>!out.isConnected||n!==request||x.context!==searchContext()||!$('#action').open;
    for(const [r,s] of scopes.entries()){
      const v=edition(r),root=r?$('#spbody'):leftDoc();
      const section=s.value&&$('a[href="#'+CSS.escape(s.value)+'"]',nav(r))?.parentElement;
      const ids=section&&new Set($$('a[href]',section).map(a=>a.hash.slice(1)));
      for(const el of $$('.art[id],.rct[id]',root)){
        if(el.closest('.enside')||!inVer(el,v))continue;
        const id=el.id.replace(/^S_/,'');if(ids&&!ids.has(id))continue;
        collect(currentHits,el,id,r,v,state().asAt,false)
      }
      if(!x.older)continue;
      // Utgå från alla id:n, även artiklar som utgått i den visade CRR-lydelsen.
      const keys=$$('#doc-'+docKey(r)+' .art[id]').filter(el=>!el.closest('.enside')&&(!ids||ids.has(el.id))).map(el=>el.id);
      for(const group of olderEditions(r)){
        msg.textContent='Söker i '+group.title+' …';
        await new Promise(resolve=>setTimeout(resolve,10));
        if(obsolete())return;
        group.list=[];
        for(const id of keys){
          let el;
          if(group.day)el=glUnit(id,group.day);
          else{
            const html=htmlFor(id,group.v);if(!html)continue;
            tmp.innerHTML=html;el=tmp.content.firstElementChild
          }
          if(el&&inVer(el,group.v))collect(group.list,el,id,r,group.v,group.day,true)
        }
        if(group.list.length)archive.push(group)
      }
    }
    if(obsolete())return;
    hits=currentHits;earlierHits=archive;
    msg.textContent=hits.length+' träffar i visade lydelser. '+(x.older?archive.reduce((a,g)=>a+g.list.length,0)+' träffar i äldre lydelser. ':'')+(expand?'Sökord · '+expand.join(', '):'')+(hits.length?' F3 / Skift+F3 går mellan träffar i visade lydelser.':'');
    listHits(out);drawTicks()
  };
  q.focus()
}


/* Jämförelse per textblock. Samma punktnummer är ett strukturellt stöd, inte bevis på samma regel. */
function blocks(html){
  if(!html)return [];
  const tmp=document.createElement('div');tmp.innerHTML=html;
  const lines=linesOf(html,true);
  const tags=new Map();
  for(const el of $$('p,td,th,.pb,.pc,h3',tmp)){
    const id=el.closest('[id]')?.id;
    const t=el.textContent.replace(/\s+/g,' ').trim();
    if(t&&id)tags.set(t,tags.has(t)?'':id)
  }
  return lines.map(({text:t,runs})=>{
    const bare=t.replace(/^(?:\d+[a-z]*\.|[a-z]{1,3}\))\s+/i,'');
    return {t,runs,bare,id:tags.get(t)||tags.get(bare)||''}
  })
}
function matchedRows(a,b){
  const count=arr=>{
    const m=new Map();for(const x of arr)m.set(x.bare,(m.get(x.bare)||0)+1);return m
  };
  const ac=count(a),bc=count(b);
  const common=x=>x.bare.length>15&&ac.get(x.bare)===1&&bc.get(x.bare)===1;
  const key=x=>common(x)?'t'+x.bare:(x.id&&x.id.split('-').length>2?'i'+x.id:'s'+x.t);
  const ops=myers(a.map(key),b.map(key)),rows=[];let i=0,j=0;
  const removed=[],added=[];
  function flush(){
    while(removed.length||added.length)rows.push({x:removed.shift(),y:added.shift()})
  }
  for(const [op] of ops){
    if(op==='='){flush();rows.push({x:a[i++],y:b[j++]})}
    else if(op==='-')removed.push(a[i++]);else added.push(b[j++])
  }
  flush();
  for(const row of rows){
    const {x,y}=row;
    if(x&&y&&x.bare===y.bare&&common(x)&&(x.t!==y.t||x.id&&y.id&&x.id!==y.id))row.note='Möjlig omnumrering';
    else if(x&&common(x)&&x.bare!==y?.bare||y&&common(y)&&x?.bare!==y.bare)row.note='Möjlig flytt';
    row.same=x?.t===y?.t&&!row.note
  }
  return rows
}
const acts={
  '32024R1623':'Artikel 2 · I kraft 9.7.2024. Huvudregel från 1.1.2025. De uppräknade undantagen tillämpas från 9.7.2024.',
  '32024R2987':'Artiklarna 2 och 5 · I kraft 24.12.2024. Ändringen av artikel 382 tillämpas från samma dag.',
  '32024R2795':'Artikel 2 · I kraft 1.11.2024. Tillämpas från 1.1.2025.',
  '32025R1215':'Artikel 2 · I kraft 26.6.2025. Tillämpas från 29.6.2025.',
  '32025R1496':'Artikel 2 · I kraft 20.9.2025. Tillämpas från 1.1.2026.',
  '32019R2033':'Artikel 62 led 14 och artikel 66 · I kraft 25.12.2019. Artiklarna 95–98 utgår med verkan från 26.6.2026.',
  '32026R1221':'Artiklarna 1 och 2 · I kraft 12.9.2026. Tillämpas från 1.1.2027.'
};
function changesAt(id,v){
  if(v==='20250101'&&id==='crr-520a')return ['32024R2795'];
  if(v==='20250101'&&id==='crr-382')return ['32024R1623','32024R2987'];
  if((v==='20240709'||v==='20250101')&&htmlFor(id,v)?.includes('32024R1623'))return ['32024R1623'];
  if(v==='20250629'&&id==='crr-510')return ['32025R1215'];
  if(v==='20260101'&&id==='crr-520a')return ['32025R1496'];
  if(v==='20260626'&&/^crr-9[5-8]$/.test(id))return ['32019R2033'];
  if(v==='20270101'&&/^crr-495[i-v]$/.test(id))return ['32026R1221'];
  return []
}
function changeLinks(){
  for(const b of $$('#sview .blr button[data-id]'))b.parentElement.append(btn('Jämför',()=>compareDialog(b.dataset.id)))
}
function compareDialog(id){
  const vs=Object.keys(VLAB).sort(),now=state().CV;
  const other=state().CMP||((docKey(1)==='crr'&&edition(1)!==now)?edition(1):vs[vs.indexOf(now)-1]||vs[1]);
  const [a,b]=[now,other].sort();
  const ids=[...new Set($$('#doc-crr .art[id]').map(el=>el.id).filter(k=>k.startsWith('crr-')))];
  const p=dialog('Jämför CRR-lydelser');
  $('#action').classList.add('wideDialog');
  const controls=line(p);
  const versions=vs.map(v=>[v,fmtD(VLAB[v].frm)]);
  const article=selectBox('Artikel eller bilaga',ids.map(k=>[k,label(k)]),id||artOf(current(0))||'crr-178');
  if(article.selectedIndex<0)article.value='crr-178';
  const from=selectBox('Från lydelse',versions,a),to=selectBox('Till lydelse',versions,b);
  controls.append(article,from,'→',to);
  const opts=line(p);
  opts.innerHTML='<label><input id="changedOnly" type="checkbox" checked> Endast ändringar</label>';
  const more=line(p,'compareMore','details');
  const summary=line(more,'','summary'),dates=line(more,'dateInfo'),notice=line(more,'compareNotice');
  notice.textContent='Egen textjämförelse. Punktnummer och ordalydelse styr placeringen. Möjliga flyttar och omnumreringar kräver manuell kontroll. Fotnotsnummer, bilder och ändringsmarkeringar jämförs inte.';
  const display=line(p,'matchRows');
  const word=clickable('compareWord','Exportera till Word',()=>{},opts);
  function draw(){
    const id=article.value,[A,B]=[from.value,to.value].sort();
    display.replaceChildren();dates.replaceChildren();word.disabled=true;
    summary.textContent='Ändringsakter, datum och begränsningar';
    if(A===B||!id){display.textContent='Välj två olika lydelser.';return}
    from.value=A;to.value=B;
    const rows=matchedRows(blocks(htmlFor(id,A)),blocks(htmlFor(id,B)));
    const limited=$('#changedOnly').checked,visible=rows.filter(o=>!limited||!o.same);
    const dateText=['Konsolideringsdatum är inte alltid tillämpningsdatum. Kontrollera undantag och övergångsregler per punkt.'];
    line(dates,'','p').textContent=dateText[0];
    const title='CRR · '+label(id)+' · '+fmtD(VLAB[A].frm)+' → '+fmtD(VLAB[B].frm);
    const head=line(display,'matchRow matchHead');
    for(const v of [A,B]){
      const a=line(head,'','a');a.textContent='Konsoliderad '+fmtD(VLAB[v].frm);a.href=sourceLink(id,v,'sv');a.target='_blank';a.rel='noopener';
      dateText.push(a.textContent+' '+a.href)
    }
    const compare=(v)=>linesOf(htmlFor(id,v)||'').join('\n');
    for(const v of vs.filter(v=>v>A&&v<=B)){
      if(compare(v)===compare(vs[vs.indexOf(v)-1]))continue;
      const actsHere=changesAt(id,v),dt=fmtD(VLAB[v].frm);
      const note=dt+(actsHere.length?' · Ändringsakt att kontrollera i EUT, SV':' · Ändringsakt och tillämpningsdatum har inte fastställts.');
      line(dates,'','strong').textContent=note;dateText.push(note);
      for(const act of actsHere){
        const p=line(dates,'','p'),a=line(p,'','a');a.href='https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+act;a.textContent=actName(act);a.target='_blank';a.rel='noopener';
        const info=act==='32024R1623'&&id==='crr-143'&&v==='20240709'
          ?'Artiklarna 1 led 70 c och 2 · I kraft 9.7.2024. Ändringen av artikel 143.5 tillämpas från samma dag.'
          :acts[act];
        p.append(' · '+info);dateText.push(p.textContent+' '+a.href)
      }
    }
    if(dates.children.length>1){
      summary.textContent+=' · '+Array.from(dates.querySelectorAll('strong'),n=>n.textContent.split(' · ')[0]).join(', ');
      const disclaimer='Aktuppgifter kontrollerade 15.12.2026. Kopplingen till enskilda textändringar är vägledande.';
      line(dates,'','small').textContent=disclaimer;dateText.push(disclaimer)
    }
    if(!visible.length){line(display,'emptyRows').textContent=rows.length?'Inga skillnader i den jämförda texten.':'Text saknas i båda lydelserna.';return}
    const check=state().asAt;
    if(check)dateText.push('Frågedatum '+fmtD(check)+'. '+(sourceDate('crr',check,state().CV).warning||''));
    const items=[wordItem(title,limited?'Endast ändringar':'Samtliga textblock',dateText.join('\n')+'\n'+notice.textContent)];
    for(const {x,y,note,same} of visible){
      const row=line(display,'matchRow'+(same?' same':''));
      if(note)line(row,'moveNote','b').textContent=note;
      const l=line(row,'','p'),r=line(row,'','p');
      if([x,y].some(z=>z?.runs.some(t=>t.src||t.script))){
        l.innerHTML=x?richText(x.runs):'—';r.innerHTML=y?richText(y.runs):'—'
      }else if(same){l.textContent=x.t;r.textContent=y.t}
      else if(x&&y&&x.t.length+y.t.length<2600){
        // Rendera varje lydelse separat så att även blanksteg och skiljetecken bevaras.
        for(const [op,t] of myers(x.t.split(/(\s+)/),y.t.split(/(\s+)/))){
          if(op==='='){l.append(t);r.append(t)}
          else line(op==='-'?l:r,'',op==='-'?'del':'ins').textContent=t
        }
      }else{
        if(x)line(l,'','del').textContent=x.t;else l.textContent='—';
        if(y)line(r,'','ins').textContent=y.t;else r.textContent='—'
      }
      items.push({label:note||(same?'Oförändrad':!x?'Tillagd':!y?'Borttagen':'Ändrad'),
        runs:[fmtD(VLAB[A].frm)+' · ',...(x?.runs||['—']),'\n'+fmtD(VLAB[B].frm)+' · ',...(y?.runs||['—'])]})
    }
    word.disabled=false;word.onclick=()=>exportDocx(items,title,false)
  }
  article.onchange=from.onchange=to.onchange=$('#changedOnly').onchange=draw;draw()
}
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||!DOC[docKey(0)]||$('dialog[open]'))return;
  if(e.key==='F3'&&hits.length){e.preventDefault();step(e.shiftKey?-1:1);return}
  if(e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(e.altKey&&e.key.toLowerCase()==='l'||e.key==='Escape'&&body.classList.contains('reading')&&!$('.pop')){
    e.preventDefault();focusMode(!body.classList.contains('reading'))
  }
});
treeControls(false);treeControls(true);quickMarks();
return {refresh,leaving,trail,badges,cache,switchPane,describe,validate,layout,restored,format,citeOptions,changeLinks}
};
