# CRR–RTS-läsaren

GitHub Pages serverar repot direkt. index.html är sidans skal.

- **app/reader.js** och **app/reader.css**: läsning, sökning, jämförelser,
  anteckningar och export.
- **app/temakartor.html** och **app/theme.css**: temakartor och utseende.
  **app/ring.webp** är startbilden.
- **app/boot.js**: monterar rättskällorna och kan skapa en fristående HTML-fil
  via **Hämta offlinefil**.
- **data/kalltexter-2026-12-03.txt**: oförändrad ögonblicksbild av den
  publicerade versionen från 3 december 2026. Programmet läser rättstexter,
  innehållsförteckningar, metadata och språkpaket ur ögonblicksbilden.
  Den inbyggda gamla appkoden körs inte. Ändra vanliga funktioner i app/,
  inte i ögonblicksbilden.

Vid en källuppdatering, använd en ny versionsmärkt ögonblicksbild och ändra
sökvägen i app/boot.js i samma commit. Kontrollera efteråt ett gammalt
artikelankare, en CRR-lydelse, en engelsk förhandsvisning och temakartan.
Starta lokalt med python3 -m http.server 8000 från rotmappen; öppna
http://localhost:8000. Att dubbelklicka på index.html laddar inte
det separata datapaketet. Använd i stället den hämtade offlinefilen vid
lokal användning utan server. Anteckningar lagras som tidigare per
webbplats och webbläsare; säkerhetskopiera före flytt till offlinefilen.

CRR-RTS-lasare.html bevaras som omdirigering med artikelankare.
 
## Kontroller

Starta `python tests/serve.py` från projektmappen. Öppna
http://127.0.0.1:8272/tests/ i en separat testprofil. Använd inga riktiga
anteckningar. Sidan testar de sju CRR-lydelserna, sökindex på två språk,
korshänvisningar, bilaga I, jämförelse och läspositioner. Den skickar den
genererade offlinefilen till den egna lokala testservern i minnet och kör
filen med alla nätverksanrop spärrade. Kontrollera att sidan visar KLART.

Etapp 1 den 12 december 2026 rättar sökindex och hänvisningar, inklusive
EBA/GL/2017/16 och intervall mellan punkter. Länkarna till antagen RTS är
redaktionella jämförelser. Kontrollera alltid bestämmelsens sakliga räckvidd.
