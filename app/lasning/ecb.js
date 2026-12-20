/* ECB guide to internal models, June 2026. A reference table describes a
   section, never the provenance of an individual point. Only named citations
   in the text or a linked footnote may enter the explicit list. */
'use strict';
window.irkEcbMap = function({$, $$, store, modal, citation, exportDocx,
  artOf, actLabel, sourceLink, jump, contextVersionFor}) {
  const edition='ECB · juni 2026';
  const warning='Egen bedömning – kontrollera sambandet';
  const caution='AI har föreslagit sambandet. ECB hänvisar inte uttryckligen till just denna bestämmelse i punkten. Pröva kopplingen själv mot originaltexterna.';
  const chapters=[
    [6,'foreword','Förord'],[8,'principles','Övergripande principer'],
    [37,'credit','Kreditrisk'],[161,'market2','Marknadsrisk CRR2'],
    [232,'market3','Marknadsrisk CRR3'],[306,'counterparty','Motpartskreditrisk']
  ];
  const points=new Map(), index=new Map(), pages=new Map();
  const external={
    'ecbr-3':['ECB (EU) 2018/1845 · art. 3','https://eur-lex.europa.eu/eli/reg/2018/1845/2018-11-26/eng/pdf#page=2'],
    'ecbr':['ECB (EU) 2018/1845','https://eur-lex.europa.eu/eli/reg/2018/1845/2018-11-26/eng/pdf'],
    'srt':['EBA/GL/2014/05 · betydande risköverföring','https://www.eba.europa.eu/activities/single-rulebook/regulatory-activities/securitisation-and-covered-bonds/guidelines-significant-risk-transfer-srt-securitisation-transactions'],
    'qa6527':['EBA Q&A 2022_6527','https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2022_6527']
  };
  const names={gdod:'EBA/GL/2016/07',gpd:'EBA/GL/2017/16'};
  const ecbLabel=p=>p.chapter+' · punkt '+p.n;
  function target(id){
    if(external[id])return external[id][0];
    if(points.has(id))return 'ECB · '+ecbLabel(points.get(id))+(id==='ecb-credit-262'?' b':'');
    const key=id.split('-')[0];
    return names[key]?names[key]+' · '+actLabel(id).replace(/^.*?Punkt /,'punkt '):actLabel(id);
  }

  // The number printed in the guide restarts with each chapter. Keep the
  // physical page anchor untouched and join continuation blocks across pages.
  let current;
  for(const el of $$('#doc-ecb .irk-unit')){
    const page=Number(el.dataset.n.slice(1));
    if(page<6||page>=363)continue;
    const [,key,chapter]=chapters.findLast(([start])=>page>=start);
    for(const node of el.children){
      if(node.matches('h4,.irk-grid')){current=null;continue}
      if(!node.matches('p')||node.firstChild?.nodeName==='SUP')continue;
      const number=/^(\d+)\.$/.exec(node.querySelector(':scope > strong:first-child')?.textContent||'');
      if(number){
        const n=Number(number[1]), id='ecb-'+key+'-'+n;
        if(points.has(id))throw Error('Dubbelt punktnummer '+id);
        node.id=id;
        current={id,chapter,n,page,node,blocks:[],links:[]};
        points.set(id,current);
      }
      if(!current||current.chapter!==chapter)continue;
      current.blocks.push(node);
      if(!pages.has(el.id))pages.set(el.id,new Set());
      pages.get(el.id).add(current);
    }
  }

  function record(point,id,kind='text',reason='',footnote=''){
    if(kind==='own'&&!reason)throw Error('Motivering saknas för '+point.id);
    if(point.links.some(row=>row.id===id))return;
    const row={point,id,kind,reason,footnote};
    point.links.push(row);
    for(const key of new Set([id,artOf(id)])){
      if(!key)continue;
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(row);
    }
  }
  // Manual transcription of references in Credit risk, part B. Ranges
  // expand to actual paragraph targets, including in the reverse index.
  function pilot(n,title,refs,estimates={},notes={}){
    const p=points.get('ecb-credit-'+n);
    p.title=title;
    for(const token of refs.split(' ').filter(Boolean)){
      const range=/^(gdod|gpd)-(\d+)\.\.(\d+)$/.exec(token);
      if(range){
        for(let i=+range[2];i<=+range[3];i++)record(p,range[1]+'-'+i);
      }else record(p,token);
    }
    for(const [id,note] of Object.entries(notes))record(p,id,'note','',note);
    for(const [id,reason] of Object.entries(estimates))record(p,id,'own',reason);
  }
  const days='crr-178-1-b', threshold='crr-178-2-d', cure='crr-178-5';
  pilot(146,'Definitionen av fallissemang','crr-178-1');
  pilot(147,'Två grunder för fallissemang','crr-178-1 crr-178-2-d ecbr-3');
  pilot(148,'Samma bedömning av gäldenären','gdod-81 gdod-82');
  pilot(149,'När en gemensam bedömning är svår','gdod-82');
  pilot(150,'Olika väsentlighetströsklar inom koncernen','gdod-83..85 gdod-58',{
    [threshold]:'Olika behöriga myndigheter kan ha fastställt olika trösklar. Led d anger vem som bestämmer tröskeln.'});
  pilot(151,'Gemensamma kreditförpliktelser','gdod-95..105');
  pilot(152,'Gemensamt åtagande eller garanti','crr-180-1-d');
  pilot(153,'Små delbetalningar och förfallna belopp','',{
    [days]:'Betalningsplanen kan påverka när en förfallen skuld blir väsentlig och dagarna börjar räknas.'});
  pilot(154,'När ska banken registrera fallissemang?','',{
    [days]:'ECB beskriver när banken ska markera fallissemang vid en sammanhängande försening. Led b innehåller tidskriteriet för väsentliga förfallna kreditförpliktelser.',
    [threshold]:'När räkningen börjar beror på om tröskeln har passerats. Led d gäller hur väsentlighetströskeln fastställs.'});
  pilot(155,'Flera skulder hos samma gäldenär','gdod-23-0-d',{
    [days]:'Punkten behandlar hur dröjsmål räknas på gäldenärsnivå när enskilda skulder betalas vid olika tidpunkter.'});
  pilot(156,'När dagräkningen börjar om','',{
    [days]:'Dagräkningen kan avbrytas om det förfallna beloppet upphör att vara väsentligt.'});
  pilot(157,'Valuta och väsentlighetströskel','ecbr',{
    [threshold]:'Omräkningen avser den absoluta delen av tröskeln. Kontrollera vilken myndighets tröskel som gäller.'});
  pilot(158,'Vilka belopp räknas som förfallna?','gdod-16 gdod-36..40');
  pilot(159,'Ändrad betalningsplan eller fusion','gdod-17..20');
  pilot(160,'Beräkning av förfallna belopp','gdod-21 gdod-106');
  pilot(161,'Tekniska fallissemang','gdod-23 gdod-23-0-a gdod-19 crr-178');
  pilot(162,'Exponeringar mot offentliga organ','gdod-25 gdod-26');
  pilot(163,'Factoring och förvärvade fordringar','gdod-27..32');
  pilot(164,'Ytterligare tecken på osannolik betalning','gdod-34 ecb-credit-150',{
    'crr-178-1-a':'Punkten gäller en möjlig indikation på att gäldenären sannolikt inte kommer att betala.'});
  pilot(165,'Försäljning med kreditrelaterad förlust','crr-178-3-c gdod-42..44 crr-244 srt');
  pilot(166,'Nuvärde vid omstrukturering','crr-178-3-d gdod-51');
  pilot(167,'Minskad finansiell förpliktelse','gdod-52 gpd-109-0-c ecb-credit-262',{
    'crr-178-3-d':'Punkten utvecklar hur en minskning av den finansiella förpliktelsen vid en omstrukturering bedöms.'});
  pilot(168,'Eftergifter och anstånd','gdod-54 crr-47b-1');
  pilot(169,'Andra indikationer på osannolik betalning','gdod-58..60 crr-178-3');
  pilot(170,'Villkor för återgång från fallissemang','gdod-71..73',{
    [cure]:'Artikeln behandlar återgång när kriterierna för fallissemang har upphört. ECB diskuterar minimivillkoren.'});
  pilot(171,'Betalningar efter omstrukturering','gdod-73-0-a gdod-76..78');
  pilot(172,'Förfallna belopp under prövotiden','gdod-71 gdod-73 gdod-54 gdod-107');
  pilot(173,'Nya utlösande händelser under prövotiden','gdod-72',{}, {qa6527:121});
  pilot(174,'Externa data och avvikande definitioner','crr-178-4 crr-178-1 gpd-30 gdod-68-0-b gpd-34 gpd-36..38 gpd-37-0-a-viii');
  pilot(175,'Representativa data vid modellutveckling','gpd-23');
  pilot(176,'Vad räknas som en ändrad definition?','crr-178');
  pilot(177,'Tillstånd innan en ändring genomförs','',{}, {'d529-4-1-b':122,'d529-bI-II-1-3':122});
  pilot(178,'Riskdifferentiering efter en ändring','',{
    'crr-144-1-a':'Punkten behandlar om modellen fortfarande skiljer mellan risker efter ändringen. Led a ställer krav på riskdifferentiering.'},{'crr-153-5':123});
  pilot(179,'Anpassning av historiska data','gdod-11-0-b gpd-30 ecb-credit-174');
  pilot(180,'Osäkerhet och försiktighetsmarginal','gdod-11-0-c gdod-70',{
    'crr-179-1-f':'Osäkerhet efter en definitionsändring kan behöva återspeglas i en försiktighetsmarginal. Led f behandlar marginalen i riskskattningen.'});

  // Outside the pilot use only the reader's existing explicit inline links.
  // Never project a whole reference table, page or footnote onto a point.
  for(const p of points.values()){
    if(p.title)continue;
    for(const node of p.blocks){
      for(const a of node.querySelectorAll('a.x[href^="#"]')){
        record(p,a.getAttribute('href').slice(1),'article');
      }
    }
  }

  function basis(row){
    if(row.kind==='own')return warning;
    if(row.kind==='note')return 'Uttrycklig hänvisning i fotnot '+row.footnote;
    if(row.kind==='article')return 'Uttrycklig hänvisning · automatiskt identifierad artikel';
    return 'Uttrycklig hänvisning';
  }
  let explicit=store.get('ecb.explicit','0')==='1';
  const visible=rows=>explicit?rows.filter(r=>r.kind!=='own'):rows;
  function rowsFor(id){
    if(id==='pilot')return [...points.values()].filter(p=>p.title).flatMap(p=>p.links);
    if(pages.has(id))return [...pages.get(id)].flatMap(p=>p.links);
    if(points.has(id))return points.get(id).links;
    return index.get(id)||[];
  }
  function button(text,run){
    const b=document.createElement('button');
    b.type='button';b.textContent=text;b.onclick=run;
    return b;
  }
  function el(tag,text,cls){
    const e=document.createElement(tag);
    if(text)e.textContent=text;
    if(cls)e.className=cls;
    return e;
  }
  function link(label,url){
    const a=el('a',label);
    a.href=url;a.rel='noopener noreferrer';a.target='_blank';
    return a;
  }
  function badge(reason,readingTip=false){
    const d=el('details',null,'ecb-warning');
    d.append(el('summary','⚠ '+warning));
    if(!readingTip)d.append(el('p',caution));
    if(reason)d.append(el('p',reason));
    return d;
  }
  function opener(id,text){
    const rows=rowsFor(id);
    if(!rows.length)return null;
    const b=el('button',text,'ecb-open');
    b.type='button';b.dataset.ecbMap=id;
    b.setAttribute('aria-haspopup','dialog');
    if(rows.some(r=>r.kind==='own')){
      const alert=el('span','⚠ Egen bedömning','ecb-flag');
      alert.title=warning;b.append(alert);
    }
    return b;
  }
  function filterMode(){
    document.body.classList.toggle('ecb-explicit',explicit);
  }
  filterMode();
  const top=$('#ecb-top');
  const intro=el('div',null,'ecb-intro');
  intro.append(el('b','Från vägledning till bestämmelse'),
    el('p','Se vilka regler som hör till en punkt och jämför texterna. Varningen visar när AI har tolkat sambandet. Sök exempelvis på ”ECB kreditrisk 154”.'),
    opener('pilot','Fallissemang · punkterna 146–180'));
  const related=top.querySelector('.irk-sources:last-child');
  if(related){
    related.classList.add('ecb-editorial');
    related.querySelector('b').textContent='Läs tillsammans med · redaktionellt urval';
    related.after(badge('AI har valt lästips för guiden som helhet. Pröva om de är relevanta för den punkt du läser.',true));
    related.nextElementSibling.classList.add('ecb-editorial');
  }
  top.append(intro);
  for(const p of points.values()){
    if(!p.links.length)continue;
    const host=el('span',null,'chips ecb-tools');
    const b=opener(p.id,'Samband · '+p.n);
    b.title=ecbLabel(p)+' · visa samband';
    host.append(b);
    p.node.append(host);
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest('button[data-ecb-map]');
    if(!b)return;
    event.preventDefault();event.stopPropagation();
    openMap(b.dataset.ecbMap,b.dataset.ecbVersion||contextVersionFor(b));
  },true);

  function textOf(p){
    return p.blocks.map(node=>{
      const copy=node.cloneNode(true);
      for(const n of copy.querySelectorAll('.chips,.enside,button,.note'))n.remove();
      return copy.textContent.trim();
    }).join('\n\n');
  }
  const docURL=p=>sourceLink('ecb-p'+p.page);
  const titleOf=p=>ecbLabel(p)+(p.title?' · '+p.title:'');
  function provision(id,v){
    if(external[id]){
      const info=id.startsWith('ecbr')?'Kontrollera tillämpningsområdet i artikel 1. Tröskeln i ECB:s förordning gäller de institut som anges där.':'Öppna originalet hos EBA för denna hänvisning.';
      return {text:info,source:external[id][1],edition:'Extern källa'};
    }
    const p=points.get(id);
    if(p)return {text:textOf(p),source:docURL(p),edition};
    const c=citation(id,v,'sv');
    if(!c)return {warning:'Bestämmelsen saknas i vald lydelse. Kontrollera originalet.',text:'',edition:'Saknas i vald lydelse'};
    return c;
  }
  function displayText(p){
    const footnotes=new Set(p.links.filter(r=>r.kind==='note').map(r=>String(r.footnote)));
    const extras=$$('#ecb-p'+p.page+' > p').filter(n=>footnotes.has(n.firstElementChild?.matches('sup')?n.firstElementChild.textContent:''));
    return [textOf(p),...extras.map(n=>'Fotnot '+n.textContent)].join('\n\n');
  }
  function compare(row,v,box){
    const {point:p,id}=row,c=provision(id,v);
    const note=el('div',null,'ecb-pair');
    function panel(title,body,sub,url,open){
      const side=el('div',null,'ecb-side');
      side.append(el('h4',title),el('small',sub));
      const actions=el('div',null,'ecb-actions');
      if(open)actions.append(button('Öppna i läsaren',()=>jump(open,v)));
      if(url)actions.append(link('Original ↗',url));
      side.append(actions,el('div',body,'ecb-excerpt'));
      return side;
    }
    note.append(panel('ECB · '+ecbLabel(p),displayText(p),edition+' · PDF-sida '+p.page,docURL(p),p.id));
    const right=panel(target(id),c.text,c.edition,c.source,external[id]||!c.text?null:id);
    if(c.warning)right.prepend(el('p',c.warning,'note'));
    note.append(right);
    box.append(note,button('Spara jämförelsen i Word',()=>word([row],v,true)));
  }
  function word(rows,v,withText=false){
    const items=rows.map(row=>{
      const {point:p,id,reason}=row;
      const c=provision(id,v);
      const warnings=[reason?'⚠ '+warning+'. '+caution:'',c.warning].filter(Boolean);
      return {
        label:titleOf(p)+' → '+target(id),
        sub:[edition,'PDF-sida '+p.page,c.edition].join(' · '),
        warning:warnings.join(' '),
        runs:[reason||basis(row),
          ...(withText?['\n\nECB · '+ecbLabel(p)+'\n'+displayText(p),'\n\n'+target(id)+'\n'+c.text]:[])],
        links:[docURL(p),c.source].filter(Boolean)
      };
    });
    exportDocx(items,'ECB:s vägledning och bestämmelser',false);
  }

  function openMap(id,v){
    const fromGuide=id==='pilot'||id.startsWith('ecb-');
    const page=modal('ECB · vägledning och bestämmelser',
      '<div id="ecb-map"><h3></h3><p class="ecb-meta"></p><div class="ecb-options">'+
      '<label><input type="checkbox"> Endast uttryckliga hänvisningar</label>'+
      '<button type="button">Spara listan i Word</button></div>'+
      '<p class="ecb-count" aria-live="polite"></p><div class="ecb-list"></div></div>');
    const map=$('#ecb-map',page),toggle=$('input',map),save=$('button',map);
    const rows=rowsFor(id),list=$('.ecb-list',map);
    $('h3',map).textContent=id==='pilot'?'Kreditrisk · fallissemang · punkterna 146–180':
      points.has(id)?titleOf(points.get(id)):actLabel(id);
    const scope=rows.some(r=>r.kind==='article')?' Utanför punkterna 146–180 visas ett urval av automatiskt identifierade artiklar.':'';
    const version='ECB:s guide från juni 2026. Kontrollera vald lydelse och tillämpningsområde.';
    $('.ecb-meta',map).textContent=version+scope;
    if(rows.some(r=>r.id.startsWith('gdod-'))){
      $('.ecb-meta',map).append(' Guiden hänvisar till EBA/GL/2016/07. Läsarens text kan även innehålla senare ändringar.');
    }
    if(rows.some(r=>r.point.title)){
      const info=el('details',null,'ecb-editorial ecb-background');
      info.append(el('summary','Källor för hela avsnittet om fallissemang'),
        el('p','Tabell 9 gäller avsnitt B i kreditriskkapitlet. En hänvisning i tabellen räcker inte för att knyta en bestämmelse till en viss punkt. Sådana kopplingar märks som egna bedömningar.'));
      const table=$('#ecb-p90 .irk-grid')?.cloneNode(true);
      if(table)info.append(table);
      info.append(link('Tabell 9 hos ECB · PDF-sida 90 ↗',sourceLink('ecb-p90')));
      $('.ecb-meta',map).after(info);
    }
    toggle.checked=explicit;
    toggle.onchange=()=>{
      explicit=toggle.checked;
      store.set('ecb.explicit',explicit?'1':'0');
      filterMode();draw();
    };
    function draw(){
      list.replaceChildren();
      const shown=visible(rows);
      const own=shown.filter(r=>r.kind==='own').length;
      $('.ecb-count',map).textContent=shown.length?
        (shown.length===1?'1 samband':shown.length+' samband')+(own?' · '+own+' med egen bedömning':''):
        'Ingen uttrycklig hänvisning i urvalet. Avmarkera filtret för att pröva föreslagna samband.';
      save.disabled=!shown.length;
      save.onclick=()=>word(shown,v);
      for(const row of shown){
        const {point:p,id:ref,kind,reason}=row;
        const card=el('div',null,'ecb-row');
        card.dataset.kind=kind;
        card.dataset.point=p.id;card.dataset.target=ref;
        const heading=el('h4',fromGuide?target(ref):titleOf(p));
        card.append(heading);
        if(id!==p.id)card.append(el('div',fromGuide?titleOf(p):target(ref),'ecb-sub'));
        if(kind==='own')card.append(badge(reason));
        else card.append(el('div',basis(row),'ecb-basis'));
        const actions=el('div',null,'ecb-actions');
        const dest=fromGuide?ref:p.id;
        if(external[dest])actions.append(link('Öppna hos utgivaren ↗',external[dest][1]));
        else actions.append(button(fromGuide?'Öppna hänvisningen':'Öppna ECB-punkten',()=>jump(dest,v)));
        const box=el('div',null,'ecb-compare');box.hidden=true;
        const show=button(external[ref]?'Visa källor':'Jämför texterna',()=>{
          if(!box.childElementCount)compare(row,v,box);
          box.hidden=!box.hidden;
          show.setAttribute('aria-expanded',String(!box.hidden));
          if(!box.hidden){
            const explain=$('.ecb-warning',card);
            if(explain)explain.open=true;
            card.scrollIntoView({block:'nearest'});
          }
        });
        show.setAttribute('aria-expanded','false');
        actions.append(show,link('ECB · PDF-sida '+p.page+' ↗',docURL(p)));
        card.append(actions,box);
        list.append(card);
      }
    }
    draw();
    toggle.focus({preventScroll:true});
  }
  function search(raw){
    const match=/^ecb\s+(?:(kreditrisk|credit risk|förord|övergripande principer|marknadsrisk crr[23]|motpartskreditrisk)\s+)?(?:punkt\s+|p\.\s*)?(\d{1,3})$/i.exec(raw.trim());
    if(!match||(!match[1]&&!/punkt|p\./i.test(raw)))return;
    const chapter=match[1]?.toLowerCase().replace('credit risk','kreditrisk');
    const items=[...points.values()].filter(p=>p.n===Number(match[2])&&
      (!chapter||p.chapter.toLowerCase()===chapter)).map(p=>({
        id:p.id,lab:ecbLabel(p),sub:p.title||'ECB · PDF-sida '+p.page,exact:true
      }));
    return {p:{kind:'list'},items};
  }
  function attach(box,id,version){
    const b=opener(id,id.startsWith('ecb-')?'Bestämmelser':'ECB-vägledning');
    if(b&&version)b.dataset.ecbVersion=version;
    if(b)box.append(b);
  }
  // Keep the exact target available even when a deep link skips the heading.
  // Like the heading tools these are excluded from legal text and citations.
  function exactTargets(right=false){
    for(const id of index.keys()){
      if(!artOf(id)||id===artOf(id)||points.has(id))continue;
      const node=document.getElementById((right?'S_':'')+id);
      if(!node)continue;
      const host=node.querySelector(':scope > .pc, :scope > .pb')||node;
      if(host.querySelector(':scope > .ecb-exact'))continue;
      const slot=el('span',null,'chips ecb-tools ecb-exact');
      slot.append(opener(id,'ECB · '+target(id)));
      host.append(slot);
    }
  }
  return {points,search,attach,badge,exactTargets};
};
