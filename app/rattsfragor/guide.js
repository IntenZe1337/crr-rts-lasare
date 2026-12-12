// Gemensamma prövningsguider. Lagring sker bara efter aktivt val i Arbetsytor.
(function(){
  'use strict';

  const main='klassificering';
  const catalogue=[
    ['Tillstånd och anmälan',[
      [main,'Ändring eller utvidgning','Krävs tillstånd, förhandsanmälan eller efterhandsanmälan?', 'riskklass kalibrering traning','anmalan fallissemang omfattning'],
      ['anmalan','Förhandsanmälan','Vad behöver banken lämna in och hur påverkas tidsfristen?', 'start', 'klassificering forsening'],
      ['forsening','Försenat genomförande','Vad händer om banken missar dagen i tillståndet?', 'start','brister anmalan']
    ]],
    ['Modell och underlag',[
      ['fallissemang','Fallissemang och datakällor','Har banken ändrat definitionen eller upptäckt fler fall?', 'data kalibrering pd','klassificering representativitet'],
      ['representativitet','Representativa data','Passar underlaget både för att rangordna kunder och för att skatta risken?', 'data traning kalibrering','fallissemang valideringsfunktion'],
      ['valideringsfunktion','Validering och oberoende','Vem har granskat modellen, när och med vilken uppföljning?', 'validering test','brister klassificering']
    ]],
    ['Tillsyn och metodval',[
      ['brister','Brister efter godkännande','Vilket krav brister och vilket beslut kan beröras?', 'validering','forsening kapital'],
      ['kapital','Kapitalpåslag','Vilket stöd finns för att kräva mer kapital vid en modellbrist?', 'metod forlust','brister valideringsfunktion'],
      ['omfattning','IRK eller schablonmetoden','Gäller frågan införandetakt, ett undantag eller återgång?', 'metod start','klassificering representativitet']
    ]]
  ];
  const entries=catalogue.flatMap(([,rows])=>rows);
  const titleOf=k=>entries.find(([key])=>key===k)[1];
  const words=s=>s.split(' ').filter(Boolean);
  const route=key=>'tema-'+key;
  const guideLink=(k,title=titleOf(k))=>`<a href="#${route(k)}">${title}</a>`;
  const further=(id,label)=>`<a href="#tema-${id}">${label}</a>`;
  function lessons(keys){
    return words(keys).map(k=>window.irkBook.sections().find(s=>s.route==='larobok-irk-1-'+k)).filter(Boolean)
      .map(s=>`<a href="#${s.route}">${s.label}</a>`).join(' · ');
  }
  function fromBook(mod,key){
    const related=entries.filter(row=>mod==='1'&&words(row[3]).includes(key));
    if(!related.length)return '';
    return `<nav class="rf-reading" aria-label="Rättsfrågor till avsnittet"><b>Pröva en rättsfråga</b>${related.map(([k,,q])=>guideLink(k,q)).join('')}</nav>`;
  }
  // Ett val styr följdfrågan. De granskade avsnitten och länkarna kommer från det daterade paketet.
  const cases={
    forsening:[
      'En bank har fått tillstånd i april och beslutat om driftsättning i september. Först behöver du se om september också står i tillståndet.',
      ['Vilken dag är belagd?', 'Dagen i tillståndet|Jämför med första kapitalberäkningen enligt den ändrade modellen.', 'Bara en intern måldag|Hämta tillståndet med bilagor innan du bedömer en avvikelse.'],
      ['Vilket skede gäller det?', 'Risk för försening|Dokumentera hindret och följ upp tidsplanen.','Konstaterad försening|Kontrollera underrättelse, plan och överenskommen tid enligt artikel 3.6.'],
      ['Har banken missat dagen i tillståndet?', 'Ja|Pröva kravet på ny ansökan utan onödigt dröjsmål enligt artikel 3.5, utöver planen.', 'Nej|Bevaka tillståndsdagen separat från arbetet med planen.'],
      ['Är kapitalberäkningen under perioden dokumenterad?', 'Ja|Stäm av modellversion och beräkningsdag mot varje beslut.', 'Nej|Begär beräkningshistorik och beslut. Utgå inte från att den äldre modellen fick användas.']
    ],
    brister:[
      'En ny modell är godkänd men har ännu inte tagits i drift. En kontroll avslöjar fel i utvecklingsdata.',
      ['Var finns bristen?', 'I drift|Knyt bristen till de exponeringar och krav som påverkas i dag.', 'I en kommande version|Utred också om samma fel finns i den använda modellen.'],
      ['Har banken upphört att uppfylla ett krav i IRK-kapitlet?', 'Ja|Kontrollera underrättelsen samt planen eller underlaget om oväsentlig effekt.', 'Nej|Dokumentera varför artikel 146 inte aktualiseras på den grunden.'],
      ['Vad behöver FI bedöma?', 'En plan|Pröva åtgärdernas effektivitet och tidsfristen var för sig.', 'Oväsentlig effekt|Granska hur banken belagt påståendet. Beakta 5 kap. 4 § andra stycket tillsynslagen.','Inget av dessa|Motivera avgränsningen mot artikel 146.'],
      ['Vilket beslut berörs?', 'Metodtillstånd|Pröva förutsättningarna i 5 kap. 3–4 §§ tillsynslagen.', 'Beslut om ändring|Undersök specialregler, förbehåll och möjligheten till ändring enligt förvaltningslagen.', 'Båda|Håll isär de två besluten och ange grunden för varje åtgärd.']
    ],
    anmalan:[
      'En bank anmäler en ändring två månader före planerad start. Underlaget om den kvantitativa effekten kommer in tre veckor senare.',
      ['Är förfarandet klarlagt?', 'Förhandsanmälan|Stäm av handlingarna mot artikel 8.2.', 'Tillstånd kan krävas|Gör väsentlighetsprövningen innan du utgår från en anmälan.', 'Annat förfarande|Kontrollera klassificeringen innan du går vidare.'],
      ['Finns alla tillämpliga uppgifter?', 'Ja|Dokumentera vilket underlag som fanns vid mottagandet.', 'Nej|Precisera vilken uppgift som saknas och vilken betydelse den har.'],
      ['Har en komplettering kommit in?', 'Ja|Redovisa båda datumen. Bedöm om kompletteringen ändrar själva åtgärden.', 'Nej|Jämför anmälans innehåll och datum med planerat genomförande.'],
      ['Vad har hänt sedan dess?', 'FI gör en annan bedömning|Identifiera kriterium, befogenhet och beskedets faktiska verkningar.', 'Banken avstår|Kontrollera om institutet underrättat myndigheten enligt artikel 3.7.', 'Inget besked|Myndighetens tystnad räcker inte för att visa att ett tillstånd finns.']
    ],
    fallissemang:[
      'Banken får fler träffar efter ett källbyte. Låt samma låntagare och samma dag ingå i båda körningarna.',
      ['Vilken grund gäller de nya träffarna?', 'Osannolik betalning|Jämför vilka signaler som utlöser bedömningen före och efter bytet.', 'Dröjsmål|Kontrollera trösklar, nivå och antalet dagar.', 'Båda|Dela upp avvikelserna efter grund och kontrollera överlapp.'],
      ['Är dröjsmålsgränserna relevanta för jämförelsen?', 'Ja|Kontrollera båda gränserna och följ antalet sammanhängande dagar.', 'Nej|Dokumentera varför och jämför signalerna för osannolik betalning.'],
      ['Hur skulle de nya fallen ha bedömts med tidigare regler och fullständiga data?', 'Samma utfall|Undersök orsakerna till tidigare missade fall och om historiken behöver rättas.', 'Annat utfall|Isolera ändrad logik från rättelse av tidigare fel. Pröva om definitionen i tillämpningen ändrats.', 'Blandat utfall|Dela upp fallen i missade händelser och ändrade kriterier.'],
      ['Vad har faktiskt ändrats?', 'Definition enligt artikel 178|Pröva tillstånd enligt bilaga I del II avsnitt 1 punkt 3.', 'Källa för klassificering eller skattning|Pröva även avsnitt 2 punkt 5 b–c efter väsentlighetsprövningen.', 'Bara löpande upptäckt|Kartlägg användningen och övriga processändringar innan punkt 5 b tillämpas.']
    ],
    representativitet:[
      'En modell utvecklad för etablerade företag ska användas för nystartade företag. Rangordningen ser stabil ut.',
      ['Är den nya gruppens riskegenskaper täckta i utvecklingsdata?', 'Ja|Visa jämförelsen per relevant grupp och ange urvalskriterierna.', 'Nej|Identifiera vilka riskfaktorer eller grupper som saknas och följ effekten på rangordningen.'],
      ['Är referensdata lämpade för skattningen?', 'Ja|Visa jämförbarhet över tid och inom varje kalibreringssegment.', 'Nej|Utred systematiska fel, möjliga justeringar och återstående osäkerhet.'],
      ['Vilken text ligger bakom kontrollen?', 'Antagen förordning|Knyt kontrollen till rätt led i artikel 37.2 eller 42.2.', 'Utkast|Jämför frågan med den antagna texten innan du anger rättsligt stöd.'],
      ['Stämmer modellens nivå med utfallet?', 'Ja|Dokumentera testperiod, stickprov och osäkerhet.', 'Nej|Separera effekterna av ändrat urval, mätfel och kalibrering.']
    ],
    kapital:[
      'Banken erbjuder ett eget påslag när FI har ifrågasatt en skattning. Vad återstår att utreda om FI vill fatta ett bindande beslut?',
      ['Vem initierar åtgärden?', 'Banken|Dokumentera vad banken faktiskt åtar sig och pröva om modellen ändras.', 'FI|Ange den svenska befogenhet som kan bära beslutet.'],
      ['Är väsentliga brister i riskidentifieringen belagda?', 'Ja|Pröva rättelse och åtgärder för att minska följderna enligt 5 kap. 2 §.', 'Nej|Redovisa vad som saknas för att använda just denna grund.'],
      ['Är underskattning klarlagd sedan riskskillnader beaktats?', 'Ja|Pröva åtgärdens syfte och räckvidd enligt 5 kap. 6 §.', 'Nej|Jämför portföljernas risker och utred andra möjliga förklaringar.'],
      ['Vilket spår prövas för ett särskilt kapitalbaskrav?', 'Otillräcklig risktäckning|Identifiera kvarstående risk, redan täckt belopp och tillämplig svensk bestämmelse.', 'Bristande efterlevnad|Knyt prövningen till artikel 101.4 och motivera den sannolika kapitaleffekten.', 'Inget av dessa|Redovisa varför och kontrollera om andra grunder är relevanta.']
    ],
    valideringsfunktion:[
      'Modellutvecklarna medverkar även i kontrollen. Den organisatoriska bilden visar två funktioner men säger inget om faktisk bemanning.',
      ['När gjordes valideringen?', 'Före användning|Stäm av omfattning och tidpunkt mot användningen för båda ändamålen.', 'Efter användning|Utred vad som redan användes och vilka kontroller som då fanns.'],
      ['Vilka har utfört arbetet?', 'Skilda personer|Kontrollera mandat, rapportering och resurser.', 'Överlappande roller|Kartlägg arbetsuppgifterna och pröva kraven på personåtskillnad.'],
      ['Vad täcker den årliga granskningen?', 'Utfall och resultat|Kontrollera vilka system och exponeringstyper som faktiskt ingår.', 'Bara ett av momenten|Pröva vilket ytterligare moment som krävs för respektive system.'],
      ['Kan invändningar följas till beslut?', 'Ja|Granska ett avslutat ärende och kontrollera åtgärdens effekt.', 'Nej|Efterfråga dokumenterade ställningstaganden, ansvarig och uppföljning.']
    ],
    omfattning:[
      'En affärsenhet ska fortsätta med schablonmetoden. Börja med att fråga om banken redan har använt IRK för exponeringarna.',
      ['Vad vill banken göra?', 'Införa IRK stegvis|Granska omfattning, tidsplan och medgivna undantag enligt artikel 148.', 'Behålla schablonmetoden|Pröva artikel 150 för den aktuella kategorin.', 'Lämna IRK|Utred nuvarande tillstånd och pröva reglerna om återgång.'],
      ['Hur förhåller sig användningen till artikel 150?', 'Obligatorisk|Identifiera exakt kategori och tillämplig lydelse.', 'Kräver tillstånd|Kontrollera beslutets omfattning och villkor.', 'Ej relevant|Dokumentera skälet och håll införande eller återgång separat.'],
      ['Vilket byte övervägs?', 'Till schablonmetoden|Pröva artikel 149.1 och kontrollera eventuellt tidsbegränsat undantag.', 'Från egna skattningar|Pröva artikel 149.2 och kontrollera eventuellt undantag.', 'Ingen återgång|Utred omfattning och införandeplan i stället.'],
      ['Har banken åberopat artikel 494d?', 'Ja|Kontrollera samtliga villkor, tidigare begäran och båda tidsfristerna.', 'Nej|Utgå från ordinarie regler för det identifierade förfarandet.']
    ]
  };


  let host,overview,api,active;
  const $=(selector,root=host)=>root.querySelector(selector);
  const all=(selector,root=host)=>Array.from(root.querySelectorAll(selector));
  const cite=ids=>words(ids).map(api.tmLink).join(' · ');
  function header(key){
    const [,,q,book]=entries.find(([k])=>k===key);
    return `<nav class="rf-nav"><a href="#rattsfragor">← Alla rättsfrågor</a><small>Redaktionellt stöd · 12 december 2026</small></nav>
      <header class="tm-header"><small class="rf-label">${titleOf(key)}</small><h1>${q}</h1>
      <p class="mapEdition note" hidden></p>
      <div class="rf-lessons">Förstå tekniken i läroboken · ${lessons(book)}</div></header>`;
  }
  function footer(key){
    const row=entries.find(([k])=>k===key);
    return `<nav class="rf-related"><b>Närliggande rättsfrågor</b>${words(row[4]).map(k=>guideLink(k)).join('')}<a href="#rattsfragor">Alla rättsfrågor ↑</a></nav>`;
  }
  function renderIndex(){
    overview.insertAdjacentHTML('beforeend',`<nav aria-label="Välj rättsfråga" class="rf-grid">${catalogue.map(([heading,rows],i)=>`<section>
      <h2>${heading}</h2>${rows.map(([k,name,q],j)=>`<a href="#${route(k)}"><span class="rf-num">0${3*i+j+1}</span><b>${name}</b><span>${q}</span><span class="rf-arrow" aria-hidden="true">→</span></a>`).join('')}</section>`).join('')}</nav>
      <p class="rf-info">Egen analys och fiktiva exempel utifrån rättsläget den 12 december 2026. Länkarna följer vald lydelse. Kontrollera alltid datum, beslut och tillämpliga regler. Svaren finns i fliken tills du laddar om. Du kan själv spara en sammanställning i en lokal arbetsyta.</p>`);
  }
  function actions(){
    return `<div class="rf-result"><small class="rf-label">Preliminär bedömning</small><div class="rf-text" role="status" aria-atomic="true"></div>
      <div class="rf-actions"><button type="button" class="rf-save">Till arbetsyta</button>
      <button type="button" class="rf-word">Hämta Word</button><button type="reset">Börja om</button></div>
      <small>Word tar med dina val och ett urval av rättskällorna. Svar sparas bara om du väljer det i Arbetsytor. Använd inga riktiga ärendeuppgifter.</small></div>`;
  }
  function wire(form,assess){
    const output=$('.rf-text',form);
    function draw(){
      const assessment=assess();
      output.innerHTML=assessment.html;
      return assessment;
    }
    form.onsubmit=e=>e.preventDefault();
    form.oninput=draw;
    form.onreset=()=>queueMicrotask(draw);
    for(const action of ['save','word'])$('.rf-'+action,form).onclick=()=>{
      const {lines,ids}=draw();
      const key=form.dataset.guide;
      const warning=$('.mapEdition',form.closest('article'));
      api.report({
        heading:titleOf(key),
        memo:['Prövningsguide · eget arbetsunderlag · rättslig kontroll den 12 december 2026',entries.find(r=>r[0]===key)[2],
              warning.hidden?'':warning.textContent,...lines,
              'Kontrollera beslut, fakta, tillämplig lydelse och nationellt genomförande.',
              api.publicRoot+'#'+route(key)].filter(Boolean).join('\n'),
        ids:[...new Set(ids)]
      },action);
    };
    draw();
  }
  function checks(key,answers){
    const problems=[];
    const is=(i,j)=>answers[i]===j;
    if(key==='forsening'){
      if(is(0,1)&&is(2,0))problems.push('Hämta först tillståndsdagen. En intern måldag räcker inte för att visa att tillståndsdagen missats.');
      if(is(1,0)&&is(2,0))problems.push('Kontrollera tidslinjen. En missad tillståndsdag innebär att förseningen redan har inträffat.');
    }
    if(key==='fallissemang'&&is(1,1)&&(is(0,1)||is(0,2)))problems.push('Dröjsmål har angetts. Kontrollera tillämpliga trösklar.');
    if(key==='fallissemang'&&is(2,0)&&is(3,0))problems.push('Samma utfall kan förekomma även efter en regeländring. Belägg vad som faktiskt har ändrats i definitionen.');
    if(key==='brister'&&is(1,0)&&is(2,2))problems.push('Utred planen eller den oväsentliga effekten när kraven inte längre uppfylls.');
    if(key==='omfattning'&&((is(0,2)&&is(2,2))||(is(3,0)&&is(2,2))||((is(0,0)||is(0,1))&&(is(2,0)||is(2,1)))))problems.push('Kontrollera om det verkligen gäller en återgång och vilka exponeringar som berörs.');
    return problems;
  }
  // Länkarna tar läsaren till respektive fråga och öppnar dess rättsliga stöd.
  function pathFor(key){
    const paths={
      forsening:['Tidslinje',[[1,'Beslut','Identifiera dagen'],[2,'Försening','Underrättelse och plan'],[3,'Missad dag','Ny ansökan'],[4,'Mellanperiod','Kontrollera modellen']]],
      omfattning:['Vilket förfarande?',[[1,'Införa','Artikel 148'],[2,'Undanta','Artikel 150'],[3,'Återgå','Artikel 149'],[4,'Övergångsregel','Artikel 494d']]],
      kapital:['Möjliga grunder',[[1,'Egen åtgärd','Artikel 3 CRR'],[2,'Riskidentifiering','5 kap. 2 §'],[3,'Underskattning','5 kap. 6 §'],[4,'Särskilt krav','2 kap. 1 §']]]
    };
    if(!paths[key])return '';
    const [label,steps]=paths[key];
    return `<nav class="rf-path" aria-label="${label}">${steps.map(([i,name,text])=>
      `<a href="#rf-${key}-${i}"><strong>${name}</strong><span>${text}</span></a>`).join('')}</nav>${key==='kapital'?'<small>Paragraferna avser tillsynslagen. Bedöm varje grund för sig.</small>':''}`;
  }
  function mountTopic([key,title,outcome,...steps]){
    const [example,...prompts]=cases[key];
    const page=document.createElement('article');
    page.id=route(key);page.className='rf-guide topic';page.tabIndex=-1;page.hidden=true;
    const stepsHTML=steps.map(([name,reason,refs,more],i)=>{
      const [question,...opts]=prompts[i];
      const labels=opts.map(o=>o.split('|')[0]).concat('Vet inte');
      return `<li id="rf-${key}-${i+1}" tabindex="-1"><fieldset><legend><span>${i+1}</span>${question}</legend>
        <div class="rf-options">${labels.map((label,j)=>`<label><input type="radio" name="s${i}" value="${j===opts.length?'?':j}">${label}</label>`).join('')}</div>
        <p class="rf-response" hidden></p></fieldset>
        <details class="rf-reason"><summary>${name} · skäl och källor</summary><p>${api.esc(reason)}</p>
          ${refs?`<p class="tmLinks">${cite(refs)}</p>`:''}
          ${more?words(more).map(api.srcTag).join(''):''}</details></li>`;
    }).join('');
    page.innerHTML=header(key)+`<p class="rf-lead">${api.esc(outcome)}</p>
      ${pathFor(key)}<details class="rf-example"><summary>Fiktivt exempel</summary><p>${example}</p></details>
      <form data-guide="${key}" autocomplete="off">
        <div class="rf-status"><span></span><progress max="${steps.length}" value="0"></progress>
        <button type="button" class="rf-expand" aria-expanded="false">Visa alla skäl och källor</button></div>
        <ol class="rf-list">${stepsHTML}</ol>
        ${key==='fallissemang'?`<p>${further('fallissemangsdata','Fördjupning om källbyten och väsentlighet')} · ${guideLink(main,'Pröva förfarandet')}</p>`:''}
        ${key==='anmalan'?`<p>${guideLink(main,'Gör väsentlighetsprövningen och räkna på effekten')}</p>`:''}
        ${actions()}</form>`+footer(key);
    host.append(page);
    const form=$('form',page),expand=$('.rf-expand',page);
    const reasons=all('.rf-reason',page);
    const update=()=>{
      const open=reasons.every(d=>d.open);
      expand.setAttribute('aria-expanded',String(open));
      expand.textContent=open?'Dölj alla skäl och källor':'Visa alla skäl och källor';
    };
    expand.onclick=()=>{const open=!reasons.every(d=>d.open);reasons.forEach(d=>d.open=open);update()};
    reasons.forEach(el=>el.ontoggle=update);
    wire(form,()=>{
      const fd=new FormData(form),lines=[],gaps=[],answers=[],ids=[];
      let n=0;
      prompts.forEach(([question,...opts],i)=>{
        const answer=fd.get('s'+i),known=answer!==null&&answer!=='?';
        if(answer!==null)n++;
        const [name,,refs,more]=steps[i];
        const [label,feedback]=known?opts[Number(answer)].split('|'):
          [answer?'Vet inte':'Ej besvarad','Utred frågan med stöd av skälen och källorna nedan.'];
        answers.push(known?Number(answer):null);
        const info=all('.rf-response',form)[i];
        info.textContent=feedback;info.hidden=answer===null;
        if(!known)gaps.push(question);
        const links=words(refs);
        if(links.length)ids.push(links[0]);
        lines.push(`${i+1}. ${question} ${label}. ${feedback}`,
          [...links.map(api.actLabel),...words(more||'').map(k=>api.sources[k][1])].join(' · '));
        if(more)for(const k of words(more))lines.push(api.sources[k][4]);
      });
      const issues=checks(key,answers);
      $('progress',form).value=n;
      $('.rf-status span',form).textContent=`${n} av ${steps.length} besvarade`;
      const summary=issues.length?'Kontrollera dina svar':gaps.length?'Kvar att utreda':'Alla steg genomgångna';
      const open=[...issues,...gaps];
      const takeaway=open.length?`<ul>${open.map(q=>`<li>${q}</li>`).join('')}</ul>`:'<p>Följ upp åtgärderna under varje svar och värdera det samlade underlaget.</p>';
      return {html:`<h2>${summary}</h2>${takeaway}`,lines:[outcome,...lines,summary,...open],ids};
    });
  }


  // Miljoner med högst sex decimaler blir hela kronor. Jämför före avrundning.
  const amount=s=>/^\d{1,9}([,.]\d{1,6})?$/.test(s.trim())?BigInt((s.trim().replace(',','.')+'.').split('.').slice(0,2).map((v,i)=>i?v.padEnd(6,'0'):v).join('')):null;
  const number=n=>Number(n).toLocaleString('sv-SE',{maximumFractionDigits:6});
  const millions=n=>number(Number(n)/1e6);
  function pct(change,base){
    const value=number(100*Number(change)/Number(base));
    // Visa på vilken sida om gränsen beloppet ligger även om avrundningen döljer skillnaden.
    for(const [limit,parts] of [['1,5',3n],['5',10n],['15',30n],['0',0n]]){
      const diff=change*200n-base*parts;
      if(value===limit&&diff!==0n)return (diff<0n?'strax under ':'strax över ')+value+' %';
    }
    return value+' %';
  }
  const levels={solo:'Institut som varken är moderinstitut eller dotterföretag',group:'EU-moderinstitutets konsoliderade nivå'};
  const scopeOptions={
    system:'Ändring av ett befintligt system',extend:'Utvidgning av tillämpningsområdet',
    reduce:'Minskning av tillämpningsområdet',both:'Både utvidgning och systemändring',
    new:'Nytt riskklassificeringssystem',routine:'Endast uppdatering enligt godkända rutiner',
    old:'Äldre intern modell för aktieexponeringar'
  };
  const presets={
    definition:['Ändrad definition','system','II-1-3','none','none'],
    source:['Ny källa för skattning','system','none','II-2-5-b','calc','98'],
    seven:['REA minskar 7 %','system','none','none','calc','93'],
    two:['REA minskar 2 %','system','none','none','calc','98']
  };
  const minor=[
    ['1','Förvärvade fordringar'],['2-a','Specialutlåning'],['2-b','Direkta skattningar eller riskklasskala'],
    ['2-c','Antal riskklasser eller struktur'],['2-d','Ratingkriterier, vikter eller rangordning'],
    ['2-e','Definitioner eller klasskriterier'],['2-f','Information för klassificering eller skattning'],
    ['2-g','Avvikelser från klassificeringen'],['2-h','Ändrad skattningsmetod'],
    ['2-i','Villkorade garantier'],['2-j','Ytterligare typer av säkerheter'],['2-k','Koppling till extern skala'],
    ['3','Valideringsmetod eller process'],['4-a','Kreditriskkontrollens ställning eller ansvar'],
    ['4-b','Valideringsenhetens ställning eller ansvar'],['4-c','Organisation, kontroller eller centrala processer'],
    ['5-a','Sammanställda data från flera institut'],['5-b','Uppgiftskälla för klassificering eller skattning'],
    ['5-c','Tidsserie för parameterskattning'],['6','Andra skattningar i den interna användningen']
  ];
  const options=obj=>Object.entries(obj).map(([v,label])=>`<option value="${v}">${label}</option>`).join('');
  const unknown='<option value="">Välj svar</option><option value="?">Vet inte</option>';
  const annex=key=>`<a class="tm-ref" data-annex="${key}" href="#${api.annexTargets.get(key)}">${api.nameAnnex(key)}</a>`;
  const resultLabels={
    permit:'Tillstånd före genomförandet',pre:'Förhandsanmälan',post:'Efterhandsanmälan',
    pending:'Underlaget är ofullständigt',new:'Pröva ett nytt tillstånd',routine:'Kontrollera att det är en rutinuppdatering',old:'Utred övergångsreglerna'
  };
  const scenarios={
    new:['Pröva tillstånd för det nya systemet enligt artikel 143.2 CRR. Avgränsa det mot en ändring av ett redan godkänt system.','crr-143-2'],
    routine:['Jämför metod, processer, kontroller, insamling och IT-system med tillståndet. En uppdatering som redan följer av godkända rutiner kan falla utanför klassificeringen. Pröva ett faktiskt källbyte separat.','d529-s7 d529-s6'],
    old:['Kontrollera befintligt tillstånd och artikel 495 CRR innan du använder kriterierna för äldre aktiemodeller.','crr-495']
  };
  function quantitative(form){
    const val=k=>form.elements.namedItem(k).value;
    const mode=val('effect');
    const result={major:false,minor:false,missing:[],grounds:[],lines:[],ids:[],html:''};
    const {grounds,missing,lines,ids}=result;
    $('#rf-values',form).hidden=mode!=='calc';
    const group=val('level')==='group'&&!form.elements.namedItem('same').checked;
    $('#rf-separate',form).hidden=!group;
    $('#rf-shared',form).hidden=val('level')!=='group';
    if(mode==='none'){
      lines.push('Ingen direkt kvantitativ effekt enligt ditt svar. Dokumentera varför effekten är noll och kontrollera även 5 %-testet.');
      ids.push('d529-3-2');
    }else if(mode!=='calc')missing.push('Fastställ om det finns en direkt kvantitativ effekt.');
    else{
      const before=amount(val('before')),after=amount(val('after')),total=amount(val('total'));
      const prev=group?amount(val('prev')):before,next=group?amount(val('next')):after;
      const level=levels[val('level')];
      const verified=form.elements.namedItem('verified').checked;
      if(!level)missing.push('Ange nivån för de samlade beloppen.');
      if(!verified)missing.push('Bekräfta jämförbarhet, mättidpunkt och oförändrade exponeringar.');
      const systemOK=before>0n&&after!==null;
      const totalOK=total>0n&&prev!==null&&next!==null&&prev<=total;
      if(!systemOK)missing.push('Ange båda systembeloppen. Förebeloppet ska vara positivt.');
      if(!totalOK)missing.push('Kontrollera totalbelopp och delbelopp på rätt nivå. Nämnaren ska vara positiv och minst lika stor som delbeloppet före ändringen.');
      lines.push('Beräkning i miljoner kronor för kredit- och utspädningsrisk. '+(level||'Nivå saknas')+'. '+(verified?'Samma tidpunkt och oförändrade exponeringar enligt ditt svar.':'Jämförelsen är inte bekräftad.'));
      const bars=[];
      function measure(label,a,b,base,totalTest){
        const delta=a-b;
        const major=totalTest?delta*200n>=base*3n:delta*100n>=base*15n;
        const minor=!totalTest&&delta*100n>=base*5n;
        const passed=major||minor;
        const scale=totalTest?1.5:15;
        const caption=totalTest?'1,5 % totalt':major?'15 % i systemet':'5 % i systemet';
        const explanation=passed?'Når gränsen för '+caption:'Under tröskeln'+(delta<0n?' · ökning':'');
        const text=`${label} · (${millions(a)} − ${millions(b)}) / ${millions(base)} ≈ ${pct(delta,base)}. ${explanation}.`;
        lines.push(text);
        const width=Math.max(0,Math.min(100,Number(delta)/Number(base)*10000/scale));
        bars.push(`<div class="rf-meter"><b>${label}</b> · ${pct(delta,base)}
          <div aria-hidden="true"><i style="width:${width}%"></i>${totalTest?'':'<em></em>'}</div>
          <small>(${millions(a)} − ${millions(b)}) / ${millions(base)} · ${explanation}</small></div>`);
        if(verified&&level&&passed){
          grounds.push(explanation+'.');
          result.major||=major;result.minor||=minor;
        }
      }
      if(totalOK&&level)measure('Samlat',prev,next,total,true);
      if(systemOK)measure('Inom systemet',before,after,before,false);
      result.html=bars.join('');
      ids.push('d529-4-1-c-i','d529-4-1-c-ii','d529-5-1-a-iii');
    }
    $('#rf-bars',form).innerHTML=result.html;
    return result;
  }
  function assessChange(form){
    const input=name=>form.elements.namedItem(name);
    const val=name=>input(name).value;
    const chosen=name=>input(name).selectedOptions[0]?.textContent.replace(/^\d+( [a-z])? · /,'');
    const scope=val('scope'),system=['system','both'].includes(scope),extend=['extend','both'].includes(scope);
    const applicable=system||extend||scope==='reduce';
    const missing=[],grounds=[],lines=[],ids=[];
    let major=false,minor=false,status='pending';
    $('#rf-assess',form).hidden=!applicable;
    $('#rf-scope-test',form).hidden=!extend;
    $('#rf-change-test',form).hidden=!system;
    $('#rf-shrink',form).hidden=scope!=='reduce';
    if(!scope||scope==='?')missing.push('Jämför det senaste tillståndet med den planerade åtgärden.');
    else lines.push('Avgränsning · '+chosen('scope'));
    if(scenarios[scope]){
      status=scope;
      grounds.push(scenarios[scope][0]);ids.push(...words(scenarios[scope][1]));
    }
    function qualitative(name,required,label){
      const choice=val(name),target=$('[data-selected="'+name+'"]',form);
      target.innerHTML='';
      if(!required)return;
      if(!choice||choice==='?'){
        if(name==='notify'&&minor){lines.push('Ingen ytterligare grund för förhandsanmälan har bekräftats.');return}
        missing.push('Pröva '+label+'.');
        return;
      }
      lines.push(label+' · '+chosen(name));
      if(choice==='none')return;
      const note=api.nameAnnex(choice);
      const li=$(`.tm-criteria a[data-annex="${choice}"]`)?.closest('li');
      target.innerHTML=(li?`<p>${api.esc($('p',li).textContent)}</p>`:'')+annex(choice);
      ids.push(api.annexTargets.get(choice));
      if(name==='notify')minor=true;else major=true;
      grounds.push(`${note} · ${chosen(name)}.`);
    }
    if(applicable){
      qualitative('extension',extend,'del I avsnitt 1 om utvidgningen');
      qualitative('material',system,'del II avsnitt 1 om systemet');
      if(scope==='reduce'||(extend&&val('extension')==='none')){
        const k=scope==='reduce'?'I-2-1':'I-2-3';
        minor=true;ids.push(api.annexTargets.get(k));
        grounds.push(api.nameAnnex(k)+(scope==='reduce'?' · minskat tillämpningsområde.':' · visat att utvidgningen faller utanför punkt 1 i avsnitt 1.'));
      }
      const q=quantitative(form);
      major||=q.major;minor||=q.minor;
      grounds.push(...q.grounds);lines.push(...q.lines);ids.push(...q.ids);
      missing.push(...q.missing);
      $('#rf-notify',form).hidden=!system||major;
      qualitative('notify',system&&!major,'del II avsnitt 2 om förhandsanmälan');
      if(!input('whole').checked)missing.push('Kontrollera om åtgärden har delats upp eller kvittats mot oberoende ändringar.');
      else lines.push('Ändringens avgränsning är kontrollerad enligt ditt svar.');
      if(major){
        status='permit';ids.unshift('crr-143-3','d529-4-1');
        grounds.unshift('Minst ett väsentlighetskriterium är uppfyllt enligt dina svar. Invänta tillstånd. Redovisa också övriga effekter.');
      }else if(!missing.length){
        status=minor?'pre':'post';
        ids.unshift(minor?'d529-5-1-a':'d529-5-1-b','crr-143-4');
        grounds.unshift(minor?'Anmäl minst två månader före genomförandet.':'Inget kriterium för tillstånd eller förhandsanmälan har identifierats. Anmäl efter genomförandet, minst en gång om året.');
      }else if(minor)grounds.unshift('Det finns en grund för förhandsanmälan. En högre kategori måste fortfarande uteslutas.');
    }
    if(!ids.length)ids.push('crr-143-2','d529-3-4');
    const findings=lines.filter(x=>x.startsWith('Samlat')||x.startsWith('Inom systemet')||x.startsWith('Ingen direkt'));
    const note=applicable?'Vid tvekan ska institutet välja den kategori som har högst potentiell väsentlighetsgrad enligt artikel 3.4 i 529/2014.':'';
    const list=arr=>arr.map(t=>`<li>${api.esc(t)}</li>`).join('');
    const next=status==='old'?further('vasentlighet','Se äldre regler om interna aktiemodeller'):status==='pre'?guideLink('anmalan','Kontrollera anmälan och handlingarna'):status==='permit'?further('fordjupning','Kontrollera ansökningsunderlaget'):'';
    const links=[...new Set(applicable?[...ids,'d529-3-4']:ids)];
    return {html:`<h2>${resultLabels[status]}</h2>${findings.length?'<div class="rf-math">'+findings.map(t=>'<p>'+api.esc(t)+'</p>').join('')+'</div>':''}${grounds.length?`<ul>${list(grounds)}</ul>`:''}
      ${missing.length?`<b>Kvar att utreda</b><ul>${list(missing)}</ul>`:''}
      ${note?'<p>'+note+'</p>':''}<p class="tmLinks">${links.map(api.tmLink).join(' · ')}</p><div class="rf-jump"><a href="#rf-fragor">Granska eller ändra svaren ↑</a>${next}</div>`,
      ids:links,lines:['Preliminärt utfall · '+resultLabels[status],...grounds,...lines,...missing.map(t=>'Utred vidare · '+t),note]};
  }


  function mountMain(){
    const page=$('#tema-klassificering');
    const material=Object.fromEntries(all('.tm-group:not(.tm-legacy) .tm-criteria li',page).map(li=>[
      all('a[data-annex]',li).at(-1).dataset.annex,$('h4',li).textContent
    ]));
    const select=(name,label,opts)=>`<label class="rf-select">${label}<select name="${name}">${unknown}${options(opts)}</select></label>`;
    const criteria=(name,label,part)=>select(name,label,Object.fromEntries(Object.entries(material).filter(([k])=>k.startsWith(part+'-')).concat([['none','Inget kriterium är uppfyllt']])) )+`<div data-selected="${name}"></div>`;
    const field=(name,label)=>`<label>${label}<input type="text" inputmode="decimal" name="${name}"></label>`;
    page.insertAdjacentHTML('afterbegin',header(main)+`
      <nav class="rf-jump">${further('snabb','Kort svar')} ${further('vasentlighet','Kriterier')} ${further('rea','Beräkning')} ${further('gransfall','Gränsfall')} ${further('softlaw','Källor')}</nav>
      <p class="rf-lead">En enda grund för väsentlighet räcker. Pröva vad banken ändrar och hur stora effekterna blir. Gå sedan vidare till anmälningsreglerna om åtgärden inte är väsentlig.</p>
      <form data-guide="${main}" autocomplete="off">
        <div class="rf-presets"><b>Prova ett fiktivt fall</b>
          <div class="rf-actions">${Object.entries(presets).map(([k,[label]])=>`<button type="button" data-preset="${k}">${label}</button>`).join('')}</div>
          <small>Exemplen ersätter valen nedan. De avser en isolerad ändring i ett fristående institut.</small>
        </div>
        <ol class="rf-list" id="rf-fragor" tabindex="-1"><li>
        <fieldset><legend><span>1</span>Vad omfattar åtgärden?</legend>
        ${select('scope','Jämför med det senaste tillståndet',scopeOptions)}
        <p class="tmLinks">${cite('crr-143-2 crr-143-3 d529-s6 d529-s7')}</p></fieldset>
        </li></ol>
        <ol class="rf-list" id="rf-assess" start="2" hidden>
        <li><fieldset><legend><span>2</span>Finns en kvalitativ grund för väsentlighet?</legend>
          <p>Kontrollera hela kriteriet med eventuella undantag i bilaga I till 529/2014. Ange en grund som är uppfylld. Öppna ${further('vasentlighet','genomgången av kriterierna')} om du är osäker.</p>
          <div id="rf-scope-test">${criteria('extension','Del I, avsnitt 1 · tillämpningsområdet','I')}
          <p>Om det är visat att punkt 1 inte träffar utvidgningen, pröva ${annex('I-2-3')}. Kontrollera också ${guideLink('omfattning','reglerna om införande och återgång')}.</p></div>
          <div id="rf-shrink">Kontrollera ${annex('I-2-1')} och ${guideLink('omfattning','om banken samtidigt lämnar IRK')}.</div>
          <div id="rf-change-test">${criteria('material','Del II, avsnitt 1 · själva systemet','II')}
             <p>${annex('II-1')} · ${guideLink('fallissemang','Ny datakälla eller ändrad definition?')}</p></div>
          <label class="rf-check"><input type="checkbox" name="whole">Jag har kontrollerat att prövningen avser rätt helhet och att oberoende ändringar bedöms var för sig.</label>
          <p class="tmLinks">${cite('d529-3-3 d529-3-4 d529-4-1')} · ${further('andringspaket','Flera ändringar')}</p>
        </fieldset></li>
        <li><fieldset><legend><span>3</span>Hur påverkas riskvägda exponeringsbelopp (REA)?</legend>
          ${select('effect','Kredit- och utspädningsrisk',{calc:'Beräkna effekten',none:'Ingen direkt kvantitativ effekt'})}
          <div id="rf-values" hidden>
            ${select('level','Nivå för 1,5 %-testet',levels)}
            <p>Ange miljoner kronor med högst nio heltalssiffror och sex decimaler. Använd senast tillgängliga uppgifter. Jämför samma exponeringar vid samma tidpunkt med och utan åtgärden.</p>
            <div class="rf-fields">${field('before','Systemet före')}${field('after','Systemet efter')}${field('total','Samlat före')}</div>
            <div id="rf-shared"><label class="rf-check"><input type="checkbox" name="same">Systembeloppen ovan gäller även på konsoliderad nivå.</label></div>
            <div id="rf-separate" class="rf-fields">${field('prev','Berört område före, konsoliderat')}${field('next','Berört område efter, konsoliderat')}</div>
            <label class="rf-check"><input type="checkbox" name="verified">Jämförelsen isolerar åtgärden vid samma tidpunkt med oförändrade exponeringar.</label>
            <div id="rf-bars"></div>
            <small>Minskningen mäts mot 1,5 % samlat och mot 5 % respektive 15 % i systemet. Negativa tal betyder ökning. Visade tal kan vara avrundade. Beräkningen använder hela kronor.</small>
          </div>
          <p class="rf-info">Guiden tolkar 1,5 % som en nedre gräns. Läs ${further('rea','om ordalydelsen och de två nämnarna')}. Artikel 3.2 c avser beräkningen enligt artikel 4.1 c när direkt kvantitativ effekt saknas. Bedöm alltid de kvalitativa kriterierna.</p>
          <p class="tmLinks">${cite('d529-3-2 d529-4-1-c d529-4-2 d529-4-3 d529-5-2')}</p>
        </fieldset></li>
        <li id="rf-notify"><fieldset><legend><span>4</span>Finns ett krav på förhandsanmälan?</legend>
          <p>Kontrollera alla led i ${annex('II-2')}. En minskning med minst 5 % i systemet räcker också, förutsatt att ingen grund för tillstånd finns.</p>
          ${select('notify','Del II, avsnitt 2 · välj ett uppfyllt kriterium',Object.fromEntries([...minor.map(([k,label])=>['II-2-'+k,k.replace('-',' ')+' · '+label]),['none','Inget kriterium är uppfyllt']]))}
          <div data-selected="notify"></div>
          <p class="tmLinks">${cite('d529-5-1-a d529-5-1-b crr-143-4')}</p>
        </fieldset></li></ol>
        <div id="rf-utfall" tabindex="-1">${actions()}</div>
      </form><h2 class="rf-more">Fördjupning och gränsfall</h2>`);
    page.insertAdjacentHTML('beforeend',footer(main));
    const form=$('form',page);
    wire(form,()=>assessChange(form));
    for(const btn of all('[data-preset]',form))btn.onclick=()=>{
      const [,scope,material,notify,effect,after]=presets[btn.dataset.preset];
      form.reset();
      for(const [name,value] of Object.entries({scope,material,notify,effect,after:after||'',before:'100',total:'2000',level:'solo'}))form.elements.namedItem(name).value=value;
      form.elements.namedItem('verified').checked=form.elements.namedItem('whole').checked=true;
      form.dispatchEvent(new Event('input'));
      api.jump('rf-utfall');
    };
  }
  function show(el){
    const page=el.closest('.rf-guide')||overview;
    for(const item of host.children)item.hidden=item!==page;
    host.setAttribute('aria-labelledby',page===overview?'rf-index-title':page.id+'-title');
    active='#'+el.id;
    if(el.matches('.rf-list li[id]'))$('.rf-reason',el).open=true;
    if(el===page||el.hasAttribute('tabindex'))el.focus({preventScroll:true});
  }
  function mount(context){
    api=context;host=document.getElementById('doc-tema');overview=$('#rattsfragor');
    renderIndex();
    mountMain();
    api.maps.forEach(mountTopic);
    for(const page of host.children)$('h1',page).id=page===overview?'rf-index-title':page.id+'-title';
    host.addEventListener('click',e=>{
      const a=e.target.closest('a[href^="#"]:not(.tm-ref)');
      if(a&&location.hash===a.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
        e.preventDefault();api.jump(a.hash.slice(1));
      }
    });
  }
  function related(id,key){
    const links=[];
    // Samma urval fungerar från en viss bestämmelse och från dess överordnade artikel.
    for(const section of window.irkBook.sections()){
      if(section.ids.some(t=>t===id||api.artOf(t)===key))links.push([section.route,'Läroboken · '+section.label]);
    }
    const match=all('#tema-klassificering .tm-ref').find(a=>a.hash==='#'+id||api.artOf(a.hash.slice(1))===key);
    if(match)links.unshift([route(main),'Prövningsguide · '+titleOf(main)]);
    return links;
  }
  window.irkGuides={mount,show,related,fromBook,current:()=>({hash:active,link:document.activeElement})};

})();
