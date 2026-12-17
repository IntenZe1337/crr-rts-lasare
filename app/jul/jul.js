/* Jultema. Endast lokala texter, utan beroenden till läsarens källdata. */
window.irkJul = (() => {
  'use strict';
  const poems = [
    {
      title: "Kalibreringen",
      lines: ["”Ett fallissemang på hundra.”", "Åsa räknar. Hon får fem.", "”Bara otur”, säger tomten.", "”Varje jul sen nittiofem?”"],
      letter: [
        "Varje år har du satt sannolikheten för fallissemang till en procent i den här riskklassen. Och varje år har fem av hundra låntagare gått i fallissemang.",
        "Jag letade i din bok efter förklaringen till den där enda procenten.",
        "I marginalen stod ett ord. <em>Önskvärt.</em>"
      ]
    },
    {
      title: "LGD och julsläden",
      lines: ["”Noll i förlust”, spår modellen.", "Åsa läser slutnotan.", "”Släden täckte halva lånet.", "Tog ni även snön i pant?”"],
      letter: [
        "Jag ser att ni har skattat LGD till noll procent för lån med säkerhet i slädar.",
        "Av de senaste tio slädarna har ni sålt nio med förlust. Den tionde står fortfarande på parkeringen.",
        "Jag utgår från att ni har en förklaring."
      ]
    },
    {
      title: "Urvalet",
      lines: ["På det julkort Åsa får", "står ”Noll fallissemang i år!”", "”Var är de som gått omkull?”", "”Strukna för tydlighetens skull.”"],
      letter: [
        "När jag bad om alla som hade lån hos oss vid årets början fick jag listan över dem som fortfarande har lån hos oss i dag.",
        "Sex leksaksfabriker har gått i konkurs däremellan. Jag hittade dem på baksidan av julkortet.",
        "Vänd på kortet innan du räknar igen."
      ]
    },
    {
      title: "Oberoende validering",
      lines: ["”Vem byggde modellen?” sa Åsa.", "”Jag.” ”Och vem granskade den?”", "Tomten tog av sig skägget.", "”Vi har visst inte hälsat.”"],
      letter: [
        "Tack för de båda rapporterna. Jag ser att den som byggde modellen och den som validerade den har olika namn.",
        "Båda har dock skrivit <em>min modell</em> på första sidan.",
        "Nästa år vill jag gärna träffa er samtidigt."
      ]
    },
    {
      title: "Den nya datakällan",
      lines: ["”Dubbelt så många stygga?”", "Åsa granskar tomtens bok.", "”Samma regler. Ny källa.", "I år frågade vi syskonen.”"],
      letter: [
        "I fjol fick barnen själva berätta om sina bus. I år frågade du deras syskon. Jag vill gärna veta om fler bus har begåtts eller om fler har kommit fram.",
        "Jag har samma fråga om bankens nya register över fallissemang.",
        "Och min bror var faktiskt inte där när vasen gick sönder."
      ]
    },
    {
      title: "Tomtens kredit",
      lines: ["”Två tusen”, spår modellen.", "”Vid fallissemang?” frågar Åsa.", "”Ja, så såg det ut i juni.”", "”Vet modellen att det blir jul?”"],
      letter: [
        "I juni hade du utnyttjat 2 000 kronor av en kredit på 50 000 kronor.",
        "Er modell förutsätter att du inte kommer att utnyttja en enda krona till före ett eventuellt fallissemang.",
        "Jag har tagit del av dina kontoutdrag från de senaste fem jularna.",
        "Vi behöver prata om konverteringsfaktorn."
      ]
    },
    {
      title: "Stresstest av kreditportföljen",
      lines: ["Åsa prövar storm och is,", "hö till dubbelt marknadspris.", "”Kris?” sa renen utanför.", "”Det är så vi alltid kör.”"],
      letter: [
        "Jag har granskat ert stresstest för utlåningen till åkerierna i norr. I ert mest extrema scenario fördubblas såväl foderpriserna som sannolikheten för fallissemang.",
        "Rudolf kände genast igen både vädret och foderpriserna.",
        "Jag frågade honom vilket år han tänkte på.",
        "Han svarade <em>tisdag</em>."
      ]
    },
    {
      title: "Modelländringen",
      lines: ["”Bara en rad”, sa tomten,", "”har ändrats i vår modell.”", "”Och följden?” frågade Åsa.", "”Nu är även vargen snäll.”"],
      letter: [
        "Förr hamnade den som aldrig hade lämnat några uppgifter i riskklassen <em>okänd</em>. Nu hamnar han i den bästa klassen.",
        "Skicka mig gärna en lista över alla som fått en bättre riskklass av det skälet.",
        "Vargen har redan ringt och hört sig för om ett lån till ett hönshus."
      ]
    }
  ];
  let index;
  const card = document.createElement('figure');
  card.className = 'julkort';
  card.innerHTML = `
    <div role="img" aria-label="I skenet från ett stearinljus läser Åsa, en blond kvinna i röd sammetsklänning, tillsammans med gårdstomten. Katten sover vid boken." class="julbild"></div>
    <figcaption>
      <div class="julheadline"><svg class="julstar" viewBox="-54 -15 108 30" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-width=".7" d="M-54 0h33m42 0h33M-9-9 9 9m-18 0L9-9"/><path fill="currentColor" d="m0-14 2.4 11.6L13 0 2.4 2.4 0 14-2.4 2.4-13 0l10.6-2.4Z"/><circle fill="currentColor" r="1.5" cx="-18"/><circle fill="currentColor" r="1.5" cx="18"/></svg><span>Jultema</span></div>
      <div class="julval">
        <button type="button" aria-label="Föregående dikt" data-step="-1">‹</button>
        <label class="diktval">
          <span aria-hidden="true"></span>
          <select aria-label="Välj dikt"></select>
        </label>
        <button type="button" aria-label="Nästa dikt" data-step="1">›</button>
      </div>
      <blockquote aria-live="polite" aria-atomic="true"></blockquote>
      <button class="lasbrev" type="button" aria-controls="julbrev" aria-haspopup="dialog">
        <span class="wax" aria-hidden="true">Å</span><span>Läs Åsas svar</span>
      </button>
    </figcaption>`;
  const letter = document.createElement('dialog');
  letter.id = 'julbrev';
  letter.setAttribute('aria-labelledby', 'brevtitel');
  letter.innerHTML = `
    <form method="dialog"><button class="brevslut" type="submit" aria-label="Stäng brevet" autofocus>×</button></form>
    <div class="brevark">
      <header><svg class="julstar" viewBox="-54 -15 108 30" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-width=".7" d="M-54 0h33m42 0h33M-9-9 9 9m-18 0L9-9"/><path fill="currentColor" d="m0-14 2.4 11.6L13 0 2.4 2.4 0 14-2.4 2.4-13 0l10.6-2.4Z"/><circle fill="currentColor" r="1.5" cx="-18"/><circle fill="currentColor" r="1.5" cx="18"/></svg><span id="brevtitel">Åsas svar</span></header>
      <h2>Käre tomte,</h2>
      <div class="brevtext"></div>
      <footer><span>God jul!<br><b>Åsa</b></span><span class="wax" aria-hidden="true">Å</span></footer>
    </div>`;
  const selector = card.querySelector('select');
  poems.forEach(({title}, i) => selector.add(new Option((i + 1) + '. ' + title, i)));
  const input = document.getElementById('q');
  const example = input.placeholder;
  const mobile = matchMedia('(max-width: 930px)');
  const setExample = () => {
    input.placeholder = card.isConnected && mobile.matches ? 't.ex. CRR 178.1 b' : example;
  };
  mobile.addEventListener('change', setExample);

  function choose(i, store) {
    index = (i + poems.length) % poems.length;
    const poem = poems[index];
    selector.selectedIndex = index;
    card.querySelector('.diktval span').textContent = selector.selectedOptions[0].textContent;
    card.querySelector('blockquote').innerHTML = poem.lines.join('<br>');
    letter.querySelector('.brevtext').innerHTML = poem.letter.map(p => '<p>' + p + '</p>').join('');
    store.set('julnummer', String(index));
  }
  card.querySelector('.lasbrev').addEventListener('click', () => {
    letter.showModal();
    letter.scrollTop = 0;
  });
  letter.addEventListener('click', e => { if (e.target === letter) letter.close(); });

  // Bokornamenten är dekorativa. Rubriken förblir markerbar text.
  const ornament = `<svg class="julvinjett" aria-hidden="true" viewBox="0 0 110 40" fill="currentColor">
    <path d="M0 21q17 0 33-3c13-2 17 2 22 3-10-1-13-1-21 0-13 2-23 1-34 0Z"/>
    <path d="M22 20q13-5 24-1c9 4 6 11 15 11q9 0 10-10-7-15-17-12c-8 3-6 10-1 10s5-5 2-5m1 12q5-7 13-6" fill="none" stroke="currentColor" stroke-width="1.4"/>
    <path d="M38 17q-13-1-16-9 12 1 16 9Zm5 6q-8 9-16 7 4-6 16-7Zm17-14q-1-6-10-8 1 6 10 8Zm-1 24q-7 6-14 3 6-6 14-3Z"/>
    <path d="m82 0 2.3 14.5L93 9l-5.8 8.6L102 20l-14.8 2.4L93 31l-8.7-5.5L82 40l-2.3-14.5L71 31l5.8-8.6L62 20l14.8-2.4L71 9l8.7 5.5Z"/>
    <circle cx="107" cy="20" r="1.6"/><circle cx="14" cy="15" r="1.5"/><circle cx="21" cy="26" r="1.8"/>
  </svg>`.replace(/>\s+</g, '><');

  function dressTitle(active) {
    const title = document.querySelector('#doc-home .hero h1');
    if (!title || active === title.classList.contains('jultitel')) return;
    const label = title.textContent;
    title.classList.toggle('jultitel', active);
    if (!active) {
      title.textContent = label;
      return;
    }
    title.innerHTML = ornament + '<span></span>' + ornament;
    title.querySelector('span').textContent = label;
  }

  function render(store) {
    dressTitle(document.documentElement.dataset.theme === 'jul');
    const ring = document.querySelector('#doc-home .home-ring');
    if (!ring || document.documentElement.dataset.theme !== 'jul') {
      card.remove();
      letter.remove();
    } else {
      // Ett nytt besök visar nästa dikt. En omritning av startsidan behåller den valda.
      if (index === undefined) {
        const last = Number(store.get('julnummer', '-1'));
        choose(Number.isInteger(last) && last >= 0 && last < poems.length ? last + 1 : 0, store);
        selector.addEventListener('change', () => choose(selector.selectedIndex, store));
        card.querySelectorAll('[data-step]').forEach(button => {
          button.addEventListener('click', () => choose(index + Number(button.dataset.step), store));
        });
      }
      if (!card.isConnected) ring.after(card);
      if (!letter.isConnected) document.body.append(letter);
    }
    setExample();
  }
  return {render};
})();
