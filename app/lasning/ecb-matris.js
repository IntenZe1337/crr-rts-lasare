/* Samband i två kapitel i ECB:s guide, juni 2026.
   En matrisrad är ett par av ECB-punkt och mål. Samförekomst är ingen rättsgrund. */
'use strict';
window.irkMatrix=function({mapped,external,levels,target,basis,versionInfo,statusLine,visible,
  modal,el,button,link,badge,jump,word,openMap,compare,domestic,sweden,scopeLink,fiIRB,fiGuidelines,
  fiThreshold,fiPD,fiLGD,oldDay,explicit,toggleMode,review}){
  const kinds={
    crr:['CRR','EU-förordning · direkt tillämplig'],
    dcrd:['CRD','EU-direktiv · kontrollera nationellt genomförande'],
    rts:['RTS och ITS','Antagen delegerad förordning eller genomförandeförordning · bindande'],
    gl:['EBA:s riktlinjer','Följ eller förklara · se FI:s besked om efterlevnad'],
    eba:['Övrigt från EBA','Tillsynsstöd · kontrollera dokumenttypen'],
    ecb:['ECB:s vägledning','Tillsynstolkning · kontrollera stödet i den tillämpliga regeln'],
    eu:['Övrig EU-rätt','Kontrollera rättsakt, adressat och tillämpningsdag'],
    se:['Svensk tillämpning','Svenskt komplement · se källans status'],
    other:['Övriga källor','Kontrollera dokumenttyp och räckvidd hos utgivaren']
  };
  function source(id){
    if(['change25','change34','preambles'].includes(id))return ['eu','Skäl eller oklar hänvisning · tolkningsstöd'];
    if(['ecbr','ecbr-3','ssm10','eba8'].includes(id))return ['eu','Förordning · kontrollera särskilt tillämpningsområdet'];
    if(/^(pbDraft|paRTS)/.test(id))return ['eba','Utkast till RTS · kontrollera om en förordning har antagits'];
    if(id.startsWith('ecb-')&&!external[id])return ['ecb'];
    if(id==='paRecital7')return ['eu','Skäl i en förordning · tolkningsstöd'];
    if(/^(gpd|gdod|gdt|gcrm)-/.test(id)||id==='srt'||/EBA\/GL\//i.test(external[id]?.[0]))return ['gl'];
    if(/^(d\d+|i100)-/.test(id)||id==='its451')return ['rts'];
    if(/^(dcrd|crr)-/.test(id))return [id.split('-')[0]];
    const [label='',url='']=external[id]||[];
    if(/eur-lex|publications\.europa/.test(url))return ['eu'];
    if(/bankingsupervision/.test(url))return ['ecb'];
    if(/eba\.europa/.test(url)||/EBA/i.test(label)||id.startsWith('hval-'))return ['eba'];
    return ['other'];
  }
  // Separate, independently sourced Swedish context. These are never ECB citations.
  const context=[
    ['scope','Tillsynslagen · 1 kap. 4 §','Svensk lag · behörig myndighet',scopeLink,()=>true],
    ['permit','FI · tillstånd för interna metoder','Ansökningsinformation',fiIRB,
      id=>/^crr-(143|144|148|149|150)(-|$)|^d529-/.test(id)],
    ['terms','FI · riktlinjernas ställning','FI:s syn på EU-riktlinjer',fiGuidelines,id=>source(id)[0]==='gl'],
    ['default','FFFS 2014:12 · 4 kap. 3 §','Föreskrift · svensk väsentlighetströskel',fiThreshold,
      id=>/^crr-178(-|$)|^d171-|^gdod-|^ecbr/.test(id)],
    ['decision','FI · EBA/GL/2026/05','FI:s besked om ändrade riktlinjer för fallissemang',
      'https://www.fi.se/sv/publicerat/nyheter/2026/fi-foljer-eu-riktlinjer-om-tillampning-av-definitionen-av-fallissemang/',
      id=>/^gdod-|^crr-178(-|$)/.test(id)],
    ['threshold','(EU) 2018/171 · artiklarna 1 och 2','RTS · ramar för tröskeln som FI fastställer',
      'https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX%3A32018R0171',id=>/^crr-178(-|$)|^ecbr/.test(id)],
    ['pd','EBA/GL/2017/16 · Sverige','Efterlevnadstabell för PD och LGD',fiPD,id=>id.startsWith('gpd-')],
    ['lgd','EBA/GL/2019/03 · Sverige','Efterlevnadstabell för LGD vid ekonomisk nedgång',fiLGD,id=>id.startsWith('gdt-')]
  ];
  const clean=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
    .replace(/\b(?:art(?:ikel)?|punkt)\b|[^\p{L}\d]+/gu,' ').trim();
  const all=mapped.flatMap(p=>p.links);
  const family=new Map(),article=new Map(),anchors=new Map();
  for(const {id} of all){
    if(family.has(id))continue;
    family.set(id,source(id));
    const a=levels(id).at(-1);
    article.set(id,a);
    if(!external[id]&&!id.startsWith('ecb-')&&!id.endsWith('-top')&&a)anchors.set(a,target(a));
  }
  const opts=[...anchors].sort((a,b)=>a[1].localeCompare(b[1],'sv',{numeric:true}));
  function matrix(v,state={}){
    const page=modal('ECB · granskningsmatris','<div id="ecb-topic" class="ecb-directory ecb-matrix"></div>');
    const box=page.querySelector('#ecb-topic');
    const heading=el('h3','Vilka källor hör ihop?');
    box.append(heading,el('p','Börja i den bestämmelse som styr frågan. Matrisen visar vilka ECB-punkter som hänvisar dit och vilka andra källor du hittar i samma punkt. Två hänvisningar i samma punkt säger i sig inget om hur reglerna förhåller sig till varandra.'));
    const about=el('details',null,'ecb-background');
    about.append(el('summary','Så läser du matrisen och granskar en koppling'),
      el('p','Registret täcker 101 övergripande principer, en separat avsnittsfotnot och 319 kreditriskpunkter i juniutgåvan 2026. Varje rad binder ihop en punkt eller avsnittsrubrik med ett mål. Andra kapitel ingår bara som hänvisningsmål.'),
      el('p','Jämför originalen. Kontrollera led, fotnot, tillämpningsdag och tillsynsmyndighet. Bedöm sedan om ECB återger ett krav eller beskriver en tillsynsförväntan. AI:s förslag och urval av svenska kompletteringar behöver prövas särskilt.'),
      el('p','Granskning 2026-12-20 · juridisk AI-genomgång och teknisk länkkontroll. Ingen mänsklig sakgranskning har intygats. Varningarna följer med vid export.'));
    box.append(about);
    const controls=el('div',null,'ecb-fields');
    function select(name,options,value){
      const s=el('select');s.setAttribute('aria-label',name);
      for(const [k,t] of options)s.append(new Option(t,k));
      s.value=value||'';controls.append(s);return s;
    }
    const anchor=select('Utgå från bestämmelse',[['','Alla bestämmelser'],...opts],state.anchor);
    const input=el('input');input.type='search';input.placeholder='Sök t.ex. validering eller CRR 178';
    input.setAttribute('aria-label','Sök i matrisen');input.value=state.q||'';controls.append(input);
    const doc=select('Rättskälla',[['','Alla källor'],...Object.entries(kinds).map(([k,[t]])=>[k,t])],state.doc);
    const chapter=select('Kapitel',[['','Båda kapitlen'],['principles','Övergripande principer'],['credit','Kreditrisk']],state.chapter);
    const type=select('Underlag',[['','Alla samband'],['note','Fotnoter'],['own','⚠ Egna bedömningar'],['change','Ändringar och källfrågor']],state.type);
    const showAll=button('Återställ',()=>{input.value=anchor.value=doc.value=chapter.value=type.value='';draw()});
    const toggle=el('input');toggle.type='checkbox';toggle.checked=explicit();
    const label=el('label');label.append(toggle,' Endast uttryckliga hänvisningar');
    const save=button('Spara urvalet i Word');
    const actions=el('div',null,'ecb-options');
    actions.append(label,save,showAll);
    const shortcuts=el('div',null,'ecb-actions');
    for(const id of ['crr-178','crr-185','dcrd-76']){
      if(anchors.has(id))shortcuts.append(button(target(id),()=>{showAll.click();anchor.value=id;draw()}));
    }
    const count=el('div',null,'ecb-count');count.setAttribute('aria-live','polite');
    const summary=el('div',null,'ecb-actions'),extra=el('div'),list=el('div');
    box.append(shortcuts,controls,actions,count,summary,extra,list);
    const cached=new Map(all.map(r=>[r,clean([r.point.chapter,r.point.n,r.point.title,target(r.id),
      kinds[family.get(r.id)[0]][0]].join(' '))]));
    const memory=()=>({matrix:true,anchor:anchor.value,q:input.value,doc:doc.value,chapter:chapter.value,
      type:type.value,scroll:page.scrollTop,limit});
    let limit=state.limit||40;
    function draw(more=false){
      if(more!==true)limit=40;
      type.querySelector('[value=own]').disabled=explicit();
      doc.querySelector('[value=se]').disabled=explicit();
      if(explicit()&&type.value==='own')type.value='';
      if(explicit()&&doc.value==='se')doc.value='';
      const terms=clean(input.value).split(/\s+/);
      const matches=str=>terms.every(t=>/^\d+$/.test(t)?str.split(' ').includes(t):str.includes(t));
      const rows=visible(all).filter(r=>!chapter.value||r.point.key===chapter.value);
      const focus=anchor.value;
      const main=rows.filter(r=>!focus||article.get(r.id)===focus);
      const sources=new Set(main.map(r=>r.point));
      const subset=rows.filter(r=>sources.has(r.point)&&
        (!type.value||type.value==='own'&&r.kind==='own'||type.value==='note'&&r.footnote||
         type.value==='change'&&(versionInfo(r.id)?.url||r.point.issue)));
      const hits=subset.filter(r=>matches(cached.get(r)));
      const shown=hits.filter(r=>!doc.value||doc.value===family.get(r.id)[0]);
      const direct=r=>!focus||article.get(r.id)===focus;
      shown.sort((a,b)=>Number(direct(b))-Number(direct(a)));
      const own=shown.filter(r=>r.kind==='own').length;
      extra.replaceChildren();list.replaceChildren();summary.replaceChildren();
      if(!explicit()&&(!doc.value||doc.value==='se')&&subset.length){
        const links=context.filter(([,,,url,match])=>url&&subset.some(r=>match(r.id)));
        const help=el('details',null,'ecb-local');
        help.open=doc.value==='se';
        help.append(el('summary','⚠ Egen bedömning · svensk tillämpning'),
          el('p','AI har valt kompletterande källor. Dessa räknas separat och ingår inte i ECB:s hänvisningar eller Word-listan.'));
        for(const [,title,status,url] of links){
          if(input.value&&!matches(clean(title+' '+status+' svensk tillämpning'))&&!hits.length)continue;
          const item=el('div',null,'ecb-local-source');
          item.append(link(title+' ↗',url),' · ',status);help.append(item);
        }
        if(help.querySelector('a')){
          help.querySelector('summary').append(' · '+help.querySelectorAll('.ecb-local-source').length+' källor');
          if(focus==='crr-178')help.append(sweden());
          else help.append(domestic([...sources]));
          extra.append(help);
        }
      }
      const n=extra.querySelectorAll('.ecb-local-source').length;
      count.textContent=shown.length+' samband · '+new Set(shown.map(r=>r.point)).size+' ECB-punkter eller avsnitt · '+
        own+' egna bedömningar'+(n?' · '+n+' kompletteringar':'');
      save.disabled=!shown.length;
      save.onclick=()=>word(shown,v);
      if(focus)summary.append(el('p','Utgångspunkt · '+target(focus)+'. '+main.length+' samband i valt kapitelurval. Övriga mål i samma ECB-punkter visas efter de direkta träffarna. Filtren avser de visade raderna.'));
      if(!shown.length&&!n)list.append(el('p','Ingen träff. Ändra sökordet eller återställ urvalet.'));
      if(!shown.length)return;
      const table=el('table');table.setAttribute('aria-label','ECB-punkter och hänvisningar');
      const head=table.createTHead().insertRow();
      for(const t of ['ECB · punkt','Källa och rättslig status','Stöd för sambandet'])head.append(el('th',t));
      const body=table.createTBody();
      for(const r of shown.slice(0,limit)){
        const {id,point:p}=r,[k,status]=family.get(id);
        const row=body.insertRow();row.dataset.point=p.id;row.dataset.target=id;row.dataset.kind=r.kind;
        const left=row.insertCell(),mid=row.insertCell(),right=row.insertCell();
        left.append(el('small',p.chapter),button((p.section?'Avsnitt ':'')+p.n+' · '+p.title,()=>openMap(p.id,v,memory())));
        if(!direct(r))left.append(el('small','Annat mål i samma punkt'));
        if(focus&&!direct(r)&&!main.some(a=>a.point===p&&a.kind!=='own'))
          left.append(el('strong','⚠ Urvalet bygger på en egen bedömning','ecb-flag'));
        const title=target(id);
        mid.append(external[id]?link(title+' ↗',external[id][1]):button(title,()=>jump(id,v,oldDay(id))),
          el('small',status||kinds[k][1]));
        statusLine(mid,id);
        if(p.issue&&(!explicit()||p.id!=='ecb-credit-20'))left.append(el('small',p.issue,'ecb-caveat'));
        right.append(r.kind==='own'?badge(r.reason):el('div',basis(r),'ecb-basis'));
        const check=review(r);
        if(check)right.append(check);
        const show=button(external[id]?'Visa källor':'Jämför texterna',()=>{
          const open=show.getAttribute('aria-expanded')==='true';
          if(!open&&!row.nextElementSibling?.classList.contains('ecb-expanded')){
            const sub=body.insertRow(row.sectionRowIndex+1);sub.className='ecb-expanded';
            const cell=sub.insertCell();cell.colSpan=3;
            const box=el('div',null,'ecb-compare');cell.append(box);
            compare(r,v,box);
          }
          row.nextElementSibling.hidden=open;
          show.setAttribute('aria-expanded',String(!open));
        });
        show.setAttribute('aria-expanded','false');right.append(show);
      }
      list.append(table);
      if(limit<shown.length)list.append(button('Visa fler · '+(shown.length-limit)+' kvar',()=>{limit+=60;draw(true)}));
    }
    input.oninput=draw;
    for(const f of [doc,type,chapter,anchor])f.onchange=draw;
    toggle.onchange=()=>{toggleMode(toggle.checked);draw()};
    draw(true);
    anchor.focus({preventScroll:true});page.scrollTop=state.scroll||0;
  }
  return {matrix,article,source,context};
};
