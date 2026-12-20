/* ECB guide to internal models, June 2026. A reference table describes a
   section, never the provenance of an individual point. Only named citations
   in the text or a linked footnote may enter the explicit list. */
'use strict';
window.irkEcbMap = function({$, $$, store, modal, citation, exportDocx,
  artOf, actLabel, sourceLink, jump, contextVersionFor, wordDiff, asOf, glChanges, changePDF, pdfs}) {
  const edition='ECB · juni 2026';
  const warning='Egen bedömning – kontrollera sambandet';
  const caution='AI har föreslagit sambandet. ECB hänvisar inte uttryckligen till just denna bestämmelse i punkten. Pröva kopplingen själv mot originaltexterna.';
  const chapters=[
    [6,'foreword','Förord'],[8,'principles','Övergripande principer'],
    [37,'credit','Kreditrisk'],[161,'market2','Marknadsrisk CRR2'],
    [232,'market3','Marknadsrisk CRR3'],[306,'counterparty','Motpartskreditrisk']
  ];
  const points=new Map(), index=new Map(), pages=new Map();
  const sections={
    'gdod-h-sct_6':['EBA/GL/2016/07 · avsnitt 6',66,70],
    'gpd-h-sct_4.4':['EBA/GL/2017/16 · avsnitt 4.4',36,52]
  };
  const external={
    'its451':['Genomförandeförordning (EU) 2021/451','https://eur-lex.europa.eu/eli/reg_impl/2021/451/oj/swe'],
    'ecbr-3':['ECB (EU) 2018/1845 · art. 3','https://eur-lex.europa.eu/eli/reg/2018/1845/2018-11-26/eng/pdf#page=2'],
    'ecbr':['ECB (EU) 2018/1845','https://eur-lex.europa.eu/eli/reg/2018/1845/2018-11-26/eng/pdf'],
    'srt':['EBA/GL/2014/05 · betydande risköverföring','https://www.eba.europa.eu/activities/single-rulebook/regulatory-activities/securitisation-and-covered-bonds/guidelines-significant-risk-transfer-srt-securitisation-transactions'],
    'qa6527':['EBA Q&A 2022_6527','https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2022_6527']
  };
  const names={gdod:'EBA/GL/2016/07',gpd:'EBA/GL/2017/16'};
  const ecbLabel=p=>p.chapter+' · punkt '+p.n;
  function target(id){
    if(external[id])return external[id][0];
    if(sections[id])return sections[id][0];
    if(points.has(id))return 'ECB · '+ecbLabel(points.get(id));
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

  // The text of 262(b) continues over a page break. Keep the 932 printed
  // numbers intact and anchor the letter without duplicating any source text.
  const full=points.get('ecb-credit-262');
  const start=full.blocks.findIndex(n=>n.firstElementChild?.textContent==='(b)');
  const end=full.blocks.findIndex(n=>n.firstElementChild?.textContent==='(c)');
  if(start<0||end<=start)throw Error('Kontrollera avgränsningen av punkt 262 b');
  const led=full.blocks[start].firstElementChild;
  led.id=full.id+'-b';
  points.set(led.id,{...full,id:led.id,node:led,n:'262 b',links:[],blocks:full.blocks.slice(start,end)});
  const footnotes=new Map();
  for(const n of $$('#doc-ecb .irk-unit > p > sup:first-child')){
    if(n.parentNode.firstChild===n)footnotes.set(n.textContent,n.parentNode);
  }
  function levels(id){
    const art=artOf(id);
    if(!art||sections[id]||points.has(id))return [id];
    const keys=[id];
    for(let k=id;k.length>art.length;){
      k=k.slice(0,k.lastIndexOf('-'));
      if(k===art||(!k.endsWith('-0')&&document.getElementById(k)))keys.push(k);
    }
    return keys;
  }
  function record(point,id,kind='text',reason='',footnote=''){
    if(kind==='own'&&!reason)throw Error('Motivering saknas för '+point.id);
    if(point.links.some(row=>row.id===id))return;
    const row={point,id,kind,reason,footnote};
    point.links.push(row);
    for(const key of levels(id)){
      if(!key)continue;
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(row);
    }
  }
  // Manual transcription of references in Credit risk, part B. Ranges
  // expand to actual paragraph targets, including in the reverse index.
  function pilot(n,title,refs,estimates={},notes={},also={}){
    const p=points.get('ecb-credit-'+n);
    p.title=title;
    for(const token of refs.split(' ').filter(Boolean)){
      const range=/^(gdod|gpd)-(\d+)\.\.(\d+)$/.exec(token);
      if(range){
        for(let i=+range[2];i<=+range[3];i++)record(p,range[1]+'-'+i);
      }else record(p,token);
    }
    for(const row of p.links)if(also[row.id])row.footnote=also[row.id];
    for(const [id,note] of Object.entries(notes))record(p,id,'note','',note);
    for(const [id,reason] of Object.entries(estimates))record(p,id,'own',reason);
  }
  const days='crr-178-1-b', threshold='crr-178-2-d', cure='crr-178-5';
  pilot(146,'Definitionen av fallissemang','crr-178-1');
  pilot(147,'Två grunder för fallissemang','crr-178-1 crr-178-2-d ecbr-3');
  pilot(148,'Samma bedömning av gäldenären','gdod-81 gdod-82');
  pilot(149,'När en gemensam bedömning är svår','gdod-82');
  pilot(150,'Olika väsentlighetströsklar inom koncernen','gdod-83..85 gdod-58 ecb-credit-149',{
    [threshold]:'Olika behöriga myndigheter kan ha fastställt olika trösklar. Led d anger vem som bestämmer tröskeln.'});
  pilot(151,'Gemensamma kreditförpliktelser','gdod-95..105',{}, {}, {'gdod-96':115});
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
  pilot(159,'Tvist, fusion eller uppskjuten betalning','gdod-17..20');
  pilot(160,'Beräkning av förfallna belopp','gdod-21 gdod-106');
  pilot(161,'Tekniska fallissemang','gdod-23 gdod-23-0-a gdod-19 crr-178');
  pilot(162,'Exponeringar mot offentliga organ','gdod-25 gdod-26');
  pilot(163,'Factoring och förvärvade fordringar','gdod-27..32 its451',{}, {}, {its451:118});
  pilot(164,'Ytterligare tecken på osannolik betalning','gdod-34 ecb-credit-150',{
    'crr-178-1-a':'Punkten gäller en möjlig indikation på att gäldenären sannolikt inte kommer att betala.'});
  pilot(165,'Försäljning med kreditrelaterad förlust','crr-178-3-c gdod-42..44 crr-244 srt');
  pilot(166,'Nuvärde vid omstrukturering','crr-178-3-d gdod-51');
  pilot(167,'Minskad finansiell förpliktelse','gdod-52 gpd-109-0-c ecb-credit-262-b',{
    'crr-178-3-d':'Punkten utvecklar hur en minskning av den finansiella förpliktelsen vid en omstrukturering bedöms.'});
  pilot(168,'Eftergifter och anstånd','gdod-54 crr-47b-1');
  pilot(169,'Andra indikationer på osannolik betalning','gdod-58..60 crr-178-3-a crr-178-3-b crr-178-3-c crr-178-3-d crr-178-3-e crr-178-3-f');
  pilot(170,'Villkor för återgång från fallissemang','gdod-71..73',{
    [cure]:'Artikeln behandlar återgång när kriterierna för fallissemang har upphört. ECB diskuterar minimivillkoren.'});
  pilot(171,'Betalningar efter omstrukturering','gdod-73-0-a gdod-76..78');
  pilot(172,'Förfallna belopp under prövotiden','gdod-71 gdod-73 gdod-54 gdod-107');
  pilot(173,'Nya utlösande händelser under prövotiden','gdod-72 qa6527',{}, {}, {qa6527:121});
  pilot(174,'Externa data och avvikande definitioner','crr-178-4 crr-178-1 gdod-h-sct_6 gpd-30 gdod-68-0-b gpd-34 gpd-36..38 gpd-37-0-a-viii');
  pilot(175,'Representativa data vid modellutveckling','gpd-23');
  pilot(176,'Vad räknas som en ändrad definition?','crr-178');
  pilot(177,'Tillstånd innan en ändring genomförs','',{}, {'d529-4-1-b':122,'d529-bI-II-1-3':122});
  pilot(178,'Riskdifferentiering efter en ändring','',{
    'crr-144-1-a':'Punkten behandlar om modellen fortfarande skiljer mellan risker efter ändringen. Led a ställer krav på riskdifferentiering.'},{'crr-153-5':123});
  pilot(179,'Anpassning av historiska data','gdod-11-0-b gpd-30 ecb-credit-174');
  pilot(180,'Osäkerhet och försiktighetsmarginal','gdod-11-0-c gdod-70',{
    'crr-179-1-f':'Osäkerhet efter en definitionsändring kan behöva återspeglas i en försiktighetsmarginal. Led f behandlar marginalen i riskskattningen.'});

  pilot(229,'PD och långsiktigt genomsnitt av fallissemangsfrekvenser','crr-180-1 crr-180-2');
  pilot(230,'Ettårig och observerad genomsnittlig fallissemangsfrekvens',
    'gpd-73..81 gpd-28..34 gpd-h-sct_4.4 gpd-36..52',{}, {'gdod-104':148});
  for(const [i,a] of [...points.get('ecb-credit-229').node.querySelectorAll('a.x')].entries()){
    a.setAttribute('href','#crr-180-'+(i+1));
  }
  const inPilot=p=>p.title&&p.n>=146&&p.n<=180;
  // Outside the reviewed points use only the reader's existing explicit inline links.
  // Never project a whole reference table, page or footnote onto a point.
  for(const p of points.values()){
    if(p.title)continue;
    for(const node of p.blocks){
      for(const a of node.querySelectorAll('a.x[href^="#"]')){
        record(p,a.getAttribute('href').slice(1),'article');
      }
    }
  }

  // Editorial summaries describe the statement, not the authority of each
  // linked rule. Mixed points deliberately keep more than one category.
  const readings={
    146:['Återger krav','Artikel 178.1 ger utgångspunkten för vad som räknas som fallissemang.'],
    147:['Återger krav','Håll isär osannolik betalning och väsentligt dröjsmål. Kontrollera vilken myndighet som bestämmer tröskeln.'],
    148:['Återger krav och tolkar','Utgå från gäldenären och pröva hur en enhetlig bedömning kan göras inom gruppen.'],
    149:['God praxis och tolkning','ECB kallar regelbunden uppföljning av gemensamma gäldenärer för god praxis och beskriver vilken dokumentation den förväntar sig.'],
    150:['Tillsynsförväntan','Om samma gäldenär har exponeringar inom och utanför bankunionens tillsynsområde vill ECB att banken prövar båda tillämpliga trösklarna.'],
    151:['Tolkning','ECB förklarar hur en grupp av gemensamt ansvariga personer kan behandlas som en gäldenär.'],
    152:['Tillsynsförväntan','Avgör om parterna själva ansvarar för skulden eller om någon enbart har gått i borgen.'],
    153:['Tillsynsförväntan och exempel','Små förfallna belopp kan ligga under tröskeln länge. ECB beskriver andra tecken som banken då kan använda.'],
    154:['Tolkning och exempel','ECB räknar sammanhängande dagar och visar varför tre uteblivna månadsbetalningar kan ge en annan tidpunkt.'],
    155:['Tolkning och exempel','Olika fakturor kan hålla dagräkningen igång. Jämför särskilt factoringundantaget i 23 d före och efter ändringen.'],
    156:['Tolkning och exempel','Dagräkningen kan börja om även när banken byter exponeringsklass. Beloppen i fotnot 116 avser ECB:s trösklar.'],
    157:['Tillsynsförväntan','ECB behandlar valutaomräkning när tröskeln är uttryckt i euro. Välj först tillämplig tröskel.'],
    158:['Tillsynsförväntan','Skilj beräkningen av förfallet belopp från frågan om en nedskrivning tyder på osannolik betalning.'],
    159:['Tillsynsförväntan','Bedöm både vad som händer med förfallodagen och om det finns andra tecken på betalningsproblem.'],
    160:['Tillsynsförväntan','Beräkningarna behöver vara aktuella när de används för att identifiera fallissemang och rapportera.'],
    161:['Tolkning','ECB skiljer ett tekniskt dröjsmål från en faktisk betalningssvårighet.'],
    162:['Tolkning','ECB förklarar villkoren för särbehandling av vissa offentliga motparter.'],
    163:['Tolkning och tillsynsförväntan','Vilka produkter som räknas som factoring påverkar hur dröjsmål ska följas upp. Kontrollera också den äldre rapporteringshänvisningen.'],
    164:['Tolkning','ECB beskriver hur ytterligare tecken på osannolik betalning kan följas upp tillsammans med dagräkningen.'],
    165:['Tillsynsförväntan','Pröva varför försäljningen gav en förlust och hur en värdepapperisering ska behandlas.'],
    166:['Tolkning och exempel','Vid jämförelsen av nuvärden skiljer ECB framtida kassaflöden från redan gjorda betalningar.'],
    167:['Tillsynsförväntan och exempel','Skilj beräkningen vid omstrukturering från förlustberäkningen när en ny kredit ersätter en gammal. Det senare behandlas i 262 b.'],
    168:['Tolkning','ECB kopplar begreppet eftergift till artikel 47b.1. Kontrollera hur lydelsen av EBA-punkt 54 har ändrats.'],
    169:['Tolkning och tillsynsförväntan','ECB förklarar varför banken bör identifiera ytterligare tecken utifrån exponeringens egenskaper.'],
    170:['Tillsynsförväntan','Identifiera först tillämplig prövotid. Återgång kan ske vid olika tidpunkter.'],
    171:['Tolkning och exempel','Pröva vad som räknas som en väsentlig betalning efter en omstrukturering.'],
    172:['Tolkning','Betydelsen av förfallna belopp under prövotiden beror på om skulden har omstrukturerats på grund av ekonomiska svårigheter.'],
    173:['Tolkning','ECB förklarar när en ny händelse får prövotiden att börja om. Se även EBA:s svar i fotnot 121.'],
    174:['Återger krav och tolkar','Artikel 178.4 gäller anpassning av externa data. ECB utvecklar hur banken kan visa att data är representativa.'],
    175:['Tolkning','Bedöm om en annan definition i underlaget påverkar modellens förmåga att skilja mellan risker och förutsäga utfall.'],
    176:['Tolkning','ECB beskriver vilka delar av definitionen som kan ändras.'],
    177:['Återger krav och ger råd','Skilj förhandstillståndet enligt källorna i fotnot 122 från ECB:s råd att samordna tidplanerna.'],
    178:['Tillsynsförväntan och tolkning','Pröva modellens riskdifferentiering efter ändringen. Fotnot 123 gäller en särskild metod för riskklassificering.'],
    179:['Tolkning','ECB diskuterar hur banken kan anpassa historiska data till en ändrad definition.'],
    180:['Tillsynsförväntan och tolkning','Osäkerhet kan motivera en försiktighetsmarginal. Läs fotnot 124 om de snäva villkoren för att sätta den till noll.'],
    229:['Återger krav','Läs artikel 180.1 för de första exponeringsklasserna och artikel 180.2 för hushållsexponeringar.'],
    230:['Tolkning och tillsynsförväntan','ECB beskriver vilka gäldenärer eller krediter som ingår i beräkningen och hur brister i underlaget hanteras.']
  };
  function reading(p){
    if(!p.title)return '';
    const [type,why]=readings[p.n];
    return 'AI:s läsning · '+type+'. '+why;
  }
  function sweden(){
    const d=el('details',null,'ecb-sweden');
    d.append(el('summary','Vad gäller vid svensk tillsyn?'),
      el('p','Börja med artikel 178 i CRR. En gäldenär kan bedömas som osannolik att betala enligt punkt 1 a även innan tidsgränsen i punkt 1 b har passerat. Vid dröjsmål behöver banken veta vilken myndighet som har bestämt väsentlighetströskeln.'),
      el('p','FI är svensk behörig myndighet enligt CRR. Sverige står utanför den gemensamma tillsynsmekanismen.'),
      link('Tillsynslagen · 1 kap. 4 § ↗','https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-2014968-om-sarskild-tillsyn-over_sfs-2014-968/'),' · ',
      link('ECB om Sverige ↗','https://www.bankingsupervision.europa.eu/press/pr/date/2023/html/ssm.pr230125~43ac001440.sv.html'),
      el('h4','Kreditinstitut som omfattas av FI:s föreskrifter'),
      el('p','Enligt 4 kap. 3 § FFFS 2014:12 är den absoluta gränsen 1 000 kr för hushållsexponeringar och 5 000 kr för övriga exponeringar. Den relativa gränsen är 1 % i båda fallen. Båda gränserna ska överskridas.'),
      link('FI · 4 kap. 3 § ↗','https://www.fi.se/contentassets/e75c5d9056e644ada589836164ff0a66/fs1412k.pdf#page=4'),' · ',
      link('EU 2018/171 · artiklarna 1 och 2 ↗','https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX%3A32018R0171'),
      el('p','FI meddelade 2026-09-17 att myndigheten avser att följa EBA:s uppdaterade riktlinjer om fallissemang. De tillämpas från 2026-10-19 för både schablonmetoden och internmetoden. FI jämställer EU-riktlinjer med allmänna råd.'),
      link('FI:s besked om EBA/GL/2026/05 ↗','https://www.fi.se/sv/publicerat/nyheter/2026/fi-foljer-eu-riktlinjer-om-tillampning-av-definitionen-av-fallissemang/'),' · ',
      link('Riktlinjernas ställning hos FI ↗','https://www.fi.se/sv/regler/aktuellt-i-eu/riktlinjer-och-rekommendationer/'),
      el('p','ECB:s förordning (EU) 2018/1845 gäller kreditinstitut som klassificeras som betydande inom den gemensamma tillsynsmekanismen (SSM). Här är beloppen 100 respektive 500 euro och den relativa gränsen 1 %.'),
      link('ECB · artiklarna 1 och 3 ↗',external['ecbr-3'][1]),' · ',
      link('ECB:s förord till vägledningen ↗',sourceLink('ecb-p6')));
    const assessment=badge('AI:s bedömning för svensk tillsyn. Läs ECB:s guide som stöd vid tolkningen. Utgå från den regel som gäller för institutet och kontrollera tillsynsnivån i gränsöverskridande koncerner. Se ECB:s resonemang i kreditriskpunkt 150.',true);
    assessment.classList.add('ecb-editorial');
    assessment.append(link('ECB · punkt 150 ↗',sourceLink('ecb-p92')));
    d.append(assessment);
    return d;
  }
  function basis(row){
    if(row.kind==='own')return warning;
    if(row.kind==='note')return 'Uttrycklig hänvisning i fotnot '+row.footnote;
    if(row.kind==='article')return 'Uttrycklig hänvisning · automatiskt identifierad artikel';
    if(row.id==='ecb-credit-149')return 'Uttrycklig hänvisning i brödtext · ”the previous paragraph”';
    return 'Uttrycklig hänvisning i brödtext'+(row.footnote?' och fotnot '+row.footnote:'')+
      (sections[row.id]?' · avsnittet som helhet':'');
  }
  let explicit=store.get('ecb.explicit','0')==='1';
  const visible=rows=>explicit?rows.filter(r=>r.kind!=='own'):rows;
  function rowsFor(id){
    if(id==='ecb-find-own')return rowsFor('pilot').filter(r=>r.kind==='own');
    if(id==='pilot')return [...points.values()].filter(inPilot).flatMap(p=>p.links);
    if(pages.has(id))return [...pages.get(id)].flatMap(p=>p.links);
    if(points.has(id))return [...points.get(id).links,...(index.get(id)||[])];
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
  const topicNames={
    '178':'CRR artikel 178',pd:'PD · kalibrering',lgd:'LGD · ekonomisk nedgång',
    moc:'Försiktighetsmarginal (MoC)',own:'Egna bedömningar'
  };
  const top=$('#ecb-top');
  const intro=el('div',null,'ecb-intro');
  intro.append(el('b','Från vägledning till bestämmelse'),
    el('p','ECB förklarar hur den tolkar reglerna för interna modeller inom sin tillsyn. Börja med den bindande bestämmelsen och kontrollera sedan vad ECB lägger till. Varningen visar när AI föreslår ett samband.'),
    sweden(),
    opener('pilot','Fallissemang · punkterna 146–180'));
  const related=top.querySelector('.irk-sources:last-child');
  if(related){
    related.classList.add('ecb-editorial');
    related.querySelector('b').textContent='Läs tillsammans med · redaktionellt urval';
    related.after(badge('AI har valt lästips för guiden som helhet. Pröva om de är relevanta för den punkt du läser.',true));
    related.nextElementSibling.classList.add('ecb-editorial');
  }
  top.append(intro);
  const routes=el('div',null,'ecb-actions');
  for(const key of ['178','pd','lgd','moc','own']){
    const b=button(topicNames[key],()=>{location.hash='ecb-find-'+key});
    if(key==='own')b.textContent='⚠ '+b.textContent;
    routes.append(b);
  }
  intro.append(routes,el('p','Sök på exempelvis ”ECB punkt 154” för att välja kapitel eller ”ECB kreditrisk 154” för ett direkt hopp.'));
  for(const p of points.values()){
    if(!p.links.length&&!index.has(p.id))continue;
    const host=el('span',null,'chips ecb-tools');
    const b=opener(p.id,'Samband · '+p.n);
    b.title=ecbLabel(p)+' · visa samband';
    host.append(b);
    (p.node.matches('strong')?p.node.parentNode:p.node).append(host);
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
  const transition='Tillämpningen av 2021/451 upphörde i huvudsak 2025-01-01. Se undantagen och upphävandet från 2026-12-31 i artikel 25 i 2024/3117, ändrad genom 2025/2475. Kontrollera hänvisningen mot jämförelsetabellen i bilaga II.';
  const transitionURL='https://eur-lex.europa.eu/eli/reg_impl/2024/3117/2025-12-29/swe#art_25';
  const pageOf=n=>Number(n.closest('.irk-unit').dataset.n.slice(1));
  function pageLabel(p){
    const end=pageOf(p.blocks.at(-1));
    return 'PDF-sida '+p.page+(end>p.page?'–'+end:'');
  }
  // Opening pages in the Swedish editions distributed with the reader.
  // Keep the PDF address on the same edition as its offline source text.
  const sourcePages={
    gdod:[[11,4],[16,5],[19,6],[23,7],[26,8],[28,9],[34,10],[38,11],[43,12],
      [49,13],[53,14],[57,15],[60,16],[63,17],[68,18],[71,19],[73,20],[76,21],
      [80,22],[84,23],[89,24],[93,25],[98,26],[102,27],[106,28]],
    gpd:[[23,9],[26,10],[31,11],[35,12],[38,13],[39,14],[44,15],[50,16],
      [72,22],[76,23],[109,31]]
  };
  function originalSource(id,fallback){
    const [key,n]=id.split('-');
    const page=id==='gpd-37-0-a-viii'?13:sourcePages[key]?.findLast(([start])=>start<=Number(n))?.[1];
    const url=pdfs[key==='gdod'?'gdod2016-sv':'gpd-sv']?.url;
    return url&&page?url+'#page='+page:fallback;
  }
  function provision(id,v){
    if(sections[id]){
      const [,start,end]=sections[id],parts=[];
      for(let n=start;n<=end;n++)parts.push(citation(id.split('-')[0]+'-'+n,v,'sv'));
      if(parts.every(Boolean))return {...parts[0],source:originalSource(id.split('-')[0]+'-'+start,parts[0].source),text:parts.map(c=>c.text).join('\n\n')};
    }
    if(id==='its451')return {text:transition,source:external[id][1],edition:'Äldre rapporteringsregler',amendment:transitionURL};
    if(external[id]){
      const info=id.startsWith('ecbr')?'Kontrollera tillämpningsområdet i artikel 1. Tröskeln i ECB:s förordning gäller de institut som anges där.':'Öppna originalet hos EBA för denna hänvisning.';
      return {text:info,source:external[id][1],edition:'Extern källa'};
    }
    const p=points.get(id);
    if(p)return {text:displayText(p),source:docURL(p),edition:edition+' · '+pageLabel(p)};
    const c=citation(id,v,'sv');
    if(!c)return {warning:'Bestämmelsen saknas i vald lydelse. Kontrollera originalet.',text:'',edition:'Saknas i vald lydelse'};
    return {...c,source:originalSource(id,c.source)};
  }
  function notesFor(p){
    const refs=new Set(p.blocks.flatMap(node=>[...node.querySelectorAll('sup')].map(n=>n.textContent)));
    return [...refs].map(n=>footnotes.get(n)).filter(Boolean);
  }
  function displayText(p){
    return [textOf(p),...notesFor(p).map(n=>'Fotnot '+n.textContent)].join('\n\n');
  }
  // Match whole identifiers. Changes to 73(f) affect a reference to 73
  // as a whole, but never a reference specifically to 73(a).
  const startDay='2026-10-19';
  const meaning={
    'gdod-23-0-d':'Se särskilt tidsgränserna och de alternativa villkoren vid factoring.',
    'gdod-31':'Kontrollera hur betalning till säljaren påverkar dagräkningen.',
    'gdod-32':'ECB:s hänvisning omfattar den tidigare punkt 32. Läs den äldre lydelsen för att förstå hänvisningen.',
    'gdod-54':'Kontrollera om påståendet om eftergifter fortfarande stöds av den nya texten.'
  };
  function versionInfo(id){
    if(id==='its451')return {status:'transition',label:'Övergångsregler · kontrollera tillämpningsdagen',note:transition,url:transitionURL};
    if(!/^gdod-\d/.test(id))return null;
    const change=glChanges.find(r=>r.id&&(r.id===id||r.id.startsWith(id+'-')||id.startsWith(r.id+'-')));
    if(!change)return {status:'same',label:'Oförändrad genom EBA/GL/2026/05'};
    const removed=change.info==='Utgår',partial=change.id.startsWith(id+'-');
    const status=removed&&!partial?'removed':'changed';
    const sub=partial?' · led '+change.id.split('-').at(-1)+(removed?' utgår':' ändrat'):'';
    const label=(status==='removed'?'Utgått':'Ändrad lydelse')+' från '+startDay+sub;
    return {status,label,note:meaning[change.id]||'Pröva ECB:s resonemang mot den ändrade lydelsen.',
      ref:'EBA/GL/2026/05 · punkt '+change.sv+' (svenska)',url:changePDF.sv+'#page='+change.svPage};
  }
  function statusLine(card,id){
    const info=versionInfo(id);
    if(!info)return;
    card.dataset.status=info.status;
    const line=el('div',info.label,'ecb-status');
    if(info.url){
      line.append(' · ',link((info.ref||'Artikel 25')+' ↗',info.url));
      line.append(el('div',info.note));
    }
    card.append(line);
  }
  function editions(id,v){
    if(!/^gdod-\d/.test(id))return;
    const original=citation(id,v,'sv','2026-06-30'),current=citation(id,v,'sv',startDay);
    if(original&&current){
      const source=originalSource(id,original.source);
      return {original:{...original,source},current:{...current,source}};
    }
  }
  function editionPicker(side,row,v,box){
    const pair=editions(row.id,v);
    if(!pair)return;
    const {original,current}=pair;
    const info=versionInfo(row.id);
    const labels={original:'Vid utgivningen',current:'Från 2026-10-19',diff:'Jämför ändringar'};
    const tabs=el('div',null,'ecb-actions ecb-editions');
    const excerpt=$('.ecb-excerpt',side),source=$('small',side);
    const controls=$('.ecb-actions',side);
    const legend=el('div',null,'ecb-sub');
    const notice=el('div',null,'ecb-status');
    source.after(notice);
    const set=mode=>{
      box.dataset.mode=mode;
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
      const diff=mode==='diff',old=mode==='original';
      source.textContent=diff?'EBA/GL/2016/07 jämförd med ändringarna enligt EBA/GL/2026/05':(old?original:current).edition.split(' · Frågedatum')[0];
      const gone=info.status==='removed';
      notice.textContent=old?'':current.warning;
      if(asOf()&&(asOf()<'2021-01-01'||asOf()>'2026-12-20'))notice.append(' Jämförelsen gäller de två angivna lydelserna. Kontrollera frågedatumet separat.');
      legend.textContent=diff?(gone?'Hela punkten utgår. Överstruken text visar den äldre lydelsen.':
        'Överstruket har tagits bort. Understruket har lagts till. [Utgår] är en redaktionell markering.'):'';
      if(diff)excerpt.innerHTML=wordDiff(original.text,gone?'':current.text);
      else excerpt.textContent=old?original.text:current.text;
      controls.replaceChildren(link('Grundtext ↗',original.source));
      if(info.url)controls.append(link('Ändringsriktlinjer ↗',info.url));
      if(!diff)controls.append(button('Öppna denna lydelse',()=>jump(row.id,v,old?'2026-06-30':startDay)));
    };
    for(const [key,label] of Object.entries(labels)){
      if(key==='diff'&&!info.url)continue;
      const b=button(label,()=>set(key));
      b.dataset.mode=key;tabs.append(b);
    }
    source.before(tabs);
    excerpt.before(legend);
    set(asOf()&&asOf()<startDay?'original':'current');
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
    const left=panel('ECB · '+ecbLabel(p),displayText(p),edition+' · '+pageLabel(p),docURL(p),p.id);
    for(const n of notesFor(p)){
      if(pageOf(n)!==p.page)$('.ecb-actions',left).append(link('Fotnot '+n.firstElementChild.textContent+' ↗',sourceLink('ecb-p'+pageOf(n))));
    }
    note.append(left);
    const right=panel(target(id),c.text,c.edition,c.source,external[id]||!c.text?null:id);
    if(c.warning&&!/^gdod-\d/.test(id))right.prepend(el('p',c.warning,'note'));
    editionPicker(right,row,v,box);
    note.append(right);
    box.append(note,button('Spara jämförelsen i Word',()=>word([row],v,true,box.dataset.mode)));
  }
  function word(rows,v,withText=false,mode=''){
    const items=rows.map(row=>{
      const {point:p,id,reason}=row,info=versionInfo(id);
      const pair=mode&&editions(id,v);
      const c=pair?(mode==='original'?pair.original:pair.current):provision(id,v);
      const warnings=[reason?'⚠ '+warning+'. '+caution:'',c.warning,info?.url?info.label+'. '+info.note:''].filter(Boolean);
      const text=mode==='diff'&&pair?'Vid ECB:s utgivning\n'+pair.original.text+'\n\nFrån '+startDay+'\n'+pair.current.text:c.text;
      return {
        label:titleOf(p)+' → '+target(id),
        sub:[edition,pageLabel(p),c.edition,info?.ref].filter(Boolean).join(' · '),
        warning:warnings.join(' '),
        runs:[reason||basis(row),...(!explicit&&reading(p)?['\n'+reading(p)]:[]),
          ...(withText?['\n\nECB · '+ecbLabel(p)+'\n'+displayText(p),'\n\n'+target(id)+'\n'+text]:[])],
        links:[...new Set([docURL(p),...notesFor(p).map(n=>sourceLink('ecb-p'+pageOf(n))),c.source,c.amendment,info?.url].filter(Boolean))]
      };
    });
    exportDocx(items,'ECB:s vägledning och bestämmelser',false);
  }

  function openMap(id,v){
    const guide=id==='pilot'||id.startsWith('ecb-');
    const page=modal('ECB · vägledning och bestämmelser',
      '<div id="ecb-map"><h3></h3><p class="ecb-meta"></p><div class="ecb-options">'+
      '<label><input type="checkbox"> Endast uttryckliga hänvisningar</label>'+
      '<button type="button">Spara listan i Word</button></div>'+
      '<p class="ecb-count" aria-live="polite"></p><div class="ecb-list"></div></div>');
    const map=$('#ecb-map',page),toggle=$('input',map),save=$('button',map);
    const levelsToShow=guide?[id]:levels(id);
    const rows=rowsFor(levelsToShow.at(-1)),list=$('.ecb-list',map);
    const tools=el('div',null,'ecb-actions ecb-filters');
    $('.ecb-options',map).after(tools);
    let at=id,changed=false;
    const selectors=[];
    for(const level of levelsToShow){
      if(levelsToShow.length<2)break;
      const b=button(target(level),()=>{at=level;draw()});
      b.dataset.level=level;
      selectors.push(b);tools.append(b);
    }
    const amended=r=>!!versionInfo(r.id)?.url;
    const changeBtn=button('Visa bara ändringar och övergångsregler',()=>{changed=!changed;draw()});
    if(rows.some(amended))tools.append(changeBtn);
    $('h3',map).textContent=id==='pilot'?'Kreditrisk · fallissemang · punkterna 146–180':
      id==='ecb-find-own'?'Egna bedömningar · fallissemang':points.has(id)?titleOf(points.get(id)):target(id);
    const scope=rows.some(r=>r.kind==='article')?' Automatiska artikelträffar är ett urval. Kontrollera ledet i originalet.':'';
    const version='ECB · juni 2026. Guiden beskriver ECB:s syn på reglerna. En hänvisning säger var du ska läsa. Kontrollera vad den bindande texten faktiskt kräver.';
    $('.ecb-meta',map).textContent=version+scope;
    if(rows.some(r=>r.id.startsWith('gdod-'))){
      $('.ecb-meta',map).append(' EBA:s ändringar gäller från 2026-10-19. Jämför med lydelsen vid guidens utgivning.');
    }
    if(rows.some(r=>inPilot(r.point))){
      $('.ecb-meta',map).after(sweden());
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
      for(const b of selectors)b.setAttribute('aria-pressed',String(at===b.dataset.level));
      changeBtn.setAttribute('aria-pressed',String(changed));
      const shown=visible(rowsFor(at)).filter(r=>!changed||amended(r));
      const own=shown.filter(r=>r.kind==='own').length;
      $('.ecb-count',map).textContent=shown.length?
        (shown.length===1?'1 samband':shown.length+' samband')+(own?' · '+own+' med egen bedömning':''):
        changed?'Inga ändrade bestämmelser på denna nivå. Avmarkera ändringsfiltret för att visa fler.':
        'Ingen uttrycklig hänvisning i urvalet. Avmarkera filtret för att pröva föreslagna samband.';
      if(selectors.length)$('.ecb-count',map).append(' · '+target(at)+(at===id?'':' med underliggande led'));
      const edits=shown.filter(r=>r.id.startsWith('gdod-')&&amended(r)).length;
      if(edits)$('.ecb-count',map).append(' · '+edits+' berörs av EBA/GL/2026/05');
      save.disabled=!shown.length;
      save.onclick=()=>word(shown,v);
      const explained=new Set();
      for(const row of shown){
        const {point:p,id:ref,kind,reason}=row;
        const card=el('div',null,'ecb-row');
        card.dataset.kind=kind;
        card.dataset.point=p.id;card.dataset.target=ref;
        const fromGuide=guide&&ref!==id;
        const heading=el('h4',fromGuide?target(ref):titleOf(p));
        card.append(heading);
        if(id!==p.id)card.append(el('div',fromGuide?titleOf(p):target(ref),'ecb-sub'));
        if(kind==='own')card.append(badge(reason));
        else card.append(el('div',basis(row),'ecb-basis'));
        const actions=el('div',null,'ecb-actions');
        statusLine(card,ref);
        if(reading(p)&&!explained.has(p)){
          card.append(el('div',reading(p),'ecb-reading ecb-editorial'));
          explained.add(p);
        }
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
        actions.append(show,link('ECB · '+pageLabel(p)+' ↗',docURL(p)));
        card.append(actions,box);
        list.append(card);
      }
    }
    draw();
    toggle.focus({preventScroll:true});
  }
  const ecbChapters=[
    ['foreword',/^(?:forord|foreword)$/],
    ['principles',/^(?:(?:(?:allmanna|overgripande) )?principer|(?:general )?principles)$/],
    ['credit',/^(?:kreditrisk|credit(?: risk)?)$/],
    ['market2',/^(?:(?:marknadsrisk|market risk)(?: crr ?2)?|market2)$/],
    ['market3',/^(?:(?:marknadsrisk|market risk)(?: crr ?3)?|market3)$/],
    ['counterparty',/^(?:motpartskreditrisk|motpartsrisk|counterparty(?: credit risk)?)$/]
  ];
  const ecbTopics=[
    ['pd','Kalibrering av PD',/^(?:pd(?: calibration| kalibrering)?|kalibrering (?:av )?pd|calibration of pd)$/],
    ['lgd','LGD vid ekonomisk nedgång',
      /^(?:lgd(?: (?:vid )?(?:downturn|lagkonjunktur|konjunkturnedgang|ekonomisk nedgang))?|(?:downturn|nedgangs) lgd)$/],
    ['moc','Försiktighetsmarginal (MoC)',/^(?:moc|margins? of conservatism|forsiktighetsmarginal(?:er)?)$/],
    ['178','Hänvisningar till artikel 178 i CRR',/^(?:crr )?(?:art\.?|artikel|article) 178(?: (?:i |of the )?crr)?$/],
    ['own','Egna bedömningar',/^(?:egna bedomningar|own assessments?|ai(?: bedomningar)?)$/]
  ];
  function search(raw){
    const norm=raw.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
      .replace(/([a-z])[-–](?=[a-z])/g,'$1 ').replace(/\s+/g,' ');
    if(!norm.startsWith('ecb '))return;
    const q=norm.slice(4);
    for(const [key,lab,pattern] of ecbTopics){
      if(pattern.test(q))return {p:{kind:'list'},items:[{id:'ecb-find-'+key,lab,sub:'ECB · vägledning och bestämmelser',exact:true}]};
    }
    const ref=q.replace(/\b(?:punkt(?:en)?|p\.?|paragraph|para\.?)\s*(?=\d)/,'');
    if(/^(?:(?:pdf[- ]?)?(?:sida|s\.|page)?\s*)\d+$/.test(q))return;
    const first=ref.match(/^(\d+)(?: (?:i )?(.+))?$/),last=ref.match(/^(.+) (\d+)$/);
    if(!first&&!last)return;
    const n=Number(first?first[1]:last[2]),chapter=first?first[2]:last[1];
    const items=ecbChapters.filter(([,pattern])=>!chapter||pattern.test(chapter))
      .map(([key])=>points.get('ecb-'+key+'-'+n)).filter(Boolean)
      .map(p=>({id:p.id,lab:ecbLabel(p),sub:p.title||'ECB · PDF-sida '+p.page,exact:true}));
    return {p:{kind:'list'},items};
  }
  function openTopic(key,v){
    if(key==='default'){
      openMap('pilot',v);
      return true;
    }
    if(!Object.hasOwn(topicNames,key))return false;
    if(key==='178'||key==='own'){
      openMap(key==='178'?'crr-178':'ecb-find-own',v);
      return true;
    }
    const [section,start,end,intro]={
      pd:['16.2.3',235,247,'Hur kalibrerar banken sannolikheten för fallissemang mot det långsiktiga genomsnittet?'],
      lgd:['17.3.6',298,308,'Hur påverkar en ekonomisk nedgång bankens skattning av förlusten vid fallissemang?'],
      moc:['19',325,327,'Hur tar banken höjd för osäkerhet i modellens skattningar? Punkt 326 är struken i juniutgåvan.']
    }[key];
    const page=modal('ECB · '+topicNames[key],'<div id="ecb-topic"></div>');
    const box=$('#ecb-topic',page);
    box.append(el('h3','Kreditrisk · avsnitt '+section+' · punkterna '+start+'–'+end),el('p',intro));
    function add(n){
      const p=points.get('ecb-credit-'+n);
      const item=el('div',null,'ecb-row');
      item.append(button('Öppna punkt '+n,()=>jump(p.id,v)),' · ',link('PDF-sida '+p.page+' ↗',docURL(p)));
      const text=textOf(p).replace(/^\d+\.\s*/,'').replace(/\s+/g,' ');
      item.append(el('p',text.length>220?text.slice(0,218)+'…':text));
      box.append(item);
    }
    for(let n=start;n<=end;n++)if(n!==326)add(n);
    if(key!=='lgd'){
      box.append(el('h3',key==='pd'?'Underlag · fallissemangsfrekvens':'Försiktighetsmarginal när definitionen ändras'));
      for(const n of key==='pd'?[229,230]:[180])add(n);
    }
    $('button',box).focus({preventScroll:true});
    return true;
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
      if(!sections[id]&&(!artOf(id)||id===artOf(id)||points.has(id)))continue;
      const node=document.getElementById((right?'S_':'')+id);
      if(!node)continue;
      const host=node.querySelector(':scope > .pc, :scope > .pb')||node;
      if(host.querySelector(':scope > .ecb-exact'))continue;
      const slot=el('span',null,'chips ecb-tools ecb-exact');
      slot.append(opener(id,'ECB · '+target(id)));
      host.append(slot);
    }
  }
  return {points,search,attach,badge,exactTargets,openTopic};
};
