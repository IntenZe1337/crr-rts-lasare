# Hänvisningar i IRK-läsaren · 12 december 2026

[Öppna läsaren](https://intenze1337.github.io/crr-rts-lasare/#start) och välj **Kvalitetsrapport** för att se enskilda fall i den valda lydelsen. Rapporten omfattar de inlästa huvudtexterna, inklusive skäl och bilagor. Den visar ingen bedömning av om bestämmelsen stöder en viss rättslig slutsats.

## Resultat per konsolidering

| CRR från | Interna länkar och länkar till utdrag | Mål utan träff i någon inlagd lydelse | Mål utanför vald lydelse | Avvikelser eller förklaringar | Enheter med möjlig olänkad artikelhänvisning |
|---|---:|---:|---:|---:|---:|
| 2024-01-09 | 8 416 | 0 | 4 | 103 | 0 |
| 2024-07-09 | 8 545 | 0 | 29 | 109 | 0 |
| 2025-01-01 | 9 075 | 0 | 75 | 150 | 0 |
| 2025-06-29 | 9 071 | 0 | 75 | 150 | 0 |
| 2026-01-01 | 9 071 | 0 | 75 | 150 | 0 |
| 2026-06-26 | 9 041 | 0 | 77 | 150 | 0 |
| 2027-01-01 | 9 102 | 0 | 77 | 150 | 0 |

Samma länk kan återkomma i flera lydelser. Kolumnerna kan överlappa. Vid en hänvisning som bara går till närmaste nivå räknas själva länkmålet som träff. Den saknade underindelningen redovisas bland avvikelserna. Ett nummer som finns i en annan lydelse kan där avse en annan regel.

I lydelsen den 26 juni 2026 redovisades tidigare 72 mål utanför vald lydelse, 140 avvikelser eller förklaringar och 33 textenheter med möjliga olänkade artikelhänvisningar. Kontrollen omfattar nu också intervallens slutmål, redaktionella rättelser och fler källhänvisningar. Antalet länkar till en överordnad nivå på grund av saknad underindelning gick från 102 till 92 i den lydelsen och från 175 till 43 i lydelsen den 9 januari 2024.

## Granskade grupper

- **Fördragen och andra rättsakter.** Hänvisningar i skälen och i CRD har kopplats till rätt fördrag, EBA-förordningen, ESRB-förordningen eller annan angiven rättsakt. Vid gemensamma hänvisningar i CRD artiklarna 100 och 120 kan läsaren välja bland tre förordningar.
- **Äldre jämförelsetabeller.** Bilaga IV till CRR och bilaga II till CRD har 2 263 länkade artikeluttryck. Den första kolumnen hänvisar till respektive grundakt, de andra till direktiven 2006/48/EG och 2006/49/EG. Kontrollera vilken historisk lydelse som avses. Rubrikerna till artiklarna 50a–50d i ändringstexten i CRR artikel 520 är inte korshänvisningar.
- **Bilagor och uppräkningar.** Exempel är [CRR artikel 199](https://intenze1337.github.io/crr-rts-lasare/?v=20260626#crr-199) som hänvisar till punkterna 2 och 3 i bilaga I till CRD, och CRR artikel 428d som hänvisar till bilaga II till CRR. Felaktiga hänvisningar till den egna rättsaktens bilaga har också rättats i hänvisningar till värdepappersmarknadsdirektiven.
- **Historiska mål.** [CRR artikel 223 i lydelsen den 9 januari 2024](https://intenze1337.github.io/crr-rts-lasare/?v=20240109#crr-223) hänvisar till artikel 166.8–166.10. Båda ändpunkterna ska finnas innan ett intervall visas. Vid [artikel 57 i 2022/439](https://intenze1337.github.io/crr-rts-lasare/?v=20260626#d439-57) skiljer läsaren mellan lydelser med och utan artikel 153.3 i CRR. Hänvisningar till artikel 495.2 per den 31 december 2017 kräver en äldre lydelse än de sju inlagda.
- **Dokumentrubriker.** Vid byte av lydelse ska dokumentrubrikerna och deras länkar finnas kvar. Rubriken och fliktexten för [2021/930](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:32021R0930) hämtar nu hänvisningarna till artikel 181.1 b och artikel 182.1 b från EUT-rubriken.
- **Språk och numrering.** Den svenska ordalydelsen har bevarats. Förhandsvisningen förklarar bl.a. valet av artikel 16 i förordning 1093/2010 när äldre svensk CRR artikel 150.4 nämner 1093/2012. Vid CRR artikel 461a i januari 2024 saknas en numrerad punkt 1. I det fallet visas en väg till hela artikeln. Jämförelser mellan EBA:s äldre utkast och antagen RTS är redaktionella.

## Underlag och avgränsning

Granskningen utgår från de daterade källpaketen i [data](data/), inklusive svensk och engelsk text. Några kontrollkällor är [CRR på svenska](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013R0575-20240109), [CRR på engelska](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02013R0575-20240109), [CRD på svenska](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:02013L0036-20260711), [CRD på engelska](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02013L0036-20260711) och grundakterna [CRR](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:32013R0575) och [CRD](https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:32013L0036).

[Webbprovet](tests/run.js) kontrollerar länkmål, intervall, förklaringar och utvalda typfall. Den hämtade offlinefilen testades med nätverksanrop spärrade. Kontrollsummorna för söktexten per lydelse stämde före och efter ändringen. Externa länkar behöver nätåtkomst. Deras dokumentnummer och uppbyggnad har kontrollerats, utan individuell tillgänglighetskontroll av varje extern adress.

Sökningen efter olänkade hänvisningar identifierar uttryck med artikelnummer i huvudtexterna. Den kan missa förkortningar, uppräkningar och hänvisningar som är uppdelade över flera textelement. Fullständig språkgranskning och kontroll av PDF-återgivningen ligger utanför denna genomgång.
