export interface AcousticMedium {
  id: string;
  name: string;
  speed: number; // m/s
  density: number; // kg/m^3
  description: string;
}

export const ACOUSTIC_MEDIA: AcousticMedium[] = [
  {
    id: 'aer',
    name: 'Aer (20 °C)',
    speed: 343,
    density: 1.21,
    description: 'Mediu gazos standard; propagare prin compresiuni și rarefieri.',
  },
  {
    id: 'apa',
    name: 'Apă de mare',
    speed: 1500,
    density: 1025,
    description: 'Viteza este de ~4,4 ori mai mare decât în aer; utilizată în sonar și ecografie.',
  },
  {
    id: 'otel',
    name: 'Oțel',
    speed: 5100,
    density: 7850,
    description: 'Mediu solid elastic cu rigiditate ridicată; utilizat în defectoscopia cu ultrasunete.',
  },
  {
    id: 'heliu',
    name: 'Heliu',
    speed: 965,
    density: 0.178,
    description: 'Gaz ușor în care viteza sunetului este mult mai mare decât în aer.',
  },
];

export interface TimbrePreset {
  id: string;
  name: string;
  harmonics: [number, number, number, number, number]; // H1..H5 relative weights (0..1)
  note: string;
}

export const TIMBRE_PRESETS: TimbrePreset[] = [
  {
    id: 'pur',
    name: 'Diapazon (sunet pur)',
    harmonics: [1.0, 0, 0, 0, 0],
    note: 'Conține exclusiv frecvența fundamentală, fără armonice superioare.',
  },
  {
    id: 'orga',
    name: 'Orgă electronică',
    harmonics: [1.0, 0.55, 0.35, 0.22, 0.12],
    note: 'Spectru bogat, amortizare redusă și formă de undă periodică stabilă.',
  },
  {
    id: 'vioara',
    name: 'Vioară (coardă)',
    harmonics: [1.0, 0.8, 0.65, 0.45, 0.3],
    note: 'Armonicele pare și impare dau un timbru cald și expresiv.',
  },
  {
    id: 'clarinet',
    name: 'Clarinet (tub semiînchis)',
    harmonics: [1.0, 0.08, 0.72, 0.06, 0.42],
    note: 'Predomină armonicele impare (H1, H3, H5), specific tuburilor închise la un capăt.',
  },
];

export interface DecibelReference {
  label: string;
  levelDb: number;
  intensityWm2: number;
  safeDuration: string;
  category: 'sigur' | 'atentie' | 'pericol';
}

export const DECIBEL_REFERENCES: DecibelReference[] = [
  { label: 'Prag de audibilitate (1 kHz)', levelDb: 0, intensityWm2: 1e-12, safeDuration: 'Nelimitat', category: 'sigur' },
  { label: 'Foșnetul frunzelor', levelDb: 10, intensityWm2: 1e-11, safeDuration: 'Nelimitat', category: 'sigur' },
  { label: 'Șoaptă la 1 m', levelDb: 20, intensityWm2: 1e-10, safeDuration: 'Nelimitat', category: 'sigur' },
  { label: 'Sală de lectură (bibliotecă)', levelDb: 30, intensityWm2: 1e-9, safeDuration: 'Nelimitat', category: 'sigur' },
  { label: 'Conversație obișnuită', levelDb: 60, intensityWm2: 1e-6, safeDuration: 'Nelimitat', category: 'sigur' },
  { label: 'Prag de risc auditiv', levelDb: 85, intensityWm2: 3.16e-4, safeDuration: 'Max. 8 ore/zi', category: 'atentie' },
  { label: 'Trafic intens / atelier', levelDb: 90, intensityWm2: 1e-3, safeDuration: 'Max. 8 ore/zi', category: 'atentie' },
  { label: 'Ciocan pneumatic / concert', levelDb: 100, intensityWm2: 1e-2, safeDuration: 'Max. 2 ore/zi', category: 'pericol' },
  { label: 'Limita expunerii neprotejate', levelDb: 115, intensityWm2: 0.316, safeDuration: 'Max. 15 min/zi', category: 'pericol' },
  { label: 'Motor de avion la câțiva metri', levelDb: 120, intensityWm2: 1, safeDuration: 'Risc imediat', category: 'pericol' },
  { label: 'Prag tactil / senzație de durere', levelDb: 130, intensityWm2: 10, safeDuration: 'Leziuni imediate', category: 'pericol' },
  { label: 'Decolare avion cu reacție', levelDb: 140, intensityWm2: 100, safeDuration: 'Nepermis fără protecție', category: 'pericol' },
];

