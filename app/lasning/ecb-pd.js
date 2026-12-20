/* ECB guide, Credit risk §§ 15–16. Paragraphs 229–230 are kept in ecb.js.
   Fields: point, title, reading, explanation, citations, inferences, footnotes. */
'use strict';
window.irkCreditC = [
  [181,'Kvalitet i underlaget','Återger krav och tolkar','För att mäta kreditrisk behöver banken spara relevanta data. ECB vill se hur banken upptäcker brister och bedömer om uppgifterna speglar de krediter som modellen ska användas på.','crr-144-1-d gpd-15..34'],
  [183,'Samma kontroll oavsett datakälla','Tolkning','ECB anser att banken behöver kontrollera insamling och lagring även när den får uppgifterna från andra banker eller från en gemensam databas.','ecb-credit-181'],
  [184,'När egna data är otillräckliga','Tillsynsförväntan','Om de egna observationerna är för få bör banken undersöka om externa data kan komplettera dem. Bedöm nyttan separat för rangordning, skattning och uppföljning.','',{
    'crr-179-1-a':'Artikelns krav på relevanta uppgifter och empiriskt underlag är en möjlig utgångspunkt när egna observationer är få.'}],
  [185,'Dubbelräkning av gäldenärer','Tillsynsförväntan','Samma gäldenär kan finnas i flera register. Om banken inte kan identifiera överlappningen behöver den undersöka hur den påverkar både årets och den långsiktiga fallissemangsfrekvensen. Se avgränsningen i fotnot 125.','',{
    'gpd-73':'EBA beskriver vilka gäldenärer som ska räknas vid periodens början och vilka fallissemang som ingår i täljaren. Dubbla observationer kan påverka båda talen.'}],
  [186,'Representativitet för den egna portföljen','Återger krav','Pröva om modellens uppgifter speglar rätt gäldenärer eller krediter. Vid externa uppgifter gäller jämförelsen den del av bankens portfölj där uppgifterna används.','',{},{
    'crr-174-0-c':'126, 127','crr-179-1-d':127}],
  [187,'När externa data är svåra att bedöma','Tillsynsförväntan','När representativiteten är osäker vill ECB se särskilda analyser av modellens träffsäkerhet, risken för snedvridna skattningar och behovet av försiktighetsmarginal.','',{},{
    'ecb-credit-234':128}],
  [188,'Urval ur externa databaser','Återger krav och tolkar','Granska indata och motivera varför banken bearbetar uppgifter, använder ett urval ur en större databas eller väljer olika leverantörer. Urvalet kan påverka riskbilden.','crr-174-0-b crr-179-1-a'],
  [189,'Externa kreditbetyg som indata','Tolkning','Leverantörens betyg kan bygga på samma uppgifter som banken redan använder. Kontrollera om information räknas två gånger och om viktiga uppgifter saknas. Banken ansvarar för modellen.','',{
    'crr-174-0-b':'En extern poäng är en indatavariabel. Kontroll av indata ger en möjlig koppling till kravet på riktighet och lämplighet.'}],
  [190,'Gemensamma databaser','Tolkning','ECB jämför samlade data från flera institut med en kombination av egna och externa uppgifter. Avsnitt 15.2 förklarar riskerna med att blanda underlag.','ecb-sec-15.2'],
  [191,'Kan deltagarnas uppgifter jämföras?','Återger krav och tolkar','Jämför deltagarnas riskklassificering, centrala begrepp och rutiner. En gemensam skala hjälper föga om instituten gör olika manuella korrigeringar av betygen.','crr-179-2-a',{},{
    'crr-172-3':130}],
  [192,'Ansvaret för en inköpt modell','Återger krav och tolkar','Även när någon annan utvecklar modellen ska banken kunna visa hur den fungerar för den egna portföljen. ECB vill att banken beräknar långsiktiga genomsnitt också med enbart egna data.','crr-144-1'],
  [193,'Gemensam modell för skilda portföljer','Tillsynsförväntan','Kontrollera hur bankerna beräknar fallissemangsfrekvenser och hanterar återvinning. Skillnader i arbetssätt kan kräva justeringar innan samma modell används av alla.','crr-144-1 ecb-credit-229 gpd-37-0-a-viii'],
  [194,'Återkommande korrigeringar av modellutfall','Tillsynsförväntan','Om banken systematiskt korrigerar den gemensamma modellens resultat bör den utreda om modellen har en svaghet som kräver en ändring.','',{
    'crr-185':'En systematisk korrigering kan signalera ett problem med modellens prognoser. Valideringsbestämmelsen ger en utgångspunkt för att undersöka det.'}],
  [195,'Expertbedömning vid utveckling','Tillsynsförväntan','Valet av riskfaktorer och deras vikter kan påverkas av experternas antaganden. ECB vill att omfattningen av sådana bedömningar anpassas till antalet relevanta observationer.','',{},{
    'crr-174-0-e':133}],
  [196,'När bedömningar får stort genomslag','Återger krav och tolkar','Skattningen behöver empiriskt stöd. När få observationer ökar beroendet av bedömningar förväntar sig ECB en större försiktighetsmarginal för den extra osäkerheten.','',{},{
    'crr-179-1-a':134}],
  [197,'Ramar för expertbedömningar','Tillsynsförväntan','Banken behöver ett arbetssätt för expertbedömningar både när den skiljer risker åt och när den sätter ett tal på risken.','gpd-35'],
  [198,'Historik efter ett förvärv','Tolkning','När modellen utvidgas till förvärvade portföljer vill ECB att banken använder båda verksamheternas historik. Fotnot 135 förklarar när en omedelbar omkalibrering kan anstå.','',{
    'crr-179-1-a':'Den förvärvade verksamhetens erfarenheter kan vara relevanta observationer för skattningen av den utvidgade portföljen.'}],
  [199,'Olika sätt att driva in fordringar','Tolkning','Olika indrivningsprocesser kan påverka förlusternas storlek. ECB vill att banken hanterar skillnaden i underlaget och behåller den förvärvade portföljens fallissemang.','gpd-33 gpd-38 gpd-163'],
  [200,'Tillgång till säljarens data','Tillsynsförväntan','Vid ett portföljförvärv följer tillgång till historiska uppgifter inte alltid med. ECB förväntar sig rimliga försök att få tillgång till fallissemangs- och förlusthistoriken.','',{
    'crr-144-1-d':'Insamling av uppgifter som behövs för riskmätningen kan vara relevant även vid ett förvärv. Bestämmelsen ger i sig ingen åtkomsträtt till säljarens register.'}],
  [201,'Ofullständig historik efter förvärv','Tillsynsförväntan','Om banken saknar tillräcklig historik och inte kan utesluta snedvridning bör den behandla det som en brist i underlaget, göra en lämplig justering och beakta kvarstående osäkerhet.','',{
    'gpd-h-sct_4.4':'Avsnittet behandlar hur brister identifieras, rättas till och beaktas i försiktighetsmarginalen.'}],
  [202,'Var i modellen används riskfaktorerna?','Återger krav och ger exempel','Väsentliga riskfaktorer kan styra valet av modell, påverka rangordningen eller avgöra vilka exponeringar som ska kalibreras tillsammans. Fotnot 136 tar upp klimat- och miljöfaktorer.','crr-179-1-a',{},{
    'gpd-57':136}],
  [203,'Överanpassning och försämrad träffsäkerhet','Tillsynsförväntan','En modell som förklarar ett fåtal historiska fallissemang väl kan fungera sämre senare. Jämför särskilt förmågan att skilja risker åt vid utvecklingen och under varje följande period.','crr-175-4-b crr-144-1-a d439-30-3 gpd-217..221 ecb-sec-20 gpd-218-0-b-i'],
  [204,'Pröva delportföljerna var för sig','Tillsynsförväntan och exempel','Ett gott totalresultat kan dölja brister i en viktig delportfölj. ECB ger exempel på uppdelningar efter bland annat verksamhet, land och företagsstorlek.','crr-144-1-a'],
  [205,'Vilken PD-modell ska användas?','Återger krav och tolkar','Beskriv hur varje gäldenär eller kredit hamnar i en viss modell. ECB vill undvika överlappningar och se varför tänkbara faktorer har valts bort.','crr-169-1'],
  [206,'Tre mått på riskdifferentiering','Återger krav och tolkar','Titta på fördelningen mellan klasser, likheten inom varje klass och skillnaderna i risk mellan klasser över tid.','crr-170 d439-34 d439-35 d439-36'],
  [207,'Mål och toleransnivåer','Tillsynsförväntan','Bestäm vad som är en acceptabel avvikelse och hur banken ska agera när den överskrids. Pröva riskdifferentieringen med faktiska utfall under olika ekonomiska förhållanden.','',{
    'crr-144-1-a':'Mått och toleranser kan hjälpa banken att visa om klassificeringen skiljer riskerna åt på ett meningsfullt sätt.'}],
  [208,'Vad utgör en riskklass eller grupp?','Tolkning','ECB utgår från vilka gäldenärer eller krediter som får samma PD vid kapitalkravsberäkningen. Det gäller även när ett mer detaljerat modellresultat först översätts till en gemensam skala.','',{
    'crr-170':'Bestämmelsen om klassificeringssystemens struktur kan ge sammanhang åt definitionen av grupper som tilldelas samma PD.'}],
  [209,'För stora och för små klasser','Återger krav och tolkar','En stor koncentration behöver stöd i belägg för likartad risk. Även en klass med få observationer behöver en empirisk motivering.','crr-170-1-c crr-170-1-d crr-170-3-b crr-170-3-c'],
  [210,'Likartad risk inom varje klass','Återger krav och tolkar','Dela upp klassen efter ytterligare riskfaktorer. Om en väsentlig del har en klart avvikande fallissemangsfrekvens kan klassens genomsnitt bli missvisande.','crr-170-1-b crr-170-1-d crr-170-3-b crr-170-3-c gpd-69'],
  [211,'Skiljer klasserna verkligen riskerna åt?','Tillsynsförväntan','Ju fler steg skalan har, desto viktigare är det att banken empiriskt kan visa skillnader i fallissemangsrisk mellan stegen.','',{},{
    'crr-170-1-b':140,'crr-170-1-d':140,'crr-170-3-b':140,'crr-170-3-c':140,'ecb-credit-250':141}],
  [212,'Direkta PD-skattningar','Läshänvisning','ECB hänvisar vidare till punkt 250 om hur modellen kan prövas när den ger en direkt skattning av sannolikheten för fallissemang.','ecb-credit-250'],
  [213,'Hur snabbt förändras ett betyg?','Tillsynsförväntan','Följ hur klassificeringen reagerar på konjunkturen och på ny information om en enskild gäldenär. Även en långsiktig bedömning behöver kunna fånga förändringar i den enskildes risk.','gpd-66..68',{},{
    'crr-144-1-a':142}],
  [214,'När externa betyg har en annan tidshorisont','Tillsynsförväntan','Undersök hur snabbt de externa betygen ändras jämfört med bankens egna. Vid mappning kan skillnader behöva kompenseras i skattningen.','ecb-sec-16.1.5'],
  [215,'Hur får stöd från tredje part påverka betyget?','Återger krav och tolkar','Beskriv i förväg när en stödjande parts betyg får påverka gäldenärens klass. Beakta även att samma tredje part kan stödja flera gäldenärer.','crr-172-1-a gpd-62'],
  [216,'Övertaget betyg och substitution','Tolkning','Att föra över ett betyg inom klassificeringen och att beakta kreditriskskydd vid kapitalkravsberäkningen är två olika förfaranden. Vid en betygsöverföring vill ECB se att ändringar hos den stödjande parten slår igenom automatiskt.','gpd-62-0-a crr-236 crr-4-1-57 crr-171-2'],
  [217,'Tredje parts betyg som skäl för en korrigering','Tillsynsförväntan','Om banken ofta frångår modellutfallet med hänvisning till stöd från en annan part bör den undersöka om stödet behöver bli en egen riskfaktor i modellen.','gpd-62-0-b ecb-sec-16.1.2'],
  [218,'Stöd genom avtal eller organisation','Tolkning','ECB tar även upp organisatoriska samband. Om gäldenärens skattade risk blir lika låg som eller lägre än den stödjande partens vill ECB se empiriska belägg.','gpd-62-0-c crr-179-1-a'],
  [219,'Skilda stödformer','Tolkning','Olika stödavtal kan ge olika skydd. Enligt ECB behöver banken belägg för att bortse från skillnaderna, även vid manuella ändringar av klassificeringen.','gpd-62-0-b'],
  [220,'Garantier vid grundläggande internmetod','Tolkning','ECB beskriver ett särskilt fall där garantigivaren ligger utanför PD-modellen. Vid beräkningen av ettårig fallissemangsfrekvens utgår banken från gäldenärens klass före garantins effekt.','crr-201 crr-202 crr-203 crm44 gpd-74'],
  [221,'När garantier påverkar klassens sammansättning','Tillsynsförväntan','Om substitution påverkar många exponeringar behöver banken undersöka om riskerna inom samma klass fortfarande är likartade och om ett separat kalibreringssegment behövs.','gpd-97',{},{
    'crr-236':143,'ecb-credit-220':143,'crr-170-3-c':144}],
  [222,'Vad är en skuggratingmodell?','Tolkning','En sådan modell väljer och väger riskfaktorer genom att försöka förklara externa kreditbetyg. Det påverkar vilka tester banken kan använda för att bedöma modellens förmåga att förutsäga fallissemang.','',{
    'ecb-credit-223':'Nästa punkt behandlar just hur banken motiverar valet av den modelltyp som definieras här.'}],
  [223,'Valet av skuggratingmodell','Återger krav och tolkar','Förklara varför modellen valts och hur väl den behöver kunna återskapa målbetygen. Bestäm vilka åtgärder som följer om den förmågan är otillräcklig.','crr-144-1-e d439-38'],
  [224,'Löpande kontroll av skuggrating','Återger krav och tolkar','Pröva modellen på de exponeringar där den används. Om egna fallissemang är för få för ett meningsfullt test vill ECB åtminstone se hur modellen förutsäger målbetygen.','',{},{
    'crr-169-2':145}],
  [225,'Vad mäter det externa betyget?','Återger krav och tolkar','Om målbetyget väger in andra risker än gäldenärens fallissemangsrisk behöver banken enligt ECB justera det och dokumentera justeringen.','crr-170-1-b'],
  [226,'Externa betyg som målvariabel','Återger krav och tolkar','När modellen tränas för att förklara ett externt betyg vill ECB undvika att samma betyg används som förklarande variabel. Guidens artikel 174.1 a motsvaras i läsarens CRR-text av artikel 174 a.','crr-174-0-a'],
  [227,'Motstridiga informationskällor','Återger krav och tolkar','Undersök hur skillnader mellan källor påverkar tilldelningen av riskklass och bestäm hur banken ska hantera dem.','',{},{
    'crr-171-2':146}],
  [228,'Representativitet vid modellutveckling','Återger krav och tolkar','Visa hur väl de uppgifter som modellen utvecklades på speglar de faktiska gäldenärerna eller exponeringarna.','gpd-20..27',{},{
    'crr-174-0-c':147}],
  [231,'Aggregerade externa fallissemangsdata','Tolkning','Även när ett kreditvärderingsinstitut bara lämnar uppgifter på gruppnivå behöver banken kontrollera hur den ettåriga fallissemangsfrekvensen har beräknats.','',{
    'ecb-credit-230':'ECB hänvisar tillbaka till tidigare beskrivna krav utan att ange punktnummer. Punkt 230 beskriver beräkningen.'}],
  [232,'Överlappande ettårsperioder','Tolkning','ECB förordar i vissa fall överlappande perioder när resultaten skiljer sig påtagligt mellan metoderna. Undersök även förändringar i korta eller avslutade avtal och hur valet av startdatum påverkar utfallet.','gpd-80 gpd-80-0-a gpd-80-0-b gpd-80-0-d'],
  [233,'Pröva externa serier mot den egna historiken','Tillsynsförväntan','Jämför utfall under en gemensam period. Kvarstående skillnader efter hänsyn till hur gäldenärerna fördelas mellan riskklasser och segment kan tyda på att externa data inte är representativa.','ecb-sec-15.2 gpd-79 gpd-37-0-a-viii',{},{
    'crr-179-1-d':149}],
  [234,'Upptäck systematiska fel i PD','Tolkning','Jämför intern långsiktig fallissemangsfrekvens med genomsnittlig PD före försiktighetsmarginal. Granska både väsentliga skillnader i segmentet och återkommande avvikelser i samma riktning per klass.','ecb-credit-187 gpd-87'],
  [235,'Beräkna långsiktig fallissemangsfrekvens','Tillsynsförväntan','Bedöm först om historiken speglar den väntade variationen. Om perioden är representativ används det observerade genomsnittet. I annat fall behöver banken pröva vilka justeringar underlaget kräver.','gpd-82..86'],
  [236,'Vilka år fångar variationen i risk?','Tolkning','Utgå från de senaste fem tillgängliga åren och pröva behovet av en längre sammanhängande serie. Undersök om goda och dåliga år är representerade och om externa serier kan hjälpa när egna utfall är få.','gpd-82 gpd-83 gpd-83-0-a gpd-83-0-b gpd-85 crr-180',{},{
    'd930-2-1':153,'d930-s13':155}],
  [237,'ECB:s fasta jämförelseperiod','God praxis och tillsynsförväntan','ECB anger januari 2008 till december 2018 som god praxis för referensdatumen, med observationer till december 2019. Jämför före försiktighetsmarginal. För exponeringar utanför EU behöver perioden prövas särskilt enligt fotnot 156.','gpd-38'],
  [238,'Hur ska referensvärdet användas?','Tolkning','Referensvärdet är ett hjälpmedel vid granskningen. Banken behöver själv visa att observationsperioden och beräkningen är lämpliga även när jämförelsen ser bra ut.','ecb-credit-237 ecb-credit-235 ecb-credit-236 gpd-82..86'],
  [239,'Från rangordning till sannolikhet','Tillsynsförväntan','Vid kalibrering knyts PD-skattningarna till den långsiktiga fallissemangsfrekvensen. ECB hänvisar till EBA:s samlade principer för detta steg.','gpd-87..99'],
  [240,'Kalibreringsnivå och historiska data','Tolkning och tillsynsförväntan','Oavsett vald kalibreringsnivå behöver banken kunna visa att skattningarna fungerar både för klassen och för segmentet. När historiska klassificeringar saknas behöver banken motivera sina justeringar och bedöma osäkerheten.','gpd-92 gpd-92-0-a gpd-92-0-b ecb-sec-16.1.2 gpd-70 gpd-98-0-a gpd-38 gpd-84 gpd-85 d439-46-3-b gpd-42 gpd-37-0-a-iii gpd-37-0-a-x gpd-43-0-a-ii',{},{
    'gpd-38':157}],
  [241,'Kalibrering per klass eller grupp','Tolkning','ECB anser att klassens PD före försiktighetsmarginal då ska motsvara klassens egen långsiktiga fallissemangsfrekvens. Nästa punkt beskriver den kompletterande prövningen.','gpd-92-0-a ecb-credit-242'],
  [242,'Kontroll på segmentnivå','Tillsynsförväntan','När banken kalibrerar klass för klass behöver den även undersöka resultatet för segmentet som helhet. Saknas en särskild indelning räknas modellens hela tillämpningsområde som ett segment i detta test.','gpd-92-0-a'],
  [243,'Kalibrering per segment','Tolkning','Ett riktigt genomsnitt för hela segmentet kan dölja avvikelser i enskilda klasser. Undersök hur valet av kalibreringsurval och metod påverkar fördelningen mellan klasser.','gpd-92-0-b',{},{
    'ecb-sec-16.1.3':159,'gpd-8':160}],
  [244,'Motivera urval och metod','Tillsynsförväntan','ECB vill att banken förklarar hur den valda metoden hanterar de två riskerna för avvikelser som beskrivs i föregående punkt.','ecb-credit-243-a ecb-credit-243-b'],
  [245,'Kontroll per klass efter segmentkalibrering','Tillsynsförväntan','Pröva resultatet även på klassnivå. Jämför effekten för den faktiska portföljen med en beräkning utifrån klassernas långsiktiga fallissemangsfrekvenser.','gpd-92-0-b'],
  [246,'Utvärdera kalibreringen över tid','Tillsynsförväntan','Jämför segmentets genomsnittliga PD före försiktighetsmarginal med både ettåriga och långsiktiga utfall. Beakta hur snabbt gäldenärer flyttas mellan klasser.','gpd-87',{},{
    'ecb-credit-240-c':162}],
  [247,'Manuella ändringar av modellens betyg','Tillsynsförväntan','Ta hänsyn till manuella justeringar vid kalibreringen. Om det inte går fullt ut bör banken så långt möjligt korrigera felet och lägga till en försiktighetsmarginal för osäkerheten.','gpd-89'],
  [248,'Koppla egna klasser till externa betyg','Tolkning','När banken använder ett kreditvärderingsinstituts fallissemangsfrekvenser för sina egna klasser anser ECB att den använder externa uppgifter på aggregerad nivå.','crr-180-1-f ecb-sec-15.2 ecb-sec-16.2.2'],
  [249,'Är de externa kriterierna jämförbara?','Återger krav och tolkar','Jämför kriterierna för betyg och undersök vad det externa betyget mäter. Om underlaget behöver justeras vill ECB också se att osäkerheten beaktas i en försiktighetsmarginal.','crr-180-1-f gpd-75',{},{
    'crr-170-1-b':163}],
  [250,'Direkt skattning av PD','Tillsynsförväntan','När modellen ger en kontinuerlig sannolikhet behöver banken ändå kunna pröva olika risknivåer. Dela för testerna in skalan i tillräckligt smala intervall med tillräckligt många observationer.','crr-169-3 gpd-96 gpd-98-0-b gpd-92-0-b'],
  [251,'När kontinuerlig PD översätts till en skala','Tillsynsförväntan','Översättningen kan påverka de riskvägda exponeringsbeloppen. Undersök om de tilldelade värdena systematiskt eller väsentligt underskattar risken, både totalt och per klass.','',{
    'crr-169-3':'Bestämmelsen om direkt skattning är en möjlig utgångspunkt för att bedöma vad som händer i övergången till diskreta PD-värden.'}]
];
