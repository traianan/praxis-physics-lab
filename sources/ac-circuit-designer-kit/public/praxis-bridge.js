(() => {
  const translations = {
    'Ascunde antetul': 'Hide header', 'Arată antetul': 'Show header',
    'Cum folosești laboratorul': 'How to use the lab', 'Cum folosești trusa': 'How to use the kit',
    'Mod tablă': 'Whiteboard mode', 'Sunet activ': 'Sound on', 'Sunet inactiv': 'Sound off',
    'Bibliotecă': 'Library', 'Electricitate, magnetism și circuite': 'Electricity, magnetism and circuits',
    'Kit pentru circuite de curent alternativ': 'AC Circuit Kit',
    'Laborator interactiv de electrocinetică AC · Impedanță, rezonanță și defazaj · Măsurători automate în timp real': 'Interactive AC circuit lab · Impedance, resonance and phase shift · Real-time automatic measurements',
    'Laborator': 'Lab', 'Teorie': 'Theory', 'Grafice în timp real': 'Live charts',
    'Exerciții practice': 'Practice', 'Probleme rezolvate': 'Worked problems', 'Evaluare': 'Quiz',
    'Circuite model:': 'Circuit presets:', 'RLC serie': 'Series RLC', 'RLC paralel': 'Parallel RLC',
    'Circuit RC': 'RC circuit', 'Circuit RL': 'RL circuit', 'Tablă goală': 'Blank board',
    'Aspect: Realist': 'View: Realistic', 'Aspect: Schematic': 'View: Schematic',
    'Pauză flux': 'Pause animation', 'Pornește flux': 'Start animation', 'Pauză': 'Pause',
    'Pornește': 'Start', 'Resetează': 'Reset', 'Golește': 'Clear', 'Golește tabla': 'Clear board',
    'Reia testul': 'Retry quiz', 'Am înțeles': 'Got it', 'Trusa de scule': 'Toolbox',
    'Click / Trage': 'Tap / drag', 'Sursă AC': 'AC source', 'Rezistor': 'Resistor',
    'Bobină': 'Inductor', 'Condensator': 'Capacitor', 'Întrerupător': 'Switch',
    'Ampermetru': 'Ammeter', 'Voltmetru': 'Voltmeter', 'Osciloscop': 'Oscilloscope',
    'În serie (I_ef)': 'In series (I_rms)', 'În paralel (U_ef)': 'In parallel (U_rms)',
    'Dual-canal u(t), i(t)': 'Dual channel u(t), i(t)', 'Fir': 'Wire', 'Închis': 'Closed', 'Deschis': 'Open',
    'Selectează': 'Select', 'Inspectează sau comută K': 'Inspect or toggle K',
    'Conductor': 'Wire', 'Fir de legătură': 'Connecting wire', 'Rezistență R [Ω]': 'Resistance R [Ω]',
    'Inductanță L [mH]': 'Inductance L [mH]', 'Capacitate C [µF]': 'Capacitance C [µF]',
    'Comutator K': 'Switch K', 'Generator (U, f)': 'Generator (U, f)',
    'Sursă AC': 'AC source', 'Întrerupător': 'Switch', 'Aspect: Realist': 'View: realistic',
    'Rezonanță (f₀ = ': 'Resonance (f₀ = ', 'Rezonanță atinsă (f ≈ ': 'Resonance reached (f ≈ ',
    'Pauză flux': 'Pause animation', 'Pornește flux': 'Start animation',
    'Șterge elementul': 'Delete component', 'Tensiune efectivă (U)': 'RMS voltage (U)',
    'Frecvență (f)': 'Frequency (f)', 'Setează la rezonanță': 'Tune to resonance',
    'Măsurători circuit': 'Circuit measurements', 'Curent total (I)': 'Total current (I)',
    'Tensiune': 'Voltage', 'Valoare exactă:': 'Exact value:',
    'Modifică frecvența': 'Adjust frequency', 'Valoare': 'Value', 'Șterge': 'Delete',
    'Încarcă în Laborator': 'Load in lab', 'Construiește propriul circuit AC folosind trusa de scule': 'Build your own AC circuit with the Toolbox',
    'Selectează al doilea nod pentru a conecta:': 'Select the second node to connect:',
    'Mod Construire: apasă două noduri de pe tablă sau trage un element din Trusa de scule.': 'Build mode: tap two board nodes or drag a component from the Toolbox.',
    'Mod Selectare: apasă pe un element pentru a-i modifica valoarea în Inspector sau pe întrerupător pentru a-l comuta.': 'Select mode: tap a component to edit its value in the Inspector, or tap the switch to toggle it.',
    'Rezonanță atinsă la': 'Resonance reached at', 'Completează': 'answered',
    'Rezonanță': 'Resonance', 'Curentul': 'The current', 'întârzie (inductiv)': 'lags (inductive)',
    'MĂSURĂTORI AUTOMATE': 'AUTOMATIC MEASUREMENTS', 'Reactanță': 'Reactance',
    'Etichetă element': 'Component label', 'Setează la rezonanță': 'Tune to resonance',
    'Selectează un element din circuit (sursă, R, L, C, aparat de măsură) pentru a-i regla parametrii.': 'Select a circuit component (source, R, L, C, or meter) to adjust its parameters.',
    'Autoevaluare — Circuite de curent alternativ': 'Self-assessment — AC circuits',
    'Răspunsuri corecte:': 'Correct answers:', 'completate': 'answered',
    'Verifică': 'Check', 'Indiciu': 'Hint', 'Răspuns...': 'Answer...',
    'Încarcă în Laborator': 'Load in lab', 'Reia testul': 'Retry quiz',
    'Mai încearcă! Verifică unitățile de măsură (mH → H, µF → F).': 'Try again! Check the units (mH → H, µF → F).',
    'Corect!': 'Correct!',
    '1. Mărimi caracteristice în curent alternativ': '1. Key quantities in alternating current',
    'În regim sinusoidal, tensiunea și curentul variază periodic: u(t) = U_max·sin(ωt). Aparatele de măsură (voltmetrul, ampermetrul) afișează valorile efective (RMS), care produc același efect termic ca un curent continuu echivalent.': 'In sinusoidal steady state, voltage and current vary periodically: u(t) = U_max·sin(ωt). Measuring instruments (the voltmeter and ammeter) display RMS values, which produce the same heating effect as an equivalent direct current.',
    '2. Rezistorul, bobina și condensatorul în AC': '2. Resistor, inductor, and capacitor in AC',
    'Rezistorul nu introduce defazaj (φ = 0°). Bobina se opune variației curentului: tensiunea este în avans față de curent cu 90° (+π/2). Condensatorul se opune variației tensiunii: curentul este în avans față de tensiune cu 90° (−π/2).': 'A resistor introduces no phase shift (φ = 0°). An inductor opposes changes in current: voltage leads current by 90° (+π/2). A capacitor opposes changes in voltage: current leads voltage by 90° (−π/2).',
    '3. Impedanța și defazajul în circuitul RLC serie': '3. Impedance and phase shift in a series RLC circuit',
    'În circuitul RLC serie, același curent I trece prin toate elementele, iar tensiunile se compun fazorial (vectorial). Impedanța Z măsoară opoziția totală la trecerea curentului alternativ.': 'In a series RLC circuit, the same current I flows through every component, while the voltages add as phasors (vectors). Impedance Z measures the total opposition to alternating current.',
    '4. Rezonanța în circuitul RLC serie (rezonanță de tensiune)': '4. Resonance in a series RLC circuit (voltage resonance)',
    'La frecvența de rezonanță f₀, reactanțele devin egale (X_L = X_C) și se anulează reciproc. Impedanța este minimă (Z = R), curentul devine maxim (I_max = U/R), iar defazajul este zero (φ = 0°). Tensiunile pe bobină și condensator pot depăși tensiunea sursei!': 'At the resonance frequency f₀, the reactances are equal (X_L = X_C) and cancel each other. Impedance is at its minimum (Z = R), current is at its maximum (I_max = U/R), and the phase shift is zero (φ = 0°). The voltages across the inductor and capacitor can exceed the source voltage!',
    '5. Rezonanța în circuitul RLC paralel (rezonanță de curent)': '5. Resonance in a parallel RLC circuit (current resonance)',
    'În circuitul RLC paralel, tensiunea U este comună tuturor ramurilor. La frecvența f₀, curentul prin bobină și cel prin condensator sunt egali și în opoziție de fază (180°), compensându-se reciproc. Curentul total absorbit de la sursă este minim (I_min = U/R), iar impedanța echivalentă este maximă.': 'In a parallel RLC circuit, voltage U is the same across every branch. At frequency f₀, the inductor and capacitor currents are equal and 180° out of phase, so they cancel. The total current drawn from the source is at its minimum (I_min = U/R), while equivalent impedance is at its maximum.',
    '6. Puteri în curent alternativ': '6. Power in alternating current',
    'Puterea activă P se transformă în lucru mecanic sau căldură pe rezistor. Puterea reactivă Q reprezintă schimbul oscilant de energie cu câmpul magnetic al bobinei și cel electric al condensatorului. Factorul de putere cos φ arată eficiența energetică.': 'Active power P is converted into mechanical work or heat in the resistor. Reactive power Q represents the oscillating energy exchange with the inductor’s magnetic field and the capacitor’s electric field. Power factor cos φ indicates energy efficiency.',
    'Un circuit RLC serie are R = 30 Ω, X_L = 70 Ω și X_C = 30 Ω. Calculează impedanța totală Z.': 'A series RLC circuit has R = 30 Ω, X_L = 70 Ω, and X_C = 30 Ω. Calculate the total impedance Z.',
    'Reactanța totală este X = X_L − X_C, apoi aplică Z = √(R² + X²).': 'First find the net reactance X = X_L − X_C, then apply Z = √(R² + X²).',
    'X = 70 − 30 = 40 Ω. Z = √(30² + 40²) = √(900 + 1600) = 50 Ω.': 'X = 70 − 30 = 40 Ω. Z = √(30² + 40²) = √(900 + 1600) = 50 Ω.',
    'Un circuit conține L = 100 mH (0,1 H) și C = 100 µF. Calculează frecvența de rezonanță f₀.': 'A circuit contains L = 100 mH (0.1 H) and C = 100 µF. Calculate the resonance frequency f₀.',
    'Folosește f₀ = 1 / (2π√(LC)). Transformă 100 µF = 10⁻⁴ F.': 'Use f₀ = 1 / (2π√(LC)). Convert 100 µF = 10⁻⁴ F.',
    'LC = 0,1 · 10⁻⁴ = 10⁻⁵ s². √(LC) ≈ 3,162·10⁻³ s. f₀ = 1 / (2π · 3,162·10⁻³) ≈ 50,33 Hz.': 'LC = 0.1 · 10⁻⁴ = 10⁻⁵ s². √(LC) ≈ 3.162·10⁻³ s. f₀ = 1 / (2π · 3.162·10⁻³) ≈ 50.33 Hz.',
    'Un circuit RLC serie alimentat cu U = 12 V are R = 50 Ω și se află la rezonanță. Care este curentul I prin circuit?': 'A series RLC circuit supplied with U = 12 V has R = 50 Ω and is at resonance. What is the circuit current I?',
    'La rezonanța serie, Z = R.': 'At series resonance, Z = R.',
    'La rezonanță X_L = X_C, deci Z = R = 50 Ω. I = U / R = 12 / 50 = 0,24 A.': 'At resonance X_L = X_C, so Z = R = 50 Ω. I = U / R = 12 / 50 = 0.24 A.',
    'O bobină cu L = 0,2 H este alimentată la frecvența f = 50 Hz. Calculează reactanța inductivă X_L.': 'An inductor with L = 0.2 H is supplied at frequency f = 50 Hz. Calculate its inductive reactance X_L.',
    'Un circuit RLC paralel are U = 12 V, R = 60 Ω și este la rezonanță (I_L = I_C). Ce curent total I absoarbe de la sursă?': 'A parallel RLC circuit has U = 12 V, R = 60 Ω, and is at resonance (I_L = I_C). What total current I does it draw from the source?',
    'La rezonanța paralel, curenții reactivi se compensează, deci I_tot = I_R = U / R.': 'At parallel resonance, the reactive currents cancel, so I_tot = I_R = U / R.',
    'I_L și I_C sunt egali și în antifază, deci I_tot = U / R = 12 / 60 = 0,2 A.': 'I_L and I_C are equal and opposite in phase, so I_tot = U / R = 12 / 60 = 0.2 A.',
    'Un circuit are U = 20 V, I = 0,5 A și factorul de putere cos φ = 0,8. Calculează puterea activă P.': 'A circuit has U = 20 V, I = 0.5 A, and power factor cos φ = 0.8. Calculate the active power P.',
    'X_L = 2πfL.': 'X_L = 2πfL.', 'P = U · I · cos φ.': 'P = U · I · cos φ.',
    'P = 20 · 0,5 · 0,8 = 8 W.': 'P = 20 · 0.5 · 0.8 = 8 W.',
    'X_L = 2 · π · 50 · 0,2 = 20π ≈ 62,83 Ω.': 'X_L = 2 · π · 50 · 0.2 = 20π ≈ 62.83 Ω.',
    'Problema 1: Supratensiunea la rezonanță într-un circuit RLC serie': 'Problem 1: Voltage magnification at resonance in a series RLC circuit',
    'Un circuit RLC serie cu R = 50 Ω, L = 100 mH și C = 100 µF este alimentat de o sursă cu U = 12 V. Să se afle frecvența de rezonanță f₀, curentul la rezonanță I₀ și tensiunile pe bobină și condensator (U_L, U_C).': 'A series RLC circuit with R = 50 Ω, L = 100 mH, and C = 100 µF is supplied by a source with U = 12 V. Find the resonance frequency f₀, the current at resonance I₀, and the voltages across the inductor and capacitor (U_L, U_C).',
    '1. Frecvența de rezonanță: f₀ = 1 / (2π√(0,1 · 10⁻⁴)) ≈ 50,33 Hz.': '1. Resonance frequency: f₀ = 1 / (2π√(0.1 · 10⁻⁴)) ≈ 50.33 Hz.',
    '2. La rezonanță X_L = X_C = 2π · 50,33 · 0,1 ≈ 31,62 Ω, deci Z = R = 50 Ω.': '2. At resonance X_L = X_C = 2π · 50.33 · 0.1 ≈ 31.62 Ω, so Z = R = 50 Ω.',
    '3. Curentul maxim: I₀ = U / R = 12 / 50 = 0,24 A.': '3. Maximum current: I₀ = U / R = 12 / 50 = 0.24 A.',
    '4. Tensiunile reactive: U_L = U_C = I₀ · X_L = 0,24 · 31,62 ≈ 7,59 V (la rezistențe R mai mici, de ex. 20 Ω, U_L și U_C depășesc U_sursă!).': '4. Reactive voltages: U_L = U_C = I₀ · X_L = 0.24 · 31.62 ≈ 7.59 V (for smaller resistance values, e.g. R = 20 Ω, U_L and U_C exceed the source voltage!).',
    'Problema 2: Curenții pe ramuri în circuitul RLC paralel': 'Problem 2: Branch currents in a parallel RLC circuit',
    'Un circuit RLC paralel cu R = 60 Ω, L = 100 mH și C = 100 µF este alimentat la U = 12 V și f = 65 Hz. Determinați curenții pe fiecare ramură și curentul total.': 'A parallel RLC circuit with R = 60 Ω, L = 100 mH, and C = 100 µF is supplied at U = 12 V and f = 65 Hz. Find the current in each branch and the total current.',
    '1. Reactanțele la 65 Hz: X_L = 2π·65·0,1 ≈ 40,84 Ω; X_C = 1/(2π·65·10⁻⁴) ≈ 24,49 Ω.': '1. Reactances at 65 Hz: X_L = 2π·65·0.1 ≈ 40.84 Ω; X_C = 1/(2π·65·10⁻⁴) ≈ 24.49 Ω.',
    '2. Curenții pe ramuri: I_R = 12/60 = 0,20 A; I_L = 12/40,84 ≈ 0,29 A; I_C = 12/24,49 ≈ 0,49 A.': '2. Branch currents: I_R = 12/60 = 0.20 A; I_L = 12/40.84 ≈ 0.29 A; I_C = 12/24.49 ≈ 0.49 A.',
    '3. Curentul total: I_tot = √(I_R² + (I_C − I_L)²) = √(0,20² + 0,20²) ≈ 0,28 A (capacitiv, I_C > I_L).': '3. Total current: I_tot = √(I_R² + (I_C − I_L)²) = √(0.20² + 0.20²) ≈ 0.28 A (capacitive, I_C > I_L).',
    'Într-un circuit pur inductiv (doar o bobină ideală), care este defazajul dintre tensiune și curent?': 'In a purely inductive circuit (an ideal inductor only), what is the phase shift between voltage and current?',
    'Tensiunea și curentul sunt în fază (0°)': 'Voltage and current are in phase (0°)',
    'Tensiunea este în avans cu 90° față de curent': 'Voltage leads current by 90°',
    'Curentul este în avans cu 90° față de tensiune': 'Current leads voltage by 90°',
    'Bobina se opune variației curentului, deci tensiunea precede curentul cu +90° (π/2).': 'An inductor opposes changes in current, so voltage leads current by +90° (π/2).',
    'Ce se întâmplă cu curentul total într-un circuit RLC SERIE la frecvența de rezonanță f₀?': 'What happens to the total current in a series RLC circuit at resonance frequency f₀?',
    'Curentul devine minim': 'The current reaches its minimum', 'Curentul devine maxim (I = U/R)': 'The current reaches its maximum (I = U/R)',
    'Curentul devine zero': 'The current becomes zero',
    'La rezonanță serie X_L = X_C, impedanța scade la valoarea minimă Z = R, deci curentul este maxim.': 'At series resonance X_L = X_C, impedance falls to its minimum Z = R, so current is at its maximum.',
    'Ce se întâmplă cu impedanța echivalentă a unui circuit RLC PARALEL la rezonanță?': 'What happens to the equivalent impedance of a parallel RLC circuit at resonance?',
    'Impedanța este maximă (Z = R), iar curentul total este minim': 'Impedance is at its maximum (Z = R), and total current is at its minimum',
    'Impedanța este minimă (Z = 0)': 'Impedance is at its minimum (Z = 0)', 'Impedanța nu depinde de frecvență': 'Impedance does not depend on frequency',
    'La rezonanță paralel, I_L și I_C se compensează, curentul absorbit de la sursă este minim, iar Z este maxim.': 'At parallel resonance, I_L and I_C cancel; the current drawn from the source is at its minimum and Z is at its maximum.',
    'Cum variază reactanța capacitivă X_C atunci când frecvența f crește?': 'How does capacitive reactance X_C change as frequency f increases?',
    'Crește proporțional cu f': 'It increases in proportion to f', 'Rămâne constantă': 'It remains constant', 'Scade invers proporțional cu f': 'It decreases inversely with f',
    'X_C = 1 / (2πfC), deci la frecvențe înalte X_C devine foarte mică.': 'X_C = 1 / (2πfC), so X_C becomes very small at high frequencies.',
    'Care este valoarea factorului de putere cos φ la rezonanță?': 'What is the power factor cos φ at resonance?',
    'cos φ = 0': 'cos φ = 0', 'cos φ = 0,5': 'cos φ = 0.5', 'cos φ = 1': 'cos φ = 1',
    'La rezonanță, defazajul φ = 0°, deci cos 0° = 1 (toată puterea aparentă este putere activă).': 'At resonance, phase shift φ = 0°, so cos 0° = 1 (all apparent power is active power).',
    'Selectează al doilea nod': 'Select the second node', 'Mod Construire': 'Build mode',
    'Mod Selectare': 'Select mode', 'apăsa două noduri de pe tablă': 'tap two nodes on the board',
    'apasă două noduri de pe tablă': 'tap two nodes on the board', 'trage un element din Trusa de scule': 'drag a component from the Toolbox',
    'Rezonanță atinsă': 'Resonance reached', 'Măsurători circuit': 'Circuit measurements',
    'Curent total (I)': 'Total current (I)', 'Impedanță (Z)': 'Impedance (Z)',
    'Defazaj (Δφ)': 'Phase shift (Δφ)', 'Factor putere (cos φ)': 'Power factor (cos φ)',
    'Reactanță inductivă (X_L):': 'Inductive reactance (X_L):', 'Reactanță capacitivă (X_C):': 'Capacitive reactance (X_C):',
    'Frecvență rezonanță (f₀):': 'Resonance frequency (f₀):', 'Putere activă (P):': 'Active power (P):',
    'Putere reactivă (Q):': 'Reactive power (Q):', 'Putere aparentă (S):': 'Apparent power (S):',
    'Osciloscop dual-canal — u(t), i(t) & defazaj Δφ': 'Dual-channel oscilloscope — u(t), i(t) & phase shift Δφ',
    'Diagramă fazorială': 'Phasor diagram', 'Fazori rotitori U și I (unghi φ)': 'Rotating U and I phasors (angle φ)',
    'Selectează un element din circuit (sursă, R, L, C, aparat de măsură) pentru a-i regla parametrii.': 'Select a circuit component (source, R, L, C, or meter) to adjust its parameters.',
    'La rezonanță': 'At resonance', 'Circuit activ': 'Active circuit', 'Circuit deschis': 'Open circuit',
    'Tensiune': 'Voltage', 'Curent': 'Current', 'Valoare exactă:': 'Exact value:',
    'Autoevaluare — Circuite de curent alternativ': 'Self-assessment — AC circuits',
    'Răspunsuri corecte:': 'Correct answers:', 'completate': 'answered', 'Corect!': 'Correct!',
    'Mai încearcă! Verifică unitățile de măsură (mH → H, µF → F).': 'Try again! Check the units (mH → H, µF → F).',
    'Verifică': 'Check', 'Indiciu': 'Hint', 'Răspuns...': 'Answer...',
    'Încarcă în Laborator': 'Load in lab', 'Cum folosești Trusa de circuite AC': 'How to use the AC Circuit Kit',
    'Măsurători și Rezonanță:': 'Measurements and resonance:', 'Construiește liber:': 'Build a circuit:',
    'Circuite model:': 'Circuit presets:', 'Osciloscop & Fazori:': 'Oscilloscope & phasors:',
  };
  const reverse = Object.fromEntries(Object.entries(translations).map(([ro, en]) => [en, ro]));
  let language = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ro';

  function translate(value) {
    const table = language === 'en' ? translations : reverse;
    const trimmed = value.trim();
    if (table[trimmed]) return value.replace(trimmed, table[trimmed]);
    let updated = trimmed;
    const entries = Object.entries(table).sort((a, b) => b[0].length - a[0].length);
    for (const [from, to] of entries) {
      const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'gu');
      updated = updated.replace(pattern, (_, prefix) => prefix + to);
    }
    return updated === trimmed ? value : value.replace(trimmed, updated);
  }

  function apply(root = document.body) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (node.parentElement?.closest('input,textarea,[contenteditable="true"],code,pre,script,style')) continue;
      const next = translate(node.nodeValue || '');
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    for (const node of root.querySelectorAll?.('[title],[aria-label],[placeholder]') || []) {
      for (const attr of ['title', 'aria-label', 'placeholder']) {
        const value = node.getAttribute(attr);
        if (value) node.setAttribute(attr, translate(value));
      }
    }
  }

  function setLanguage(next) {
    language = next === 'en' ? 'en' : 'ro';
    document.documentElement.lang = language;
    apply();
  }

  window.addEventListener('message', event => {
    if (event.origin !== location.origin) return;
    if (event.data?.type === 'praxis-kit-state') {
      setLanguage(event.data.lang);
      document.documentElement.dataset.praxisWhiteboard = event.data.boardMode ? 'true' : 'false';
      window.dispatchEvent(new CustomEvent('praxis-board-mode', { detail: { enabled: !!event.data.boardMode } }));
      window.dispatchEvent(new CustomEvent('praxis-sound-state', { detail: { enabled: !!event.data.soundEnabled } }));
    }
    if (event.data?.type === 'praxis-kit-language') setLanguage(event.data.lang);
  });
  window.addEventListener('praxis-kit-language-change', event => {
    language = event.detail?.lang === 'en' ? 'en' : 'ro';
    document.documentElement.lang = language;
    apply();
  });
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') {
        if (language !== 'en') continue;
        const node = record.target;
        const value = node.nodeValue || '';
        const trimmed = value.trim();
        const translated = translations[trimmed];
        if (translated) node.nodeValue = value.replace(trimmed, translated);
      } else for (const added of record.addedNodes) if (added.nodeType === 1) apply(added);
    }
  });
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  window.addEventListener('DOMContentLoaded', () => { document.documentElement.lang = language; apply(); });
})();
