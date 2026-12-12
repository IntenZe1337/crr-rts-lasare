(function(){
  'use strict';
  // Alla tal i övningarna är konstruerade. Inga uppgifter från läsaren läses eller sparas.
  const defaults={debt:6,late:1,more:0,ead:1000000,recovery:60};
  const s={...defaults,purpose:0,borrower:0,year:0,stage:0,weight:0,validation:0,answers:{}};
  const grades=[0,20,30,40,55,70,85];
  const events=[2,5,10,20,40,80,160]; // Antal per 1 000, före komplettering.
  const fmt=n=>n.toLocaleString('sv-SE',{maximumFractionDigits:3});
  const pct=n=>fmt(n)+' %';
  const kr=n=>fmt(n)+' kr';
  const score=()=>10+5*s.debt+10*s.late;
  const grade=()=>grades.filter(g=>g<=score()).length-1;
  function sample(g){
    const mean=events[g],d=Math.max(1,Math.floor(mean/4));
    return [-1,0,2,-2,1].map(offset=>mean+offset*d+s.more*d);
  }
  const pd=(g=grade())=>sample(g).reduce((sum,n)=>sum+n,0)/50;
  const loss=()=>Number((s.ead*(100-s.recovery)*pd()/10000).toFixed(2));
  const title='Så fungerar en kreditriskmodell';
  const intro=t=>`<p class="ib-lead">${t}</p>`;
  const note=t=>`<div class="ib-note">${t}</div>`;
  const more=(label,t)=>`<details><summary>${label}</summary>${t}</details>`;
  const goto=(key,t)=>`<button class="ib-text" data-ib-to="larobok-irk-1-${key}">${t}</button>`;
  function choices(root,key,labels,update){
    const box=root.querySelector(`[data-set="${key}"]`);
    const sync=()=>[...box.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s[key])));
    box.innerHTML=labels.map((t,i)=>`<button data-choice="${i}">${t}</button>`).join('');
    box.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      s[key]=Number(b.dataset.choice);
      sync();update();
    };
    sync();update();
  }
  function range(key,label,min,max,step){
    return `<label class="ib-control"><span>${label}</span><output id="ib-${key}-out" for="ib-${key}"></output>
      <input id="ib-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${s[key]}"></label>`;
  }
  function bind(root,key,format,update){
    const input=root.querySelector('#ib-'+key),out=root.querySelector('#ib-'+key+'-out');
    function sync(){
      const text=format(s[key]);
      input.value=s[key];input.setAttribute('aria-valuetext',text);out.value=text;
    }
    input.oninput=()=>{s[key]=Number(input.value);sync();update()};
    sync();return sync;
  }
  function quiz(root,id,question,options,right,after){
    const node=root.querySelector('#ib-'+id);
    node.innerHTML=`<fieldset><legend>${question}</legend><div class="ib-options">${options.map(([t],i)=>`<button data-pick="${i}">${t}</button>`).join('')}</div>
      <div class="ib-feedback" role="status"></div></fieldset>`;
    function explain(){
      const n=s.answers[id],correct=n===right;
      node.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
      node.querySelector('.ib-feedback').innerHTML=n===undefined?'':`<strong>${correct?'Rätt.':'Pröva igen.'}</strong> ${options[n][1]}`;
    }
    node.onclick=e=>{
      const b=e.target.closest('[data-pick]');
      if(!b)return;
      s.answers[id]=Number(b.dataset.pick);
      explain();after?.();
    };
    explain();
  }


  function purpose(root){
    root.innerHTML=intro('Ekens snickeri vill låna en miljon kronor till en ny maskin. Banken kan förlora pengar om snickeriet inte betalar tillbaka. Det är bankens <strong>kreditrisk</strong>. Hur kan banken bedöma risken innan den lånar ut pengarna?')+
      `<p>En <strong>intern kreditriskmodell</strong> är en uppsättning data och beräkningsregler som banken använder för att göra en egen uppskattning av kreditrisken. Här utgår banken från hur det har gått för företag med liknande skulder och betalningsvanor.</p>
      <section class="ib-scene ib-use">
        <div class="ib-kicker">Ekens snickeri · fiktivt exempel</div>
        <div class="ib-route">
          <div><small>Banken ser</small><b>Skulder och betalningar</b></div>
          <div><small>Modellen uppskattar</small><b>2 % risk för fallissemang inom ett år</b></div>
          <div><small>Banken avgör</small><b>Hur ska vi använda uppgiften?</b></div>
        </div>
        <p>Fallissemang kan till exempel inträffa när banken bedömer att företaget sannolikt inte kommer att betala hela skulden utan att banken tar säkerheter i anspråk.</p>
        <div class="ib-segments" data-set="purpose" role="group" aria-label="Välj vilken fråga banken ska bedöma"></div>
        <div id="ib-use-case" aria-live="polite"></div>
      </section>
      <h3>Vad har det här med IRK att göra?</h3>
      <p>Banker måste ha kapital som kan bära oväntade förluster. Ett lån med högre risk kan därför öka bankens kapitalkrav mer än ett lika stort lån med lägre risk. Hur tungt lånet räknas i beräkningen anges med en procentsats som kallas <strong>riskvikt</strong>.</p>
      <p>Med <strong>schablonmetoden</strong> utgår banken från förutbestämda riskvikter för olika kategorier av lån. Med <strong>internmetoden (IRK)</strong>, som bygger på intern riskklassificering, får bankens egna riskskattningar påverka beräkningen enligt reglerna i EU:s tillsynsförordning (CRR). Det kräver tillstånd från tillsynsmyndigheten.</p>`+
      note('<b>Modellen och metoden har olika uppgifter.</b> Modellen uppskattar risken. Metoden styr hur risken räknas in i kapitalkravet. En bank kan använda sin modell för att bedöma en låneansökan och samtidigt använda schablonmetoden för kapitalberäkningen.')+
      `<div id="ib-permission"></div>`+
      more('Vad menas med att banken behöver kapital?',`<p>Anta att en bank har tillgångar värda 100 miljoner kronor och skulder på 92 miljoner. Skillnaden, 8 miljoner, är bankens eget kapital. Om en ny kreditförlust på 1 miljon minskar tillgångarnas värde och allt annat är lika återstår 7 miljoner i eget kapital. Skulderna är fortfarande 92 miljoner.</p>
        <p>Det egna kapitalet har alltså tagit förlusten. Banken behöver inte lägga motsvarande kontanter i ett separat fack för varje lån. I kapitalreglerna används begreppet <strong>kapitalbas</strong>. Vilka kapitalinstrument och avdrag som räknas med bestäms av särskilda regler.</p>`)+
      more('Vad kan en modell uppskatta utöver risken för fallissemang?',`<p>En annan modell kan uppskatta hur stor del av lånet banken förlorar om låntagaren fallerar. För en kredit som ännu inte är helt utnyttjad kan banken också behöva bedöma hur mycket kunden hinner låna innan dess. Vilka egna skattningar banken får använda beror bland annat på exponeringstyp och tillstånd.</p>`);
    const explanations=[
      ['Ska banken bevilja lånet?', 'Snickeriet har ett nytt kundavtal. Räcker intäkterna till ränta och amortering även om kunden betalar sent? Kreditprövaren väger in modellens resultat tillsammans med bland annat företagets kassaflöde. Siffran 2 % avgör inte beslutet.'],
      ['Vad händer om många kunder får problem samtidigt?', 'Banken ser att flera snickerier är beroende av samma byggbolag. Om byggbolaget slutar betala kan många lån försämras samtidigt. Banken kan behöva begränsa sin samlade utlåning eller följa kunderna tätare.'],
      ['Hur påverkar lånet bankens kapitalkrav?', 'En riskvikt anger hur tungt lånet räknas vid kapitalberäkningen. Med internmetoden (IRK) kan skattningen 2 % ingå i en föreskriven formel för riskvikten. Med schablonmetoden bestäms riskvikten för ett vanligt företagslån i stället utifrån regelverkets kategorier och i förekommande fall en extern kreditvärdering.']
    ];
    choices(root,'purpose',['Kreditbeslut','Riskhantering','Kapitalkrav'],()=>{
      const [heading,body]=explanations[s.purpose];
      root.querySelector('#ib-use-case').innerHTML=`<h3>${heading}</h3><p>${body}</p>`;
    });
    quiz(root,'permission','Banken använder en egen modell när den beviljar lån. Kan du då dra slutsatsen att banken använder IRK?',[
      ['Ja, modellen är ju intern','Även en bank som använder schablonmetoden kan ha egna modeller i kreditprövningen.'],
      ['Nej, jag behöver veta mer','Kontrollera vilken metod banken använder för att beräkna riskvägda exponeringsbelopp och vilka exponeringar ett eventuellt IRK-tillstånd omfattar.']
    ],1);
  }

  // Förberäknade riskvikter enligt artikel 153.1 iii vid LGD 40 % och M 2,5.
  // Referensberäkningen i tests/larobok.py prövar alla tre värden med normalfördelningen.
  const comparison=[
    {pd:0.5,rw:0.618770989974327},
    {pd:2,rw:1.0209264778511118},
    {pd:8,rw:1.5782635629442325}
  ];
  function methods(root){
    root.innerHTML=intro('Två företag kan få samma riskvikt med schablonmetoden trots att det ena har betydligt större betalningsproblem. Med IRK kan banken fånga den skillnaden även i kapitalberäkningen.')+
      `<p>En <strong>riskvikt</strong> anger hur tungt lånet räknas i kapitalberäkningen. Multiplicera lånets värde med riskvikten så får du det <strong>riskvägda exponeringsbeloppet</strong>. En riskvikt på 100 % innebär att hela lånebeloppet räknas med.</p>
      <section class="ib-scene ib-methods">
        <div class="ib-kicker">Industriföretag · lån på 1 miljon kr</div>
        <h3>Vad händer om låntagarens risk ändras?</h3>
        <p>Välj en sannolikhet för fallissemang inom ett år (<b>PD</b>). Staplarna visar riskvikterna. Vi multiplicerar det riskvägda beloppet med 8 % för att visa lånets bidrag till minimikravet på kapital.</p>
        <div class="ib-segments" data-set="borrower" role="group" aria-label="Skattad sannolikhet för fallissemang inom ett år"></div>
        <div id="ib-weights" aria-live="polite"></div>
        <small>Beloppen är avrundade. Vi visar ett lån före kapitalgolv, buffertar och ytterligare kapitalkrav. Se förutsättningarna nedan.</small>
      </section>
      <p class="ib-nudge">Pröva först 0,5 % och sedan 8 %. Vilken stapel ändras? En riskvikt över 100 % betyder att lånet väger tyngre än sitt nominella belopp i beräkningen. Riskvikten är ingen sannolikhet.</p>
      <div class="ib-method-copy">
        <section><h3>Schablonmetoden</h3><p>Här saknar företaget en extern kreditvärdering. Enligt artikel 122.2 i CRR får lånet då riskvikten 100 %. Bankens ändrade PD-skattning påverkar inte den vikten. Andra typer av lån kan ha andra schablonvikter.</p></section>
        <section><h3>Internmetoden</h3><p>Banken skattar PD. Den sätter sedan in värdet i formeln i artikel 153 i CRR tillsammans med andra uppgifter om lånet. Formeln bestämmer riskvikten. Banken kan alltså inte välja vikten själv.</p></section>
      </div>
      <h3>Varför skulle banken vilja byta metod?</h3>
      <p><strong>Mer träffsäker riskstyrning.</strong> Banken kan skilja mellan låntagare som får samma schablonvikt. Den kan använda samma riskbedömningar när den beviljar krediter, följer upp utlåningen och fördelar kapital mellan verksamheter.</p>
      <p><strong>Kapitalet kan räcka längre.</strong> Om banken har många lån med låg risk kan det riskvägda beloppet bli lägre med IRK. Med samma kapital kan banken då få större utrymme för annan utlåning, om övriga krav tillåter det. För en mer riskfylld portfölj kan effekten bli den motsatta.</p>
      <p><strong>Det kostar att använda IRK.</strong> Banken behöver tillräckligt med tillförlitliga data, dokumenterade metoder, oberoende kontroll och löpande validering. För en bank med få lån eller kort historik kan schablonmetoden vara mer ändamålsenlig.</p>`+
      note('<b>Får banken välja det lägsta beloppet för varje lån?</b> Nej. Tillståndet och reglerna för vilka exponeringar som ska omfattas styr metodvalet. Jämförelsen visar två alternativa beräkningar för att förklara skillnaden.')+
      more('Hur hänger riskvikten ihop med kapitalkravet?',`<p>Vi använder minimikravet på en total kapitalrelation på 8 % i artikel 92.1 c i CRR. Relationen är bankens kapitalbas dividerad med dess totala riskvägda exponeringsbelopp. I schablonexemplet bidrar lånet med 1 000 000 kr till detta belopp. Åtta procent av det är 80 000 kr.</p>
        <p>Det är ett sätt att illustrera lånets bidrag till minimikravet. Bankens samlade kapitalkrav beror även på andra risker och krav. Förväntad förlust är en annan beräkning, som du får pröva i avsnittet om förlust i kronor.</p>`)+
      more('Vilka antaganden ligger bakom siffrorna?',`<p>För att isolera effekten av PD använder vi här ett annat företag än snickeriet. Företaget är ett icke-finansiellt industriföretag i en koncern med en årsomsättning över 50 miljoner euro. Vi antar att företaget inte är ett litet eller medelstort företag och att lånet är en vanlig företagsexponering utan extern kreditvärdering. Företaget har inte fallerat.</p>
        <p>Lånet är prioriterat, det vill säga det är inte efterställt andra vanliga fordringar. Det saknar kreditriskskydd. Exponeringsvärdet är 1 miljon kronor i båda fallen. Här använder banken grundläggande IRK. Det innebär i vårt exempel att den själv skattar PD men använder regelverkets förlustandel vid fallissemang på 40 % och löptiden 2,5 år. Bara PD varierar. Riskvikterna har beräknats med formeln i artikel 153.1 iii i CRR. Alla belopp räknas fram innan riskvikten avrundas för visning.</p>`)+
      more('Kan kapitalgolvet begränsa effekten?',`<p>Ja. Golvet för riskvägda tillgångar jämför beräkningar för det totala riskvägda exponeringsbeloppet på den nivå där golvet gäller. Det sätter ingen lägsta riskvikt för vart och ett av lånen.</p>
        <p>Anta att det sammanlagda beloppet utan golv är 50 miljoner kr och att det särskilda schablonunderlaget för golvet är 100 miljoner kr. Med övergångsfaktorn 55 % för 2026 blir golvet 55 miljoner kr. I detta enkla exempel används då 55 miljoner kr. Ytterligare sänkningar av beloppet utan golv får ingen effekt så länge golvet styr och schablonunderlaget är oförändrat.</p>
        <p>Exemplet använder artikel 92.3 första stycket och artikel 465.1 b i CRR utan andra undantag eller övergångsjusteringar. Den ordinarie faktorn är 72,5 %.</p>`)+
      `<p class="ib-nudge">Nu återvänder vi till Ekens snickeri. Hur kommer banken egentligen fram till en PD på 2 %?</p>`;
    choices(root,'borrower',comparison.map(x=>'PD '+pct(x.pd)),()=>{
      const {rw}=comparison[s.borrower], amount=1000000, rate=0.08;
      const row=(label,weight)=>`<div class="ib-weight">
        <div class="ib-between"><b>${label}</b><strong>${pct(Number((weight*100).toFixed(1)))}</strong></div>
        <div class="ib-track"><i style="width:${100*weight/1.6}%"></i></div>
        <div class="ib-between"><span>Riskvägt belopp <b>${kr(Math.round(amount*weight))}</b></span>
        <span>8 % av beloppet <b>${kr(Math.round(amount*weight*rate))}</b></span></div></div>`;
      root.querySelector('#ib-weights').innerHTML=row('Schablonmetoden',1)+row('Internmetoden (IRK)',rw)+
        `<p><b>Med IRK blir bidraget till minimikravet ${kr(Math.round(amount*rate*Math.abs(1-rw)))} ${rw<1?'lägre':'högre'}.</b> ${rw<1?'Den lägre risken får genomslag i IRK-beräkningen.':'Schablonvikten är oförändrad även när risken ökar.'}</p>`;
    });
  }

  function overview(root){
    root.innerHTML=intro('Nu ska vi bygga den del av bankens modell som uppskattar sannolikheten för fallissemang inom ett år. Först behöver vi förstå vad en sådan sannolikhet säger om ett enskilt företag.')+
      `<div class="ib-scene ib-opening">
        <div><div class="ib-kicker">Utgångsläge · fiktivt lån på 1 miljon kr</div>
          <h3>Ekens snickeri</h3>
          <p>Hur stor är risken att snickeriet fallerar inom ett år? Banken har räknat fram en sannolikhet för företag med liknande risk.</p>
          <div class="ib-big">2 % <small>PD</small></div>
          <p><strong>PD</strong> står för <i lang="en">probability of default</i>, sannolikheten för fallissemang. I en grupp med 100 sådana företag väntar vi oss i genomsnitt två fallissemang på ett år.</p>
        </div>
        <div class="ib-portfolio">
          <div id="ib-companies"></div>
          <strong id="ib-year-result" aria-live="polite"></strong>
          <div class="ib-segments" data-set="year" role="group" aria-label="Visa olika tänkbara årsutfall"></div>
        </div>
      </div>
      <p class="ib-nudge">Pröva ett annat år. Företagen har samma beräknade risk vid årets början. Utfallet kan ändå variera.</p>`+
      note('<b>Kan banken veta vilka två som fallerar?</b> Nej. PD är en sannolikhet. För att bedöma om 2 % är rimligt behöver banken följa många företag över tid.')+
      `<section class="ib-machine"><h3>Följ uppgifterna genom modellen</h3>
        <p>Välj ett led för att se hur banken får fram värdet. Här visas dina aktuella inställningar för snickeriet.</p>
        <div class="ib-flow" data-set="stage" role="group" aria-label="Steg i PD-modellen"></div>
        <div id="ib-inside" aria-live="polite"></div></section>`+
      more('När räknas ett företag som fallerat?',`<p>Förenklat inträffar fallissemang om banken bedömer att företaget sannolikt inte kommer att betala hela sin skuld utan att banken till exempel realiserar säkerheter, eller om en väsentlig kreditförpliktelse är mer än 90 dagar försenad. En enstaka kort försening räcker inte i sig. Se artikel 178 i tillsynsförordningen (CRR).</p>`)+
      more('Var passar modellen in i IRK?',`<p>IRK står för intern riskklassificering. I internmetoden använder banken riskparametrar vid beräkningen av riskvägda exponeringsbelopp. I den här modulen bygger vi en enkel PD-modell för vanliga företagsexponeringar.</p>
        <p>Poängformeln är bara en del. PD-modellen omfattar även data och metoder för att skilja risker åt och sätta en nivå på dem. Bankens <strong>riskklassificeringssystem</strong> omfattar dessutom processer, it-system, kontroller och människors bedömningar.</p>`);
    const stages=[
      ['Rådata',s.debt+' mnkr','Bankens källsystem',`Banken hämtar skulder på ${s.debt} ${s.debt===1?"miljon":"miljoner"} kronor och ett resultat på 2 miljoner kronor ur bokslutet. I betalningsregistret finns ${s.late===1?'en kort försening':s.late+' korta förseningar'}. Banken kopplar ihop uppgifterna med företagets identitet och kontrollerar att de var kända på bedömningsdagen.`,'data'],
      ['Riskfaktor',fmt(s.debt/2)+' ×','En beräknad uppgift',`Banken dividerar skulderna med resultatet. ${s.debt} / 2 = ${fmt(s.debt/2)}. Kvoten gör det lättare att jämföra företag av olika storlek. En riskfaktor är en uppgift som används för att skilja högre risk från lägre.`,'riskklass'],
      ['Poäng',score(),'Modellens vikter',`Grundpoängen är 10. Varje enhet i skuldkvoten och varje kort försening ger ytterligare 10 poäng. Summan blir 10 + ${fmt(s.debt/2)} × 10 + ${s.late} × 10 = ${score()}. Poängen är ett sätt att rangordna företag.`,'traning'],
      ['Riskklass',grade()+1,'En regel för indelning',`Banken slår upp ${score()} poäng i en tabell. Alla värden från ${grades[grade()]} till ${(grades[grade()+1]||101)-1} ger klass ${grade()+1}. De företagen får samma PD i exemplet.`,'riskklass'],
      ['PD',pct(pd()),'Klassens skattade sannolikhet',`I klass ${grade()+1} ser vi i genomsnitt ${fmt(pd()*10)} fallissemang per 1 000 företag och år. Banken tilldelar därför snickeriet PD ${pct(pd())} i vårt förenklade exempel. Förlusten i kronor beror dessutom på lånet och återvinningen.`,'kalibrering']
    ];
    choices(root,'stage',stages.map(([label,value])=>`<span>${label}</span><b>${value}</b>`),()=>{
      const [,,name,body,key]=stages[s.stage];
      root.querySelector('#ib-inside').innerHTML=`<strong>${name}</strong><p>${body}</p>${goto(key,'Öppna övningen →')}`;
    });
    choices(root,'year',['Exempelår','Lugnt år','Svårt år'],()=>{
      const count=[2,0,6][s.year];
      const marked=[23,75,8,56,61,92].slice(0,count);
      root.querySelector('#ib-companies').innerHTML=`<svg viewBox="0 0 240 200" role="img" aria-label="${count} av 100 företag i fallissemang. Övriga ${100-count} har inte fallerat.">
        ${Array.from({length:100},(_,i)=>`<g transform="translate(${i%10*24+3} ${Math.floor(i/10)*20+2})">
          ${marked.includes(i)?'<rect width="17" height="16" rx="3" fill="var(--ib-warm)"/><path d="m5 4 7 8m0-8-7 8" stroke="var(--bg)" stroke-width="2.2"/>':
            '<path fill="var(--ib-cool)" fill-rule="evenodd" d="M1 15V6L8 2v4l8-4v13H1ZM4 9v2h3V9Zm6 0v2h3V9Z"/>'}</g>`).join('')}</svg>`;
      root.querySelector('#ib-year-result').textContent=`${count} av 100 företag fallerade`;
    });
  }

  function data(root){
    root.innerHTML=intro('För att bygga modellen behöver banken exempel där den redan vet hur det gick. Varje rad i träningsmaterialet beskriver ett företag vid en bestämd tidpunkt och vad som hände under året därefter.')+
      `<div class="ib-scene">
        <div class="ib-timeline"><div><small>Före bedömningen</small><b>2023</b>Banken samlar uppgifter.</div>
          <div><small>Bedömningsdag</small><b>1 januari 2024</b>Banken låser uppgifterna.</div>
          <div><small>Följande tolv månader</small><b>2024</b>Banken följer utfallet.</div></div>
        <div class="ib-record">
          <div><small>Företag</small><strong>Verkstad A</strong></div><div><small>Skulder</small><strong>8 miljoner kr</strong></div>
          <div><small>Korta förseningar</small><strong>2</strong></div><div><small>Utfall under 2024</small><strong>1 · fallissemang</strong></div>
        </div>
        <div id="ib-leak"></div>
      </div>`+
      note('<strong>Så blir verkligheten data.</strong> Banken matchar företagets identitet i bokslut, betalningshistorik och fallissemangsregister. Utfallet kodas som 1 om företaget fallerar under året och 0 annars. För ett nytt företag är den sista kolumnen ännu tom.')+
      more('Vad händer om uppgifter saknas?',`<p>En tom cell för förseningar kan betyda att banken saknar uppgifter. Om banken ersätter den med noll kan företaget se säkrare ut än det är. Banken behöver kontrollera täckning, dubbletter och vilka företag som saknas i materialet.</p><p>Om verkstäder dominerar underlaget men banken börjar använda modellen för nya teknikföretag behöver banken pröva om sambanden håller även där. Det är en fråga om <strong>representativitet</strong>.</p>`);
    quiz(root,'leak','Vilken uppgift måste hållas utanför prognosen den 1 januari 2024?',[
      ['Skulder som banken kände till i december','Banken hade redan tillgång till skulduppgiften. Leta efter sådant banken fick veta senare.'],
      ['Ett betalningsstopp i maj 2024','Att använda framtida information som indata kallas dataläckage. Modellen kan se träffsäker ut i ett test men sakna uppgiften när den används.'],
      ['Två korta förseningar under 2023','Förseningarna var redan registrerade. De kan vara en varningssignal även om de inte var fallissemang.']
    ],1);
  }

  function train(root){
    root.innerHTML=intro('Att träna en modell är att använda historiska utfall för att hitta en regel som skiljer högre risk från lägre. Här får du själv välja hur tungt tidigare betalningsförseningar ska väga.')+
      `<div class="ib-scene">
        <div class="ib-kicker">Två par ur ett fiktivt träningsmaterial</div>
        <h3>Ger regeln högre poäng till företaget som senare fallerade?</h3>
        <p>Startvärdet i varje rad är 10 grundpoäng plus poängen för skuldsättningen. Lägg till ett antal poäng för varje kort försening under föregående år.</p>
        <div class="ib-segments" data-set="weight" role="group" aria-label="Poäng per försening"></div>
        <div id="ib-pairs"></div><div id="ib-fit" aria-live="polite"></div>
      </div>`+
      more('Vilken vikt använder vi för snickeriet?','<p>Med 10 poäng per försening blir ordningen rätt i båda paren. Det är den vikt vi använder för snickeriet. Två par räcker inte för att avgöra om regeln fungerar på nya företag.</p>')+
      more('Hur skattar banken vikterna i en statistisk modell?',`<p>En vanlig metod är <b>logistisk regression</b>. Banken väljer riskfaktorer, till exempel skuldsättning och förseningar. En algoritm prövar vikter så att de observerade kombinationerna av fallissemang och uteblivna fallissemang blir så sannolika som möjligt enligt modellen.</p>
        <p>Vikterna multipliceras med riskfaktorerna och summeras med en konstant till ett värde <i>z</i>. Funktionen <b>1 / (1 + e<sup>−z</sup>)</b> översätter värdet till ett tal mellan 0 och 1. Här är <i>e</i> en matematisk konstant, ungefär 2,718. Högre <i>z</i> ger högre skattad sannolikhet.</p>
        <p>I vår förenklade poängmodell använder vi i stället poäng för att bestämma riskklass. Vi bestämmer klassens PD separat. En statistisk koppling mellan förseningar och fallissemang bevisar inget orsakssamband.</p>`)+
      more('Varför sparar banken en del av materialet till senare?',`<p>En regel kan passa särdrag i träningsmaterialet så väl att den fungerar dåligt på andra företag. Det kallas överanpassning. Banken kan testa modellen på företag och tidsperioder som inte användes för att välja vikter.</p>`);
    choices(root,'weight',['0 poäng','10 poäng','20 poäng'],()=>{
      const w=s.weight*10;
      let hits=0;
      root.querySelector('#ib-pairs').innerHTML=[[[25,1],[30,0]],[[45,0],[30,1]]].map((pair,k)=>{
        const values=pair.map(([base,n])=>base+n*w),hit=values[0]>values[1];
        hits+=Number(hit);
        return `<div class="ib-pair"><b>Par ${k+1} · ${hit?'Rätt ordning':'Omvänd ordning'}</b>`+pair.map(([base,n],j)=>
          `<div class="ib-line"><span>${j?'Fallerade inte':'Fallerade'}</span><div class="ib-track"><i style="width:${values[j]/55*100}%;background:var(--ib-${j?'cool':'warm'})"></i></div><strong>${base} + ${n} × ${w} = ${values[j]}</strong></div>`
        ).join('')+'</div>';
      }).join('');
      root.querySelector('#ib-fit').innerHTML=`<b>${hits} av 2 par i rätt ordning.</b> `+[
        'Utan tillägg missar modellen varningssignalen i det första paret.',
        'Tillägget ändrar ordningen i det första paret och behåller den i det andra.',
        'Nu väger en enda försening så tungt att den vänder ordningen i det andra paret.'
      ][s.weight];
    });
  }

  function rank(root){
    root.innerHTML=intro('Banken har valt 10 poäng per kort försening. Dra i reglagen för Ekens snickeri och följ varje bidrag till riskpoängen. Högre poäng betyder högre risk i den här modellen.')+
      `<div class="ib-scene">
        <div class="ib-twin"><div>
          ${range('debt','Skulder, miljoner kr',1,12,1)}
          ${range('late','Korta förseningar senaste året',0,3,1)}
          <small>Vi håller företagets rörelseresultat före avskrivningar och nedskrivningar konstant vid 2 miljoner kr.</small>
        </div><div class="ib-calculation" id="ib-calc"></div></div>
        <div id="ib-grade"></div><div class="ib-between"><small>Lägre risk</small><small>Högre risk</small></div>
        <div id="ib-assigned" aria-live="polite"></div>
        <button class="ib-text" id="ib-restore">Återställ företagets uppgifter</button>
      </div>
      <p class="ib-nudge">Pröva med en försening. Öka skulderna från 5 till 6 miljoner och sedan till 7. När ändras riskklassen?</p>`+
      note('Två företag kan få olika poäng men samma PD. I den här modellen får alla företag i en viss <b>riskklass</b> samma skattade sannolikhet för fallissemang. I nästa steg ser du var procentsatsen kommer ifrån.')+
      more('Hur har vi byggt riskklasskalan?',`<p>Företagets skulder divideras med resultatet för att få ett mått på skuldsättning. Vi tilldelar 10 poäng per enhet i kvoten och 10 per kort försening. Vi börjar med 10 grundpoäng. De här talen är valda för övningen.</p>
        <p>Vi visar sju klasser för företag som inte har fallerat. Fallerade företag hör till en separat klass. Se artikel 170.1 b i CRR. I verkligheten behöver banken också hantera till exempel negativa resultat och dokumentera när en expert får frångå ett modellresultat.</p>`);
    const update=()=>{
      const g=grade();
      root.querySelector('#ib-calc').innerHTML=`<div>Grundpoäng <b>10</b></div>
        <div>Skuldsättning <b>${s.debt} / 2 × 10 = ${fmt(5*s.debt)}</b></div>
        <div>Förseningar <b>${s.late} × 10 = ${10*s.late}</b></div>
        <div>Riskpoäng <strong>${score()}</strong></div>`;
      root.querySelector('#ib-grade').innerHTML=grades.map((v,k)=>`<div ${k===g?'class="ib-selected"':''}>
        <b>${k+1}</b><small>${v}–${(grades[k+1]||101)-1}</small></div>`).join('');
      root.querySelector('#ib-assigned').innerHTML=`<strong>${score()} poäng → klass ${g+1} → PD ${pct(pd())}</strong>
        <div>Klassen omfattar ${grades[g]}–${(grades[g+1]||101)-1} poäng.${s.more?' Det kompletterade registret används.':''}</div>`;
    };
    const debt=bind(root,'debt',fmt,update),late=bind(root,'late',fmt,update);
    root.querySelector('#ib-restore').onclick=()=>{s.debt=defaults.debt;s.late=defaults.late;debt();late();update()};
    update();
  }

  function calibration(root){
    const g=grade();
    root.innerHTML=intro(`Snickeriet hamnade i <strong>klass ${g+1}</strong>. Hur stor är risken i den klassen? Banken räknar hur många av de företag som tillhörde klassen vid varje års början som fallerade under det året.`)+
      `<div class="ib-scene">
        <div class="ib-between"><h3>Klass ${g+1} · 1 000 företag vid varje års början</h3>${goto('riskklass','Ändra företaget')}</div>
        <div class="ib-segments" data-set="more" role="group" aria-label="Välj fallissemangsregister"></div>
        <div id="ib-years"></div>
        <div id="ib-average" aria-live="polite"></div>
      </div>
      <p class="ib-nudge">Byt register. I det kompletterade registret hittar banken fler företag som redan uppfyllde kriterierna. Poängregeln, företagen vid årets början och kriterierna är oförändrade.</p>`+
      note('<b>Kalibrering</b> innebär här att banken kopplar riskklassen till en risknivå. För övningen antar vi att de fem åren är representativa och använder medelvärdet av årens fallissemangsfrekvenser direkt som PD.')+
      more('Har banken ändrat definitionen av fallissemang?',`<p>Fler registrerade fall räcker inte för att avgöra det. Jämför gamla och nya uppgifter för samma företag och datum. Uppfyllde de tillkommande fallen redan de gamla kriterierna? Kontrollera till exempel gränsvärden, hur dagar räknas och vilka skulder som läggs samman.</p>
        <p>Om den nya källan bara hittar tidigare missade fall har registreringen ändrats. Om banken även ändrat villkoren behöver kriterierna granskas separat. Exemplet avgör inte om en modelländring kräver tillstånd eller anmälan.</p>`)+
      more('Vilka förenklingar gör vi?',`<p>Åren väger lika. Varje år utgår vi från 1 000 företag som inte hade fallerat vid årets början. Ett företag som fallerar flera gånger under året räknas en gång. Fem år är inte automatiskt representativa för goda och dåliga tider.</p>
        <p>Banken behöver i praktiken bland annat bedöma observationernas täckning, göra nödvändiga justeringar och beakta osäkerhet genom en försiktighetsmarginal. I övningen ändras bara kalibreringen. Även rangordningen kan påverkas om banken tränar om modellen på korrigerade utfall.</p>`);
    choices(root,'more',['Ursprungligt register','Kompletterat register'],()=>{
      const counts=sample(g),delta=Math.max(1,Math.floor(events[g]/4)),max=events[g]+3*delta;
      root.querySelector('#ib-years').innerHTML=counts.map((n,k)=>`<div class="ib-line">
        <span>${2020+k}</span><div class="ib-track"><i style="width:${(n-s.more*delta)*100/max}%"></i><i style="width:${s.more*delta*100/max}%;background:var(--ib-warm)"></i></div>
        <strong>${n} / 1 000 = ${pct(n/10)}</strong></div>`).join('');
      root.querySelector('#ib-average').innerHTML=`<div class="ib-sum">(${counts.map(n=>pct(n/10)).join(' + ')}) / 5</div>
        <div class="ib-answer">PD i klass ${g+1} <strong>${pct(pd())}</strong></div>
        <span>${s.more?`Ytterligare ${delta} fall per år. PD stiger med ${fmt(delta/10)} procentenheter. Den nya nivån följer med till förlustberäkningen.`:'Varje stapel visar ett års utfall. Åren får samma vikt i medelvärdet.'}</span>`;
    });
  }

  function expected(root){
    root.innerHTML=intro('PD säger hur sannolikt ett fallissemang är. Beloppet som står på spel kallas här exponeringsvärde. Andelen som går förlorad om företaget fallerar kallas LGD (<i lang="en">loss given default</i>).')+
      `<div class="ib-scene">
        <div class="ib-between"><h3>Ekens snickeri · klass ${grade()+1} · PD ${pct(pd())}</h3>${goto('kalibrering','Ändra PD')}</div>
        <div class="ib-twin">${range('ead','Exponeringsvärde',100000,1000000,50000)}${range('recovery','Andel som banken får tillbaka, netto',0,100,5)}</div>
        <div id="ib-money"></div>
        <div id="ib-amount" aria-live="polite"></div>
        <button class="ib-text" id="ib-reset-money">Återställ lånet</button>
      </div>
      <p class="ib-nudge">Höj återvinningen från 60 till 80 %. Förlusten vid ett fallissemang halveras. Vad händer med PD?</p>`+
      note('Företaget har samma PD även när banken får tillbaka mer. En högre återvinning sänker LGD. Därför minskar också det förväntade förlustbeloppet.')+
      more('Vad är EAD och hur räknar vi på återvinningen?',`<p><b>EAD</b> (<i lang="en">exposure at default</i>) är exponeringen vid fallissemang. Här antar vi ett fullt utbetalt lån utan amorteringar där exponeringsvärdet motsvarar EAD. Vid en kredit med outnyttjat utrymme kan kunden hinna låna mer före fallissemanget.</p>
        <p>Återvinningen är här värdet av framtida inbetalningar efter kostnader, omräknat till värdet vid fallissemanget. Vi förenklar LGD till 100 % minus denna andel. Detta är ingen fullständig LGD-skattning och vi bortser från bland annat tillämpliga golv.</p>`)+
      more('Är det här bankens kapitalkrav?',`<p>Nej. För ett vanligt företagslån som inte har fallerat visar vi <b>förväntad förlust</b> (EL) som andel och förväntat förlustbelopp i kronor. Beloppet är ett genomsnitt över tänkbara utfall.</p><p>Riskvägda exponeringsbelopp beräknas separat. För företag kan även löptiden påverka riskvikten. Se artiklarna 153 och 158 i CRR. Övningen återger inte heller en redovisningsmässig reservering.</p>`);
    const update=()=>{
      const lgd=100-s.recovery,conditional=s.ead*lgd/100;
      root.querySelector('#ib-money').innerHTML=`<div class="ib-track"><i style="width:${s.recovery}%"></i><i style="width:${lgd}%;background:var(--ib-warm)"></i></div>
        <div class="ib-between"><span>Återvunnet <b>${kr(s.ead-conditional)}</b></span><span>Förlorat vid fallissemang <b>${kr(conditional)}</b></span></div>`;
      root.querySelector('#ib-amount').innerHTML=`<div class="ib-formula">
        <div><small>PD</small><strong>${pct(pd())}</strong></div><b>×</b>
        <div><small>LGD</small><strong>${pct(lgd)}</strong></div><b>=</b>
        <div><small>Förväntad förlust (EL)</small><strong>${pct(pd()*lgd/100)}</strong></div></div>
        <div class="ib-answer">Förväntat förlustbelopp <strong>${kr(loss())}</strong></div>
        <span>${pct(pd()*lgd/100)} × ${kr(s.ead)} = ${kr(loss())}. Det är genomsnittet per lån över många liknande lån.</span>`;
    };
    const ead=bind(root,'ead',kr,update),recovery=bind(root,'recovery',pct,update);
    root.querySelector('#ib-reset-money').onclick=()=>{s.ead=defaults.ead;s.recovery=defaults.recovery;ead();recovery();update()};
    update();
  }

  function validation(root){
    root.innerHTML=intro('Banken prövar modellen på andra företag än dem den tränades på. Ökar andelen fallissemang med riskklassen? Ligger den också nära den PD som banken satte i förväg?')+
      `<div class="ib-scene">
        <h3>Tre riskklasser i ett separat testmaterial</h3>
        <div class="ib-segments" data-set="validation" role="group" aria-label="Jämför tre scenarier"></div>
        <div class="ib-key"><span>Modellens PD</span><span>Observerad andel fallissemang</span></div>
        <div id="ib-compare"></div>
        <div id="ib-verdict" aria-live="polite"></div>
      </div>
      <p class="ib-nudge">Växla mellan B och C. Följ först de observerade andelarna från klass 3 till 5. Jämför sedan varje andel med modellens PD.</p>`+
      note('En avvikelse behöver utredas. Hur många företag ingår? Har konjunkturen ändrats? Har banken börjat registrera utfallen på ett annat sätt? Ett enskilt års utfall avgör sällan om modellen är felkalibrerad.')+
      more('Vad mer ingår i validering?',`<p>Banken behöver bland annat bedöma om uppgifterna är riktiga, om modellen fungerar stabilt över tid och om olika delar av systemet är förenliga. Det behövs även kontroller av att rätt data och rätt modellversion används i drift.</p><p>Det här schematiska testet omfattar tre klasser med 1 000 företag i varje. Det kan visa ett mönster. Vi gör ingen statistisk prövning av om skillnaderna kan förklaras av slumpen.</p>`);
    choices(root,'validation',['Scenario A','Scenario B','Scenario C'],()=>{
      const predicted=[2,3,4].map(pd);
      const actual=[predicted,predicted.map(p=>2*p),predicted.slice().reverse()][s.validation];
      const max=2*predicted[2];
      root.querySelector('#ib-compare').innerHTML=predicted.map((p,i)=>`<div class="ib-val"><b>Klass ${i+3}</b><div>
        ${[p,actual[i]].map((v,j)=>`<div class="ib-compare-row"><span class="ib-track"><i style="background:var(--ib-${j?'warm':'cool'});width:${100*v/max}%"></i></span><strong><span class="ib-sr">${j?'Utfall':'PD'} </span>${pct(v)}</strong></div>`).join('')}</div></div>`).join('');
      root.querySelector('#ib-verdict').innerHTML=[
        '<strong>A · Både ordning och nivå stämmer i urvalet.</strong> Andelen fallissemang stiger med riskklassen och ligger här precis på respektive PD. Det är ingen garanti för framtida utfall.',
        '<strong>B · Rätt ordning men för låg nivå i urvalet.</strong> Andelen fallissemang är dubbelt så hög som beräknat i alla tre klasserna. Utred kalibreringen och om testperioden var ovanligt svår.',
        '<strong>C · Samma genomsnitt men omvänd ordning.</strong> Lika många företag i varje klass gör att totalen stämmer. Ändå fallerar störst andel i den klass som modellen bedömde som säkrast av de tre.'
      ][s.validation];
    });
  }

  const questions=[
    ['1. Banken hittar äldre fallissemang som saknades i registret. Vad bör du undersöka först?',[
      ['Om de nya fallen redan uppfyllde de gamla kriterierna','Jämför kriterier och datum för samma företag. Fler träffar kan bero på bättre täckning.'],
      ['Om alla nya fall måste få en högre riskpoäng','Håll isär utfallet i registret och riskpoängen vid årets början. En korrigerad registrering ändrar inte i sig poängregeln.'],
      ['Om en högre andel automatiskt innebär en ny definition','Antalet visar hur utfallet har förändrats. Du måste också veta varför det har förändrats.']
    ],0,'kalibrering'],
    ['2. Företagen rangordnas rätt men andelen fallissemang är systematiskt högre än PD i varje klass. Vad bör banken särskilt undersöka?',[
      ['Nettobeloppet som banken får tillbaka','Återvinningen påverkar förlusten när ett fallissemang väl inträffar. Här gäller avvikelsen hur ofta det inträffar.'],
      ['Hur banken har kalibrerat PD','Ordningen stämmer men de skattade nivåerna ligger lågt. Banken behöver också undersöka period, urval och datakvalitet.'],
      ['Om riskklasserna ska läsas i omvänd ordning','Andelen fallissemang ökar redan med klasserna. Problemet gäller nivån.']
    ],1,'validering'],
    ['3. Ett annat lån har PD 2 %, LGD 25 % och exponeringsvärdet 1 miljon kronor. Vilket är det förväntade förlustbeloppet?',[
      ['250 000 kr','Det är förlusten om företaget fallerar. Väg också in sannolikheten för att det inträffar.'],
      ['20 000 kr','Det skulle stämma om hela beloppet gick förlorat vid ett fallissemang. Här går en fjärdedel förlorad.'],
      ['5 000 kr','0,02 × 0,25 × 1 000 000 kr = 5 000 kr. Det motsvarar en förväntad förlust på 0,5 %.']
    ],2,'forlust']
  ];
  function check(root){
    root.innerHTML=intro('Pröva vad du tar med dig. Frågorna har egna förutsättningar. Du kan ändra dina svar och gå tillbaka till en övning utan att förlora svaren.')+
      `<div id="ib-checklist">${questions.map(([, , ,key],i)=>`<div><div id="ib-test${i}"></div>${goto(key,'Repetera avsnittet')}</div>`).join('')}</div>
        <div class="ib-note" role="status" id="ib-count"></div>
        <button class="ib-text" id="ib-reset-test">Gör om frågorna</button>
        <h3>Din modell för Ekens snickeri</h3>
        <div class="ib-chain">${[['Poäng',score()],['Klass',grade()+1],['PD',pct(pd())],['LGD',pct(100-s.recovery)],['Förlustbelopp i snitt',kr(loss())]].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
        <p>Exponeringsvärdet är ${kr(s.ead)}. Vill du pröva nya antaganden kan du ${goto('riskklass','ändra företagets uppgifter')} eller ${goto('forlust','ändra lånet')}.</p>`;
    const tally=()=>{
      const count=questions.filter((q,i)=>s.answers['test'+i]===q[2]).length;
      root.querySelector('#ib-count').innerHTML=`<strong>${count} av ${questions.length} rätt.</strong> `+
        (count===questions.length?'Du har skilt registreringen från definitionen, rangordningen från kalibreringen och förlusten vid fallissemang från det förväntade förlustbeloppet.':'Du får en förklaring direkt när du väljer ett svar.');
    };
    questions.forEach(([question,options,right],i)=>quiz(root,'test'+i,question,options,right,tally));
    tally();
    root.querySelector('#ib-reset-test').onclick=()=>{
      questions.forEach((_,i)=>delete s.answers['test'+i]);
      check(root);root.querySelector('[data-pick]').focus();
    };
  }
  const cr='https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013R0575-20260626';
  const gl='https://www.eba.europa.eu/sites/default/files/documents/10180/2192133/610627eb-cedb-4025-bf43-db2cf9b0b90d/Guidelines%20on%20PD%20and%20LGD%20estimation%20(EBA-GL-2017-16)_SV.pdf';
  const refs={
    capital:['crr-72','72','Kapitalbas'],
    minimum:['crr-92-1-c','92.1 c','Minimikrav på total kapitalrelation'],
    ratio:['crr-92-2-c','92.2 c','Beräkning av total kapitalrelation'],
    floor:['crr-92-3','92.3','Golv för det totala riskvägda exponeringsbeloppet'],
    transition:['crr-465-1-b','465.1 b','Övergångsfaktor under 2026'],
    methods:['crr-107-1','107.1','Schablonmetoden och internmetoden'],
    standard:['crr-113-2','113.2','Exponeringsvärde gånger riskvikt'],
    unrated:['crr-122-2','122.2','Företag utan extern kreditvärdering'],
    licence:['crr-143-2','143.2','Förhandstillstånd och dess omfattning'],
    use:['crr-144-1-b','144.1 b','Användning i bankens verksamhet'],
    review:['crr-144-1','144.1','Riskdifferentiering, kontroll, data och validering'],
    scope:['crr-148-1','148.1','Vilka exponeringar som ska omfattas'],
    selection:['crr-148-3','148.3','Begränsning av selektiv tillämpning'],
    inputs:['crr-151-3','151.3','Parametrar i beräkningen'],
    internal:['crr-151-6','151.6','Bankens egna PD-skattningar'],
    foundation:['crr-151-8','151.8','Föreskrivna förlustandelar'],
    equation:['crr-153-1-iii','153.1 iii','Formeln för riskvikten i exemplet'],
    fraction:['crr-161-1-aa','161.1 aa','Förlustandel på 40 %'],
    term:['crr-162-1','162.1','Löptid på 2,5 år'],
    size:['crr-153-4','153.4','Omsättning och korrelationsformel'],
    sme:['crr-501-1','501.1','Justering för små och medelstora företag'],

    pd:['crr-4-1-54','4.1.54','Sannolikhet för fallissemang'],
    system:['crr-142-1-1','142.1.1','Riskklassificeringssystem'],
    criteria:['crr-178-1','178.1','När ett fallissemang inträffar'],
    data:['crr-174-0-b','174 b','Prövning av indata'],
    repr:['crr-174-0-c','174 c','Representativitet'],
    model:['crr-174','174','Modellanvändning och mänsklig bedömning'],
    grades:['crr-170-1-b','170.1 b','Riskklasskalan för gäldenärer'],
    estimation:['crr-179-1-a','179.1 a','Underlag för skattning'],
    margin:['crr-179-1-f','179.1 f','Försiktighetsmarginal'],
    long:['crr-180-1-a','180.1 a','Långfristiga medelvärden'],
    lgd:['crr-4-1-55','4.1.55','Förlust vid fallissemang'],
    loss:['crr-158-5','158.5','Förväntad förlust och förlustbelopp'],
    risk:['crr-153-1','153.1','Riskvägda exponeringsbelopp'],
    valid:['crr-174-0-d','174 d','Regelbunden validering'],
    test:['crr-185-0-b','185 b','Jämförelser med utfall']
  };
  function sources(step){
    const link=(href,label)=>`<a href="${href}" rel="noopener" target="_blank">${label} ↗</a>`;
    const local=(id,t)=>link('?v=20260626#'+id,t);
    return more('Rättskällor till avsnittet',`<div class="ib-sources">
      <p>Egen pedagogisk framställning med konstruerade data. Exemplen visar hur en modell kan fungera. De anger inga godkända modellvikter eller gränsvärden. Kontrollerad den 12 december 2026.</p>
      <b>Bindande regler · förordning (EU) nr 575/2013 (CRR)</b>
      <p>${link(cr,'EUR-Lex, svenska, konsolidering den 26 juni 2026')}. Hänvisningarna avser den versionen vid kontrolldatumet. En konsolideringsdag anger inte när varje enskild bestämmelse börjar tillämpas.</p>
      <ul>${step.crr.map(key=>{const [id,label,topic]=refs[key];return `<li>${local(id,'Artikel '+label)} · ${topic}</li>`}).join('')}</ul>
      ${step.gl.length?`<b>Vägledning · Europeiska bankmyndigheten (EBA)</b><p>${link(gl,'EBA/GL/2017/16, svenska, 23 april 2018')}. Riktlinjer om PD och LGD, tillämpliga från den 1 januari 2021.</p>
      <ul>${step.gl.map(([n,topic])=>`<li>${local('gpd-'+n,'Punkt '+n)} · ${topic}</li>`).join('')}</ul>`:''}
      ${['start','metod'].includes(step.key)?`<b>Förklarande material · Europeiska centralbanken</b>
      <p>${link('https://www.bankingsupervision.europa.eu/about/banking-supervision-explained/html/internal_models.sv.html','Vad är interna modeller?')} Svenska, uppdaterad den 3 november 2021. Bakgrund till metodvalet. För de aktuella beräkningarna används CRR.</p>`:''}
      <small>Länkarna öppnas i en ny flik. Artiklar och punkter finns även i offlinefilen. Utgivarnas webbplatser kräver nät.</small></div>`);
  }
  const steps=[
    ['start','Varför en modell?','Vad är en intern kreditriskmodell?',purpose,['capital','minimum','methods','standard','system','licence','use','internal','criteria'],[[8,'PD-modell och riskklassificering']]],
    ['metod','Schablon eller IRK?','Varför välja IRK framför schablonmetoden?',methods,['methods','standard','unrated','licence','review','scope','selection','inputs','internal','foundation','equation','fraction','term','size','sme','minimum','ratio','floor','transition'],[]],
    ['pd','Vad betyder PD?','Vad betyder en sannolikhet på 2 %?',overview,['pd','criteria','system'],[[8,'PD-modell och rangordning']]],
    ['data','Historiska data','Vad visste banken på bedömningsdagen?',data,['criteria','data','repr'],[[56,'Referensdata'],[70,'Ettårig fallissemangsfrekvens']]],
    ['traning','Modellträning','Hur lär sig modellen att skilja risker åt?',train,['model','estimation'],[[57,'Val av riskfaktorer']]],
    ['riskklass','Riskklass','Från bokslut till riskklass',rank,['grades','model'],[[90,'Poängintervall och riskklasser']]],
    ['kalibrering','Kalibrering','Hur blir en riskklass en sannolikhet?',calibration,['long','margin','criteria'],[[70,'Ettårig fallissemangsfrekvens'],[82,'Observationsperiod'],[92,'Nivå för kalibrering']]],
    ['forlust','Förlust i kronor','Hur mycket riskerar banken att förlora?',expected,['pd','lgd','loss','risk'],[]],
    ['validering','Validering','Hur vet banken om modellen fungerar?',validation,['valid','test'],[]],
    ['test','Kunskapstest','Tre frågor om modellen',check,['criteria','long','loss'],[[8,'Definitioner']]]
  ].map(([key,label,heading,render,crr,gl])=>({key,label,title:heading,render,crr,gl}));
  window.irkBook.add({number:1,key:'1',title,steps,sources});
})();
