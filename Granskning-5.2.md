# Språkgranskning av IRK-läsaren · 12 december 2026

[Öppna punkt 33 a på svenska och engelska](https://intenze1337.github.io/crr-rts-lasare/?v=20260626&sv=1#gpd-33-0-a)

## Resultat

I de nio tvåspråkiga huvudtexterna har varje adresserbar artikel, punkt, bilaga, skäl och underindelning ett mål med motsvarande identitet, beteckning, ordning och överordnad punkt på det andra språket. Kontrollen avser läsarens indelning. Den kan missa gemensamma utelämnanden, fel i löptext, felaktiga översättningar och fel i tabeller och formler. Fotnoter, oadresserade textstycken och den engelskspråkiga valideringshandboken ingår inte i antalen.

| CRR-lydelse | Mål i CRR | Mål i alla tvåspråkiga huvudtexter | Avvikelser i indelningen |
|---|---:|---:|---:|
| 2024-01-09 | 6 971 | 11 000 | 0 |
| 2024-07-09 | 7 163 | 11 192 | 0 |
| 2025-01-01 | 7 632 | 11 661 | 0 |
| 2025-06-29 | 7 632 | 11 661 | 0 |
| 2026-01-01 | 7 632 | 11 661 | 0 |
| 2026-06-26 | 7 599 | 11 628 | 0 |
| 2027-01-01 | 7 646 | 11 675 | 0 |

Tabellen varierar endast CRR. Samma oförändrade mål återkommer på flera rader. Datumvalet har dessutom prövats på båda sidor om den 19 oktober 2026 för EBA:s riktlinjer om fallissemang. Före ändringen finns 208 mål och efter ändringen 211. Antalet avvikelser är noll i båda fallen.

## EBA/GL/2017/16

Kontrollen utgår från EBA:s [svenska riktlinjer](https://www.eba.europa.eu/sites/default/files/documents/10180/2192133/610627eb-cedb-4025-bf43-db2cf9b0b90d/Guidelines%20on%20PD%20and%20LGD%20estimation%20(EBA-GL-2017-16)_SV.pdf) och [engelska riktlinjer](https://www.eba.europa.eu/sites/default/files/documents/10180/2192133/f5a2e068-dc4b-4a0e-a10f-378b517ac19c/Guidelines%20on%20PD%20and%20LGD%20estimation%20(EBA-GL-2017-16)_EN.pdf) av den 23 april 2018. Punkt 9 anger tillämpning från den 1 januari 2021. Källpaketet innehåller 221 punkter och 239 underindelningar på vardera språket.

Samtliga engelska punkttexter jämfördes maskinellt mot textutdrag ur PDF-filen efter att sidhuvuden, fristående fotnotstext och blanktecken räknats bort. Vid den svenska kontrollen normaliserades även vissa skiljetecken och avstavningar. Avvikelser i numrering, styckegränser och hänvisningar kontrollerades särskilt.

- I punkterna 1–10 har bland annat fotnotsnumren, datumet och dokumentnumret i punkt 3 samt beteckningen ELBE i definitionerna rättats.
- I punkt 28 står det 575/2031 i den engelska PDF-filen och 575/2013 i den svenska. Lydelserna är bevarade. Förhandsvisningen förklarar varför länken går till CRR.
- I punkt 33 på s. 11 har båda språken a och b. Den tidigare engelska texten följde [slutrapporten på s. 56](https://www.eba.europa.eu/sites/default/files/documents/10180/2033363/6b062012-45d6-4655-af04-801d26493ed0/Guidelines%20on%20PD%20and%20LGD%20estimation%20%28EBA-GL-2017-16%29.pdf#page=56), som använder c och d.
- I punkterna 85 och 86 på s. 24–25 har slutstyckena skilts från led b på svenska respektive engelska. Ett citat av hela punkten tar fortfarande med slutstycket.
- I punkt 159 b följer de engelska romerska siffrorna originalets skrivsätt. I punkt 193 b iii var hänvisningen till i och ii felaktigt formaterad som ett eget underled. Den svenska hänvisningen i inledningen till punkt 193 anger artikel 54.1 a, den engelska artikel 54.1. Båda har bevarats. I punkt 196 b hänvisar den engelska utgåvan till punkt 59.

## Utdrag ur andra rättsakter

Av 189 utdrag har 175 samma adresserbara indelning. Följande 14 kräver särskild uppmärksamhet. De ingår inte i tabellen.

| Begränsning | CELEX och artikel |
|---|---|
| Engelsk text saknas i paketet | 31978L0660 art. 51, 31983L0349 art. 1, 2, 12 och 37, 32001L0024 art. 3, 32002L0092 art. 4 |
| Nummer kan avse olika delar. Engelsk förhandsvisning visar hela artikeln med förklaring | 31986L0635 art. 4 och 27, 32004L0039 art. 4 |
| Engelska texten har fler adresserbara led | 31986L0635 art. 35, 32002R1606 art. 5, 32014L0049 art. 2 och 6 |

## Upprepa kontrollen

Öppna **Kvalitetsrapport** för vald lydelse. [Webbläsarproven](tests/run.js) går igenom alla sju lydelser, testar medvetet felmärkt text och prövar även citat, språkbyte i två rutor, datumval och den hämtade offlinefilen utan nätåtkomst. [Paketkontrollen](tools/verify_data.py) granskar kontrollsummor, antal, ordning och interna mål i språkpaketet för PD och LGD.