export interface PracticalExample {
  id: string;
  title: string;
  topic: string;
  statement: string;
  given: string[];
  steps: string[];
  answer: string;
  simulatorAction?: {
    label: string;
    targetTab: 'unde' | 'intensitate' | 'aplicatii';
    subTab?: string;
    presetData?: Record<string, number | string>;
  };
}

export const PRACTICAL_EXAMPLES: PracticalExample[] = [
  {
    id: 'ex-ecou',
    title: 'Determinarea adâncimii mării prin sonar',
    topic: 'Ecou și reflexia undelor sonore',
    statement:
      'Un vas emite un impuls ultrasonor vertical spre fundul mării. Ecoul revine la receptor după Δt = 2,4 s. Știind că viteza sunetului în apa de mare este v = 1500 m/s, calculați adâncimea h a mării în acel loc.',
    given: ['Δt = 2,4 s (timp dus-întors)', 'v = 1500 m/s (viteza sunetului în apă)'],
    steps: [
      'Unda parcurge distanța 2·h (până la fundul mării și înapoi la vas).',
      'Scriem legea mișcării uniforme: 2·h = v · Δt.',
      'Calculăm h = (v · Δt) / 2 = (1500 · 2,4) / 2 = 3600 / 2 = 1800 m.',
    ],
    answer: 'h = 1800 m (1,8 km)',
    simulatorAction: {
      label: 'Deschide în simulatorul de ecou și sonar',
      targetTab: 'unde',
      subTab: 'ecou',
      presetData: { medium: 'apa', distance: 1800 },
    },
  },
  {
    id: 'ex-db',
    title: 'Nivelul de intensitate sonoră al unei conversații',
    topic: 'Intensitate sonoră și decibeli',
    statement:
      'O sursă sonoră produce într-un punct o intensitate I = 10⁻⁶ W/m². Determinați nivelul de intensitate sonoră L în decibeli (dB), considerând intensitatea de referință I₀ = 10⁻¹² W/m².',
    given: ['I = 10⁻⁶ W/m²', 'I₀ = 10⁻¹² W/m²'],
    steps: [
      'Aplicăm formula definiției: L = 10 · lg(I / I₀).',
      'Calculăm raportul: I / I₀ = 10⁻⁶ / 10⁻¹² = 10⁶.',
      'Calculăm logaritmul: lg(10⁶) = 6, deci L = 10 · 6 = 60 dB.',
    ],
    answer: 'L = 60 dB (echivalent unei conversații obișnuite)',
    simulatorAction: {
      label: 'Verifică în simulatorul de decibeli',
      targetTab: 'intensitate',
      subTab: 'decibeli',
      presetData: { levelDb: 60 },
    },
  },
  {
    id: 'ex-batai',
    title: 'Acordarea a două diapazoane și fenomenul bătăilor',
    topic: 'Interferența și bătăile acustice',
    statement:
      'Două diapazoane aproape identice emit sunete cu frecvențele ν₁ = 440 Hz și ν₂ = 444 Hz. Ce frecvență au bătăile percepute și care este intervalul de timp între două maxime succesive de intensitate?',
    given: ['ν₁ = 440 Hz (sunetul La)', 'ν₂ = 444 Hz'],
    steps: [
      'Frecvența bătăilor este diferența absolută a frecvențelor: ν_bătăi = |ν₂ − ν₁| = |444 − 440| = 4 Hz.',
      'Se aud 4 pulsații (maxime de tărie) în fiecare secundă.',
      'Perioada bătăilor este T_bătăi = 1 / ν_bătăi = 1 / 4 = 0,25 s.',
    ],
    answer: 'ν_bătăi = 4 Hz, T_bătăi = 0,25 s',
    simulatorAction: {
      label: 'Ascultă și vizualizează bătăile (440 Hz vs 444 Hz)',
      targetTab: 'unde',
      subTab: 'armonice',
      presetData: { f1: 440, f2: 444, mode: 'batai' },
    },
  },
  {
    id: 'ex-traductor',
    title: 'Lungimea de undă a unui traductor piezoelectric în apă',
    topic: 'Generatori de ultrasunete și ecografie',
    statement:
      'Un generator piezoelectric este alimentat de la o sursă de tensiune alternativă cu frecvența ν = 1,5 MHz (1,5·10⁶ Hz) și emite ultrasunete în țesut/apă, unde viteza de propagare este v = 1500 m/s. Calculați lungimea de undă λ a fasciculului ultrasonor.',
    given: ['ν = 1,5 MHz = 1,5 · 10⁶ Hz', 'v = 1500 m/s'],
    steps: [
      'Lamela piezoelectrică vibrează cu o frecvență egală cu cea a tensiunii alternative aplicate: ν = 1,5 · 10⁶ Hz.',
      'Aplicăm relația fundamentală a undelor: λ = v / ν.',
      'Calculăm: λ = 1500 / (1,5 · 10⁶) = 10⁻³ m = 1 mm.',
    ],
    answer: 'λ = 1 mm (permite rezoluție milimetrică în ecografie)',
    simulatorAction: {
      label: 'Explorează generatorul piezoelectric în laborator',
      targetTab: 'aplicatii',
      subTab: 'ultrasunete',
      presetData: { generator: 'piezo' },
    },
  },
];

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    category: 'Spectrul acustic',
    question: 'În ce interval de frecvențe percepe organul auditiv uman undele mecanice sub formă de sunet?',
    options: ['0 Hz – 16 Hz', '16 Hz – 20 kHz', '20 kHz – 1 MHz', '300 Hz – 4000 Hz'],
    correctIndex: 1,
    explanation: 'Domeniul audibil uman este cuprins între 16 Hz (limita inferioară) și 20 kHz (limita superioară). Sub 16 Hz sunt infrasunete, iar peste 20 kHz sunt ultrasunete.',
  },
  {
    id: 'q2',
    category: 'Calitățile sunetului',
    question: 'Care calitate subiectivă a sunetului permite deosebirea a două instrumente (de ex. vioară și clarinet) care cântă aceeași notă cu aceeași tărie?',
    options: ['Înălțimea sunetului', 'Intensitatea sonoră', 'Timbrul', 'Durata'],
    correctIndex: 2,
    explanation: 'Timbrul depinde de numărul și intensitatea relativă a armonicelor emise odată cu sunetul fundamental.',
  },
  {
    id: 'q3',
    category: 'Intensitate și decibeli',
    question: 'Dacă intensitatea unui sunet crește de 100 de ori, cu câți decibeli crește nivelul de intensitate sonoră L?',
    options: ['Cu 2 dB', 'Cu 10 dB', 'Cu 20 dB', 'Cu 100 dB'],
    correctIndex: 2,
    explanation: 'Din relația L = 10·lg(I/I₀), o multiplicare cu 100 (= 10²) adaugă ΔL = 10·lg(100) = 10·2 = 20 dB.',
  },
  {
    id: 'q4',
    category: 'Intensitatea undei',
    question: 'Cum variază intensitatea I a unei unde sonore dacă frecvența ν se dublează, păstrând amplitudinea și mediul constante?',
    options: ['Rămâne constantă', 'Se dublează', 'Crește de 4 ori', 'Scade la jumătate'],
    correctIndex: 2,
    explanation: 'Conform relației I = 2π²·A²·ν²·ρ·v, intensitatea este direct proporțională cu pătratul frecvenței (I ~ ν²). Astfel, dublarea frecvenței mărește intensitatea de 4 ori.',
  },
  {
    id: 'q5',
    category: 'Ecou și propagare',
    question: 'Un ecou se aude la 0,5 s după emiterea unui strigăt spre un perete stâncos, în aer (v = 340 m/s). La ce distanță se află peretele?',
    options: ['85 m', '170 m', '340 m', '680 m'],
    correctIndex: 0,
    explanation: 'Sunetul parcurge distanța dus-întors (2d) în 0,5 s. Astfel, d = (v · Δt)/2 = (340 · 0,5)/2 = 85 m.',
  },
  {
    id: 'q6',
    category: 'Protecția auzului',
    question: 'Peste ce nivel de intensitate sonoră consideră specialiștii că sunetele devin periculoase pentru auz la expunere prelungită?',
    options: ['30 dB', '60 dB', '85 dB', '140 dB'],
    correctIndex: 2,
    explanation: 'Expunerea prelungită la zgomote peste 85 dB afectează treptat terminațiile nervoase auditive din urechea internă. Pragul de durere este la ~130 dB.',
  },
  {
    id: 'q7',
    category: 'Ultrasunete',
    question: 'Care fenomen produs de ultrasunete în lichide constă în formarea și spargerea violentă a unor microbule de gaz/vapori?',
    options: ['Magnetostricțiunea', 'Cavitația', 'Efectul Doppler', 'Refracția'],
    correctIndex: 1,
    explanation: 'Cavitația apare datorită variațiilor rapide de presiune produse de ultrasunete în lichide și stă la baza curățării ultrasonice și prelucrării materialelor dure.',
  },
  {
    id: 'q8',
    category: 'Generatori de ultrasunete',
    question: 'Pe ce proprietate a cristalelor (precum cuarțul) se bazează generatorul piezoelectric de ultrasunete?',
    options: [
      'Deformarea mecanică sub acțiunea unui câmp electric alternativ (efect piezoelectric invers)',
      'Încălzirea prin efect Joule a unei bare de fier',
      'Rezonanța aerului în cavități mari la frecvențe sub 16 Hz',
      'Reflexii multiple între doi pereți paraleli',
    ],
    correctIndex: 0,
    explanation: 'Sub acțiunea unui câmp electric alternativ aplicat electrozilor, lamela de cuarț vibrează cu frecvența tensiunii aplicate, generând unde ultrasonore.',
  },
  {
    id: 'q9',
    category: 'Urechea umană',
    question: 'Care este rolul lanțului de oscioare (ciocănel, nicovală, scăriță) din urechea medie?',
    options: [
      'Captează sunetele din aer și le direcționează spre exterior',
      'Preiau vibrațiile timpanului și le transmit către urechea internă',
      'Produc infrasunete pentru echilibru',
      'Transformă semnalul electric în unde sonore',
    ],
    correctIndex: 1,
    explanation: 'Vibrațiile timpanului sunt preluate și amplificate mecanic de cele trei oscioare din urechea medie și transmise către cohleea din urechea internă.',
  },
  {
    id: 'q10',
    category: 'Circuite electroacustice',
    question: 'Într-un generator magnetostrictiv de ultrasunete, ce rol are bobina alimentată cu tensiune alternativă?',
    options: [
      'Creează un câmp magnetic variabil care deformează periodic bara feromagnetică',
      'Încălzește aerul din jur pentru a produce ecou multiplu',
      'Filtrează sunetele de înaltă frecvență din urechea externă',
      'Reduce viteza sunetului în lichide',
    ],
    correctIndex: 0,
    explanation: 'Curentul alternativ din bobină produce un câmp magnetic exterior variabil, determinând deformarea periodică (magnetostricțiunea) a barei feromagnetice cu frecvența sursei.',
  },
];
