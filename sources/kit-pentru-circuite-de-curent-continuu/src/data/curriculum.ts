import { CircuitComponent, CircuitSolution } from '../types/circuit';

export interface QuickCheckItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LabMission {
  id: string;
  title: string;
  difficulty: string;
  goal: string;
  hint: string;
  suggestedPresetId: string;
  validate: (
    components: CircuitComponent[],
    solution: CircuitSolution
  ) => { passed: boolean; feedback: string };
}

export interface NumericExercise {
  id: string;
  topic: string;
  statement: string;
  unit: string;
  expectedValue: number;
  tolerance: number;
  hint: string;
  solutionSteps: string[];
}

export interface SolvedProblem {
  id: string;
  title: string;
  topic: string;
  statement: string;
  given: string[];
  required: string;
  steps: string[];
  finalAnswer: string;
  presetId: string;
}

export interface EvaluationQuestion {
  id: string;
  category: 'Legea lui Ohm' | 'Legile lui Kirchhoff' | 'Grupări' | 'Instrumente & Putere';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUICK_CHECKS: QuickCheckItem[] = [
  {
    id: 'qc-1',
    question:
      'Dacă dublăm rezistența unui rezistor menținând tensiunea la borne constantă, cum se modifică intensitatea curentului?',
    options: [
      'Se dublează',
      'Scade la jumătate',
      'Rămâne constantă',
      'Crește de patru ori',
    ],
    correctIndex: 1,
    explanation:
      'Conform legii lui Ohm pe o porțiune de circuit (I = U / R), intensitatea este invers proporțională cu rezistența la tensiune constantă.',
  },
  {
    id: 'qc-2',
    question:
      'Într-un nod de circuit intră curenții I₁ = 2.4 A și I₂ = 1.6 A, iar din nod iese curentul I₃. Care este valoarea lui I₃?',
    options: ['0.8 A', '2.0 A', '4.0 A', '3.8 A'],
    correctIndex: 2,
    explanation:
      'După Legea I a lui Kirchhoff (conservarea sarcinii electrice), ∑ I_intră = ∑ I_iese, deci I₃ = 2.4 + 1.6 = 4.0 A.',
  },
  {
    id: 'qc-3',
    question:
      'Cum se conectează corect un ampermetru și un voltmetru pentru a măsura curentul prin R și tensiunea la bornele lui R?',
    options: [
      'Ambele în paralel cu R',
      'Ampermetrul în paralel, voltmetrul în serie',
      'Ampermetrul în serie, voltmetrul în paralel cu R',
      'Ambele în serie cu sursa',
    ],
    correctIndex: 2,
    explanation:
      'Ampermetrul (rezistență internă foarte mică) se leagă în serie pentru a fi parcurs de același curent; voltmetrul (rezistență internă foarte mare) se leagă în paralel.',
  },
  {
    id: 'qc-4',
    question:
      'Când tensiunea la bornele unei surse reale (E, r) devine egală cu zero (scurtcircuit)?',
    options: [
      'Când întrerupătorul este deschis (I = 0)',
      'Când rezistența exterioară R → 0 Ω',
      'Când R = r',
      'Când R → ∞',
    ],
    correctIndex: 1,
    explanation:
      'Din U = E - I·r și I = E / (R + r), la scurtcircuit (R = 0) obținem I_sc = E / r și U = E - (E/r)·r = 0 V.',
  },
];

export const LAB_MISSIONS: LabMission[] = [
  {
    id: 'm1-ohm',
    title: 'Misiunea 1: Calibrare după Legea lui Ohm',
    difficulty: 'Nivel de bază',
    goal: 'Construiește un circuit simplu cu o sursă având E = 12 V (r = 0 Ω), un rezistor și un ampermetru, astfel încât ampermetrul să indice exact 0.50 A.',
    hint: 'Din I = E / R rezultă R = E / I = 12 V / 0.50 A = 24 Ω. Încarcă modelul „Legea lui Ohm” și asigură-te că întrerupătorul este închis.',
    suggestedPresetId: 'ohm-simplu',
    validate: (components, solution) => {
      if (solution.shortCircuit) {
        return { passed: false, feedback: 'Circuitul este în scurtcircuit.' };
      }
      const has12V = components.some(
        (c) =>
          c.type === 'source' &&
          Math.abs((c.emf ?? 0) - 12) < 0.1 &&
          Math.abs(c.resistance ?? 0) < 0.05
      );
      if (!has12V) {
        return {
          passed: false,
          feedback: 'Asigură-te că ai o sursă cu E = 12 V și r = 0 Ω.',
        };
      }
      const ammeters = components.filter((c) => c.type === 'ammeter');
      if (ammeters.length === 0) {
        return {
          passed: false,
          feedback: 'Adaugă un ampermetru în serie pentru a măsura curentul.',
        };
      }
      const match = ammeters.some(
        (a) => Math.abs((solution.components[a.id]?.currentAbs ?? 0) - 0.5) <= 0.02
      );
      if (!match) {
        const val = solution.components[ammeters[0].id]?.currentAbs ?? 0;
        return {
          passed: false,
          feedback: `Ampermetrul măsoară acum ${val.toFixed(2)} A. Ajustează rezistența R până ajungi la 0.50 A.`,
        };
      }
      return {
        passed: true,
        feedback:
          'Excelent! Ampermetrul indică 0.50 A, confirmând I = E / R = 12 V / 24 Ω.',
      };
    },
  },
  {
    id: 'm2-divizor',
    title: 'Misiunea 2: Divizorul de tensiune (4.0 V din 12 V)',
    difficulty: 'Nivel intermediar',
    goal: 'Folosind o sursă E = 12 V (r = 0 Ω) și două rezistoare în serie, obține pe unul dintre ele o cădere de tensiune de exact 4.00 V.',
    hint: 'La două rezistoare în serie, U₁ = E · R₁ / (R₁ + R₂). Dacă R₁ = 10 Ω și R₂ = 20 Ω, atunci U₁ = 12 · 10 / 30 = 4.00 V.',
    suggestedPresetId: 'serie',
    validate: (components, solution) => {
      if (solution.shortCircuit) {
        return { passed: false, feedback: 'Circuitul este în scurtcircuit.' };
      }
      const sources = components.filter(
        (c) => c.type === 'source' && Math.abs((c.emf ?? 0) - 12) < 0.2
      );
      const resistors = components.filter(
        (c) => c.type === 'resistor' || c.type === 'bulb'
      );
      if (sources.length === 0 || resistors.length < 2) {
        return {
          passed: false,
          feedback:
            'Ai nevoie de o sursă de 12 V și cel puțin două rezistoare conectate în circuit.',
        };
      }
      const has4V = resistors.some((r) => {
        const res = solution.components[r.id];
        return res && res.currentAbs > 0.01 && Math.abs(res.voltageAbs - 4) <= 0.15;
      });
      if (!has4V) {
        return {
          passed: false,
          feedback:
            'Niciun rezistor nu are încă tensiunea de 4.00 V la borne. Reglează raportul R₁ / R₂ = 1 / 2.',
        };
      }
      return {
        passed: true,
        feedback:
          'Corect! Ai realizat un divizor de tensiune 1:2, obținând 4.00 V pe primul rezistor și 8.00 V pe al doilea.',
      };
    },
  },
  {
    id: 'm3-paralel',
    title: 'Misiunea 3: Gruparea în paralel și Legea I Kirchhoff',
    difficulty: 'Nivel intermediar',
    goal: 'Alimentează două ramuri paralele (fiecare cu rezistență de 20 Ω) de la o sursă de 12 V (r = 0 Ω) astfel încât curentul total debitat de sursă să fie 1.20 A.',
    hint: 'Încarcă modelul „Rezistoare în paralel”, setează R₁ = 20 Ω și becul/rezistorul din a doua ramură la 20 Ω. Vei avea I₁ = 0.60 A, I₂ = 0.60 A, I_tot = 1.20 A.',
    suggestedPresetId: 'paralel',
    validate: (components, solution) => {
      if (solution.shortCircuit) {
        return { passed: false, feedback: 'Scurtcircuit detectat!' };
      }
      const has12V = components.some(
        (c) => c.type === 'source' && Math.abs((c.emf ?? 0) - 12) < 0.2
      );
      const loads = components.filter(
        (c) =>
          (c.type === 'resistor' || c.type === 'bulb') &&
          (solution.components[c.id]?.currentAbs ?? 0) > 0.1
      );
      if (!has12V || loads.length < 2) {
        return {
          passed: false,
          feedback:
            'Asigură-te că ai o sursă de 12 V și două ramuri active în paralel.',
        };
      }
      if (Math.abs(solution.totalCurrent - 1.2) > 0.04) {
        return {
          passed: false,
          feedback: `Curentul total este acum ${solution.totalCurrent.toFixed(2)} A. Reglează ambele ramuri la 20 Ω pentru a obține 1.20 A (R_ech = 10 Ω).`,
        };
      }
      return {
        passed: true,
        feedback:
          'Perfect! Rezistența echivalentă a celor două ramuri de 20 Ω în paralel este 10 Ω, iar curentul total este 1.20 A.',
      };
    },
  },
  {
    id: 'm4-wheatstone',
    title: 'Misiunea 4: Echilibrarea punții Wheatstone',
    difficulty: 'Nivel avansat',
    goal: 'În puntea Wheatstone alimentată de o sursă activă, reglează rezistențele brațelor astfel încât curentul prin ampermetrul central A₀ să devină 0.00 A.',
    hint: 'Condiția de echilibru a punții este R₁ · R₄ = R₂ · R₃. Pentru R₁ = 10 Ω, R₂ = 20 Ω, R₃ = 15 Ω, setează R₄ = 30 Ω.',
    suggestedPresetId: 'wheatstone',
    validate: (components, solution) => {
      if (solution.shortCircuit) {
        return { passed: false, feedback: 'Scurtcircuit detectat!' };
      }
      const resistors = components.filter((c) => c.type === 'resistor');
      const source = components.find((c) => c.type === 'source');
      const amm = components.find((c) => c.type === 'ammeter');
      if (!source || resistors.length < 4 || !amm) {
        return {
          passed: false,
          feedback:
            'Folosește modelul „Puntea Wheatstone” (1 sursă, 4 rezistoare și ampermetrul central A₀).',
        };
      }
      const sourceActive = (solution.components[source.id]?.currentAbs ?? 0) > 0.05;
      const bridgeI = solution.components[amm.id]?.currentAbs ?? 1;
      if (!sourceActive) {
        return {
          passed: false,
          feedback: 'Sursa nu debitează curent în punte.',
        };
      }
      if (bridgeI > 0.005) {
        return {
          passed: false,
          feedback: `Puntea este dezechilibrată: prin A₀ trece ${bridgeI.toFixed(3)} A. Verifică egalitatea R₁·R₄ = R₂·R₃.`,
        };
      }
      return {
        passed: true,
        feedback:
          'Felicitări! Puntea Wheatstone este în echilibru perfect: potențialele celor două noduri centrale sunt egale, deci I_A₀ = 0.00 A.',
      };
    },
  },
];

export const NUMERIC_EXERCISES: NumericExercise[] = [
  {
    id: 'ex-1',
    topic: 'Legea lui Ohm (circuit complet)',
    statement:
      'O baterie cu t.e.m. E = 9 V și rezistența internă r = 1 Ω alimentează un rezistor exterior R = 17 Ω. Calculează intensitatea curentului din circuit.',
    unit: 'A',
    expectedValue: 0.5,
    tolerance: 0.02,
    hint: 'Aplică formula I = E / (R + r).',
    solutionSteps: [
      'Date: E = 9 V, r = 1 Ω, R = 17 Ω.',
      'Rezistența totală a circuitului: R_tot = R + r = 17 + 1 = 18 Ω.',
      'I = E / (R + r) = 9 / 18 = 0.5 A.',
    ],
  },
  {
    id: 'ex-2',
    topic: 'Tensiunea la borne',
    statement:
      'Pentru același circuit (E = 9 V, r = 1 Ω, I = 0.5 A), ce tensiune măsoară un voltmetru ideal conectat la bornele bateriei?',
    unit: 'V',
    expectedValue: 8.5,
    tolerance: 0.05,
    hint: 'Folosește relația U = E - I · r (sau U = I · R).',
    solutionSteps: [
      'Căderea internă de tensiune este u = I · r = 0.5 · 1 = 0.5 V.',
      'Tensiunea la borne: U = E - I · r = 9 - 0.5 = 8.5 V.',
    ],
  },
  {
    id: 'ex-3',
    topic: 'Gruparea în paralel',
    statement:
      'Două rezistoare cu valorile R₁ = 30 Ω și R₂ = 60 Ω sunt conectate în paralel. Calculează rezistența echivalentă a grupării.',
    unit: 'Ω',
    expectedValue: 20,
    tolerance: 0.2,
    hint: 'Pentru două rezistoare în paralel, R_ech = (R₁ · R₂) / (R₁ + R₂).',
    solutionSteps: [
      '1 / R_ech = 1 / 30 + 1 / 60 = 3 / 60 = 1 / 20.',
      'R_ech = (30 · 60) / (30 + 60) = 1800 / 90 = 20 Ω.',
    ],
  },
  {
    id: 'ex-4',
    topic: 'Randamentul transferului de putere',
    statement:
      'O sursă cu rezistența internă r = 2 Ω alimentează o sarcină R = 8 Ω. Care este randamentul circuitului (în procente, %)?',
    unit: '%',
    expectedValue: 80,
    tolerance: 0.5,
    hint: 'Randamentul sursei este η = (R / (R + r)) · 100%.',
    solutionSteps: [
      'η = R / (R + r) = 8 / (8 + 2) = 8 / 10 = 0.80.',
      'Exprimat în procente: η = 80%.',
    ],
  },
  {
    id: 'ex-5',
    topic: 'Putere electrică disipată',
    statement:
      'Un bec cu rezistența R = 40 Ω este parcurs de un curent I = 0.5 A. Ce putere electrică disipă becul?',
    unit: 'W',
    expectedValue: 10,
    tolerance: 0.2,
    hint: 'Aplică formula P = I² · R.',
    solutionSteps: [
      'P = I² · R = (0.5)² · 40 = 0.25 · 40 = 10 W.',
    ],
  },
];

export const SOLVED_PROBLEMS: SolvedProblem[] = [
  {
    id: 'prob-1',
    title: 'Problema 1: Legea lui Ohm și căderea de tensiune',
    topic: 'Circuit simplu',
    statement:
      'O sursă cu E = 12 V și rezistență internă neglijabilă (r = 0 Ω) alimentează un rezistor R₁ = 24 Ω prin intermediul unui întrerupător închis K₁.',
    given: ['E = 12 V', 'r = 0 Ω', 'R₁ = 24 Ω'],
    required: 'Află curentul I măsurat de ampermetrul A₁, tensiunea U₁ și puterea P₁.',
    steps: [
      'Deoarece r = 0 Ω, tensiunea la bornele sursei este egală cu t.e.m.: U = E = 12 V.',
      'Aplicăm Legea lui Ohm pe rezistor: I = U / R₁ = 12 V / 24 Ω = 0.50 A.',
      'Puterea disipată pe rezistor: P₁ = U · I = 12 V · 0.50 A = 6.00 W (echivalent I² · R₁ = 0.25 · 24 = 6.00 W).',
    ],
    finalAnswer: 'I = 0.50 A, U₁ = 12.00 V, P₁ = 6.00 W',
    presetId: 'ohm-simplu',
  },
  {
    id: 'prob-2',
    title: 'Problema 2: Divizorul de tensiune (Legare în serie)',
    topic: 'Grupare serie',
    statement:
      'Două rezistoare R₁ = 10 Ω și R₂ = 20 Ω sunt legate în serie la o sursă ideală cu E = 12 V.',
    given: ['E = 12 V', 'R₁ = 10 Ω', 'R₂ = 20 Ω'],
    required: 'Determină rezistența echivalentă R_ech, curentul I și tensiunile U₁, U₂.',
    steps: [
      'În gruparea serie, rezistența echivalentă este suma rezistențelor: R_ech = R₁ + R₂ = 10 + 20 = 30 Ω.',
      'Curentul comun prin ambele rezistoare: I = E / R_ech = 12 / 30 = 0.40 A.',
      'Tensiunile pe fiecare rezistor: U₁ = I · R₁ = 0.40 · 10 = 4.00 V și U₂ = I · R₂ = 0.40 · 20 = 8.00 V.',
      'Verificare Legea II Kirchhoff: U₁ + U₂ = 4.00 + 8.00 = 12.00 V = E.',
    ],
    finalAnswer: 'R_ech = 30 Ω, I = 0.40 A, U₁ = 4.00 V, U₂ = 8.00 V',
    presetId: 'serie',
  },
  {
    id: 'prob-3',
    title: 'Problema 3: Rețea cu două surse (Legile lui Kirchhoff)',
    topic: 'Rețea Kirchhoff',
    statement:
      'În rețeaua cu două ochiuri: ramura stângă are E₁ = 12 V (r₁ = 1 Ω) și R₁ = 5 Ω; ramura dreaptă are E₂ = 9 V (r₂ = 1 Ω) și R₂ = 6 Ω; ramura centrală comună conține R₃ = 10 Ω.',
    given: [
      'E₁ = 12 V, R₁_tot = r₁ + R₁ = 6 Ω',
      'E₂ = 9 V, R₂_tot = r₂ + R₂ = 7 Ω',
      'R₃ = 10 Ω',
    ],
    required: 'Calculează curenții I₁, I₂ (ce intră în nodul superior) și curentul I₃ prin R₃.',
    steps: [
      'Legea I Kirchhoff în nodul superior: I₁ + I₂ = I₃.',
      'Legea II Kirchhoff pe ochiul stâng: E₁ = I₁ · (r₁ + R₁) + I₃ · R₃ ⇒ 12 = 6·I₁ + 10·I₃.',
      'Legea II Kirchhoff pe ochiul drept: E₂ = I₂ · (r₂ + R₂) + I₃ · R₃ ⇒ 9 = 7·I₂ + 10·I₃.',
      'Înlocuind I₃ = I₁ + I₂: 16·I₁ + 10·I₂ = 12 și 10·I₁ + 17·I₂ = 9.',
      'Rezolvând sistemul obținem: I₁ ≈ 0.66 A, I₂ ≈ 0.14 A, I₃ = I₁ + I₂ ≈ 0.80 A.',
    ],
    finalAnswer: 'I₁ ≈ 0.66 A, I₂ ≈ 0.14 A, I₃ ≈ 0.80 A',
    presetId: 'kirchhoff-2-ochiuri',
  },
  {
    id: 'prob-4',
    title: 'Problema 4: Ramificație în paralel cu bec',
    topic: 'Grupare paralel',
    statement:
      'Un rezistor R₁ = 20 Ω și un bec cu rezistența R_bec = 40 Ω sunt legate în paralel la o sursă ideală de 12 V.',
    given: ['E = 12 V', 'R₁ = 20 Ω', 'R_bec = 40 Ω'],
    required: 'Calculează curenții pe ramuri I₁, I₂ și curentul total I_tot.',
    steps: [
      'Tensiunea este aceeași pe ambele ramuri: U = 12 V.',
      'Curentul prin R₁: I₁ = 12 V / 20 Ω = 0.60 A.',
      'Curentul prin bec: I₂ = 12 V / 40 Ω = 0.30 A.',
      'Legea I Kirchhoff: I_tot = I₁ + I₂ = 0.60 + 0.30 = 0.90 A.',
    ],
    finalAnswer: 'I₁ = 0.60 A, I₂ = 0.30 A, I_tot = 0.90 A',
    presetId: 'paralel',
  },
];

export const EVALUATION_QUESTIONS: EvaluationQuestion[] = [
  {
    id: 'ev-1',
    category: 'Legea lui Ohm',
    question:
      'O sursă are t.e.m. E = 15 V și rezistența internă r = 1 Ω. Dacă la bornele ei legăm un rezistor R = 4 Ω, ce curent trece prin circuit?',
    options: ['3.75 A', '3.00 A', '15.0 A', '2.50 A'],
    correctIndex: 1,
    explanation: 'I = E / (R + r) = 15 / (4 + 1) = 15 / 5 = 3.00 A.',
  },
  {
    id: 'ev-2',
    category: 'Legea lui Ohm',
    question:
      'Când un întrerupător dintr-un circuit simplu este DESCHIS, ce tensiune indică un voltmetru ideal conectat la bornele bateriei (E = 12 V, r = 2 Ω)?',
    options: ['0 V', '6 V', '10 V', '12 V'],
    correctIndex: 3,
    explanation:
      'În circuit deschis I = 0 A, deci U = E - I·r = E = 12 V (tensiunea în gol este egală cu t.e.m.).',
  },
  {
    id: 'ev-3',
    category: 'Legile lui Kirchhoff',
    question:
      'Ce lege fizică fundamentală stă la baza primei legi a lui Kirchhoff (legea nodurilor)?',
    options: [
      'Conservarea impulsului',
      'Conservarea sarcinii electrice',
      'Conservarea masei',
      'Legea inducției electromagnetice',
    ],
    correctIndex: 1,
    explanation:
      'Sarcina electrică nu se acumulează și nu dispare într-un nod în regim staționar, deci suma curenților care intră este egală cu suma celor care ies.',
  },
  {
    id: 'ev-4',
    category: 'Legile lui Kirchhoff',
    question:
      'Într-un ochi de rețea parcurs într-un sens ales, o sursă are sensul t.e.m. opus sensului de parcurgere. Cum intră termenul ei în ecuația ∑ E_k = ∑ I_j·R_j?',
    options: [
      'Cu semnul plus (+E)',
      'Cu semnul minus (−E)',
      'Nu se ia în calcul',
      'Se înmulțește cu 2',
    ],
    correctIndex: 1,
    explanation:
      'Tensiunile electromotoare orientate în sensul de parcurgere ales au semnul (+), iar cele orientate invers au semnul (−).',
  },
  {
    id: 'ev-5',
    category: 'Grupări',
    question:
      'Trei rezistoare identice de 30 Ω fiecare sunt legate în paralel. Care este rezistența echivalentă?',
    options: ['90 Ω', '30 Ω', '15 Ω', '10 Ω'],
    correctIndex: 3,
    explanation: 'Pentru n rezistoare identice în paralel: R_ech = R / n = 30 / 3 = 10 Ω.',
  },
  {
    id: 'ev-6',
    category: 'Grupări',
    question:
      'În gruparea în serie a două rezistoare R₁ = 5 Ω și R₂ = 15 Ω, care mărimi sunt egale pentru ambele rezistoare?',
    options: [
      'Tensiunile la borne (U₁ = U₂)',
      'Intensitățile curenților (I₁ = I₂)',
      'Puterile disipate (P₁ = P₂)',
      'Căderile de tensiune sunt zero',
    ],
    correctIndex: 1,
    explanation:
      'Într-o ramură serie fără ramificații, același curent electric străbate toate componentele: I₁ = I₂.',
  },
  {
    id: 'ev-7',
    category: 'Instrumente & Putere',
    question:
      'Pentru a nu perturba circuitul măsurat, cum trebuie să fie rezistența internă a unui ampermetru ideal, respectiv a unui voltmetru ideal?',
    options: [
      'Ampermetrul: foarte mare; Voltmetrul: foarte mică',
      'Ambele foarte mari',
      'Ampermetrul: aproape zero; Voltmetrul: foarte mare',
      'Ambele egale cu 10 Ω',
    ],
    correctIndex: 2,
    explanation:
      'Ampermetrul în serie trebuie să aibă rezistență cât mai mică (r_A → 0), iar voltmetrul în paralel rezistență cât mai mare (R_V → ∞).',
  },
  {
    id: 'ev-8',
    category: 'Instrumente & Putere',
    question:
      'La ce valoare a rezistenței exterioare R o sursă reală (E, r) transferă puterea maximă către consumator?',
    options: ['R = 0 Ω', 'R = r', 'R = 2r', 'R → ∞'],
    correctIndex: 1,
    explanation:
      'Teorema transferului maxim de putere arată că P = E²·R / (R + r)² atinge maximul P_max = E² / (4r) când R = r.',
  },
];
