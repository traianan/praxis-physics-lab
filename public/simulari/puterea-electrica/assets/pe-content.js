/* Lecția „Puterea electrică" — conținut didactic (module, glosar, exemple, test) */
(function (global) {
  'use strict';
  const PE = global.PE = global.PE || {};

  const src = (E, r, rev) => ({ E, r, rev: !!rev });

  /* ---------------- Module ---------------- */
  // kind: 'lab' = folosește laboratorul (stânga: teorie + comenzi, dreapta: circuit / grafice)
  PE.MODULES = [
    {
      id: 'm1', kind: 'lab', tab: 'Concepte de bază',
      heading: 'Modulul 1: Ce este puterea electrică?',
      lead: 'Puterea electrică arată <b>cât de repede</b> transformă un circuit energia electrică în alte forme de energie (căldură, lumină, lucru mecanic).',
      goal: 'Închide întrerupătorul K și modifică E și R. Observă cum se schimbă produsul <b>P = U·I</b>.',
      preset: { mode: 'serie', sources: [src(12, 1)], R: 10, closed: false },
      view: 'circuit',
      theory: `
        <p>Când o sarcină electrică <i>q</i> trece prin consumator sub tensiunea <i>U</i>, câmpul electric efectuează lucrul mecanic <i>W = U·q = U·I·t</i>. Raportul dintre această energie și timp este puterea:</p>
        <div class="pe-formula">P = W / t = U · I <small>[P]<sub>SI</sub> = 1 W = 1 V · 1 A = 1 J/s</small></div>
        <ul>
          <li><b>1 kW</b> = 1000 W; <b>1 MW</b> = 10<sup>6</sup> W.</li>
          <li>Energia consumată se facturează în <b>kWh</b>: 1 kWh = 1000 W · 3600 s = 3,6·10<sup>6</sup> J.</li>
          <li>Pe un consumator se scriu <b>valorile nominale</b> (ex. 60 W / 230 V): puterea la tensiunea pentru care a fost construit.</li>
        </ul>
        <div class="pe-note">Atenție: puterea nu este „cât curent consumă" un aparat, ci câtă energie transformă în fiecare secundă.</div>`,
      check: {
        q: 'Un consumator alimentat la 12 V este parcurs de un curent de 2 A. Ce putere are?',
        opts: ['6 W', '24 W', '14 W', '0,17 W'], correct: 1,
        expl: 'P = U·I = 12 V · 2 A = 24 W.',
      },
    },
    {
      id: 'm2', kind: 'lab', tab: 'Bilanțul puterilor',
      heading: 'Modulul 2: Efectul Joule și bilanțul puterilor',
      lead: 'Sursa reală produce puterea <b>E·I</b>. O parte ajunge în circuitul exterior (<b>U·I</b>), restul se transformă în căldură în interiorul sursei (<b>r·I²</b>).',
      goal: 'Urmărește bara „Fluxul de putere" de sub schemă: verifică faptul că P<sub>total</sub> = P<sub>util</sub> + P<sub>intern</sub>.',
      preset: { mode: 'serie', sources: [src(12, 2)], R: 6, closed: true },
      view: 'circuit',
      theory: `
        <p><b>Legea Joule–Lenz:</b> căldura degajată într-un rezistor este <i>Q = I²·R·t</i>. Folosind legea lui Ohm (U = I·R), puterea pe un rezistor se poate scrie în trei forme echivalente:</p>
        <div class="pe-formula">P = U·I = I²·R = U² / R</div>
        <p>Pentru circuitul simplu, legea lui Ohm pentru întreg circuitul este <i>I = E / (R + r)</i>. Înmulțind <i>E = U + r·I</i> cu <i>I</i> obținem <b>bilanțul puterilor</b>:</p>
        <div class="pe-formula">E·I = U·I + r·I² <small>P<sub>total</sub> = P<sub>util</sub> + P<sub>intern</sub></small></div>
        <ul>
          <li><i>I²·R</i> se folosește când curentul este același (grupare serie).</li>
          <li><i>U²/R</i> se folosește când tensiunea este aceeași (grupare paralel, rețeaua de 230 V).</li>
        </ul>`,
      check: {
        q: 'O sursă cu E = 12 V și r = 1 Ω alimentează un rezistor R = 5 Ω. Ce putere se pierde în interiorul sursei?',
        opts: ['4 W', '20 W', '24 W', '2 W'], correct: 0,
        expl: 'I = E/(R+r) = 12/6 = 2 A, deci Pᵢₙₜ = r·I² = 1·4 = 4 W. (Pᵤ = 20 W, Pₜ = 24 W.)',
      },
    },
    {
      id: 'm3', kind: 'lab', tab: 'Transfer maxim și randament',
      heading: 'Modulul 3: Transferul maxim de putere și randamentul',
      lead: 'Puterea utilă depinde de rezistența de sarcină. Ea este <b>maximă când R = r</b>, dar atunci randamentul este doar 50%.',
      goal: 'Deschide tabul „Grafice P(R) și η(R)" și mută R până când punctul de funcționare ajunge în vârful curbei P<sub>util</sub>.',
      preset: { mode: 'serie', sources: [src(12, 3)], R: 12, closed: true },
      view: 'charts',
      theory: `
        <p>Puterea transferată sarcinii este:</p>
        <div class="pe-formula">P<sub>u</sub> = R·I² = E²·R / (R + r)²</div>
        <p>Funcția are un maxim pentru <b>R = r</b> (condiția de adaptare):</p>
        <div class="pe-formula">P<sub>max</sub> = E² / (4r)</div>
        <p><b>Randamentul</b> circuitului este raportul dintre puterea utilă și puterea totală:</p>
        <div class="pe-formula">η = P<sub>u</sub> / P<sub>total</sub> = U / E = R / (R + r)</div>
        <ul>
          <li>R ≪ r (aproape de scurtcircuit): curent mare, dar puterea utilă și randamentul sunt mici.</li>
          <li>R = r: putere utilă maximă, η = 50% — se folosește la amplificatoare, antene, difuzoare.</li>
          <li>R ≫ r: randament aproape 100%, putere mică — așa funcționează rețeaua electrică.</li>
        </ul>`,
      check: {
        q: 'O sursă are E = 12 V și r = 3 Ω. Care este puterea maximă pe care o poate transfera unui consumator?',
        opts: ['48 W', '24 W', '12 W', '36 W'], correct: 2,
        expl: 'Pₘₐₓ = E²/(4r) = 144/12 = 12 W, obținută pentru R = r = 3 Ω.',
      },
    },
    {
      id: 'm4', kind: 'lab', tab: 'Grupări de surse',
      heading: 'Modulul 4: Puterea în grupările de surse',
      lead: 'Gruparea surselor schimbă t.e.m. echivalentă E<sub>e</sub> și rezistența internă echivalentă r<sub>e</sub>, deci și puterea pe care o primește consumatorul.',
      goal: 'Adaugă surse, comută între <b>Serie</b> și <b>Paralel</b> și compară I, P<sub>u</sub> și η. Inversează o sursă (⇄) pentru gruparea în opoziție.',
      preset: { mode: 'paralel', sources: [src(12, 3), src(12, 3), src(12, 3)], R: 10, closed: true },
      view: 'circuit',
      theory: `
        <p><b>Serie</b> (n surse identice): <i>E<sub>s</sub> = n·E</i>, <i>r<sub>s</sub> = n·r</i>. În general, <i>E<sub>s</sub> = ΣE<sub>k</sub></i> (cu semn) și <i>r<sub>s</sub> = Σr<sub>k</sub></i>.</p>
        <p><b>Paralel</b> (n surse identice): <i>E<sub>p</sub> = E</i>, <i>r<sub>p</sub> = r / n</i>. Pentru surse diferite se aplică <b>teorema lui Millman</b>:</p>
        <div class="pe-formula">E<sub>p</sub> = Σ(E<sub>k</sub>/r<sub>k</sub>) / Σ(1/r<sub>k</sub>), &nbsp; 1/r<sub>p</sub> = Σ 1/r<sub>k</sub></div>
        <div class="pe-formula">I = E<sub>e</sub> / (R + r<sub>e</sub>), &nbsp; P<sub>u</sub> = R·I²</div>
        <ul>
          <li>Serie — avantajoasă când <b>R mare</b> (consumatorul are nevoie de tensiune).</li>
          <li>Paralel — avantajoasă când <b>R mic</b> (curent mare, fiecare sursă e mai puțin solicitată).</li>
          <li>Surse diferite în paralel: chiar cu K deschis apare un <b>curent de circulație</b> între surse, care le încălzește inutil!</li>
        </ul>`,
      check: {
        q: 'Patru surse identice (E = 6 V, r = 2 Ω) sunt legate în paralel. Care este rezistența internă echivalentă?',
        opts: ['8 Ω', '2 Ω', '0,5 Ω', '0,25 Ω'], correct: 2,
        expl: 'În paralel, rₚ = r/n = 2/4 = 0,5 Ω, iar Eₚ = 6 V.',
      },
    },
    { id: 'm5', kind: 'calc', tab: 'Calculator de puteri' },
    { id: 'm6', kind: 'examples', tab: 'Exemple practice' },
    { id: 'm7', kind: 'quiz', tab: 'Test final' },
  ];

  /* ---------------- Valori uzuale (repere rapide) ---------------- */
  PE.PRESETS = [
    { label: 'Baterie 9 V', cfg: { mode: 'serie', sources: [src(9, 1.5)], R: 30, closed: true } },
    { label: 'Acumulator auto', cfg: { mode: 'serie', sources: [src(12.6, 0.02)], R: 0.1, closed: true } },
    { label: 'Lanternă 3×1,5 V', cfg: { mode: 'serie', sources: [src(1.5, 0.3), src(1.5, 0.3), src(1.5, 0.3)], R: 4.5, closed: true } },
    { label: 'Adaptare R = r', cfg: { mode: 'serie', sources: [src(20, 8)], R: 8, closed: true } },
    { label: 'Opoziție 12 V / 9 V', cfg: { mode: 'serie', sources: [src(12, 1), src(9, 1, true)], R: 4, closed: true } },
    { label: 'Paralel inegal', cfg: { mode: 'paralel', sources: [src(12, 1), src(9, 1)], R: 6, closed: false } },
  ];

  /* ---------------- Misiuni ---------------- */
  PE.MISSIONS = [
    { id: 'close', text: 'Închide întrerupătorul K (din schemă sau din panou) și observă sensul curentului.', test: (s) => s.closed && Math.abs(s.I) > 0 },
    { id: 'p20', text: 'Obține o putere utilă de cel puțin 20 W pe rezistorul de sarcină.', test: (s) => s.Pu >= 20 },
    { id: 'pmax', text: 'Realizează transferul maxim de putere: R = rₑ (±5%), cu K închis.', test: (s) => s.closed && s.re > 0 && Math.abs(s.R - s.re) / s.re <= 0.05 && s.Pu > 0 },
    { id: 'eta90', text: 'Obține un randament η ≥ 90% cu K închis.', test: (s) => s.closed && s.eta >= 0.9 && s.Pu > 0 },
    { id: 'par3', text: 'Grupează cel puțin 3 surse în paralel și închide circuitul.', test: (s) => s.mode === 'paralel' && s.n >= 3 && s.closed },
    { id: 'export', text: 'Exportă datele simulate (CSV sau JSON).', test: () => false },
  ];

  /* ---------------- Glosar ---------------- */
  PE.GLOSSARY = [
    ['Putere electrică', 'P', 'Energia electrică transformată în unitatea de timp: P = W/t = U·I. Se măsoară în wați (W).'],
    ['Watt', 'W', 'Unitatea SI a puterii: 1 W = 1 J/s = 1 V·A.'],
    ['Kilowatt-oră', 'kWh', 'Energia consumată de un aparat de 1 kW în 1 oră: 1 kWh = 3,6·10⁶ J. Unitatea folosită la facturare.'],
    ['Energie electrică', 'W', 'Lucrul mecanic efectuat de câmpul electric la deplasarea sarcinilor: W = U·I·t.'],
    ['Tensiune electromotoare', 'E', 'Lucrul mecanic efectuat de sursă pentru a deplasa unitatea de sarcină pe întregul circuit. Egală cu tensiunea la borne în gol.'],
    ['Rezistență internă', 'r', 'Rezistența electrică a sursei înseși (electrolit, înfășurări). Produce pierderi r·I² și scade tensiunea la borne.'],
    ['Tensiune la borne', 'U', 'Tensiunea disponibilă circuitului exterior: U = E − r·I. Scade când curentul crește.'],
    ['Efectul Joule', 'Q = I²Rt', 'Încălzirea conductoarelor parcurse de curent electric. Stă la baza reșourilor, sigurențelor, becurilor cu incandescență.'],
    ['Putere utilă', 'Pᵤ', 'Puterea primită de consumator (circuitul exterior): Pᵤ = U·I = R·I².'],
    ['Putere totală', 'Pₜ', 'Puterea dezvoltată de sursă: Pₜ = E·I.'],
    ['Randament', 'η', 'Raportul dintre puterea utilă și puterea totală: η = Pᵤ/Pₜ = R/(R+r). Nu poate depăși 100%.'],
    ['Transfer maxim de putere', 'R = r', 'Condiția în care sursa transmite consumatorului cea mai mare putere posibilă: Pmax = E²/(4r), cu η = 50%.'],
    ['Curent de scurtcircuit', 'Isc', 'Curentul când bornele sursei sunt legate direct (R = 0): Isc = E/r. Periculos — sursa se încălzește puternic.'],
    ['Teorema lui Millman', 'Eₚ', 'Dă t.e.m. echivalentă a surselor legate în paralel: Eₚ = Σ(Eₖ/rₖ) / Σ(1/rₖ).'],
    ['Grupare în opoziție', '', 'Surse legate în serie cu polaritate inversă: t.e.m.-urile se scad, rezistențele interne se adună.'],
    ['Valori nominale', 'Pₙ, Uₙ', 'Valorile înscrise pe un aparat, pentru care funcționează normal. La altă tensiune puterea se schimbă: P = U²/R.'],
    ['Caracteristica externă', 'U(I)', 'Graficul tensiunii la borne în funcție de curent: dreaptă descrescătoare de la E (gol) la 0 (scurtcircuit).'],
    ['Ampermetru', 'A', 'Aparat care măsoară intensitatea curentului; se montează în serie, are rezistență foarte mică.'],
    ['Voltmetru', 'V', 'Aparat care măsoară tensiunea; se montează în paralel, are rezistență foarte mare.'],
    ['Wattmetru', 'W', 'Aparat care măsoară direct puterea electrică (combină o bobină de curent și una de tensiune).'],
  ];

  /* ---------------- Exemple practice ---------------- */
  PE.EXAMPLES = [
    {
      icon: 'kettle', title: 'Fierbătorul electric',
      text: 'Un fierbător are înscris 2000 W / 230 V și este folosit 6 minute pe zi. Prețul energiei este 1,30 lei/kWh.',
      ask: 'Aflați curentul, rezistența și costul lunar (30 de zile).',
      steps: [
        'Curentul nominal: <div class="pe-formula">I = P / U = 2000 / 230 ≈ 8,70 A</div>',
        'Rezistența elementului de încălzire: <div class="pe-formula">R = U² / P = 230² / 2000 ≈ 26,45 Ω</div>',
        'Energia zilnică: 6 min = 0,1 h ⇒ <div class="pe-formula">W = P·t = 2 kW · 0,1 h = 0,2 kWh</div>',
        'Costul lunar: <div class="pe-formula">30 · 0,2 kWh · 1,30 lei/kWh = 7,80 lei</div>',
      ],
    },
    {
      icon: 'bulb', title: 'Becul la tensiune scăzută',
      text: 'Un bec cu incandescență are valorile nominale 100 W / 230 V. Seara tensiunea în rețea scade la 207 V (−10%).',
      ask: 'Ce putere are becul acum? (presupunem R constantă)',
      steps: [
        'Rezistența becului din valorile nominale: <div class="pe-formula">R = Uₙ² / Pₙ = 230² / 100 = 529 Ω</div>',
        'Puterea la noua tensiune: <div class="pe-formula">P = U² / R = 207² / 529 ≈ 81 W</div>',
        'Concluzie: o scădere a tensiunii cu 10% reduce puterea cu ≈ 19%, pentru că P ~ U².',
      ],
    },
    {
      icon: 'flashlight', title: 'Lanterna cu 3 baterii',
      text: 'Trei baterii identice (E = 1,5 V, r = 0,3 Ω) sunt legate în serie și alimentează un bec cu R = 4,5 Ω.',
      ask: 'Calculați curentul, puterea becului și randamentul.',
      steps: [
        'Gruparea serie: <div class="pe-formula">Eₛ = 3·1,5 = 4,5 V, &nbsp; rₛ = 3·0,3 = 0,9 Ω</div>',
        'Curentul: <div class="pe-formula">I = Eₛ / (R + rₛ) = 4,5 / 5,4 ≈ 0,833 A</div>',
        'Puterea becului: <div class="pe-formula">Pᵤ = R·I² = 4,5 · 0,694 ≈ 3,13 W</div>',
        'Randamentul: <div class="pe-formula">η = R / (R + rₛ) = 4,5 / 5,4 ≈ 83%</div>',
      ],
      preset: { mode: 'serie', sources: [src(1.5, 0.3), src(1.5, 0.3), src(1.5, 0.3)], R: 4.5, closed: true },
    },
    {
      icon: 'speaker', title: 'Amplificator și difuzor',
      text: 'Ieșirea unui amplificator se comportă ca o sursă cu E = 20 V și r = 8 Ω. Avem difuzoare de 4 Ω, 8 Ω și 16 Ω.',
      ask: 'Care difuzor primește cea mai mare putere?',
      steps: [
        'R = 4 Ω: <div class="pe-formula">I = 20/12 ≈ 1,67 A, &nbsp; P = 4·1,67² ≈ 11,1 W</div>',
        'R = 8 Ω: <div class="pe-formula">I = 20/16 = 1,25 A, &nbsp; P = 8·1,25² = 12,5 W</div>',
        'R = 16 Ω: <div class="pe-formula">I = 20/24 ≈ 0,83 A, &nbsp; P = 16·0,83² ≈ 11,1 W</div>',
        'Difuzorul de 8 Ω (R = r) primește puterea maximă: P<sub>max</sub> = E²/4r = 12,5 W. Aceasta este „adaptarea de impedanță".',
      ],
      preset: { mode: 'serie', sources: [src(20, 8)], R: 8, closed: true },
    },
    {
      icon: 'sun', title: 'Baterii în paralel (sistem fotovoltaic)',
      text: 'Patru acumulatoare (E = 12 V, r = 2 Ω) sunt legate în paralel și alimentează un consumator de 5 Ω.',
      ask: 'Aflați curentul total, puterea utilă și curentul prin fiecare acumulator.',
      steps: [
        'Gruparea paralel: <div class="pe-formula">Eₚ = 12 V, &nbsp; rₚ = 2/4 = 0,5 Ω</div>',
        'Curentul total: <div class="pe-formula">I = 12 / 5,5 ≈ 2,18 A</div>',
        'Puterea utilă și randamentul: <div class="pe-formula">Pᵤ = 5·2,18² ≈ 23,8 W, &nbsp; η = 5/5,5 ≈ 91%</div>',
        'Fiecare acumulator dă doar I/4 ≈ 0,545 A — se încălzește mai puțin și durează mai mult.',
      ],
      preset: { mode: 'paralel', sources: [src(12, 2), src(12, 2), src(12, 2), src(12, 2)], R: 5, closed: true },
    },
    {
      icon: 'car', title: 'Pornirea motorului unui autoturism',
      text: 'Acumulatorul auto are E = 12,6 V și r = 0,02 Ω. Demarorul are, la pornire, R = 0,1 Ω.',
      ask: 'Ce curent absoarbe demarorul și ce tensiune rămâne la borne?',
      steps: [
        'Curentul: <div class="pe-formula">I = 12,6 / (0,1 + 0,02) = 105 A</div>',
        'Tensiunea la borne: <div class="pe-formula">U = E − r·I = 12,6 − 2,1 = 10,5 V</div>',
        'Puteri: <div class="pe-formula">Pᵤ = U·I ≈ 1103 W, &nbsp; P<sub>int</sub> = r·I² ≈ 221 W</div>',
        'De aceea farurile „pâlpâie" la pornire: tensiunea la borne scade brusc. Rezistența internă trebuie să fie foarte mică.',
      ],
      preset: { mode: 'serie', sources: [src(12.6, 0.02)], R: 0.1, closed: true },
    },
    {
      icon: 'phone', title: 'Încărcarea telefonului',
      text: 'Un încărcător furnizează 5 V și 2 A. Bateria telefonului are 3,85 V și 4000 mAh, iar randamentul încărcării este 85%.',
      ask: 'Cât durează aproximativ încărcarea completă?',
      steps: [
        'Puterea încărcătorului: <div class="pe-formula">P = U·I = 5 · 2 = 10 W</div>',
        'Energia stocată în baterie: <div class="pe-formula">W = 3,85 V · 4 Ah = 15,4 Wh</div>',
        'Puterea care ajunge în baterie: 10 W · 0,85 = 8,5 W, deci <div class="pe-formula">t = 15,4 / 8,5 ≈ 1,8 h ≈ 1 h 49 min</div>',
      ],
    },
    {
      icon: 'home', title: 'Consumul unei locuințe',
      text: 'Frigider 150 W (funcționează efectiv 10 h/zi), televizor 100 W (4 h/zi), 5 becuri LED de 10 W (5 h/zi), laptop 60 W (6 h/zi). Preț: 1,30 lei/kWh.',
      ask: 'Estimați factura lunară (30 de zile).',
      steps: [
        'Energia zilnică pe aparat: <div class="pe-formula">1,5 + 0,4 + 0,25 + 0,36 = 2,51 kWh/zi</div>',
        'Energia lunară: <div class="pe-formula">30 · 2,51 ≈ 75,3 kWh</div>',
        'Costul: <div class="pe-formula">75,3 · 1,30 ≈ 97,9 lei</div>',
        'Folosiți calculatorul (Modulul 5) pentru a încerca propriile aparate.',
      ],
    },
  ];

  /* ---------------- Test final ---------------- */
  // type: single | numeric | tf ; mod = modulul de recapitulat la greșeală
  // banca are 30 de întrebări; la fiecare încercare testul alege PE.QUIZ_SIZE dintre ele
  PE.QUIZ_SIZE = 14;
  PE.QUIZ = [
    { type: 'single', mod: 'm1', q: 'Care este unitatea de măsură a puterii electrice în SI?', opts: ['Joule (J)', 'Watt (W)', 'Kilowatt-oră (kWh)', 'Volt-ohm (V·Ω)'], a: 1, ex: 'Puterea se măsoară în wați: 1 W = 1 J/s. kWh este o unitate de energie.' },
    { type: 'single', mod: 'm1', q: 'Câți jouli are 1 kWh?', opts: ['1000 J', '3600 J', '3,6·10⁶ J', '3,6·10³ J'], a: 2, ex: '1 kWh = 1000 W · 3600 s = 3 600 000 J.' },
    { type: 'numeric', mod: 'm1', q: 'Un bec are valorile nominale 60 W / 230 V. Ce intensitate are curentul prin bec la funcționare normală?', unit: 'A', a: 60 / 230, tol: 0.03, ex: 'I = P/U = 60/230 ≈ 0,261 A.' },
    { type: 'single', mod: 'm2', q: 'Care relație exprimă corect puterea disipată de un rezistor R aflat sub tensiunea U?', opts: ['P = U·R', 'P = U²/R', 'P = U²·R', 'P = R/U'], a: 1, ex: 'P = U·I și I = U/R ⇒ P = U²/R.' },
    { type: 'tf', mod: 'm2', q: 'Dacă dublăm tensiunea la bornele unui rezistor, puterea disipată se dublează.', a: false, ex: 'Fals: P = U²/R, deci puterea crește de 4 ori.' },
    { type: 'numeric', mod: 'm2', q: 'O sursă cu E = 24 V și r = 2 Ω alimentează un rezistor R = 10 Ω. Ce putere utilă primește rezistorul?', unit: 'W', a: 40, tol: 0.02, ex: 'I = 24/12 = 2 A, Pᵤ = R·I² = 10·4 = 40 W.' },
    { type: 'numeric', mod: 'm3', q: 'O sursă cu E = 24 V și r = 2 Ω alimentează un rezistor R = 10 Ω. Care este randamentul circuitului (în %)?', unit: '%', a: 100 * 10 / 12, tol: 0.02, ex: 'η = R/(R+r) = 10/12 ≈ 83,3%.' },
    { type: 'single', mod: 'm3', q: 'Când transferă o sursă reală puterea maximă unui consumator?', opts: ['Când R = 0', 'Când R = r', 'Când R = 2r', 'Când R este foarte mare'], a: 1, ex: 'Puterea utilă E²R/(R+r)² are maximul pentru R = r.' },
    { type: 'single', mod: 'm3', q: 'Cât este randamentul circuitului în condiția de transfer maxim de putere?', opts: ['100%', '75%', '50%', '25%'], a: 2, ex: 'η = R/(R+r) = r/2r = 50%.' },
    { type: 'numeric', mod: 'm3', q: 'O sursă are E = 12 V și r = 0,5 Ω. Care este puterea maximă pe care o poate transfera?', unit: 'W', a: 72, tol: 0.02, ex: 'Pₘₐₓ = E²/(4r) = 144/2 = 72 W.' },
    { type: 'tf', mod: 'm3', q: 'În scurtcircuit (R = 0) puterea utilă este maximă, pentru că și curentul este maxim.', a: false, ex: 'Fals: Pᵤ = R·I² = 0 când R = 0. Toată puterea se disipă în sursă.' },
    { type: 'single', mod: 'm4', q: 'n surse identice (E, r) sunt legate în serie. Ce valori au t.e.m. și rezistența internă echivalente?', opts: ['nE și r/n', 'E și nr', 'nE și nr', 'E și r/n'], a: 2, ex: 'În serie t.e.m.-urile și rezistențele interne se adună: Eₛ = nE, rₛ = nr.' },
    { type: 'numeric', mod: 'm4', q: 'Trei surse identice (E = 9 V, r = 3 Ω) legate în paralel alimentează R = 4 Ω. Ce putere utilă primește R?', unit: 'W', a: 12.96, tol: 0.03, ex: 'Eₚ = 9 V, rₚ = 1 Ω, I = 9/5 = 1,8 A, Pᵤ = 4·1,8² = 12,96 W.' },
    { type: 'single', mod: 'm1', q: 'Un fierbător de 2 kW funcționează 30 de minute. Câtă energie consumă?', opts: ['60 kWh', '1 kWh', '0,5 kWh', '4 kWh'], a: 1, ex: 'W = P·t = 2 kW · 0,5 h = 1 kWh.' },
    // m1 — concepte de bază
    { type: 'numeric', mod: 'm1', q: 'Un aparat de 1500 W funcționează 4 ore. Cât costă energia consumată, dacă prețul este 1,30 lei/kWh?', unit: 'lei', a: 7.8, tol: 0.02, ex: 'W = P·t = 1,5 kW · 4 h = 6 kWh; cost = 6 · 1,30 = 7,80 lei.' },
    { type: 'single', mod: 'm1', q: 'Ce mărime măsoară contorul electric dintr-o locuință?', opts: ['Puterea electrică', 'Energia electrică', 'Intensitatea curentului', 'Tensiunea rețelei'], a: 1, ex: 'Contorul înregistrează energia consumată, în kWh — pe ea se face factura.' },
    { type: 'numeric', mod: 'm1', q: 'Un rezistor aflat sub tensiunea U = 12 V este parcurs de un curent I = 2 A. Ce putere disipă?', unit: 'W', a: 24, tol: 0.02, ex: 'P = U·I = 12 · 2 = 24 W.' },
    { type: 'tf', mod: 'm1', q: 'Kilowatt-ora (kWh) este o unitate de măsură a puterii.', a: false, ex: 'Fals: kWh este o unitate de energie (putere × timp). 1 kWh = 3,6·10⁶ J.' },
    // m2 — bilanțul puterilor
    { type: 'single', mod: 'm2', q: 'În bilanțul puterilor E·I = R·I² + r·I², ce reprezintă termenul r·I²?', opts: ['Puterea utilă a consumatorului', 'Puterea disipată în interiorul sursei', 'Puterea totală a sursei', 'Puterea consumată de ampermetru'], a: 1, ex: 'r·I² este puterea pierdută (transformată în căldură) pe rezistența internă a sursei.' },
    { type: 'numeric', mod: 'm2', q: 'O sursă cu E = 12 V și r = 1 Ω alimentează un rezistor R = 5 Ω. Ce putere se pierde în interiorul sursei?', unit: 'W', a: 4, tol: 0.02, ex: 'I = 12/(5 + 1) = 2 A; Pᵢₙₜ = r·I² = 1 · 4 = 4 W.' },
    { type: 'tf', mod: 'm2', q: 'Două rezistoare legate în serie sunt străbătute de același curent. Rezistorul cu rezistența mai mare disipă puterea mai mare.', a: true, ex: 'Adevărat: la curent comun, P = R·I², deci puterea crește cu R.' },
    { type: 'single', mod: 'm2', q: 'Două rezistoare legate în paralel au aceeași tensiune la borne. Care disipă puterea mai mare?', opts: ['Cel cu rezistența mai mare', 'Cel cu rezistența mai mică', 'Disipă puteri egale', 'Depinde de curentul total'], a: 1, ex: 'La tensiune comună, P = U²/R, deci rezistorul cu R mai mică disipă mai mult.' },
    { type: 'numeric', mod: 'm2', q: 'O sursă cu E = 9 V și r = 0,5 Ω debitează un curent I = 2 A. Ce tensiune există la bornele ei?', unit: 'V', a: 8, tol: 0.02, ex: 'U = E − r·I = 9 − 0,5 · 2 = 8 V.' },
    // m3 — transfer maxim și randament
    { type: 'numeric', mod: 'm3', q: 'O sursă are rezistența internă r = 2 Ω. Ce rezistență R trebuie conectată pentru ca randamentul să fie 80%?', unit: 'Ω', a: 8, tol: 0.02, ex: 'η = R/(R + r) = 0,8 ⇒ R = 4r = 8 Ω.' },
    { type: 'single', mod: 'm3', q: 'Ce se întâmplă când rezistența de sarcină devine foarte mare (R ≫ r)?', opts: ['Puterea utilă crește nelimitat', 'Randamentul tinde la 100%, iar puterea utilă tinde la 0', 'Randamentul tinde la 0', 'Curentul crește'], a: 1, ex: 'η = R/(R + r) → 1, dar I = E/(R + r) → 0, deci Pᵤ = R·I² ≈ E²/R → 0.' },
    // m4 — grupări de surse
    { type: 'numeric', mod: 'm4', q: 'Patru surse identice (E = 1,5 V, r = 0,5 Ω) legate în serie alimentează R = 4 Ω. Ce putere utilă primește R?', unit: 'W', a: 4, tol: 0.02, ex: 'Eₛ = 6 V, rₛ = 2 Ω, I = 6/(4 + 2) = 1 A, Pᵤ = 4 · 1² = 4 W.' },
    { type: 'single', mod: 'm4', q: 'Un consumator are rezistența mult mai mică decât rezistența internă a unei surse (R ≪ r). Ce grupare a n surse identice îi dă puterea mai mare?', opts: ['Gruparea serie', 'Gruparea paralel', 'Ambele dau aceeași putere', 'Niciuna nu modifică puterea'], a: 1, ex: 'În paralel rₚ = r/n scade, iar pentru R mic rezistența internă domină: curentul și puterea cresc.' },
    { type: 'tf', mod: 'm4', q: 'La gruparea în paralel a n surse identice, t.e.m. echivalentă este n·E.', a: false, ex: 'Fals: în paralel t.e.m. rămâne E; doar rezistența internă scade la r/n.' },
    { type: 'single', mod: 'm4', q: 'Două surse (E₁ = 12 V și E₂ = 9 V) sunt legate în serie, în opoziție. Cât este t.e.m. echivalentă?', opts: ['21 V', '3 V', '10,5 V', '0 V'], a: 1, ex: 'În opoziție t.e.m.-urile se scad: Eₑ = 12 − 9 = 3 V; rezistențele interne se adună în continuare.' },
    { type: 'numeric', mod: 'm4', q: 'Două surse legate în paralel: E₁ = 12 V, r₁ = 1 Ω și E₂ = 6 V, r₂ = 2 Ω. Cât este t.e.m. echivalentă (teorema lui Millman)?', unit: 'V', a: 10, tol: 0.02, ex: 'Eₑ = (12/1 + 6/2)/(1/1 + 1/2) = 15/1,5 = 10 V.' },
  ];

  /* ---------------- Diagrame explicative (ghid) ---------------- */
  PE.DIAGRAMS = {
    flow: `
<svg viewBox="0 0 420 170" role="img" aria-label="Diagrama fluxului de putere: puterea totală E·I se împarte în putere utilă U·I și pierderi interne r·I²">
  <defs><pattern id="pe-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#d9480f"/><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(255,255,255,.3)" stroke-width="3"/></pattern></defs>
  <rect x="10" y="40" width="110" height="90" rx="10" fill="#3b5bdb"/>
  <text x="65" y="80" text-anchor="middle" fill="#fff" font-size="13" font-weight="600">Sursa</text>
  <text x="65" y="99" text-anchor="middle" fill="#fff" font-size="12">Pₜ = E·I</text>
  <path d="M120 40 C 200 40, 200 30, 280 30 L 280 105 C 200 105, 200 110, 120 110 Z" fill="#00897b" opacity=".92"/>
  <path d="M120 112 C 190 112, 200 140, 280 140 L 280 160 C 200 160, 190 130, 120 130 Z" fill="url(#pe-hatch)"/>
  <rect x="282" y="30" width="128" height="75" rx="10" fill="#e6f4f1" stroke="#00897b"/>
  <text x="346" y="62" text-anchor="middle" font-size="12.5" font-weight="600" fill="#10231f">Consumator R</text>
  <text x="346" y="81" text-anchor="middle" font-size="12" fill="#10231f">Pᵤ = U·I = R·I²</text>
  <rect x="282" y="122" width="128" height="40" rx="10" fill="#fdeee6" stroke="#d9480f"/>
  <text x="346" y="140" text-anchor="middle" font-size="11.5" font-weight="600" fill="#10231f">Căldură în sursă</text>
  <text x="346" y="155" text-anchor="middle" font-size="11" fill="#10231f">P<tspan font-size="8" dy="2">int</tspan><tspan dy="-2"> = r·I²</tspan></text>
  <text x="200" y="20" text-anchor="middle" font-size="11" fill="#3d4f4b">E·I = U·I + r·I²</text>
</svg>`,
    curve: `
<svg viewBox="0 0 420 200" role="img" aria-label="Schița curbelor: puterea utilă are un maxim la R egal cu r, iar randamentul crește spre 100%">
  <line x1="40" y1="170" x2="405" y2="170" stroke="#9aa6a3"/><line x1="40" y1="170" x2="40" y2="15" stroke="#9aa6a3"/>
  <path d="M40 170 C 70 40, 110 35, 130 35 S 250 70, 400 125" fill="none" stroke="#00897b" stroke-width="2.4"/>
  <path d="M40 170 C 80 110, 110 98, 130 97 S 260 35, 400 28" fill="none" stroke="#3b5bdb" stroke-width="2.4" stroke-dasharray="6 4"/>
  <line x1="130" y1="35" x2="130" y2="170" stroke="#10231f" stroke-dasharray="3 3"/>
  <circle cx="130" cy="35" r="5" fill="#00897b" stroke="#fff" stroke-width="2"/>
  <circle cx="130" cy="97" r="5" fill="#3b5bdb" stroke="#fff" stroke-width="2"/>
  <text x="130" y="186" text-anchor="middle" font-size="11" fill="#10231f">R = r</text>
  <text x="400" y="186" text-anchor="end" font-size="11" fill="#3d4f4b">R →</text>
  <text x="138" y="28" font-size="11" fill="#10231f">Pₘₐₓ = E²/4r</text>
  <text x="138" y="112" font-size="11" fill="#10231f">η = 50%</text>
  <text x="330" y="118" font-size="11" fill="#00897b" font-weight="600">Pᵤ(R)</text>
  <text x="330" y="22" font-size="11" fill="#3b5bdb" font-weight="600">η(R) → 100%</text>
</svg>`,
    groups: `
<svg viewBox="0 0 420 150" role="img" aria-label="Comparație între gruparea serie și gruparea paralel a surselor identice">
  <text x="100" y="18" text-anchor="middle" font-size="12" font-weight="600" fill="#10231f">Serie</text>
  <g stroke="#e0701c" stroke-width="2" fill="none"><path d="M15 60 H40 M80 60 H120 M160 60 H185"/></g>
  <g><rect x="40" y="46" width="40" height="28" rx="4" fill="#fff" stroke="#5d6e6a" stroke-dasharray="3 2"/><line x1="56" y1="52" x2="56" y2="68" stroke="#10231f" stroke-width="2.5"/><line x1="64" y1="55" x2="64" y2="65" stroke="#10231f" stroke-width="4"/></g>
  <g><rect x="120" y="46" width="40" height="28" rx="4" fill="#fff" stroke="#5d6e6a" stroke-dasharray="3 2"/><line x1="136" y1="52" x2="136" y2="68" stroke="#10231f" stroke-width="2.5"/><line x1="144" y1="55" x2="144" y2="65" stroke="#10231f" stroke-width="4"/></g>
  <text x="100" y="100" text-anchor="middle" font-size="11.5" fill="#10231f">Eₛ = n·E</text>
  <text x="100" y="118" text-anchor="middle" font-size="11.5" fill="#10231f">rₛ = n·r</text>
  <text x="100" y="138" text-anchor="middle" font-size="10.5" fill="#3d4f4b">bun pentru R mare</text>
  <line x1="210" y1="10" x2="210" y2="145" stroke="#dfe5e3"/>
  <text x="315" y="18" text-anchor="middle" font-size="12" font-weight="600" fill="#10231f">Paralel</text>
  <g stroke="#e0701c" stroke-width="2" fill="none"><path d="M250 30 V80 M380 30 V80 M250 40 H295 M335 40 H380 M250 72 H295 M335 72 H380"/></g>
  <g><rect x="295" y="28" width="40" height="24" rx="4" fill="#fff" stroke="#5d6e6a" stroke-dasharray="3 2"/><line x1="311" y1="33" x2="311" y2="47" stroke="#10231f" stroke-width="2.5"/><line x1="319" y1="36" x2="319" y2="44" stroke="#10231f" stroke-width="4"/></g>
  <g><rect x="295" y="60" width="40" height="24" rx="4" fill="#fff" stroke="#5d6e6a" stroke-dasharray="3 2"/><line x1="311" y1="65" x2="311" y2="79" stroke="#10231f" stroke-width="2.5"/><line x1="319" y1="68" x2="319" y2="76" stroke="#10231f" stroke-width="4"/></g>
  <text x="315" y="104" text-anchor="middle" font-size="11.5" fill="#10231f">Eₚ = E</text>
  <text x="315" y="120" text-anchor="middle" font-size="11.5" fill="#10231f">rₚ = r / n</text>
  <text x="315" y="138" text-anchor="middle" font-size="10.5" fill="#3d4f4b">bun pentru R mic</text>
</svg>`,
  };

  PE.LINKS = [
    { label: 'Putere electrică — Wikipedia', url: 'https://ro.wikipedia.org/wiki/Putere_electric%C4%83' },
    { label: 'Efectul Joule–Lenz — Wikipedia', url: 'https://ro.wikipedia.org/wiki/Efectul_Joule-Lenz' },
    { label: 'Teorema lui Millman', url: 'https://en.wikipedia.org/wiki/Millman%27s_theorem' },
    { label: 'Transfer maxim de putere', url: 'https://en.wikipedia.org/wiki/Maximum_power_transfer_theorem' },
    { label: 'PhET: Kit de circuite (c.c.)', url: 'https://phet.colorado.edu/ro/simulations/circuit-construction-kit-dc' },
  ];
})(window);
