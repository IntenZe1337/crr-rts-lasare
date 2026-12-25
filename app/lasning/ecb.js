/* ECB guide to internal models, June 2026. A reference table describes a
   section, never the provenance of an individual point. Only named citations
   in the text or a linked footnote may enter the explicit list. */
'use strict';
window.irkEcbMap = function({$, $$, store, modal, citation, exportDocx,
  artOf, actLabel, sourceLink, jump, contextVersionFor, wordDiff, asOf, glChanges, changePDF, pdfs, dateVersion}) {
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
    'gpd-h-sct_4.2.2':['EBA/GL/2017/16 · avsnitt 4.2.2',17,19],
    'gpd-h-sct_4.2.3':['EBA/GL/2017/16 · avsnitt 4.2.3',20,27],
    'gpd-h-sct_4.2.4':['EBA/GL/2017/16 · avsnitt 4.2.4',28,34],
    'gpd-h-sct_6.3.1':['EBA/GL/2017/16 · avsnitt 6.3.1',131,146],
    'gpd-h-sct_4.4':['EBA/GL/2017/16 · avsnitt 4.4',36,52]
  };
  const external={
    ...window.irkPrinciplesSourcesA,...window.irkPrinciplesSourcesB,
    preambles:['”Preambles 25 and 34 of the CRR” · kontrollera akten','https://www.bankingsupervision.europa.eu/ecb/pub/pdf/ssm.supervisory_guide_egim_202606.en.pdf#page=38'],
    change25:['(EU) 2024/1623 · skäl 25','https://eur-lex.europa.eu/eli/reg/2024/1623/oj/swe#rct_25'],
    change34:['(EU) 2024/1623 · skäl 34','https://eur-lex.europa.eu/eli/reg/2024/1623/oj/swe#rct_34'],
    ssm10:['SSM-förordningen (EU) nr 1024/2013 · artikel 10','https://eur-lex.europa.eu/eli/reg/2013/1024/oj/swe#art_10'],
    eba8:['EBA-förordningen (EU) nr 1093/2010 · artikel 8.1 aa','https://eur-lex.europa.eu/eli/reg/2010/1093/2025-12-31/swe#art_8'],
    ifrs9:['IFRS 9 · exempel i led d','https://www.ifrs.org/issued-standards/list-of-standards/ifrs-9-financial-instruments/'],
    templates:['ECB · mallar för modelländringar','https://www.bankingsupervision.europa.eu/activities/internal_models/imi/html/index.en.html'],
    crm44:['EBA · rapport om kreditriskreducering, punkt 44','https://www.eba.europa.eu/sites/default/files/documents/10180/2087449/2644c0e5-6007-4652-8839-993b40bed22e/EBA%20Report%20on%20CRM%20framework.pdf#page=16'],
    qa4819:['EBA Q&A 2019_4819 · möjlig avsedd källa','https://eba.europa.eu/single-rule-book-qa/qna/view/publicId/2019_4819'],
    qa4814:['EBA Q&A 2019_4814','https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2019_4814'],
    qa4824:['EBA Q&A 2019_4824','https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2019_4824'],
    'its451':['Genomförandeförordning (EU) 2021/451','https://eur-lex.europa.eu/eli/reg_impl/2021/451/oj/swe'],
    'ecbr-3':['ECB (EU) 2018/1845 · art. 3','https://eur-lex.europa.eu/eli/reg/2018/1845/2018-11-26/eng/pdf#page=2'],
    'ecbr':['ECB (EU) 2018/1845','https://eur-lex.europa.eu/eli/reg/2018/1845/2018-11-26/eng/pdf'],
    'srt':['EBA/GL/2014/05 · betydande risköverföring','https://www.eba.europa.eu/activities/single-rulebook/regulatory-activities/securitisation-and-covered-bonds/guidelines-significant-risk-transfer-srt-securitisation-transactions'],
    'qa6527':['EBA Q&A 2022_6527','https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2022_6527']
  };
  const names={gdod:'EBA/GL/2016/07',gpd:'EBA/GL/2017/16'};
  const ecbLabel=p=>p.chapter+(p.section?' · avsnitt ':' · punkt ')+p.n;
  function target(id){
    if(external[id])return external[id][0];
    if(sections[id])return sections[id][0];
    if(points.has(id))return 'ECB · '+ecbLabel(points.get(id));
    if(id.endsWith('-top'))return wholeDocs[id]+' · hela dokumentet';
    const key=id.split('-')[0];
    return names[key]?names[key]+' · '+actLabel(id).replace(/^.*?Punkt /,'punkt '):actLabel(id);
  }

  // The number printed in the guide restarts with each chapter. Keep the
  // physical page anchor untouched and join continuation blocks across pages.
  // Two notes contain lists that the PDF splits into separate paragraphs.
  // Rejoin them so that the list is not read as part of the numbered point.
  for(const [page,note] of [['p18','37'],['p48','22']]){
    const listNote=$$('#ecb-'+page+' > p > sup:first-child').find(n=>n.textContent===note)?.parentNode;
    for(let line=listNote?.nextElementSibling;line?.matches('p')&&line.firstChild?.nodeName!=='SUP';){
      listNote.append(document.createElement('br'),...line.childNodes);
      line.remove();
      line=listNote.nextElementSibling;
    }
  }
  let current;
  for(const el of $$('#doc-ecb .irk-unit')){
    const page=Number(el.dataset.n.slice(1));
    if(page<6||page>=363)continue;
    const [,key,chapter]=chapters.findLast(([start])=>page>=start);
    for(const node of el.children){
      if(node.matches('h4,.irk-grid')){
        current=null;
        const m=node.matches('h4')&&/^(\d+(?:\.\d+)*)\s/.exec(node.textContent);
        if(m&&['credit','principles'].includes(key)){
          const id=(key==='credit'?'ecb-sec-':'ecb-principles-sec-')+m[1];
          node.id=id;
          points.set(id,{id,key,n:m[1],page,chapter,node,section:true,blocks:[node],links:[]});
        }
        continue;
      }
      if(!node.matches('p')||node.firstChild?.nodeName==='SUP')continue;
      const number=/^(\d+)\.$/.exec(node.querySelector(':scope > strong:first-child')?.textContent||'');
      if(number){
        const n=Number(number[1]), id='ecb-'+key+'-'+n;
        if(points.has(id))throw Error('Dubbelt punktnummer '+id);
        node.id=id;
        current={id,chapter,key,n,page,node,blocks:[],links:[]};
        points.set(id,current);
      }
      if(!current||current.chapter!==chapter)continue;
      current.blocks.push(node);
      if(!pages.has(el.id))pages.set(el.id,new Set());
      pages.get(el.id).add(current);
    }
  }

  // A subpoint can continue over a page break. Bound it by the next
  // label at the same or higher level, retaining nested Roman numerals.
  function markPart(id){
    if(points.has(id))return;
    const [,base,letter,roman]=/^(ecb-(?:credit|principles)-\d+)-([a-z])(?:-([ivx]+))?$/.exec(id);
    const p=points.get(base);
    const label=node=>/^\(([a-z]+)\)$/.exec(node.firstElementChild?.matches('strong')?node.firstElementChild.textContent:'')?.[1];
    let start=p.blocks.findIndex(n=>label(n)===letter);
    if(start<0)throw Error('Kontrollera ledet '+id);
    let end=p.blocks.findIndex((n,i)=>i>start&&label(n)===String.fromCharCode(letter.charCodeAt(0)+1));
    if(end<0)end=p.blocks.length;
    // The following unnumbered paragraphs address the whole register.
    if(id==='ecb-credit-120-e'||id==='ecb-principles-19-c')end=start+1;
    if(roman){
      start=p.blocks.findIndex((n,i)=>i>start&&i<end&&label(n)===roman);
      if(start<0)throw Error('Kontrollera underledet '+id);
      const next=p.blocks.findIndex((n,i)=>i>start&&label(n));
      if(next>0)end=Math.min(end,next);
    }
    const node=p.blocks[start].firstElementChild;
    node.id=id;
    points.set(id,{...p,id,node,n:p.n+' '+letter+(roman?' '+roman:''),parent:base,
      title:'',links:[],blocks:p.blocks.slice(start,end),page:Number(node.closest('.irk-unit').dataset.n.slice(1))});
  }
  // Footnote numbering restarts in each chapter.
  const footnotes=new Map();
  for(const n of $$('#doc-ecb .irk-unit > p > sup:first-child')){
    const page=Number(n.closest('.irk-unit').dataset.n.slice(1));
    const key=chapters.findLast(([start])=>page>=start)?.[1];
    if(n.parentNode.firstChild===n)footnotes.set(key+'-'+n.textContent,n.parentNode);
  }
  // Restore flattened superscripts at their source location, without changing printed text.
  for(const [number,anchor,note,key='credit'] of [[1,'LGD.',1],[120,'design',99],[120,'institution.',100],
      [2,'life cycle',12,'principles'],[2,'internal models',13,'principles']]){
    const p=points.get('ecb-'+key+'-'+number);
    for(const block of p.blocks){
      const text=[...block.childNodes].find(n=>n.nodeType===3&&n.data.includes(anchor+note));
      if(!text)continue;
      const tail=text.splitText(text.data.indexOf(anchor+note)+anchor.length);
      tail.deleteData(0,String(note).length);
      tail.before(el('sup',String(note)));
      break;
    }
  }
  function levels(id){
    if(points.has(id))return points.get(id).parent?[id,points.get(id).parent]:[id];
    const art=artOf(id);
    if(!art||sections[id])return [id];
    const keys=[id];
    for(let k=id;k.length>art.length;){
      k=k.slice(0,k.lastIndexOf('-'));
      if(k===art||(!k.endsWith('-0')&&document.getElementById(k)))keys.push(k);
    }
    return keys;
  }
  function record(point,id,kind='text',reason='',footnote=''){
    if(kind==='own'&&!reason)throw Error('Motivering saknas för '+point.id);
    if(/^ecb-(?:credit|principles)-\d+-/.test(id))markPart(id);
    const existing=point.links.find(row=>row.id===id);
    if(existing){
      if(footnote)existing.footnote=footnote;
      return;
    }
    const row={point,id,kind,reason,footnote};
    point.links.push(row);
    for(const key of levels(id)){
      if(!key)continue;
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(row);
    }
  }
  // Manual transcription of references in Credit risk. Ranges
  // expand to actual paragraph targets, including in the reverse index.
  function describe(n,title,refs,estimates={},notes={},also={},key='credit'){
    const p=points.get('ecb-'+key+'-'+n);
    p.title=title;
    for(const token of refs.split(' ').filter(Boolean)){
      const range=/^(gdod|gpd|gdt)-(\d+)\.\.(\d+)$/.exec(token);
      if(range){
        for(let i=+range[2];i<=+range[3];i++)record(p,range[1]+'-'+i);
      }else record(p,token);
    }
    for(const row of p.links)if(also[row.id])row.footnote=also[row.id];
    for(const [id,note] of Object.entries(notes))record(p,id,'note','',note);
    for(const [id,reason] of Object.entries(estimates))record(p,id,'own',reason);
  }
  const days='crr-178-1-b', threshold='crr-178-2-d', cure='crr-178-5';
  describe(146,'Definitionen av fallissemang','crr-178-1');
  describe(147,'Två grunder för fallissemang','crr-178-1 crr-178-2-d ecbr-3');
  describe(148,'Samma bedömning av gäldenären','gdod-81 gdod-82');
  describe(149,'När en gemensam bedömning är svår','gdod-82');
  describe(150,'Olika väsentlighetströsklar inom koncernen','gdod-83..85 gdod-58 ecb-credit-149',{
    [threshold]:'Olika behöriga myndigheter kan ha fastställt olika trösklar. Led d anger vem som bestämmer tröskeln.'});
  describe(151,'Gemensamma kreditförpliktelser','gdod-95..105',{}, {}, {'gdod-96':115});
  describe(152,'Gemensamt åtagande eller garanti','crr-180-1-d');
  describe(153,'Små delbetalningar och förfallna belopp','',{
    [days]:'Betalningsplanen kan påverka när en förfallen skuld blir väsentlig och dagarna börjar räknas.'});
  describe(154,'När ska banken registrera fallissemang?','',{
    [days]:'ECB beskriver när banken ska markera fallissemang vid en sammanhängande försening. Led b innehåller tidskriteriet för väsentliga förfallna kreditförpliktelser.',
    [threshold]:'När räkningen börjar beror på om tröskeln har passerats. Led d gäller hur väsentlighetströskeln fastställs.'});
  describe(155,'Flera skulder hos samma gäldenär','gdod-23-0-d',{
    [days]:'Punkten behandlar hur dröjsmål räknas på gäldenärsnivå när enskilda skulder betalas vid olika tidpunkter.'});
  describe(156,'När dagräkningen börjar om','',{
    [days]:'Dagräkningen kan avbrytas om det förfallna beloppet upphör att vara väsentligt.'});
  describe(157,'Valuta och väsentlighetströskel','ecbr',{
    [threshold]:'Omräkningen avser den absoluta delen av tröskeln. Kontrollera vilken myndighets tröskel som gäller.'});
  describe(158,'Vilka belopp räknas som förfallna?','gdod-16 gdod-36..40');
  describe(159,'Tvist, fusion eller uppskjuten betalning','gdod-17..20');
  describe(160,'Beräkning av förfallna belopp','gdod-21 gdod-106');
  describe(161,'Tekniska fallissemang','gdod-23 gdod-23-0-a gdod-19 crr-178');
  describe(162,'Exponeringar mot offentliga organ','gdod-25 gdod-26');
  describe(163,'Factoring och förvärvade fordringar','gdod-27..32 its451',{}, {}, {its451:118});
  describe(164,'Ytterligare tecken på osannolik betalning','gdod-34 ecb-credit-150',{
    'crr-178-1-a':'Punkten gäller en möjlig indikation på att gäldenären sannolikt inte kommer att betala.'});
  describe(165,'Försäljning med kreditrelaterad förlust','crr-178-3-c gdod-42..44 crr-244 srt');
  describe(166,'Nuvärde vid omstrukturering','crr-178-3-d gdod-51');
  describe(167,'Minskad finansiell förpliktelse','gdod-52 gpd-109-0-c ecb-credit-262-b',{
    'crr-178-3-d':'Punkten utvecklar hur en minskning av den finansiella förpliktelsen vid en omstrukturering bedöms.'});
  describe(168,'Eftergifter och anstånd','gdod-54 crr-47b-1');
  describe(169,'Andra indikationer på osannolik betalning','gdod-58..60 crr-178-3-a crr-178-3-b crr-178-3-c crr-178-3-d crr-178-3-e crr-178-3-f');
  describe(170,'Villkor för återgång från fallissemang','gdod-71..73',{
    [cure]:'Artikeln behandlar återgång när kriterierna för fallissemang har upphört. ECB diskuterar minimivillkoren.'});
  describe(171,'Betalningar efter omstrukturering','gdod-73-0-a gdod-76..78');
  describe(172,'Förfallna belopp under prövotiden','gdod-71 gdod-73 gdod-54 gdod-107');
  describe(173,'Nya utlösande händelser under prövotiden','gdod-72 qa6527',{}, {}, {qa6527:121});
  describe(174,'Externa data och avvikande definitioner','crr-178-4 crr-178-1 gdod-h-sct_6 gpd-30 gdod-68-0-b gpd-34 gpd-36..38 gpd-37-0-a-viii');
  describe(175,'Representativa data vid modellutveckling','gpd-23');
  describe(176,'Vad räknas som en ändrad definition?','crr-178');
  describe(177,'Tillstånd innan en ändring genomförs','',{}, {'d529-4-1-b':122,'d529-bI-II-1-3':122});
  describe(178,'Riskdifferentiering efter en ändring','',{
    'crr-144-1-a':'Punkten behandlar om modellen fortfarande skiljer mellan risker efter ändringen. Led a ställer krav på riskdifferentiering.'},{'crr-153-5':123});
  describe(179,'Anpassning av historiska data','gdod-11-0-b gpd-30 ecb-credit-174');
  describe(180,'Osäkerhet och försiktighetsmarginal','gdod-11-0-c gdod-70',{
    'crr-179-1-f':'Osäkerhet efter en definitionsändring kan behöva återspeglas i en försiktighetsmarginal. Led f behandlar marginalen i riskskattningen.'});

  describe(229,'PD och långsiktigt genomsnitt av fallissemangsfrekvenser','crr-180-1 crr-180-2');
  describe(230,'Ettårig och observerad genomsnittlig fallissemangsfrekvens',
    'gpd-73..81 gpd-28..34 gpd-h-sct_4.4 gpd-36..52',{}, {'gdod-104':148});
  for(const [i,a] of [...points.get('ecb-credit-229').node.querySelectorAll('a.x')].entries()){
    a.setAttribute('href','#crr-180-'+(i+1));
  }
  const creditData=[...window.irkCreditA,...window.irkCreditB,...window.irkCreditC,...window.irkCreditD];
  for(const [n,title,type,summary,refs,inferred,notes] of creditData){
    if(!type||!summary||points.get('ecb-credit-'+n)?.title)throw Error('Kontrollera kreditriskpunkt '+n);
    describe(n,title,refs,inferred,notes);
  }
  const credit=[...points.values()].filter(p=>p.key==='credit'&&p.title);
  if(credit.length!==319||credit.some(p=>!p.links.length))throw Error('Ofullständig mappning av kreditrisk');
  for(const [key,data] of [
    ['principles',[...window.irkPrinciplesA,...window.irkPrinciplesB]],
    ['principles-sec',window.irkPrinciplesSectionB]
  ]){
    for(const [n,title,type,summary,refs,inferred,notes,also] of data){
      const p=points.get('ecb-'+key+'-'+n);
      if(!p||p.title||!type||!summary)throw Error('Kontrollera princip '+n);
      p.explanation=[type,summary];
      describe(n,title,refs,inferred,notes,also,key);
    }
  }
  const principles=[...points.values()].filter(p=>p.key==='principles'&&p.title&&!p.section);
  const mapped=[...points.values()].filter(p=>p.title);
  if(principles.length!==101)throw Error('Ofullständig mappning av principerna');
  const inPilot=p=>p.key==='credit'&&p.title&&p.n>=146&&p.n<=180;
  // Outside the reviewed points use only the reader's existing explicit inline links.
  // Never project a whole reference table, page or footnote onto a point.
  for(const p of points.values()){
    if(p.title||p.parent||p.section)continue;
    for(const node of p.blocks){
      for(const a of node.querySelectorAll('a.x[href^="#"]')){
        record(p,a.getAttribute('href').slice(1),'article');
      }
    }
  }

  // Editorial summaries describe the statement, not the authority of each
  // linked rule. Mixed points deliberately keep more than one category.
  const readings={
    ...Object.fromEntries(creditData.map(([n,,type,summary])=>[n,[type,summary]])),
    146:['Återger krav','Artikel 178.1 ger utgångspunkten för vad som räknas som fallissemang.'],
    147:['Återger krav','Fallissemang inträffar när banken bedömer att gäldenären sannolikt inte betalar fullt ut eller när ett väsentligt belopp har varit förfallet i mer än 90 dagar i följd. Beloppen 100 och 500 euro och gränsen 1 procent är ECB:s trösklar. Beloppsgränsen och procentgränsen ska båda överskridas. Kontrollera vilken myndighet som bestämmer tröskeln.'],
    148:['Återger krav och tolkar','När definitionen tillämpas på gäldenärsnivå ska båda kriterierna prövas mot gäldenärens samtliga exponeringar i koncernen. Tecken som rör gäldenären själv, till exempel konkurs, beaktas på samma sätt även när fallissemang bedöms per facilitet. EBA-punkterna 81 och 82 ger visst utrymme vid genomförandet.'],
    149:['God praxis och tolkning','När en enhetlig prövning i hela koncernen är för betungande får banken avstå om den kan visa att effekten är oväsentlig. ECB ser regelbunden uppföljning av gemensamma gäldenärer som god praxis. Antaganden, gränsvärden, åtgärder och uppföljning minst årligen bör dokumenteras.'],
    150:['Tillsynsförväntan','Om en gäldenär har exponeringar både inom och utanför bankunionens tillsynsområde vill ECB att banken prövar båda trösklarna. Fallissemang utlöses där tröskeln först överskrids i mer än 90 dagar i följd. Banken bör sedan använda ytterligare tecken på osannolik betalning så att statusen blir densamma överallt.'],
    151:['God praxis','EBA-punkterna 95–105 gäller gemensamma kreditförpliktelser för hushållsexponeringar när fallissemang bedöms per gäldenär. ECB ser det som god praxis att tillämpa dem även på gemensamma kreditförpliktelser utanför hushållssegmentet.'],
    152:['Tillsynsförväntan','Skilj ett gemensamt åtagande från en garanti. Om garantigivaren måste betala bör gäldenären räknas som fallerad. Vid ett gemensamt åtagande är gruppen en egen gäldenär, och en enskild gäldenär blir inte automatiskt fallerad när en annan betalar hela skulden. Räkna fallissemangen var för sig och kontrollera att sambandet mellan dem inte snedvrider PD-modellen.'],
    153:['Tillsynsförväntan och exempel','Dagräkningen gäller alla exponeringar. När räntebetalningarna är små i förhållande till skulden kan flera uteblivna betalningar behövas innan tröskeln överskrids. En bank som vill fånga fallissemanget tidigare bör själv ange lämpliga ytterligare tecken på osannolik betalning.'],
    154:['Tolkning och exempel','Fallissemang bör registreras utan dröjsmål när den 91:a dagen i följd börjar efter att tröskeln först överskreds. ECB godtar inte att banken i stället räknar tre månader eller tre uteblivna månadsbetalningar.'],
    155:['Tolkning och exempel','På gäldenärsnivå kan fallissemang inträffa fast ingen enskild skuld har varit förfallen i mer än 90 dagar, eftersom olika skulder håller dagräkningen igång. ECB:s undantag för factoring gäller så länge ingen fordran har varit förfallen i mer än 30 dagar. Det följer den äldre lydelsen av EBA-punkt 23 d. Från den 19 oktober 2026 är gränsen där 90 dagar.'],
    156:['Tolkning och exempel','När de förfallna beloppen inte längre är väsentliga börjar dagräkningen om och dröjsmålet är inte längre en grund för fallissemang. Det kan ske genom betalning men också när en exponering på högst 50 000 euro byter från hushåll till annan klass. Beloppen i fotnot 116 avser ECB:s trösklar.'],
    157:['Tillsynsförväntan','ECB:s tröskel är uttryckt i euro. Betydande institut bör därför räkna om exponeringarna till varje dags växelkurs för att fastställa vilken dag fallissemanget utlöses. Kontrollera först vilken tröskel som gäller.'],
    158:['Tillsynsförväntan','Räkna med kapital, ränta och avgifter som inte har betalats på förfallodagen, även obligatoriska inbetalningar till sparande som ska lösa krediten. Bortskrivna belopp ingår inte i tröskelberäkningen, men varje bortskrivning bör prövas som ett möjligt tecken på osannolik betalning.'],
    159:['Tillsynsförväntan','Vid en tvist avgör banken själv om dagräkningen ska stoppas och om andra tecken på osannolik betalning då ska prövas. När betalningen skjuts upp enligt lag eller avtal bör banken alltid göra den prövningen. EBA-punkt 20 gäller fusion.'],
    160:['Tillsynsförväntan','Om banken räknar mer sällan än dagligen bör beräkningen ändå täcka varje dag sedan förra tillfället så att rätt fallissemangsdag fastställs. Uppgifterna bör vara aktuella när de används, till exempel i intern och extern rapportering.'],
    161:['Tolkning','Tekniskt dröjsmål kan enligt ECB omfatta fall där ett anstånd eller en omstrukturering har beviljats i tid men registrerats sent, och vissa anstånd enligt lag med retroaktiv verkan. Fel i gäldenärens egna system och tvister räknas inte dit. En tvist som inleddes före fallissemanget men registrerades sent kan vara ett undantag.'],
    162:['Tolkning','Särbehandlingen i EBA-punkt 25 gäller först när ett väsentligt belopp har varit förfallet i mer än 90 dagar i följd och bara om samtliga villkor är uppfyllda. Exponeringen räknas då inte som fallerad och hålls utanför tröskelberäkningen. Om tröskeln ändå överskrids av andra belopp är gäldenären fallerad.'],
    163:['Tolkning och tillsynsförväntan','Ange i interna riktlinjer vilka produkter som räknas som factoring och förvärvade fordringar, eftersom EBA-punkterna 27–32 påverkar dagräkningen. Punkt 32 utgick den 19 oktober 2026. ECB godtar att definitionen följer rapporteringsreglerna i förordning 2021/451. Kontrollera den äldre rapporteringshänvisningen.'],
    164:['Tolkning','Banken får använda en lägre väsentlighetströskel som ett ytterligare tecken på osannolik betalning om villkoret i EBA-punkt 34 är uppfyllt. ECB anser att tecknet då bör följas upp tillsammans med dagräkningen på samma sätt som i punkt 150.'],
    165:['Tillsynsförväntan','Analysera varför krediten såldes och vad förlusten beror på. Om försäljningen är kreditrelaterad prövas förlustens storlek enligt EBA-punkt 44, med försäljningspriset utan justering. Traditionell värdepapperisering med betydande risköverföring räknas också som försäljning.'],
    166:['Tolkning och exempel','Jämför nuvärdet av avtalade framtida betalningar före och efter omstruktureringen med den ursprungliga effektiva räntan. Förväntade förluster och redan gjorda betalningar ingår inte. Dröjsmålsavgifter och straffränta hör aldrig till det gamla värdet, och till det nya bara om de inte har efterskänkts.'],
    167:['Tillsynsförväntan och exempel','Beräkna den minskade förpliktelsen när omstruktureringen avtalas, även om gränsen uppenbart överskrids. EBA-punkt 52 gäller från den 19 oktober 2026 varje anståndsåtgärd. För banker med egna LGD-skattningar behövs beloppet också när en ny kredit ersätter en fallerad, se 262 b. En ändrad gräns gäller bara senare omstruktureringar.'],
    168:['Tolkning','ECB kopplar begreppet eftergift i EBA-punkt 54 till artikel 47b.1. Begreppet finns bara i den lydelse av punkt 54 som gällde före den 19 oktober 2026.'],
    169:['Tolkning och tillsynsförväntan','Enligt ECB räcker det i princip inte att bara använda tecknen i artikel 178.3 a–f. Banken bör ange ytterligare tecken som passar exponeringstypen och källan till återbetalning. Tillgänglig extern information bör följas så ofta att fallissemang upptäcks i tid.'],
    170:['Tillsynsförväntan','Prövotiden är i regel längre efter en omstrukturering på grund av ekonomiska svårigheter. På gäldenärsnivå kan återgång ske först när alla gäldenärens exponeringar uppfyller sina villkor. På facilitetsnivå kan olika faciliteter återgå vid olika tidpunkter, men banken får välja längre prövotider för att samordna dem.'],
    171:['Tolkning och exempel','EBA-punkt 73 a ger exempel på vad som är en väsentlig betalning under prövotiden. Exemplen är inte tvingande. Banken får välja en annan definition men bör pröva om den är lämplig när den följer upp sina regler för återgång.'],
    172:['Tolkning','I normalfallet kan återgång ske trots förfallna belopp som är oväsentliga eller har varit förfallna i mindre än 90 dagar i följd. Efter en omstrukturering på grund av ekonomiska svårigheter bör inga förfallna belopp finnas kvar, inte ens oväsentliga.'],
    173:['Tolkning','En ny utlösande händelse nollställer prövotiden. I normalfallet börjar minst tre nya månader när alla händelser har upphört. Efter en omstrukturering på grund av ekonomiska svårigheter börjar minst ett år i regel om direkt. Se även EBA:s svar i fotnot 121.'],
    174:['Återger krav och tolkar','Externa data med en annan definition av fallissemang ska justeras så att de i stort sett motsvarar artikel 178.1. ECB godtar ojusterade data om banken visar att skillnaden har försumbar effekt. Eftersom externa data ger större osäkerhet ser ECB en försiktighetsmarginal i kategori A som god praxis.'],
    175:['Tolkning','En annan definition i utvecklingsdata kan godtas på villkoren i EBA-punkt 23 och om banken med rimlig säkerhet visar att den inte försämrar modellens förmåga att skilja mellan risker och förutsäga fallissemang enligt den egna definitionen.'],
    176:['Tolkning','Varje ändring räknas, oavsett om den gäller dagräkningen, tecknen på osannolik betalning eller villkoren för återgång.'],
    177:['Återger krav och ger råd','Banken behöver tillstånd innan den ändrar definitionen inom internmetoden. ECB råder banken att införa ändringen samtidigt för exponeringar enligt schablonmetoden, alltså först efter tillståndet.'],
    178:['Tillsynsförväntan och tolkning','Visa på tidsserier enligt den nya definitionen att modellen fortfarande skiljer mellan risker. Om den inte gör det räcker det enligt ECB inte att kalibrera om. Modellen behöver också utvecklas på nytt i den utsträckning som krävs. Fotnot 123 gäller specialutlåning enligt artikel 153.5.'],
    179:['Tolkning','Jämför nya och gamla definitioner och bygg ett dataunderlag enligt den nya genom parallell körning, simulering i efterhand eller liknande. Saknade perioder får fyllas med förenklade antaganden om de bygger på minst två år med data som har justerats på detaljnivå.'],
    180:['Tillsynsförväntan och tolkning','Banken bör lägga till en försiktighetsmarginal när data inte kan justeras fullt ut eller justeringen är osäker. Det gäller även när den avstår från justering för att ändringen bedöms ha försumbar effekt. Bara i undantagsfall får marginalen vara noll, enligt villkoren i fotnot 124.'],
    229:['Återger krav','PD ska skattas utifrån långsiktiga genomsnitt av ettåriga fallissemangsfrekvenser. Artikel 180.1 gäller bland annat företag, institut och stater och artikel 180.2 hushåll. ECB nämner även aktieexponeringar. De anges inte i artikel 180.1 i läsarens lydelse.'],
    230:['Tolkning och tillsynsförväntan','Räkna varje gäldenär som inte var fallerad vid årets början en gång, även om relationen upphör under året. Gemensamma gäldenärer räknas separat. Exponeringar utan åtagande vid referensdagen räknas inte. Följ gäldenären efter byte av klass eller modell. Bristande uppföljning och avvikande försäljningar behandlas som brister eller ökad osäkerhet i underlaget.']
  };
  function reading(p){
    if(!p.title)return '';
    const [type,why]=p.explanation||readings[p.n];
    return 'AI:s läsning · '+type+'. '+why;
  }
  // Page numbers point to reference tables for the section as a whole,
  // never to evidence of a particular connection.
  const groups=[
    [1,1,'Tillämpningsområde',0],
    [2,21,'Stegvis införande och permanent undantag',37],
    [22,44,'Intern styrning',45],
    [45,60,'Intern validering',51],
    [61,68,'Internrevision',61],
    [69,95,'Hur banken använder modellerna',64],
    [96,115,'Ändringar i internmetoden',75],
    [116,145,'Datahantering och datakvalitet',81],
    [146,180,'Definition av fallissemang',90],
    [181,201,'Underlag för riskskattning',103],
    [202,228,'PD · modellstruktur och riskklasser',109],
    [229,251,'PD · skattning och kalibrering',119],
    [252,278,'LGD · realiserad förlust',133],
    [279,286,'LGD · modellstruktur',142],
    [287,308,'LGD · skattning och ekonomisk nedgång',145],
    [309,311,'Redan fallerade exponeringar',154],
    [325,327,'Modellrelaterad försiktighetsmarginal',156],
    [328,333,'Översyn av skattningar',158],
    [334,335,'Löptid för andra exponeringar än hushåll',160]
  ];
  const principleGroups=[
    [1,1,'Syfte och räckvidd'],[2,3,'Koncernen och dotterföretagen'],[4,8,'Dokumentation'],
    [9,11,'Datastyrning'],[12,13,'Modellrisk'],[14,17,'Ledning och ansvar'],
    [18,24,'Intern validering'],[25,28,'Internrevision'],[29,29,'Klimat och miljö'],
    [30,34,'Maskininlärning · utgångspunkter'],[35,41,'Maskininlärning · styrning och modelländringar'],
    [42,49,'Maskininlärning · validering och revision'],[50,56,'Maskininlärning · data, it och tredje part'],
    [57,67,'Maskininlärning · metod och förklarbarhet'],[68,78,'Maskininlärning · beslut och mänsklig bedömning'],
    [79,79,'Ändrade och utvidgade modeller'],[80,84,'Tredje part · avtal och kontrollfunktioner'],
    [85,93,'Tredje part · modellutveckling, kunskap och uppföljning'],
    [94,98,'Tredje part · externa skattningar och gemensamma modeller'],[99,101,'Konsolideringar']
  ].map(row=>[...row,8]);
  const groupOf=p=>p.section?principleGroups.find(g=>g[0]===57):
    (p.key==='principles'?principleGroups:groups).find(([start,end])=>p.n>=start&&p.n<=end);
  const scopeLink='https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-2014968-om-sarskild-tillsyn-over_sfs-2014-968/';
  const fiIRB='https://www.fi.se/sv/sok-tillstand/hitta-tillstand/bank/bank--eller-finansieringsrorelse/interna-metoder-for-kapitaltackning/';
  const fiPD='https://eba.europa.eu/sites/default/files/documents/10180/2033363/b821f25c-9138-470d-9758-c1a809711253/EBA%20GL%202017%2016-CT%20GLs%20on%20PD%20and%20LGD%20estimation.pdf#page=5';
  const fiLGD='https://www.eba.europa.eu/sites/default/files/document_library/933347/EBA%20GL%202019%2003%20-%20CT%20GLs%20on%20the%20estimation%20of%20LGD%20appropriate%20for%20an%20economic%20downturn.pdf#page=4';
  const fiGuidelines='https://www.fi.se/sv/regler/aktuellt-i-eu/riktlinjer-och-rekommendationer/';
  function domestic(selected){
    const d=el('details',null,'ecb-sweden');
    d.append(el('summary','Vad gäller vid svensk tillsyn?'),
      el('p','FI är svensk behörig myndighet enligt CRR. ECB beskriver hur den bedömer modeller inom sin tillsyn. Skilj därför på EU-regeln, myndighetens tolkning och det beslut som gäller för banken.'),
      link('Tillsynslagen · 1 kap. 4 § ↗',scopeLink),' · ',link('Guidens förord ↗',sourceLink('ecb-p6')));
    if(selected.some(p=>p.key==='principles')){
      d.append(el('h4','Gemensamma principer'),
        el('p','Kontrollera vilken risktyp, funktion och nivå i koncernen som berörs. För en direktivbestämmelse behöver du också identifiera hur den har genomförts i Sverige.'),
        link('FI om riktlinjer och rekommendationer ↗',fiGuidelines));
    }
    if(selected.some(p=>p.key==='credit'&&p.n<=145)){
      d.append(el('h4','Tillstånd, användning och ändringar'),
        el('p','FI anger att banken ska ansöka om tillstånd innan den inför en intern metod. I gränsöverskridande grupper kan flera tillsynsmyndigheter delta i beslutet.'),
        link('FI om interna metoder och ansökan ↗',fiIRB));
      const note=badge('AI:s bedömning för svenska institut. Kontrollera det svenska tillståndets omfattning och reglerna för just den ändring som planeras. En tidsfrist, mall eller kontaktväg som ECB anger för sin tillsyn behöver prövas särskilt innan den används i ett ärende hos FI.',true);
      note.classList.add('ecb-editorial');d.append(note);
    }
    if(selected.some(p=>p.n>=181)){
      d.append(el('h4','Skattning av kreditrisk'),
        el('p','I EBA:s efterlevnadstabell för riktlinjerna om PD, LGD och fallerade exponeringar har FI anmält att myndigheten följer eller avser att följa riktlinjerna. FI jämställer EU-riktlinjer med allmänna råd.'),
        link('EBA/GL/2017/16 · Sverige på sida 5 ↗',fiPD),' · ',link('FI om riktlinjernas ställning ↗',fiGuidelines));
      if(selected.some(p=>p.n>=252&&p.n<=311)){
        d.append(el('p','Enligt EBA:s efterlevnadstabell följer FI riktlinjerna om skattning av LGD vid ekonomisk nedgång. FI:s anmälan är daterad 2019-06-27.'),
          link('EBA/GL/2019/03 · Sverige på sida 4 ↗',fiLGD));
      }
      const note=badge('AI:s bedömning för svenska institut. När ECB beskriver ett visst test, en jämförelseperiod eller en metod som god praxis behöver du pröva vilket stöd just den lösningen har i regelverket och bankens modellbeslut.',true);
      note.classList.add('ecb-editorial');d.append(note);
    }
    if(selected.some(inPilot))d.append(link('Se fallissemang och FI:s trösklar ↗',fiThreshold));
    return d;
  }
  const fiThreshold='https://www.fi.se/contentassets/e75c5d9056e644ada589836164ff0a66/fs1412k.pdf#page=4';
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
    if(row.kind==='note')return 'Uttrycklig hänvisning i '+(String(row.footnote).includes(',')?'fotnoterna ':'fotnot ')+row.footnote;
    if(row.kind==='article')return 'Uttrycklig hänvisning · automatiskt identifierad artikel';
    if(points.get(row.id)?.parent===row.point.id){
      return 'Uttrycklig hänvisning inom samma punkt';
    }
    if(row.id==='ecb-credit-242'&&row.point.n===241)return 'Uttrycklig hänvisning · ”the next paragraph”';
    if(row.point.n===244&&row.id.startsWith('ecb-credit-243-'))return 'Uttrycklig hänvisning · föregående punkt, leden a och b';
    if(row.id==='ecb-credit-149')return 'Uttrycklig hänvisning i brödtext · ”the previous paragraph”';
    return 'Uttrycklig hänvisning i brödtext'+(row.footnote?' och fotnot '+row.footnote:'')+
      (sections[row.id]?' · avsnittet som helhet':'');
  }
  let explicit=store.get('ecb.explicit','0')==='1';
  const visible=rows=>explicit?rows.filter(r=>r.kind!=='own'):rows;
  function rowsFor(id){
    if(id==='ecb-find-own')return mapped.flatMap(p=>p.links.filter(r=>r.kind==='own'));
    if(id==='pilot')return credit.filter(inPilot).flatMap(p=>p.links);
    if(pages.has(id))return [...pages.get(id)].flatMap(p=>p.links);
    if(points.has(id)){
      const p=points.get(id);
      return [...p.links,...(index.get(id)||[]).filter(r=>r.point!==p)];
    }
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
    domestic(credit),
    button('Granskningsmatris',()=>{location.hash='ecb-find-matrix'}),' ',
    button('Övergripande principer · 101 punkter',()=>{location.hash='ecb-find-principles'}),' ',
    button('Kreditrisk · alla 319 punkter',()=>{location.hash='ecb-find-credit'}),' ',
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
    const b=opener(p.id,(p.section?'Hänvisningar till avsnitt ':'Samband · ')+p.n);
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
  const sourcePages=new Map();
  for(const [doc,editionKey] of Object.entries({gdod:'gdod2016-sv',gpd:'gpd-sv',gdt:'gdt-sv'})){
    const pdf=pdfs[editionKey];
    for(const [page,lines] of Object.entries(pdf.pages)){
      for(const [,text] of lines){
        const m=/^(\d+)\.\s*\D/.exec(text);
        if(!m)continue;
        const id=doc+'-'+m[1];
        if(!sourcePages.has(id))sourcePages.set(id,pdf.url+'#page='+page);
      }
    }
  }
  sourcePages.set('gpd-37-0-a-viii',pdfs['gpd-sv'].url+'#page=13');
  function originalSource(id,fallback){
    return sourcePages.get(id)||sourcePages.get(id.split('-').slice(0,2).join('-'))||fallback;
  }
  const wholeDocs={
    'dcrd-top':'CRD · kapitaltäckningsdirektivet',
    'd439-top':'RTS om bedömning av internmetoden',
    'crr-top':'CRR · tillsynsförordningen',
    'd529-top':'RTS om väsentligheten av ändringar och utvidgningar',
    'd930-top':'RTS om ekonomisk nedgång',
    'gpd-top':'EBA:s riktlinjer för PD, LGD och fallerade exponeringar',
    'gdt-top':'EBA:s riktlinjer för LGD vid ekonomisk nedgång',
    'hval-top':'EBA:s tillsynshandbok om validering'
  };
  const previousMarket=id=>/^crr-(367|368|369|370|376)(-|$)/.test(id);
  const oldDay=id=>id==='crr-202'?old202:previousMarket(id)?'2024-07-08':undefined;
  const marketSource='https://eur-lex.europa.eu/eli/reg_del/2025/1496/oj/swe/pdf#page=3';
  const marketWarning='Enligt artikel 520a i lydelsen enligt (EU) 2025/1496 ska del tre avdelning IV tillämpas i lydelsen från 2024-07-08 fram till 2027-01-01. Kontrollera alltid datum och senare ändringar.';
  const old202='2024-12-31';
  const removed202='Artikel 202 har utgått från 2025-01-01. ECB nämner intervallet 201–203. Den tidigare artikeln visas här för att förklara hänvisningen.';
  const source202='https://eur-lex.europa.eu/eli/reg/2024/1623/oj/swe#art_1';
  const massive='Justeringen enligt artikel 500.1 fick göras till och med 2024-12-31. Effekterna kan kvarstå så länge motsvarande exponeringar ingår i institutets egna LGD-skattningar.';
  function annexSection(id,v){
    const header=document.getElementById(id);
    const c=citation(id,v,'sv');
    if(!header||!c)return c;
    const blocks=[];
    for(let n=header;n;n=n.nextElementSibling){
      if(n!==header&&n.matches('.gs[id]'))break;
      const copy=n.cloneNode(true);
      for(const ui of copy.querySelectorAll('.chips,.enside,button,.note,.cp'))ui.remove();
      blocks.push(copy.textContent.trim());
    }
    return {...c,text:blocks.join('\n\n')};
  }
  function provision(id,v){
    if(wholeDocs[id]){
      const heading=document.getElementById(id).querySelector('h1')?.textContent.trim();
      return {text:heading+'\n\nHänvisningen gäller dokumentet i dess helhet. Öppna dokumentet för att läsa det i sitt sammanhang.',
        source:sourceLink(id,v,id==='hval-top'?'en':'sv'),edition:'Dokumenthänvisning'};
    }
    if(previousMarket(id)){
      const day=oldDay(id);
      const c=citation(id,dateVersion(day).v,'sv',day);
      return {...c,warning:marketWarning,amendment:marketSource,day};
    }
    if(id==='crr-202'){
      const c=citation(id,dateVersion(old202).v,'sv',old202);
      return {...c,warning:removed202,amendment:source202,day:old202};
    }
    if(/^d529-bI-II-[12]$/.test(id))return annexSection(id,v);
    if(sections[id]){
      const [,start,end]=sections[id],parts=[];
      for(let n=start;n<=end;n++)parts.push(citation(id.split('-')[0]+'-'+n,v,'sv'));
      if(parts.every(Boolean))return {...parts[0],source:originalSource(id.split('-')[0]+'-'+start,parts[0].source),text:parts.map(c=>c.text).join('\n\n')};
    }
    if(id==='its451')return {text:transition,source:external[id][1],edition:'Äldre rapporteringsregler',amendment:transitionURL};
    if(external[id]){
      const info=id.startsWith('ecbr')?'Kontrollera tillämpningsområdet i artikel 1. Tröskeln i ECB:s förordning gäller de institut som anges där.':id==='preambles'?'Skälen 25 och 34 i grundakten och i ändringsförordningen har olika innehåll. Kontrollera vilken akt som åsyftas i ECB:s original.':'Öppna källan hos utgivaren och kontrollera den aktuella lydelsen.';
      return {text:info,source:external[id][1],edition:'Extern källa'};
    }
    const p=points.get(id);
    if(p)return {text:displayText(p)+(p.section?'\n\nECB hänvisar till avsnittet som helhet. Öppna rubriken i läsaren för att läsa hela avsnittet.':''),source:docURL(p),edition:edition+' · '+pageLabel(p)};
    const c=citation(id,v,'sv');
    if(!c)return {warning:'Bestämmelsen saknas i vald lydelse. Kontrollera originalet.',text:'',edition:'Saknas i vald lydelse'};
    return {...c,source:originalSource(id,c.source)};
  }
  function notesFor(p){
    const refs=new Set(p.blocks.flatMap(node=>[...node.querySelectorAll('sup')].map(n=>n.textContent)));
    for(const row of p.links)if(row.footnote)String(row.footnote).split(/,\s*/).forEach(n=>refs.add(n));
    return [...refs].sort((a,b)=>a-b).map(n=>footnotes.get(p.key+'-'+n)).filter(Boolean);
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
    if(previousMarket(id)||/^crr-325[a-z]*/.test(id))return {status:'transition',label:previousMarket(id)?'Marknadsrisk · lydelse 2024-07-08':'Marknadsrisk · kontrollera tillämpningsdag',note:marketWarning,url:marketSource,ref:'CRR artikel 520a'};
    if(id==='paSrep')return {status:'uncertain',label:'Hänvisning till riktlinjen som helhet',note:'Fotnot 17 anger ingen enskild punkt. Sidan 69 är ett redaktionellt lästips.',url:external.paSrep[1],ref:'EBA/GL/2022/03'};
    if(id==='qa4814')return {status:'uncertain',label:'Kontrollera svarets ämne',note:'Fotnot 167 anger detta nummer. EBA diskuterar diskonteringsränta i svaret.',url:external.qa4814[1],ref:'EBA 2019_4814'};
    if(id==='paEGMA')return {status:'transition',label:'Äldre avsnittsnummer',note:'Avsnitt 3.10 hör till 2017 års vägledning enligt tabell 1.',url:external.paEGMA[1],ref:'EGMA 2017'};
    if(id==='paGOV')return {status:'removed',label:'Äldre riktlinjer',note:'Se punkt 15 om upphävandet.',url:external.paGOVnew[1],ref:'EBA/GL/2021/05'};
    if(/^pbOut/.test(id))return {status:'transition',label:'Kommande ersättning · kontrollera tillämpningsdag',note:'När EBA/GL/2026/09 om tredjepartsrisk för andra tjänster än IKT börjar tillämpas upphävs EBA/GL/2019/02. Pröva tjänstens art och datum.',url:'https://www.eba.europa.eu/activities/single-rulebook/regulatory-activities/internal-governance/guidelines-third-party-risk-management',ref:'EBA/GL/2026/09'};

    if(id==='crr-202')return {status:'removed',label:'Historisk bestämmelse',note:removed202,url:source202,ref:'(EU) 2024/1623 · artikel 1.116'};
    if(id==='preambles')return {status:'uncertain',label:'Kontrollera vilken rättsakt som avses',note:'Skälen i CRR:s grundakt har ett annat innehåll. Se originalformuleringen.',url:external.preambles[1],ref:'ECB · punkt 2'};
    if(/^crr-500(?:-|$)/.test(id))return {status:'transition',label:'Tidsbegränsad justering',note:massive,url:'https://eur-lex.europa.eu/eli/reg/2013/575/2026-06-26/swe#art_500',ref:'CRR · artikel 500'};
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
      if(open)actions.append(button(oldDay(open)?'Öppna äldre lydelse':'Öppna i läsaren',()=>jump(open,v,oldDay(open))));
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
      const warnings=[explicit&&p.id==='ecb-credit-20'?'':p.issue,reason?'⚠ '+warning+'. '+caution:'',c.warning!==info?.note?c.warning:'',info?.url?info.label+'. '+info.note:''].filter(Boolean);
      const text=mode==='diff'&&pair?'Vid ECB:s utgivning\n'+pair.original.text+'\n\nFrån '+startDay+'\n'+pair.current.text:c.text;
      return {
        label:titleOf(p)+' → '+target(id),
        sub:[edition,pageLabel(p),c.edition,info?.ref].filter(Boolean).join(' · '),
        warning:warnings.join(' '),
        runs:[reason||basis(row),...(opinion(row)?['\nAI-granskning · '+opinion(row).status+'. '+opinion(row).why]:[]),...(!explicit&&reading(p)?['\n'+reading(p)]:[]),
          ...(withText?['\n\nECB · '+ecbLabel(p)+'\n'+displayText(p),'\n\n'+target(id)+'\n'+text]:[])],
        links:[...new Set([docURL(p),...notesFor(p).map(n=>sourceLink('ecb-p'+pageOf(n))),c.source,c.amendment,info?.url].filter(Boolean))]
      };
    });
    exportDocx(items,'ECB:s vägledning och bestämmelser',false);
  }

  function setExplicit(value){
    explicit=value;
    store.set('ecb.explicit',explicit?'1':'0');
    filterMode();
  }
  const audit=new Map(window.irkReview.map(([key,id,why,status])=>[key+'|'+id,{why,status}]));
  function opinion(row){
    return audit.get(row.point.id+'|'+row.id);
  }
  function review(row){
    const check=opinion(row);
    if(!check)return;
    const d=el('details',null,'ecb-check ecb-editorial');
    d.append(el('summary','AI-granskning · '+check.status),el('p',check.why));
    return d;
  }
  for(const [id,message] of Object.entries(window.irkCaveats)){
    points.get(id).issue=message;
  }
  const ownRows=mapped.flatMap(p=>p.links).filter(r=>r.kind==='own');
  if(ownRows.length!==audit.size||ownRows.some(r=>!opinion(r)?.why)){
    throw Error('Den juridiska granskningen stämmer inte med de härledda sambanden');
  }
  const {matrix:openMatrix,context:localContext}=window.irkMatrix({
    mapped,external,levels,target,basis,versionInfo,statusLine,visible,modal,el,button,link,badge,jump,
    word,openMap,compare,domestic,sweden,scopeLink,fiIRB,fiGuidelines,fiThreshold,fiPD,fiLGD,oldDay,
    explicit:()=>explicit,toggleMode:setExplicit,review
  });
  function openDirectory(v,state={},key='credit'){
    const general=key==='principles',items=general?principles:credit;
    const page=modal(general?'ECB · övergripande principer':'ECB · kreditrisk','<div id="ecb-topic" class="ecb-directory"></div>');
    const box=$('#ecb-topic',page);
    if(general)box.append(el('h3','Övergripande principer · 101 punkter'),
      el('p','Två banker kan mäta samma risk på olika sätt. När egna modeller påverkar kapitalbehovet måste tillsynen kunna förstå och pröva resultaten. ECB:s modellöversyn TRIM ledde 2017 till den första guiden. Här samlar ECB frågor som återkommer oavsett risktyp.'),
      el('p','Börja med ansvar och dokumentation. Läs sedan hur banken kan upptäcka modellfel, också när maskininlärning eller en extern leverantör används.','ecb-meta'),
      link('Utgåvor och bakgrund hos ECB ↗',sourceLink('ecb-p2')),' · ',
      button('Fotnot 46 till avsnitt 9.7.1',()=>openMap('ecb-principles-sec-9.7.1',v,backState())));
    else box.append(el('h3','Kreditrisk · 319 punkter'),
      el('p','Med internmetoden använder banken egna modeller för att beräkna kreditrisk. ECB:s vägledning beskriver hur tillsynen bedömer modellernas kvalitet, från styrning och data till skattning av enskilda risker.'),
      el('p','Juni 2026 · ECB har strukit punkterna 182, 326 och 329. Numreringen går från 311 till 325.','ecb-meta'));
    const controls=el('div',null,'ecb-fields');
    const field=el('input');field.type='search';field.placeholder='Punkt, ämne eller bestämmelse';
    field.setAttribute('aria-label',general?'Sök bland principerna':'Sök i kreditriskkapitlet');
    const select=el('select');select.setAttribute('aria-label',general?'Välj del av principerna':'Välj del av kreditriskkapitlet');
    select.append(new Option('Alla avsnitt',''));
    for(const [a,b,name] of general?principleGroups:groups)select.append(new Option((a===b?a:a+'–'+b)+' · '+name,a));
    const type=el('select');type.setAttribute('aria-label','Typ av samband');
    for(const [value,title] of [['','Alla samband'],['direct','Uttryckliga hänvisningar'],['own','⚠ Egna bedömningar'],['note','Hänvisningar i fotnoter'],['check','Ändringar och källfrågor']]){
      if(value!=='own'||!explicit)type.append(new Option(title,value));
    }
    field.value=state.q||'';select.value=state.group||'';type.value=state.type||'';
    const reset=button('Återställ',()=>{field.value='';select.value='';type.value='';draw()});
    controls.append(field,select,type,reset);
    const count=el('div',null,'ecb-count');count.setAttribute('aria-live','polite');
    const list=el('div',null,'ecb-index');
    box.append(controls,count,list);
    const normal=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
      .replace(/artikel|art\.|punkt|[^\p{L}\d]+/gu,' ').trim();
    const backState=focus=>({key,group:select.value,type:type.value,q:field.value,scroll:page.scrollTop,focus});
    const cache=items.map(p=>{
      const rows=visible(p.links);
      return {p,group:groupOf(p),rows,terms:normal([p.title,groupOf(p)[2],textOf(p),
        explicit?'':reading(p),...rows.map(r=>target(r.id))].join(' '))};
    });
    function draw(){
      const words=normal(field.value).split(/\s+/);
      const hits=cache.filter(({p,group,rows,terms})=>{
        if(select.value&&+select.value!==group[0])return false;
        if(type.value==='own'&&!rows.some(r=>r.kind==='own'))return false;
        if(type.value==='direct'&&!rows.some(r=>r.kind!=='own'))return false;
        if(type.value==='note'&&!rows.some(r=>r.footnote))return false;
        if(type.value==='check'&&!p.issue&&!rows.some(r=>versionInfo(r.id)?.url))return false;
        return words.every(w=>!w||(/^\d+$/.test(w)?p.n===Number(w)||words.length>1&&terms.split(/\s+/).includes(w):terms.includes(w)));
      });
      list.replaceChildren();
      count.textContent=(hits.length===1?'1 punkt':hits.length+' punkter')+' av '+items.length+
        (explicit?' · Filtret för enbart uttryckliga hänvisningar är aktivt.':'');
      if(!hits.length)list.append(el('p','Ingen träff i urvalet. Prova ett annat sökord eller återställ filtren.'));
      let last;
      for(const {p,group,rows} of hits){
        if(group!==last){list.append(el('h4',group[2]));last=group}
        const item=el('div',null,'ecb-entry');
        item.dataset.point=p.id;
        const open=button(p.n+' · '+p.title,()=>jump(p.id,v));
        open.className='ecb-title';
        const show=button(rows.length===1?'1 samband':rows.length+' samband',()=>{
          openMap(p.id,v,backState(p.id));
        });
        if(rows.some(r=>r.kind==='own'))show.append(el('span',' ⚠ Egen bedömning','ecb-flag'));
        if(p.issue||rows.some(r=>versionInfo(r.id)?.url))item.append(el('small','Kontrollera lydelse eller källa','ecb-attention'));
        item.append(open,show);list.append(item);
      }
    }
    field.oninput=select.onchange=type.onchange=draw;
    draw();
    page.scrollTop=state.scroll||0;
    (state.focus&&$('.ecb-entry[data-point="'+state.focus+'"] button:last-child',list)||select).focus({preventScroll:true});
  }
  function openMap(id,v,back=null){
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
    if(!back?.matrix&&id!=='pilot'){
      const atArticle=!guide&&levels(id).at(-1);
      const focus=atArticle&&/^(crr|dcrd|d\d+|gpd|gdod|gdt)-/.test(atArticle)?atArticle:'';
      tools.append(button('Granskningsmatris',()=>openMatrix(v,{anchor:focus,q:points.get(id)?.title?ecbLabel(points.get(id)):''})));
    }
    const amended=r=>['changed','removed','transition'].includes(versionInfo(r.id)?.status);
    const changeBtn=button('Visa bara ändringar och övergångsregler',()=>{changed=!changed;draw()});
    if(rows.some(amended))tools.append(changeBtn);
    const directory=points.get(id)?.key||'credit';
    if(back?.matrix)tools.append(button('Tillbaka till matrisen',()=>openMatrix(v,back)));
    else if(id==='ecb-find-own'||points.get(id)?.title)tools.append(button(back?'Tillbaka till urvalet':
      directory==='principles'?'Alla principer':'Alla kreditriskpunkter',()=>openDirectory(v,back||{},directory)));
    $('h3',map).textContent=id==='pilot'?'Kreditrisk · fallissemang · punkterna 146–180':
      id==='ecb-find-own'?'Egna bedömningar · båda kapitlen':points.has(id)?titleOf(points.get(id)):target(id);
    const scope=rows.some(r=>r.kind==='article')?' Automatiska artikelträffar är ett urval. Kontrollera ledet i originalet.':'';
    const version='ECB · juni 2026. Guiden beskriver ECB:s syn på reglerna. En hänvisning säger var du ska läsa. Kontrollera vad den bindande texten faktiskt kräver.';
    $('.ecb-meta',map).textContent=version+scope;
    if(rows.some(r=>r.id.startsWith('gdod-'))){
      $('.ecb-meta',map).append(' EBA:s ändringar gäller från 2026-10-19. Jämför med lydelsen vid guidens utgivning.');
    }
    const reviewed=[...new Set(rows.map(r=>r.point).filter(p=>p.title))];
    const currentPoint=points.get(id);
    const relevant=currentPoint?.title?[currentPoint]:reviewed;
    const isDefault=relevant.length&&relevant.every(inPilot);
    if(relevant.length)$('.ecb-meta',map).after(isDefault?sweden():domestic(relevant));
    const contexts=new Set(relevant.map(p=>groupOf(p)));
    if(contexts.size===1&&!isDefault){
      const [[,,name,n]]=contexts;
      const table=n&&$('#ecb-p'+n+' .irk-grid')?.cloneNode(true);
      if(table){
        const info=el('details',null,'ecb-editorial ecb-background');
        info.append(el('summary',n===8?'Källor för hela principkapitlet':'Avsnittets källor · '+name),
          el('p','Tabellen ger bakgrund till avsnittet. Enskilda samband i listan nedan kontrolleras mot text och fotnoter i respektive punkt.'),
          table,link('ECB · PDF-sida '+n+' ↗',sourceLink('ecb-p'+n)));
        $('.ecb-meta',map).after(info);
      }
    }
    if(isDefault){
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
      setExplicit(toggle.checked);draw();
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
      let incoming=false;
      for(const row of shown){
        const {point:p,id:ref,kind,reason}=row;
        const card=el('div',null,'ecb-row');
        card.dataset.kind=kind;
        card.dataset.point=p.id;card.dataset.target=ref;
        const fromGuide=guide&&(!points.has(id)||p.id===id);
        if(guide&&!fromGuide&&!incoming){
          list.append(el('h3','Samband från andra punkter','ecb-inbound'));
          incoming=true;
        }
        const heading=el('h4',fromGuide?target(ref):titleOf(p));
        card.append(heading);
        if(id!==p.id)card.append(el('div',fromGuide?titleOf(p):target(ref),'ecb-sub'));
        if(kind==='own'){
          card.append(badge(reason));
          const assessment=review(row);
          if(assessment)card.append(assessment);
        }
        else card.append(el('div',basis(row),'ecb-basis'));
        const actions=el('div',null,'ecb-actions');
        statusLine(card,ref);
        if(p.issue&&!explained.has(p))card.append(el('p',p.issue,'ecb-caveat'+(p.id==='ecb-credit-20'?' ecb-editorial':'')));
        if(reading(p)&&!explained.has(p)){
          card.append(el('div',reading(p),'ecb-reading ecb-editorial'));
          explained.add(p);
        }
        const dest=fromGuide?ref:p.id;
        if(external[dest])actions.append(link('Öppna hos utgivaren ↗',external[dest][1]));
        else actions.append(button(oldDay(dest)?'Öppna äldre lydelse':fromGuide?'Öppna hänvisningen':'Öppna ECB-punkten',
          ()=>jump(dest,v,oldDay(dest))));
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
    ['principles','Övergripande principer · alla 101 punkter',/^(?:(?:allmanna|overgripande) )?principer$|^(?:overarching |general )?principles$/],
    ['matrix','Granskningsmatris · ECB och rättskällorna',/^(?:(?:gransknings|kall)?matris(?:en)?|matrix)$/],
    ['matrix-178','Granskningsmatris · CRR artikel 178',/^(?:granskningsmatris|matris|matrix) (?:crr )?(?:artikel )?178$/],
    ['credit','Alla kreditriskpunkter',/^(?:kreditrisk|credit risk|irk)$/],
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
    if(key==='matrix'||key==='matrix-178'){
      openMatrix(v,{anchor:key==='matrix-178'?'crr-178':''});
      return true;
    }
    if(key==='credit'||key==='principles'){
      openDirectory(v,{},key);
      return true;
    }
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
      if(points.has(id))continue;
      if(!sections[id]&&!id.endsWith('-top')&&!/-s\d+$/.test(id)&&(!artOf(id)||id===artOf(id)))continue;
      const node=document.getElementById((right?'S_':'')+id);
      if(!node)continue;
      const host=node.querySelector(':scope > .pc, :scope > .pb')||node;
      if(host.querySelector(':scope > .ecb-exact'))continue;
      const slot=el('span',null,'chips ecb-tools ecb-exact');
      slot.append(opener(id,'ECB · '+target(id)));
      host.append(slot);
    }
  }
  // Shared with the offline regression test and the change-impact index.
  function ledger(v){
    const all=mapped.flatMap(p=>p.links);
    const targets={};
    for(const {id} of all){
      if(targets[id])continue;
      const c=provision(id,v);
      targets[id]=[target(id),c.text,c.source,levels(id)];
    }
    return {
      targets,
      points:mapped.map(p=>[p.id,displayText(p),p.links.map(r=>[r.id,r.kind,r.footnote,r.reason])]),
      local:localContext.map(([id,,,url,test])=>[id,url,[...new Set(all.map(r=>r.id).filter(test))]])
    };
  }
  return {points,search,attach,badge,exactTargets,openTopic,ledger};
};
