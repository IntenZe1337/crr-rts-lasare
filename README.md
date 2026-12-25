# CRR–RTS-läsaren

> **Senaste version:** Ej taggad än.
> Versionshistorik: [CHANGELOG.md](CHANGELOG.md)

GitHub Pages serverar filerna utan byggsteg. index.html är sidans skal.

[IRK-läsaren](https://intenze1337.github.io/crr-rts-lasare/#start) är fristående.
[CRR i Bankrätt](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#crr-top)
visar samma förordning med portalens meny. Parametern `portal=bankratt` följer med
vid delning och används för alla 15 källor som delas med Bankrätt. Utan parametern används
IRK-läsarens vanliga flikar.
Lydelser, anteckningar och bokmärken är gemensamma. Offlinefilen öppnar den fristående läsaren.

Portalens texter följer LBF:s läsfärger med Georgia som förval, radavstånd 1,65
och högst 40 rem per språkspalt. Normal textstorlek är 1,08 rem och 1,04 rem
på skärmar upp till 470 px. Menyerna använder systemets teckensnitt.
Manrope och Verdana kan också väljas för brödtexten.
Sol- och månknappen styr samma läge som på startsidan (`fmr:v1:theme`).
Teckensnitt och textstorlek är gemensamma för dessa texter i portalen. Inställningarna
i IRK-läsaren ligger kvar, även när du växlar mellan rättsakter.

Kör `python -B tests/bankratt.py` med Playwright och Chrome för att testa
de båda ingångarna, deras utseende, delning av en äldre lydelse och ett gemensamt bokmärke.

- **app/reader.js** och **app/reader.css**: läsning, sökning, jämförelser,
  anteckningar och export.
- **app/lasning/** innehåller läsläge (Alt+L), innehållsfilter, lokala
  bokmärken, historik, citatsamling och jämförelser. Öppna **Läsmeny** för
  samlad åtkomst. Välj **Sök i båda** för en gemensam träfflista och växla
  mellan träffarna med F3 och Skift+F3. På smala skärmar kan du växla
  mellan rutorna, stapla dem eller visa dem i kolumner. Kör
  `python tests/lasning.py` med Playwright och Chrome för att testa
  både webbversionen och en ny nedladdad fil utan nätanslutning.
- **app/temakartor.html** och **app/theme.css** innehåller fördjupningen om IRK-ändringar och läsarens teman.
  **app/ring.webp** är startbilden i standardtemat Sagan om internmetoden.
- Välj **Byt till jultema** på startsidan eller **Jultema** under
  **Verktyg → Inställningar → Tema**. Där kan du också byta tillbaka.
  Valet sparas i webbläsaren. [Öppna jultemat tillfälligt](https://intenze1337.github.io/crr-rts-lasare/?tema=jul#start)
  utan att ändra det sparade temat. Varje gång du öppnar läsaren med
  jultemat visas nästa dikt. Använd pilarna eller listan för att byta
  dikt och välj **Läs Åsas svar** för att öppna tillhörande brev.
  Illustrationer, texter och typsnitt med licenser finns i **app/jul/**.
  Kör `python tests/jul.py` med Playwright och Chrome för att testa
  temaval, dikter och brev i webbversionen och offline.
- **app/larobok/** innehåller läroboken i sidomenyn. [Delmodul 1](https://intenze1337.github.io/crr-rts-lasare/#larobok-irk-1-start)
  använder en fiktiv poängmodell för företagslån. Svar och reglage ligger i
  minnet tills sidan laddas om. Direktlänkar sparar bara avsnittets namn.
  Lägg till moduler i egna skript med `window.irkBook.add` som i `modell.js`.
  Varje modul och avsnitt har en egen stabil nyckel. Lägg skripten efter
  `bok.js` i index.html med samma typ av defer-tagg och versionsnummer.
  Offlinebygget bäddar in dessa filer. Testa med `python tests/larobok.py`
  i en miljö med Playwright och Chrome.
- **app/boot.js**: monterar rättskällorna och kan skapa en fristående HTML-fil
  via **Hämta offlinefil**.
- **data/kalltexter-2026-12-03.txt**: oförändrad ögonblicksbild av den
  publicerade versionen från 3 december 2026. De engelska språkpaketen läses
  ur ett verifierat avsnitt i arkivet. Övriga data finns i daterade moduler.
  Den inbyggda gamla appkoden körs inte. Ändra vanliga funktioner i app/,
  inte i ögonblicksbilden.

Vid en källuppdatering, använd en ny versionsmärkt ögonblicksbild och ändra
sökvägen i app/boot.js i samma commit. Kontrollera efteråt ett gammalt
artikelankare, en CRR-lydelse, en engelsk förhandsvisning och prövningsguiderna.
Starta lokalt med python3 -m http.server 8000 från rotmappen; öppna
http://localhost:8000. Att dubbelklicka på index.html laddar inte
det separata datapaketet. Använd i stället den hämtade offlinefilen vid
lokal användning utan server. Anteckningar lagras som tidigare per
webbplats och webbläsare; säkerhetskopiera före flytt till offlinefilen.

CRR-RTS-lasare.html bevaras som omdirigering med artikelankare.
 
## IRK-källor tillagda 2026-12-20

[ECB guide to internal models](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#ecb-top)
visas i sin helhet på engelska. Sök på exempelvis `ECB sida 37` för att gå till fysisk
PDF-sida 37. Läsaren anger även tryckt sidnummer där det finns. För figurer,
formler och exakt layout används [ECB:s original](https://www.bankingsupervision.europa.eu/ecb/pub/pdf/ssm.supervisory_guide_egim_202606.en.pdf).
Originalet ingår även i offlinefilen. Varje lässida länkar till rätt sida hos ECB.
Guiden återges för utbildning och icke-kommersiellt bruk med källangivelse enligt sidan 374.

Förordningarna 2021/598, 183/2014 och 2016/100 samt EBA/GL/2020/05 kan läsas
parallellt på svenska och engelska. För ändrade förordningar kommer skälen från
grundakten och artiklarna från den angivna konsolideringen. Hänvisningar i tillägget
länkas på artikelnivå när rättsakten kan identifieras. Kvalitetsrapporten visar
även möjliga olänkade hänvisningar, inklusive kortformer och uppräkningar.

Källor och kontrollsummor finns i `data/irk-2026-12-20/sources.json`. För en ny
kontroll behövs Python med requests, beautifulsoup4, PyMuPDF 1.27.2.3 och
pdfplumber 0.11.9. Kör från projektroten med arbetsmappar utanför webbplatsen.

```text
python -B tools/eu_import.py ../eu ../eu/eu.json
python -B tools/eba_import.py ../eba
python -B tools/ecb_import.py --pdf ../ecb/ssm.supervisory_guide_egim_202606.en.pdf --output ../ecb/ecb.json
python -B tools/irk_bundle.py ..
```

Skapa mapparna `../eu`, `../eba` och `../ecb` före körningen. Kontrollera ändrade
original mot utgivaren och jämför paketets SHA-256 med värdet i `app/boot.js`.
Kör `python -B tests/irk_sources.py` med Playwright och Chrome för att testa
innehållsförteckning, språkpar, sökning, hänvisningar och PDF på webben och offline.

## Samband mellan ECB:s vägledning och bestämmelser

### Granskningsmatris och övergripande principer

Öppna [matrisen](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#ecb-find-matrix)
eller [principerna](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#ecb-find-principles).
Sökorden `ECB matris`, `ECB matris 178` och `ECB principer` fungerar även från Bankrätt.

Matrisen redovisar 1 266 samband. Av dessa kommer 886 från texten och 247
enbart från fotnoter. Övriga 133 är motiverade AI-bedömningar. Principkapitlet
har 101 punkter med 256 samband. De 17 målen i fotnot 46 hör till rubriken
9.7.1 och visas separat. Kreditriskkapitlet har 993 samband.

Välj [CRR artikel 178](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#ecb-find-matrix-178).
Läs först träffarna på artikeln, därefter andra mål i samma ECB-punkter.
Avgränsa till en viss typ av rättskälla eller endast uttryckliga hänvisningar.
Klicka på punktrubriken för att granska alla samband och gå sedan tillbaka
till ditt urval. Svensk tillämpning har en egen markerad ruta. Urvalet av
svenska kompletteringar ingår varken i antalet ECB-hänvisningar eller i
Word-listan. Två hänvisningar i samma punkt belägger inget inbördes normstöd.

**Juridisk AI-granskning 2026-12-20.** De 80 tidigare förslagen i kreditrisk
och de 51 i principerna granskades separat. 65 behölls, 64 behövde preciseras
och två bedömdes som svaga. Kreditriskpunkterna 23 och 89 visar nu uttryckligen
att kopplingarna endast avser bakgrund. I punkt 94 kompletterades EBA-punkt 205
med 207. Vid punkt 269 anger fotnot 167 [EBA:s svar 2019_4814](https://eba.europa.eu/single-rule-book-qa/qna/view/publicId/2019_4814).
[Svar 2019_4819](https://eba.europa.eu/single-rule-book-qa/qna/view/publicId/2019_4819)
visas som en möjlig avsedd källa. Dessa två tillägg har bedömts vid integrering.
Källkritiska anmärkningar och föreslagna samband i `app/lasning/ecb-granskning.js`
följer med till jämförelsen och Word. Granskningen är AI-baserad. Kontrollera
tolkning, rättslig status och tillämplighet i det enskilda fallet.

**Genomläsning av förklaringarna 2026-12-25.** AI jämförde samtliga 421 svenska
förklaringar (319 i kreditrisk, 101 i principerna och en till avsnitt 9.7.1) med
ECB:s original, version 4.1 från juni 2026. 19 rättades och 36 kompletterades.
De 133 motiveringarna till föreslagna samband och de 17 källkritiska
anmärkningarna lästes också om utan ändring. Vilka punkter som ändrades står i
`CHANGELOG.md`. Ingen människa har granskat förklaringarna.

### Ändringsbevakning

Veckokontrollen i `.github/workflows/kallkontroll.yml` kör
`python -B tools/check_sources.py`. Den jämför även 16 källor mot
`data/ecb-kontroll-2026-12-20.json`. För sex EU-rättsakter hämtas metadata
och svensk text från [EU:s publikationsbyrå](https://op.europa.eu/en/web/cellar/cellar-data/publications).
Den senast daterade tillgängliga konsolideringen fram till kördagen används.
En ny konsolidering, en rättelse och en ny tillämpningsdag behöver bedömas
separat. Saknas en läsbar EUR-Lex-sida redovisas CELLAR-kontrollen öppet.

Vid en artikeländring listas berörda punkter med direktlänkar i körningens
sammanfattning. Körloggen visar målen. En ändring i ett led träffar även
hänvisningar till hela artikeln. Ett dokument utan stabil artikelindelning
eller en ändring som bara syns i metadata ger ett bredare urval. Kontrollera
även bilagor och skäl. Källfel och avvikelser ger felstatus. Rapporten ändrar
inga texter eller bedömningar på webbplatsen.

- `python -B tools/ecb_watch.py --target crr-178-1-b gdod-54` visar berörda
  punkter lokalt utan att hämta några källor.
- `python -B tests/ecb_watch_test.py` provar bl.a. syskonled, borttagning,
  versionsändring och ett simulerat hämtningsfel.
- Vid ny utgåva, spara en daterad kopia och granska varje avvikelse innan
  jämförelseunderlaget byts. Använd `snapshot(key, spec)` i `tools/ecb_watch.py`
  för enskilda källor. `points` ska motsvara målen i `__rl.ecbLedger().points`.
  Filerna i `files` avser UTF-8 med LF. Testet `tests/irk_sources.py` kontrollerar
  pariteten med läsaren. `--ny-referens` i den äldre sidkontrollen uppdaterar
  endast den sidkontrollens eget underlag.

Bevakningen täcker ett urval av källor. Nya publikationer utanför det
urvalet, enskilda externa länkar och ändrade tillämpningsförhållanden
kan behöva upptäckas genom separat juridisk bevakning.

### Kreditrisk och hänvisningar

Öppna [hela kreditriskkapitlet](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#ecb-find-credit)
eller sök på `ECB kreditrisk`. Filtrera efter avsnitt, fotnoter, egna bedömningar
eller ändringar och källfrågor. Sök på ett punktnummer, ett ämne eller en
bestämmelse. Välj punktens rubrik för originalet eller **Samband** för källorna.
**Tillbaka till urvalet** behåller sökningen och avsnittet.

Översikten omfattar alla 319 innehållsbärande punkter i kreditriskkapitlet.
Punkterna 182, 326 och 329 är strukna i juniutgåvan. Numreringen hoppar från
311 till 325. Läsaren har 993 kopplingar i kapitlet. Av dessa bygger 769 på
brödtexten, ibland även en fotnot, och 142 enbart på fotnoter. Därutöver
finns 82 särskilt markerade AI-förslag. En hänvisning räknas en gång per
punkt och mål, även om samma mål nämns flera gånger. Bland målen ingår
andra delar av guiden. Ett helt avsnitt räknas som ett mål.

Pröva särskilt punkt 2 där den citerade rättsakten behöver kontrolleras,
punkt 220 där den tidigare artikel 202 i CRR visas i historisk lydelse och
punkt 265 där artikel 500 innehåller en tidsgräns. Svenska tillämpningsrutor
länkar till FI och EBA:s efterlevnadstabeller. Läsningarna och de härledda
sambanden är AI-bedömningar. Kontrollera dem mot originalen.

Öppna [kreditriskpunkt 154](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#ecb-credit-154)
eller sök på `ECB kreditrisk 154`. Välj **Samband**. Vid en bestämmelse finns
omvända ingångar vid artikelrubriken och vid de särskilda led som har egna mål.
Använd **Jämför texterna** för att läsa punkt och bestämmelse bredvid varandra.
På en smal skärm följer texterna på varandra.

I [fallissemangspiloten](https://intenze1337.github.io/crr-rts-lasare/?portal=bankratt#ecb-find-default)
har de 35 kreditriskpunkterna 146–180 stämts av mot ECB:s juniutgåva,
PDF-sidorna 90–103. Det finns 108 uttryckliga kopplingar och 12 förslag från AI. En nummerföljd
räknas per mål. Fotnoter har egna källangivelser. Tabellen för hela avsnittet
ger bakgrund. En träff enbart där belägger inte ett samband på punktnivå.
**Egen bedömning – kontrollera sambandet** kan öppnas för en förklaring.
**Endast uttryckliga hänvisningar** sparas lokalt och gäller båda riktningarna
och listans Word-export. Export av en jämförelse visar samma källstatus som
på skärmen. Originaltextens citat hålls åtskilda från kommentarerna.

**AI:s läsning** anger hur uttalandet har tolkats, även när själva
hänvisningen är uttrycklig. Välj **Vad gäller vid svensk tillsyn?** för att
jämföra FI:s regler med ECB:s befogenheter och läsa FI:s besked om EBA.
Ett avsnitt som nämns i sin helhet räknas som ett mål. Det gäller till exempel
avsnitt 6 i EBA/GL/2016/07 som nämns i kreditriskpunkt 174.

Av pilotens 68 hänvisningar till enskilda punkter och led i EBA/GL/2016/07 berörs
15 av ändringarna från 2026-10-19. Välj **Jämför texterna** och sedan
**Jämför ändringar**. Den äldre vyn använder 2026-06-30, sista dagen i ECB:s
utgivningsmånad. Den nya vyn använder ändringarnas tillämpningsdag.
En ändring av texten behöver inte ändra slutsatsen. Kontrollera särskilt
punkt 163 där EBA-punkt 32 har utgått och äldre rapporteringsregler har
övergångsbestämmelser. Word återger båda lydelserna när skillnaderna visas.

Sök på `ECB punkt 154` för att välja kapitel. `ECB 154 kreditrisk` går
direkt till punkten. `ECB 154` avser en PDF-sida. Prova även `ECB artikel 178`,
`ECB PD calibration`, `ECB LGD downturn`, `ECB försiktighetsmarginal`
och `ECB egna bedömningar`. Vid ett enskilt led kan urvalet vidgas till
hela punkten eller artikeln. Från punkt 167 går länken till 262 b, inklusive
fortsättningen på nästa sida. Punkterna 229 och 230 har också granskats
särskilt med länkar till artikel 180.1–2 och bland annat EBA/GL/2017/16
punkterna 73–81.

Utanför kapitlen om principer och kreditrisk finns ett automatiskt urval av befintliga artikellänkar i löptext.
Kontrollera alltid led, tillämpningsområde och lydelse i originalet. För källor som
saknas i läsaren används externa länkar som kräver nätåtkomst.

`app/lasning/ecb.js` och filerna `app/lasning/ecb-*.js` hör till
ECB:s juniutgåva 2026. Kontrollera kapitelgränser, punktnummer, fotnoter,
avsnittstabeller, källversioner och alla redaktionella samband mot originalet
vid utgåvebyte. Varje härledd koppling måste få en egen motivering.
Kör `python -B tests/irk_sources.py` för att kontrollera mål, filter, omvända
länkar, jämförelse och Word både online och offline.

## Kontroller

Kör `python -B tests/gemensamt.py` med Playwright och Chrome för att köra
det gemensamma provet i `tests/run.js` utan handpåläggning. Kör det efter varje
ändring av läsaren eller länkarna. För att följa provet i en webbläsare:
starta `python tests/serve.py` från projektmappen. Öppna
http://127.0.0.1:8272/tests/ i en separat testprofil. Använd inga riktiga
anteckningar. Sidan testar de sju CRR-lydelserna, sökindex på två språk,
korshänvisningar, bilaga I, jämförelse och läspositioner. Den skickar den
genererade offlinefilen till den egna lokala testservern i minnet och kör
filen med alla nätverksanrop spärrade. Kontrollera att sidan visar KLART.

Etapp 1 den 12 december 2026 rättar sökindex och hänvisningar, inklusive
EBA/GL/2017/16 och intervall mellan punkter. Länkarna till antagen RTS är
redaktionella jämförelser. Kontrollera alltid bestämmelsens sakliga räckvidd.

## Läsvyer och EUT-material

Etapp 2 den 12 december 2026 inför citat på vald nivå, sparade och delbara
läsvyer, sökfilter och verktyg för två läsrutor. Sök med exempelvis
`fallissemang NÄRA/10 definition OR obestånd -koncern`. Länkarna begränsas
till källor, språk, versioner och läsvy. De innehåller inga sökord eller anteckningar.
Automatiken Följ i RTS väljer första bakåthänvisningen, utan relevansbedömning.

`python tools/eut.py ../eut-cache` bygger det daterade EUT-tillägget från EUR-Lex.
Ange en katalog med originalen som argument för att återanvända filer.
Kontrollen jämför skälens och artiklarnas normaliserade text med HTML-källan.
Originalens SHA-256 och adresser finns i tilläggspaketet.

## IRK-frågor och arbetsmaterial

I etapp 3 tillkommer åtta temakartor, källkedjor och ett avgränsat register
med fem EBA-frågesvar samt material från ECB, FI och riksdagen. Det ursprungliga registret i
data/fordjupning-2026-12-12.json innehåller egna sammanfattningar och länkar.
Öppna Verktyg och sedan Källkedjor vid en bestämmelse. Välj Om och sedan
Kvalitetsrapport för en lokal kontroll av vald lydelse. Träffar på äldre
bestämmelser och tänkbara olänkade ord är granskningsunderlag.

Arbetsytor och anteckningar har varsin lokal säkerhetskopia. Import av en
arbetsyta ska aldrig ersätta befintliga anteckningar. Läsaren har ett val
för utdrag utan egna texter. Testet jämför innehållet i två genererade
Word-filer och återläser båda slagen av säkerhetskopia med fiktiva uppgifter.

## Datum och källkontroll

Datum väljer en av sju konsolideringar av CRR och växlar de 15 ändrade
punkterna samt avsnittsrubriken i EBA/GL/2016/07 vid 19 oktober 2026.
Tidigare än 9 januari 2024 saknas CRR i läsaren. Övriga dokument finns i
en utgåva. Datumvyn varnar vid luckor och länkar till original och kommande
regler. Val av konsolidering avgör inte om en enskild regel ska tillämpas.
Regeltext, tolkning och utkast måste kontrolleras var för sig.

När du väljer ett frågedatum visar förhandsvisningar och fästa
bestämmelser vilken utgåva texten kommer från. Om läsaren saknar rätt
lydelse markeras texten som referensmaterial redan i artikelförslagen
och sökträffarna. I tvåkällsvyn görs kontrollen för varje ruta. En
avvikande CRR-lydelse och ett datum efter senaste källkontroll ger
separata besked. En varning om saknad lydelse innebär inte i sig att
den enskilda bestämmelsen har ändrats.

CRR och CRD byter lydelse på ändringsdagen utan att läsaren väljer datum.
Från den 11 januari 2027 visar CRD de tre ändrade och sexton nya artiklarna
i den löpande texten, i innehållsförteckningen och i sökningen. Den äldre
lydelsen kan fällas ut under varje ändrad artikel och märks i citat, rutor
och Word. Länkar till `#dcrd-47` går till den gällande texten. Anteckningar
och citat följer inte med till den nya lydelsen. Ett sparat val av
CRR-lydelse gäller tills nästa lydelse träder i kraft. Kör
`python -B tests/lydelsebyte.py`, som simulerar dagarna före och efter bytet.

Kör `python -B tests/datumvarningar.py` med Playwright och Chrome för
att kontrollera förhandsvisning, sökning, språkbyte och fästa kort på
lokal webbserver och i den hämtade offlinefilen utan nät.

Paketet i data/2026-12-12/ innehåller en förteckning med kontrollsummor,
komprimerade texter, innehållsförteckning, metadata och versionsdata.
Språkdelen begärs med HTTP Range. Om servern skickar hela arkivet tar
läsaren bara ut och kontrollerar det angivna avsnittet. Offlinefilen
samlar alla delarna och gör inga anrop för att läsa bestämmelserna.

- python tools/package_data.py bygger modulerna. Använd ett nytt datum
  som argument och motsvarande daterade underlag vid källbyte.
- python tools/verify_data.py kontrollerar innehåll och kontrollsummor mot
  originalarkivet. Ändra katalog och källadresser vid byte av paket.
- python tools/check_sources.py jämför utgivarnas dokumentnummer, datum,
  länkar och utvalda avsnitt med det daterade kontrollunderlaget.
  Avvikelse och hämtningsfel kräver granskning. Kontrollen upptäcker
  inte varje ändring i en PDF eller en ny rättsakt utanför urvalet.
  Flaggan --ny-referens sparar en ny jämförelsegrund efter granskning.
  Ta en ny daterad kopia först. Skriptet publicerar aldrig ny rättstext.
- Testa via localhost eller HTTPS för åtkomst till webbläsarens kontroll
  av SHA-256. Kör webbprovet samt den genererade offlinefilen efter ändring.

## Språkkontroll den 12 december 2026

[Granskning 5.2](Granskning-5.2.md) redovisar språkparen, avvikelser i EBA:s original och begränsningar för externa utdrag. Kvalitetsrapporten räknar de adresserbara delarna för den valda lydelsen.

`data/gpd-2026-12-12.json` innehåller den svenska och engelska texten till EBA/GL/2017/16, källadresser och kontrollsummor för PDF-filerna. `app/boot.js` kontrollerar paketet och ersätter de äldre texterna före montering och offlineexport. Behåll tidigare paket vid uppdatering. Lägg till en ny daterad fil och uppdatera sökväg och kontrollsumma tillsammans. Kör `python tools/verify_data.py` och webbläsarproven ovan.

## Tabeller, formler och fotnoter den 12 december 2026

[Granskning 5.3](Granskning-5.3.md) beskriver källjämförelserna, rättelserna och begränsningarna. Tillägget `data/kontroll-5.3-2026-12-12.json` innehåller fotnoter och versionsbundna bilder. Fältet `body` innehåller gzip-komprimerad JSON i base64. Under `notes` finns index i `texts` per språk, utgåva och fotnots-id. Under `images` anges bildens position från noll i respektive artikel. Äldre källpaket är oförändrade. Kör den fullständiga webbläsarkontrollen för att jämföra alla sju CRR-lydelser med referensvärdena.

## Temakartor och slutprov den 12 december 2026

[Granskning 5.4 och 5.5](Granskning-5.4-5.5.md) redovisar den juridiska granskningen av huvudkartan och åtta fördjupningar samt resultaten av webb- och offlineproven. Aktiva fördjupningar och källkedjor finns i `data/fordjupning-5.4-2026-12-12.json`. Manifestet anger sökväg och kontrollsumma. Föregående paket finns kvar. Vid ändring ska testet kontrollera även hänvisningar som saknas i en äldre lydelse.

## Rättsfrågor den 12 december 2026

[Översikten](https://intenze1337.github.io/crr-rts-lasare/#rattsfragor) finns
under Lärobok om IRK i startsidans meny. De tidigare adresserna
`#temakartor`, `#tema-fragor` och `#tema-…` fungerar fortfarande.
Granskningskartan för CRR och 2022/439 finns kvar under Verktyg.

- `app/rattsfragor/guide.js` och `guide.css` bygger nio prövningsguider.
  De åtta kortare guiderna återanvänder de granskade avsnitten och källorna
  från paket 5.4. Varje kontrollfråga har egna svar, följdfrågor eller
  åtgärdsförslag. Under Källkedjor finns länkar på artikelnivå till
  rättsfrågor och läroboksavsnitt. De visar ett redaktionellt urval.
- [Ändring eller utvidgning](https://intenze1337.github.io/crr-rts-lasare/#tema-klassificering)
  avser ett riskklassificeringssystem åt gången. Användaren bedömer själv
  vilket kriterium som är uppfyllt. En grund per del kan anges. Guiden
  prövar inte om en uppgift har tillräckligt stöd i bevisningen.
  Beräkningen använder hela kronor och jämför före avrundning.
  Vid olika beräkningsnivåer kan det berörda områdets belopp anges separat
  på konsoliderad nivå. Nämnarna avser belopp före åtgärden.
  Tolkningen av 1,5 % och begränsningarna i källkontrollen framgår av
  [granskningen](Granskning-5.4-5.5.md). Artikel 3.4 i 529/2014 måste
  beaktas vid tvekan. Förslaget från mars 2026 har inte lagts in som regel.
- Valen finns bara i sidans minne tills man sparar en sammanställning
  i en arbetsyta eller hämtar en Word-fil. Arbetsytan sparar en ögonblicksbild
  av svaren som egen text och en läsvy med ett urval av källor.
  Vid återöppning visas rättskällorna. Svaren återställs inte som formulär.
  Läslänken innehåller bara hänvisningar, språk och versioner. Export med
  Bara rättskällor utelämnar svaren. Undvik verkliga ärendeuppgifter.
- Kör `python -B tests/rattsfragor.py` i en miljö med Playwright och
  Chrome. Testet använder tillfälliga profiler och läser den genererade
  Word-filen. Det körs också på smal skärm med simulerad pekinmatning
  och i en nedladdad fil med nätet avstängt. Tillägget `--public`
  testar samma flöden på GitHub Pages. Det gemensamma testet i
  `tests/run.js` kontrollerar även de 34 valbara kriteriernas hänvisningar
  till bilaga I i de sju läslägena för CRR.

## Tester och publicering

GitHub Pages ska visa grenen `gh-pages`. Varje ändring på main testas av arbetsflödet [Tester](https://github.com/IntenZe1337/crr-rts-lasare/actions/workflows/tester.yml), som kör `tools/verify_data.py` och proven i `tests/`. När alla är gröna flyttar jobbet **Publicera** `gh-pages` till samma commit, jämför webbplatsen med den testade versionen och öppnar den i Chromium och WebKit. Faller ett test ligger den tidigare versionen kvar. Publiceringen är gemensam för alla fyra kodförråden och beskrivs i [portalens dokumentation](https://github.com/IntenZe1337/bankrattsportalen/blob/main/dokument/drift.md). Flytta inte `gh-pages` för hand.

## Läsvyer och källkontroll, 15 december 2026

**Fortsätt läsa** återöppnar den senaste lokala läsvyn. Grundadressen
och `#start` öppnar alltid startsidan. Delningslänkar sparar positioner,
spaltbredd, språk, paneler, öppna rubrikgrupper och fästa enskilda
bestämmelser. En annan skärmbredd eller en ny rubrikstruktur kan påverka
placeringen. Bokmärken och sparade sökningar lagras i samma webbläsare
och ingår inte i länkarna eller i säkerhetskopian för anteckningar.
Citatsamlingen är tillfällig. Exportera den före omladdning.

**Jämför CRR-lydelser** jämför svenska textblock och markerar tänkbara
flyttar och omnumreringar. Kontrollera alltid punktindelning, formler,
tabeller och fotnoter i originalet. Listan över ändringsakter och datum
i `app/lasning/verktyg.js` ger stöd för kontroll mot EUT. Kopplingen
till varje enskilt led kräver en separat bedömning. Vid nya källpaket
ska även datumen, undantagen och länkarna i jämförelsen ses över.

## Uppslag, historiska träffar och citat, 15 december 2026

I **Artikel** går `CRR 147.2 c i)` och `CRR 147.2 c ii)` till skilda
underled. Skriv `EBA/GL/2026/05` för att se ändringspunkterna och deras
motsvarigheter i EBA/GL/2016/07. Uppslagen `EBA/GL/2026/05 punkt 22`
och `EBA/GL/2026/05 EN punkt 21` avser båda punkt 73 f. Numreringen
skiljer sig efter punkt 4. Se [svenska originalet, s. 7](https://eba.europa.eu/sites/default/files/2026-07/35b162ff-9373-4fdb-87f2-7b775e1c2cfd/Amending%20GL%20on%20Definition%20of%20Default%20%28EBA%20GL%202026%2005%29_SV.pdf#page=7)
och [engelska rapporten, s. 30](https://eba.europa.eu/sites/default/files/2026-05/35b162ff-9373-4fdb-87f2-7b775e1c2cfd/Amending%20Guidelines%20on%20definition%20of%20default.pdf#page=30).

Fritextsökning utgår från den lydelse som visas i respektive ruta.
Under **Läsmeny** kan du markera **Sök även i äldre lydelser** för att
få separata träffgrupper i CRR och riktlinjerna om fallissemang.
När du öppnar en äldre träff ser du vilken lydelse som används.

**Citera markering** känner igen äldre text i de utfällbara avsnitten
i riktlinjerna. Direktlänken använder den 18 oktober 2026 för att öppna
den äldre lydelsen. En markering som omfattar flera lydelser måste
delas upp i separata citat.

Kör `python tests/lydelser.py` med Playwright och Chrome för att testa
uppslag, träffgrupper, citat och Word-export i webbversionen och i en
nyhämtad offlinefil utan nät. Det gemensamma testet i `tests/run.js`
kontrollerar punkt- och leduppslag i samtliga sju CRR-läslägen.

## Citat och Word-export, 15 december 2026

**Hämta Word-fil** i citatdialogen ger ett enskilt citat med källa.
**Till Word** kopierar citatet till urklipp. Program som bara tar emot
ren text får en markering på bildens plats. I den hämtade Word-filen
ligger bilderna inbäddade i dokumentet. Formler som är bilder i källan
kan därför läsas utan nätanslutning men är inte redigerbara ekvationer.
Upphöjda och nedsänkta tecken i text återges med motsvarande formatering.
Ren text använder exempelvis ², ₀ eller _(BE).

Frågedatum och använd utgåva följer varje citat. Om rätt lydelse saknas
märks texten som referensmaterial även i citatsamling och Word-export.
Datumgränserna kommer från samma källförteckning som i läsarens datumvy.
En avvikande CRR-lydelse i en andra läsruta markeras särskilt.

Bildfilerna för artikel 153.1 kontrollerades den 15 december 2026 mot
EU:s publikationsbyrå, CELEX 02013R0575-20260626, på
[svenska](https://eur-lex.europa.eu/legal-content/SV/TXT/HTML/?uri=CELEX:02013R0575-20260626#art_153)
och [engelska](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02013R0575-20260626#art_153).
Den första formeln är en bild på svenska och text på engelska.
Språkversionernas olika sätt att skriva löptidsfaktorn b har behållits.

Kör `python tests/citat.py` med Playwright och Chrome i en separat
testmiljö. Provet använder urklipp och fiktiva anteckningar. Det läser
Word-filerna, jämför bildinnehåll och kontrollerar formatering och
datumvarningar både på lokal webbserver och i den hämtade offlinefilen.
Det gemensamma provet i `tests/run.js` jämför citatens bilder och
upphöjda och nedsänkta tecken med läsarens underlag i sju CRR-lydelser.

## Läsposition, fästa bestämmelser och engelska träffar, 15 december 2026

När du byter CRR-lydelse följer artikel, punkt och led med i respektive
läsruta. Adressen uppdateras samtidigt. Om ett led har utgått visas
närmaste tillgängliga överordnade nivå med ett meddelande. Om hela
artikeln saknas visas rättskällans början. Samma nummer i två lydelser
innebär inte i sig att innehållet är oförändrat.

En fäst bestämmelse har eget språk, egen lydelse och eget frågedatum.
**Gå till** öppnar bestämmelsen i den fästa lydelsen och i den ursprungliga
rutan om två källor fortfarande visas. Läslänkar och sparade vyer bevarar
dessa val. Äldre länkar utan språkval öppnar fästa bestämmelser på svenska
när det finns svensk text.

Välj en träff märkt **EN** för att öppna den engelska texten och markera
sökorden där. På smal skärm kan engelskan ligga under den svenska texten.
Använd **Träfflista** i den gemensamma sökningen eller gå tillbaka till
rutans sökfält för att se fler träffar. Sökorden ingår inte i läslänken.

Kör `python tests/navigering.py` med Playwright och Chrome för att
kontrollera byten av lydelse och plats, återöppnade bestämmelser och
engelska träffar på webbserver och i den hämtade offlinefilen utan nät.

## Versionsbundna anteckningar, 16 december 2026

Peka på en bestämmelse och tryck **N** eller välj **Anteckning** i en
förhandsvisning eller ett fäst kort. Kontrollera lydelsen ovanför textfältet.
Svensk och engelsk text delar anteckning för samma bestämmelse och lydelse.
Olika CRR-konsolideringar har egna anteckningar. För riktlinjerna om
fallissemang skiljs lydelserna före och från den 19 oktober 2026 åt.
Frågedatumet som sparades när anteckningen skrevs följer med vid redigering.

Välj **Anteckningar** för att se alla utgåvor. Tryck på hänvisningen för
att gå till den sparade lydelsen. **Exportera till Word** tar med varje
anteckning och den text som hör till den. **Word** i panelen med fästa
bestämmelser tar bara med anteckningar som hör till de fästa lydelserna.
Om en äldre uppgift om lydelse saknas kan du välja rätt utgåva under
**Redigera**. Tills dess visas anteckningen separat och exporteras med en
varning utan bifogad rättstext.

**Säkerhetskopiera** hämtar en lokal JSON-fil med alla anteckningar.
**Läs in säkerhetskopia** läser både äldre filer och version 2. Vid en
konflikt får du jämföra texterna och välja vilken du vill behålla.
Avbryter du förblir samtliga anteckningar orörda. Säkerhetskopian och
Word-filen innehåller egna texter. Läslänkar och nedladdade offlinefiler
innehåller inga anteckningar. Flytta dem separat med säkerhetskopian.

Första gången läser programmet tidigare anteckningar från `rl.notes`.
När du sparar används `rl.notes.v2`. Den gamla posten finns kvar som
reservkopia i webbläsaren och uppdateras inte. En radering i den nya
versionen påverkar alltså inte en eventuell äldre reservkopia. Vid
lagringsfel eller samtidiga ändringar i en annan flik visas ett meddelande
och texten i redigeringsfältet finns kvar.

Kör `python tests/anteckningar.py` med Playwright och Chrome. Provet
använder fiktiva texter i tillfälliga profiler på en lokal webbserver
och i en nyhämtad offlinefil med nätet avstängt.
## Läsposition, träffar och hänvisningar, 16 december 2026

- Bakåt och Framåt återställer den sparade läsvyn med frågedatum,
  språk, läspositioner och respektive CRR-lydelse. Vid ett avsiktligt
  val av en annan CRR-lydelse än frågedatumets behåller läslänken
  båda uppgifterna. Läsaren och citatet visar en varning.
- Sök exempelvis efter `CRR 178.1 andra stycket`. I numrerade punkter
  med entydiga styckegränser får varje stycke ett eget mål. Tillhörande
  led följer stycket. Vid oklar indelning, exempelvis i punkter med
  formler eller tabeller, visas närmaste nivå med en upplysning.
  Den engelska texten får styckemål när antalet stycken stämmer överens.
  I CRR 181.1 den 9 juli 2024 har den engelska konsolideringen tre fler
  stycken efter led j än den svenska. Läsaren varnar vid artikeln och
  i citaten och undviker automatisk styckekoppling där. Kontrollerat
  den 16 december 2026 mot EU:s publikationsbyrå, 02013R0575,
  09.07.2024, 017.001, [SV](https://publications.europa.eu/resource/cellar/7ef3b689-4935-11ef-acbc-01aa75ed71a1.0024.02/DOC_1#art_181)
  och [EN](https://publications.europa.eu/resource/cellar/7ef3b689-4935-11ef-acbc-01aa75ed71a1.0006.02/DOC_1#art_181).
  Fritext kan markera en fras över flera textdelar och länkar.
- **Hänvisas hit** kan avgränsas till exakt mål, överordnad punkt,
  hela artikeln eller intervall som omfattar målet. Välj först ett mål.
  Antalet avser unika källställen. Öppna den separata listan för äldre
  EBA-hänvisningar för att läsa dem med frågedatum 18 oktober 2026.
- Granskningskartan, **Avser CRR** och omvända hänvisningar använder
  samma intervall i vald lydelse. Indirekta träffar märks som intervall.
  Urvalet bygger på märkta länkar. Kontrollera alltid om bestämmelsen
  ger stöd för den aktuella slutsatsen.
- **Citat → Till arbetsyta** behåller språk, lydelse och datum. Vid
  markerat utdrag sparas även avgränsningen lokalt och i säkerhetskopian.
  Öppna posten för att återse utdraget. Kopierade läslänkar går till
  bestämmelsen. Båda Word-exporterna hämtar utdraget ur källtexten
  och varnar om det inte kan återfinnas. Äldre säkerhetskopior kan
  läsas in. Uppgifter som aldrig sparades kan inte återskapas.

Kör `python tests/precision.py` med Playwright och Chrome för att testa
webbversionen och en ny offlinefil utan nät. Med miljövariabeln
`ALL_EDITIONS=1` kontrolleras även de nio artikelintervallen från
2022/439 i samtliga sju CRR-lydelser i båda riktningarna och i kartan.

## Hänvisningar, frassökning och datumbyte den 16 december 2026

**Ändrad innebörd.** I [artikel 47 i 2022/439](https://eur-lex.europa.eu/eli/reg_del/2022/439/oj/swe)
och [EBA/GL/2017/16, punkt 147 a och e](https://eba.europa.eu/sites/default/files/documents/10180/2192133/610627eb-cedb-4025-bf43-db2cf9b0b90d/Guidelines%20on%20PD%20and%20LGD%20estimation%20%28EBA-GL-2017-16%29_SV.pdf)
står artikel 181.2 andra stycket. Länken går dit i samtliga lydelser.
I de båda inlagda CRR-lydelserna från 2024 står kravet på observationsperiod
där. Från den 1 januari 2025 har ett nytt stycke tillkommit och kravet
ändrats. Förhandsvisningen och det fästa kortet ger då separata vägar till
andra och tredje stycket. Se [förordning (EU) 2024/1623](https://eur-lex.europa.eu/eli/reg/2024/1623/oj/swe),
artikel 1 led 105 b ii–iii och artikel 2. Jämför
[9 juli 2024](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013R0575-20240709#art_181)
med [1 januari 2025](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013R0575-20250101#art_181).

De redaktionella anmärkningarna omfattar även ett urval av hänvisningar
till CRR 150.1 a–b, 164.4–5, 178.1 b och 180.2 e. Se samma ändringsakt,
artikel 1 leden 75 a, 90 c, 102 b och 104 b ii–iii. Kontrollen avser
de inlagda lydelserna. En fungerande länk säger inget om huruvida en
äldre bestämmelse fortfarande ger stöd för en viss slutsats.

**Exakta mål.** Läsaren tar med bestämningar före och efter en länk,
t.ex. ”punkt 78 i artikel 4.1” och ”artikel 178.1 andra stycket”.
Vid oklar indelning anges vilken överordnad nivå som visas. I CRR 11,
354 och 422 återges ”medartikel” som i det svenska originalet. Själva
hänvisningen är länkad efter kontroll mot den engelska texten.

**Sökning och läsposition.** Ett hårt blanksteg, en radbrytning vid
inklistring och flera blanksteg motsvarar ett mellanrum i en sökfras.
Vid datumbyte sparas det synliga textstället i vardera rutan innan
dialogen öppnas. Om målet saknas gäller samma reservregel som vid
ett manuellt byte av CRR-lydelse.

Kör `python tests/hanvisningar.py` med Playwright och Chrome. Testet
kontrollerar länkmål i sju CRR-lydelser, letar efter olänkade
artikelhänvisningar och prövar sökning, pekskärm, tangentbord och
den faktiskt synliga texten efter manuell skrollning och datumbyte.
Proven körs med lokal webbserver och hämtad offlinefil utan nät.

## Stycken och äldre IRK-hänvisningar den 17 december 2026

De 14 hänvisningar som tidigare stannade på en överordnad nivå i
styckekontrollen har fått mer precisa mål. Antalet avser förekomster med
CRR-lydelsen den 26 juni 2026 vald.

| Hänvisande bestämmelse | Mål i samma rättsakt | Antal |
| --- | --- | ---: |
| CRD 104a | 73 första stycket | 1 |
| CRR 124 | 125.2 och 126.2 första stycket | 2 |
| CRR 125.3 och 126.3 | 125.2 respektive 126.2 tredje stycket | 2 |
| CRR 325az.9 | 325bf.6 andra stycket | 1 |
| CRR 472.1 | 468.4 andra stycket | 1 |
| CRR 473a | 473a.1 andra stycket, hela uppräkningen eller endast led a | 6 |
| CRR 477a.2 b | 72e.4 andra stycket | 1 |

Prova `CRR 473a.1 andra stycket a` och `CRR 473a.1 andra stycket b` i
artikelfältet. Båda bokstäverna finns även i första stycket. Läsaren
skiljer på uppräkningarna och tar med formlerna för det valda ledet vid
export till Word. För komplexa stycken kontrolleras att text, tabeller
och formler har den granskade strukturen innan stycken får egna mål.

**Äldre rättslägen.** Vid [artikel 62.4 a i 2022/439](https://intenze1337.github.io/crr-rts-lasare/?v=20260626#d439-62-4-a)
står hänvisningen till CRR 154.4 d och e kvar. Från och med CRR-lydelsen
den 1 januari 2025 kan läsaren i förhandsvisningen jämföra med 147.5a d
och e och öppna den tidigare lydelsen. Se [2022/439](https://eur-lex.europa.eu/eli/reg_del/2022/439/oj/swe)
och [2024/1623](https://eur-lex.europa.eu/eli/reg/2024/1623/oj/swe),
artikel 1 leden 72 f och 79 d samt artikel 2. Även vid exempelvis
artikel 38 i 2022/439 finns en upplysning om modellkraven i CRR 174
andra stycket. Anmärkningarna gäller ett urval av äldre hänvisningar.
De hålls utanför källtexten och citaten.

- CRR 472.1 gäller åren 2014–2017. Jämför [artikel 468.4 den 19 juli 2016](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013R0575-20160719#art_468)
  med [2020/873](https://eur-lex.europa.eu/eli/reg/2020/873/oj/swe),
  artikel 1 led 6. Led 7 i samma artikel gäller 473a.
- I [artikel 7b i 529/2014](https://intenze1337.github.io/crr-rts-lasare/?v=20260626#d529-7b)
  finns ett separat historiskt fall. CRR 363.3 andra stycket saknas i
  de inlagda lydelserna från 2025. Förhandsvisningen länkar till de båda
  lydelserna från 2024 och till artikel 520a. Kontrollera vilken lydelse
  som ska tillämpas för marknadsrisk på frågedagen. Se även
  [2025/1496](https://eur-lex.europa.eu/eli/reg_del/2025/1496/oj/swe), artikel 1.

**Kontroll den 17 december 2026.** Svenska och engelska utdrag har
jämförts med EU:s publikationsbyrå för de sju inlagda CRR-lydelserna
och CRD den 11 juli 2026. Se exempelvis CRR den 26 juni 2026
([SV](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013R0575-20260626),
[EN](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02013R0575-20260626))
och CRD ([SV](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013L0036-20260711),
[EN](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02013L0036-20260711)).
Kör `python tests/hanvisningar.py` för mål, lydelseval och förhandsvisningar
och `python tests/citat.py` för formelbilder i Word. Båda provar även en
nyhämtad offlinefil utan nät.

## Uppslag, språk och citat den 19 december 2026

Läsarens kontrolltid för ändringar är fortfarande 2026-12-12. En senare
byggtid beskriver programmet. Kontrollera rättelser och ikraftträdande
i EUT och varje enskild tillämpningsbestämmelse i originalet.

Fokusera en hänvisning eller ett markerat begrepp för att läsa förhandsvisningen.
F2 går till knapparna i förhandsvisningen. Escape stänger och återför fokus.
På pekskärm räcker ett tryck. Sök också på till exempel
`handbok Focus box 6 led b` eller `CRD 48a`. En redaktionell jämförelse
markeras vid hänvisningar till äldre utkast. Se särskilt punkterna 31 och 35
i EBA/GL/2019/03, där artikel 3 i
[EBA/RTS/2018/04, s. 22](https://www.eba.europa.eu/sites/default/files/documents/10180/2459703/3136b895-0dfb-454f-8984-beddb888b8cc/EBA%20BS%202018%20xxx%20%28Final%20draft%20RTS%20on%20economic%20downturn%29_final%20%28002%29.pdf#page=22)
avser allvarlighetsgrad. Jämför [2021/930](https://eur-lex.europa.eu/eli/reg_del/2021/930/oj/swe)
artikel 1.2 b och artikel 3 om tidsspannet. Citatet behåller källans tryckta nummer.

CRD-fliken behåller huvudtexten och alla befintliga adresser för
[2026-07-11](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013L0036-20260711).
Välj jämförelsen i dokumenthuvudet för alla 206 artiklar och båda bilagorna i
[2027-01-11](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013L0036-20270111).
Jämförelsen har egna adresser, exempelvis `#crd2027-48a-1-a`,
`#crd2027-104a-1-st1` och `#crd2027-bI-0-1`. Språken går att jämföra och
vald nivå kan kopieras och exporteras. Välj 2027-01-11 som frågedatum
för att få jämförelsen först vid nummeruppslag. Huvudtextens ordinarie
fritextsökning och anteckningar avser fortfarande utgåvan från 2026.
Kontrollera äldre utgåvor, rättelser och tillämpningsdag hos utgivaren.

Kontrollera jämförelsen med `python tools/crd_comparison.py MAPP`.
Verktyget läser svenska och engelska XHTML-original från Publikationsbyrån
i filerna `dcrd-sv.html`, `dcrd-en.html`, `dcrd_20270111-sv.html` och
`dcrd_20270111-en.html`. Det jämför texten och kopplar fotnoter i
dokumentordning. 16 artiklar är nya och tre har en annan ordalydelse.
187 artiklar och två bilagor återanvänder kontrollerad text.
17 av dessa artiklar och bilaga I har nya notnummer. I jämförelsen används
respektive utgåvas fotnoter. Filen uppdateras endast med `--write`.
Vid uppdatering ska även kontrollsumman och filens versionsparameter
i `app/boot.js` stämmas av.

I Word får hela bestämmelser tabeller med rader och celler och källans
fotnotstexter efter citatet. Kontrollera alltid originalet före användning,
särskilt vid egna markeringar eller bilder i ren text. Äldre offlinefiler
behöver hämtas på nytt för att få ändringarna.

### Hänvisningar och externa utdrag

`app/lasning/hanvisningar.js` läser hänvisningar i svensk och engelsk löptext och
länkar bara till mål som finns. De granskade svenska länkarna i förordningarna och
riktlinjerna styr de engelska. Akter utanför läsaren visas med utdrag ur
`data/externa/`. Utgåvan för varje akt anges i `tools/externa.py`.

`python tests/hanvisningslankar.py` går igenom alla texter i båda språken. En
hänvisning utan mål ska stå med skäl i `tests/hanvisningar-utan-mal.json`. Räcker
texten inte för att bestämma målet läggs en granskad rad i
`app/lasning/granskade-hanvisningar.js`, med en not om källan avviker. Äldre utgåvor
skrivs `32009L0065@20130620`. EBA:s utkast i PDF hämtas av `tools/externa_pdf.py`. Behövs
nya utdrag, kör testet med `--behov behov.json` och sedan
`python tools/externa.py behov.json`.

#### Lydelsen när hänvisningen skrevs

Skäl, riktlinjer, handboken och ECB:s vägledning avser rättsakterna i den lydelse som gällde
när texten antogs. En hänvisning därifrån visar den lydelsen, med en knapp till den nuvarande.
En hänvisning i en bindande artikel följer den lydelse som läsaren visar, med en knapp till
den tidigare. Finns ingen skillnad står det i rutan.

Dagen för varje text och de delar som har ändrats senare står i `tools/lydelser.py`. Skriptet
jämför varje mål i dåtidens utgåva med de utgåvor som läsaren visar och skriver
`app/lasning/lydelser.js` och `tools/lydelser.json`. När en text eller en utgåva tillkommer:

    python tests/hanvisningslankar.py --mal mal.json
    python tools/lydelser.py mal.json
    python tools/externa.py behov.json

Behov.json är samma fil som ovan. `python tests/davarande.py` prövar rutorna på svenska och
engelska.

`python tests/olankade.py` söker fristående från länkkoden efter hänvisningar utan
länk. Träffar som inte är hänvisningar står med skäl i testets lista UNDANTAG.

### PDF-sidor från EBA

Från dokumentrubriken i handboken och riktlinjerna kan du öppna
maskinellt extraherad PDF-text, söka, kopiera och exportera en sida i taget.
Adresser som `#ebapdf-hval-en-4` använder PDF-sidans nummer från 1.
Kontrollera alltid text, formler och tabeller mot länken till originalsidan.
För EBA/GL/2026/05 och EBA/GL/2019/03 ingår den engelska riktlinjedelen
av respektive slutrapport. Ändringsriktlinjerna har egen punktnumrering.

Kontrollera underlaget med `python tools/eba_pages.py MAPP` och PyMuPDF.
Mappen ska innehålla de nio PDF-filer som anges i skriptet och
`manifest.json` med `url` och `sha256` för varje filnamn. Kör med
`--write` efter granskning för att bygga om `data/eba-sidor.json`.
Uppdatera då även kontrollsumma och version i `app/boot.js`.
