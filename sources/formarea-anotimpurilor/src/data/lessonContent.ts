import {
  ExternalResourceLink,
  QuizQuestion,
  SidebarSubTabId,
  SolvedProblem,
} from '../types/lesson';

export interface SidebarTheoryBlock {
  badge: string;
  title: string;
  lead: string;
  paragraphs: string[];
  highlightBox?: {
    title: string;
    body: string;
  };
}

export const SIDEBAR_CONTENT: Record<SidebarSubTabId, SidebarTheoryBlock> = {
  teorie: {
    badge: 'Principiu fundamental',
    title: 'De ce se formează anotimpurile?',
    lead: 'Combinația dintre mișcarea de revoluție și înclinarea constantă a axei Pământului.',
    paragraphs: [
      'Anotimpurile NU apar din cauza variației distanței dintre Pământ și Soare. În realitate, Pământul este cel mai aproape de Soare (Periheliu, ≈ 147,1 mil. km) pe 3–4 ianuarie — când în emisfera nordică este iarnă — și cel mai departe (Afeliu, ≈ 152,1 mil. km) pe 4–5 iulie — când la noi este vară.',
      'Cauza reală o reprezintă doi factori care acționează simultan: (1) înclinarea axei de rotație N–S cu ε = 23°26′ față de perpendiculara pe planul eclipticii (respectiv 66°34′ față de planul orbitei) și (2) mișcarea de revoluție în jurul Soarelui, în timpul căreia axa își păstrează direcția paralelă cu ea însăși în spațiu (orientată spre steaua Polară).',
      'Din acest paralelism axial rezultă că, pe parcursul unui an, cele două emisfere sunt orientate pe rând mai mult spre Soare (vară) sau mai ferite de razele sale (iarnă), modificând unghiul de incidență al razelor solare și durata zilei-lumină.',
    ],
    highlightBox: {
      title: 'Atenție la confuzia frecventă!',
      body: 'Dacă distanța ar fi determinat anotimpurile, întreaga planetă ar fi avut vară în ianuarie și iarnă în iulie. În realitate, când în emisfera nordică este vară, în emisfera sudică este iarnă.',
    },
  },
  consecinte: {
    badge: 'Efecte fizice',
    title: 'Consecințele geografice și climatice',
    lead: 'Cum modifică înclinarea axei energia solară primită la sol.',
    paragraphs: [
      '1. Variația unghiului de incidență al razelor solare: Vara, Soarele urcă mai sus pe cer la amiază (în România la 45°N atinge 68°26′ pe 21 iunie). Un fascicul solar cade aproape perpendicular, concentrându-și energia pe o suprafață mică (densitate mare de W/m²) și traversând un strat mai subțire de atmosferă.',
      '2. Variația duratei zilei și a nopții: Pe 21 iunie, în emisfera nordică ziua depășește 15 h 30 min la 45°N, iar dincolo de Cercul Polar de Nord (66°34′N) este zi polară continuă (24 h). Iarna, ziua scade la ~8 h 45 min la 45°N.',
      '3. Delimitarea zonelor de iluminare și de căldură: Tropicele (23°26′ N/S) marchează latitudinile maxime unde Soarele ajunge la zenit (90°), iar Cercurile Polare (66°34′ N/S) delimitează regiunile cu cel puțin o zi și o noapte polară pe an.',
    ],
    highlightBox: {
      title: 'Opoziția emisferelor',
      body: 'Emisferele Nordică și Sudică traversează întotdeauna anotimpuri opuse: solstițiul de vară boreal (21 iunie) coincide exact cu solstițiul de iarnă austral.',
    },
  },
  dovezi: {
    badge: 'Observații astronomice',
    title: 'Dovezi directe ale mecanismului',
    lead: 'Cum verificăm experimental înclinarea axei și revoluția.',
    paragraphs: [
      '1. Înălțimea maximă a Soarelui la amiază: Măsurând umbra unui gnomon (băț vertical) la amiaza solară în București (~44,4°N), observăm o variație anuală de exact 2 × 23°26′ = 46°52′ între 21 iunie (~69°) și 21 decembrie (~22°).',
      '2. Poziția fixă a stelei Polare (Polaris): Pe parcursul întregului an, axa Polului Nord rămâne îndreptată spre Polaris, demonstrând paralelismul axei în spațiu.',
      '3. Analemma și deplasarea punctului de răsărit: În iunie, Soarele răsare spre nord-est și apune spre nord-vest; la echinocții răsare exact la est; în decembrie răsare spre sud-est. Fotografierea Soarelui la aceeași oră pe parcursul unui an desenează figura în formă de 8 numită analemmă.',
    ],
    highlightBox: {
      title: 'De ce 21 iunie nu e cea mai caldă zi?',
      body: 'Inerția termică a oceanelor și a atmosferei face ca maximele de temperatură (sfârșitul lui iulie – august) să întârzie cu 4–6 săptămâni față de solstițiul de vară.',
    },
  },
};

export const ESSENTIAL_DATA_ROWS = [
  { label: 'Înclinarea axei (ε)', value: '23° 26′ 21″ (23,44°)' },
  { label: 'Unghi cu planul orbitei', value: '66° 33′ 39″ (66,56°)' },
  { label: 'An sideral (față de stele)', value: '365 d 6 h 9 min 10 s' },
  { label: 'An tropic (anotimpuri)', value: '365 d 5 h 48 min 46 s' },
  { label: 'Viteză orbitală medie', value: '29,78 km/s (107 200 km/h)' },
  { label: 'Distanța medie (1 UA)', value: '149 597 871 km' },
  { label: 'Periheliu (3–4 ian.)', value: '147,1 mil. km (v = 30,29 km/s)' },
  { label: 'Afeliu (4–5 iul.)', value: '152,1 mil. km (v = 29,29 km/s)' },
  { label: 'Excentricitatea orbitei (e)', value: '0,0167' },
  { label: 'Constanta solară (1 UA)', value: '1 361 W/m²' },
];

export const FORMULAS_LIST = [
  {
    name: 'Declinația solară',
    formula: 'δ = arcsin(sin ε · sin λ)',
    note: 'ε = 23,44° (oblicitatea eclipticii), λ = longitudinea ecliptică a Soarelui',
  },
  {
    name: 'Înălțimea Soarelui la amiază',
    formula: 'h_max = 90° − |φ − δ|',
    note: 'φ = latitudinea observatorului (−90° la +90°), δ ∈ [−23,44°, +23,44°]',
  },
  {
    name: 'Iradiația geometrică la limita superioară a atmosferei',
    formula: 'E = I₀ · (1 / r²) · sin(h_max)',
    note: 'I₀ = 1 361 W/m²; r în UA; plan orizontal, fără atenuarea atmosferei, nori sau relief',
  },
  {
    name: 'Durata zilei astronomice',
    formula: 'D = (24 / π) · arccos(−tan φ · tan δ)',
    note: 'Model geometric pentru centrul Soarelui la orizont; nu include refracția atmosferică sau raza aparentă a Soarelui. La latitudini polare, rezultatul devine 24 h sau 0 h.',
  },
];

export const EXTERNAL_LINKS: ExternalResourceLink[] = [
  {
    title: 'U.S. Naval Observatory — Seasons and the Earth’s Orbit',
    source: 'aa.usno.navy.mil',
    description: 'Explică anotimpurile și arată că datele echinocțiilor și solstițiilor variază ușor de la un an la altul.',
    url: 'https://aa.usno.navy.mil/faq/seasons_orbit',
  },
  {
    title: 'Observatorul Astronomic „Amiral Vasile Urseanu”',
    source: 'astro-urseanu.ro',
    description: 'Efemeride, solstiții, echinocții și observații astronomice din România.',
    url: 'https://astro-urseanu.ro/',
  },
  {
    title: 'NASA Space Place — What Causes the Seasons?',
    source: 'spaceplace.nasa.gov',
    description: 'Explicații vizuale și date NASA despre înclinarea axei Pământului.',
    url: 'https://spaceplace.nasa.gov/seasons/en/',
  },
  {
    title: 'NOAA Global Monitoring — Solar Calculator',
    source: 'gml.noaa.gov',
    description: 'Calculator științific pentru răsărit, apus, declinație și azimut solar.',
    url: 'https://gml.noaa.gov/grad/solcalc/',
  },
  {
    title: 'ESA — Earth’s Orbit and Seasons',
    source: 'esa.int',
    description: 'Materiale educaționale ale Agenției Spațiale Europene despre orbita terestră.',
    url: 'https://www.esa.int/Education',
  },
];

export const SOLVED_PROBLEMS: SolvedProblem[] = [
  {
    id: 'prob-1',
    title: 'Problema 1 · Înălțimea Soarelui în România (45° N) la solstiții și echinocții',
    difficulty: 'Nivel de bază',
    statement:
      'Calculați înălțimea maximă a Soarelui deasupra orizontului (la amiaza solară) pentru un oraș situat pe paralela de 45° N (de exemplu, Ploiești / zona centrală a României) pe 20 martie, 21 iunie și 21 decembrie.',
    given: ['φ = 45° N', 'ε = 23°26′ (≈ 23,44°)', 'δ(20 mar) = 0°', 'δ(21 iun) = +23°26′', 'δ(21 dec) = −23°26′'],
    formula: 'h_max = 90° − |φ − δ|',
    steps: [
      '1. La echinocțiul de primăvară (20 martie), δ = 0°: h_max = 90° − |45° − 0°| = 45°00′.',
      '2. La solstițiul de vară (21 iunie), δ = +23°26′: h_max = 90° − |45° − 23°26′| = 90° − 21°34′ = 68°26′.',
      '3. La solstițiul de iarnă (21 decembrie), δ = −23°26′: h_max = 90° − |45° − (−23°26′)| = 90° − 68°26′ = 21°34′.',
    ],
    result: '45°00′ (echinocțiu) · 68°26′ (vară) · 21°34′ (iarnă)',
    physicalMeaning:
      'Vara, Soarele urcă de peste trei ori mai sus decât iarna (68°26′ față de 21°34′), iar un fascicul solar concentrează de ~2,53 ori mai multă energie pe fiecare metru pătrat de sol (sin 68,44° / sin 21,56° ≈ 0,93 / 0,367 ≈ 2,53).',
  },
  {
    id: 'prob-2',
    title: 'Problema 2 · Lungimea umbrei unui stâlp vertical la București (44°26′ N)',
    difficulty: 'Nivel mediu',
    statement:
      'Un gnomon (stâlp vertical) cu înălțimea L = 2,00 m este așezat pe un teren orizontal la latitudinea φ = 44°26′ N. Calculați lungimea umbrei sale la amiaza solară pe 21 iunie și pe 21 decembrie.',
    given: ['L = 2,00 m', 'φ = 44°26′ N = 44,43°', 'δ_vară = +23,44°', 'δ_iarnă = −23,44°'],
    formula: 'h = 90° − |φ − δ|,   U = L / tan(h)',
    steps: [
      '1. Solstițiul de vară: h_vară = 90° − (44,43° − 23,44°) = 69,01°.',
      '2. Lungimea umbrei vara: U_vară = 2,00 / tan(69,01°) = 2,00 / 2,606 ≈ 0,77 m.',
      '3. Solstițiul de iarnă: h_iarnă = 90° − (44,43° + 23,44°) = 22,13°.',
      '4. Lungimea umbrei iarna: U_iarnă = 2,00 / tan(22,13°) = 2,00 / 0,407 ≈ 4,92 m.',
    ],
    result: 'U_vară ≈ 0,77 m  |  U_iarnă ≈ 4,92 m',
    physicalMeaning:
      'Umbra de la amiaza solstițiului de iarnă este de peste 6 ori mai lungă decât cea din iunie, demonstrând cât de oblic cad razele solare în sezonul rece.',
  },
  {
    id: 'prob-3',
    title: 'Problema 3 · Suprafața iluminată de un fascicul de 1 m² (Concentrarea energiei)',
    difficulty: 'Nivel mediu',
    statement:
      'Un fascicul cilindric de lumină solară cu aria secțiunii transversale A₀ = 1,00 m² și puterea P = 1 000 W ajunge la sol. Calculați aria pe care se împrăștie fasciculul și fluxul energetic primit (W/m²) la Tropicul Racului (23°26′ N) și la latitudinea de 60° N pe 21 iunie.',
    given: ['A₀ = 1,00 m²', 'P = 1 000 W', 'δ = +23°26′ (21 iunie)'],
    formula: 'A_sol = A₀ / sin(h),   E = P / A_sol = (P / A₀) · sin(h)',
    steps: [
      '1. La Tropicul Racului (φ = 23°26′ N): h = 90° − |23°26′ − 23°26′| = 90° (Soarele la zenit).',
      '2. A_sol(Tropic) = 1,00 / sin(90°) = 1,00 m² → E = 1 000 W/m².',
      '3. La φ = 60° N: h = 90° − |60° − 23,44°| = 53,44°.',
      '4. A_sol(60°N) = 1,00 / sin(53,44°) = 1,00 / 0,803 ≈ 1,245 m² → E = 1 000 / 1,245 ≈ 803 W/m².',
    ],
    result: 'Tropic: 1,00 m² (1 000 W/m²)  |  60° N: 1,245 m² (803 W/m²)',
    physicalMeaning:
      'Același fascicul energetic se răspândește pe o suprafață cu 24,5% mai mare la 60° N decât la Tropic, reducând direct încălzirea pe metru pătrat.',
  },
  {
    id: 'prob-4',
    title: 'Problema 4 · De ce nu determină Periheliul vara pe Pământ?',
    difficulty: 'Nivel avansat',
    statement:
      'La Periheliu (3 ianuarie), distanța Pământ–Soare este r_p = 0,9833 UA, iar la Afeliu (4 iulie) este r_a = 1,0167 UA. Calculați variația procentuală a iradianței solare totale I = I₀ / r² și comparați-o cu variația geometrică produsă de înclinarea axei la 45° N (sin 68,44° vs. sin 21,56°).',
    given: ['I₀ = 1 361 W/m²', 'r_p = 0,9833 UA', 'r_a = 1,0167 UA'],
    formula: 'I = I₀ / r²,   ΔI% = (I_p − I_a) / I_a × 100%',
    steps: [
      '1. Iradianța la Periheliu: I_p = 1 361 / (0,9833)² ≈ 1 407,6 W/m².',
      '2. Iradianța la Afeliu: I_a = 1 361 / (1,0167)² ≈ 1 316,6 W/m².',
      '3. Diferența datorată distanței orbitale: (1 407,6 − 1 316,6) / 1 316,6 ≈ +6,9% în favoarea lunii ianuarie!',
      '4. Diferența geometrică datorată înclinării axei la 45° N: E_vară / E_iarnă ≈ (1 316,6 · sin 68,44°) / (1 407,6 · sin 21,56°) = 1 224 / 517 ≈ 2,37 (+137% plus durată a zilei aproape dublă!).',
    ],
    result: 'Efect distanță: +6,9% (iarna!)  vs.  Efect înclinare axă: +137% flux + durată dublă a zilei',
    physicalMeaning:
      'Efectul înclinării axei domină categoric micul efect al excentricității orbitei, explicând de ce ianuarie este lună de iarnă în emisfera nordică în ciuda apropierii de Soare.',
  },
  {
    id: 'prob-5',
    title: 'Problema 5 · Latitudinea Cercurilor Polare și a Tropicelor',
    difficulty: 'Nivel de bază',
    statement:
      'Pornind de la înclinarea axei de rotație a Pământului ε = 23°26′, determinați latitudinile Tropicelor și ale Cercurilor Polare și justificați fenomenul de zi polară pe 21 iunie.',
    given: ['ε = 23°26′'],
    formula: 'φ_tropic = ε,   φ_polar = 90° − ε',
    steps: [
      '1. Tropicele reprezintă latitudinile extreme până la care declinația solară ajunge (Soarele la zenit, h = 90°): φ_tropic = 23°26′ N (Rac) și 23°26′ S (Capricorn).',
      '2. Cercul Polar marchează limita la care, la solstițiu, Soarele rămâne exact la orizont la miezul nopții (h_min = 0°): φ_polar = 90° − 23°26′ = 66°34′ N și 66°34′ S.',
      '3. Pentru orice latitudine φ ≥ 66°34′ N pe 21 iunie, terminatorul (cercul de iluminare) nu mai intersectează paralela respectivă, astfel încât întreaga rotație de 24 h are loc în zona luminată (zi polară).',
    ],
    result: 'Tropice: 23°26′ N/S  |  Cercuri Polare: 66°34′ N/S',
    physicalMeaning:
      'Dacă axa Pământului nu ar fi înclinată (ε = 0°), nu ar exista nici tropice, nici cercuri polare, nici anotimpuri astronomice; peste tot pe Glob ziua ar fi egală cu noaptea (12 h) în fiecare zi a anului.',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Cauza anotimpurilor',
    question: 'Care este cauza principală a formării anotimpurilor pe Pământ?',
    options: [
      'Variația distanței dintre Pământ și Soare pe orbita eliptică',
      'Mișcarea de revoluție combinată cu înclinarea constantă (23°26′) și paralelismul axei N–S',
      'Variația vitezei de rotație a Pământului în jurul propriei axe',
      'Schimbarea periodică a luminozității Soarelui pe parcursul unui an',
    ],
    correctIndex: 1,
    explanation:
      'Anotimpurile rezultă din combinarea mișcării de revoluție în jurul Soarelui cu înclinarea de 23°26′ a axei polilor, care își păstrează direcția paralelă în spațiu.',
  },
  {
    id: 'q2',
    topic: 'Periheliu și Afeliu',
    question: 'Când se află Pământul la Periheliu (cel mai aproape de Soare, ~147,1 mil. km)?',
    options: [
      'În jurul datei de 21 iunie, în timpul verii boreale',
      'În jurul datei de 4 iulie, la mijlocul verii boreale',
      'În jurul datei de 3–4 ianuarie, în timpul iernii din emisfera nordică',
      'Exact la echinocțiul de primăvară, pe 20 martie',
    ],
    correctIndex: 2,
    explanation:
      'Pământul trece prin Periheliu pe 3–4 ianuarie, demonstrând clar că apropierea de Soare nu este cauza verii din emisfera nordică.',
  },
  {
    id: 'q3',
    topic: 'Solstițiul de vară',
    question: 'Pe 21 iunie (solstițiul de vară în emisfera nordică), unde cad perpendicular (la 90°) razele solare la amiază?',
    options: [
      'Pe Ecuator (0°)',
      'Pe Tropicul Racului (23°26′ N)',
      'Pe Tropicul Capricornului (23°26′ S)',
      'Pe paralela de 45° N',
    ],
    correctIndex: 1,
    explanation:
      'La solstițiul de vară boreal, emisfera nordică este înclinată maximal spre Soare, iar declinația solară atinge +23°26′, deasupra Tropicului Racului.',
  },
  {
    id: 'q4',
    topic: 'Echinocții',
    question: 'Ce caracterizează ambele echinocții (20 martie și 22–23 septembrie)?',
    options: [
      'Polul Nord este înclinat maximal spre Soare',
      'Ziua este egală cu noaptea (~12 ore) pe întregul Glob, iar razele cad perpendicular pe Ecuator',
      'În România este cea mai lungă zi din an',
      'Pământul se oprește temporar din mișcarea de revoluție',
    ],
    correctIndex: 1,
    explanation:
      'La echinocții, axa Pământului este perpendiculară pe direcția razelor solare, terminatorul trece exact prin cei doi poli, iar durata zilei este de ~12 h peste tot pe Glob.',
  },
  {
    id: 'q5',
    topic: 'Opoziția emisferelor',
    question: 'Dacă în România este luna decembrie (iarnă astronomică după 21 dec.), ce anotimp începe în Argentina sau Australia?',
    options: [
      'Iarna',
      'Toamna',
      'Vara',
      'Primăvara',
    ],
    correctIndex: 2,
    explanation:
      'Pe 21 decembrie emisfera sudică este înclinată spre Soare, primind raze la unghi mare și zile lungi — acolo începe vara australă.',
  },
  {
    id: 'q6',
    topic: 'Cercurile Polare',
    question: 'Ce fenomen are loc la Polul Nord (90° N) pe 21 decembrie?',
    options: [
      'Ziua și noaptea durează câte 12 ore',
      'Soarele trece prin zenit la amiază',
      'Noapte polară: Soarele nu răsare deloc (0 ore de lumină)',
      'Zi polară: Soarele nu apune timp de 24 de ore',
    ],
    correctIndex: 2,
    explanation:
      'Pe 21 decembrie întreaga calotă de la nord de Cercul Polar de Nord (66°34′ N) se află în umbră pe durata întregii rotații de 24 h (noapte polară).',
  },
  {
    id: 'q7',
    topic: 'Unghiul de incidență',
    question: 'De ce încălzesc mai puternic razele solare atunci când Soarele este sus pe cer (unghi mare față de orizont)?',
    options: [
      'Deoarece aceeași energie solară se concentrează pe o suprafață mai mică și străbate un strat mai subțire de atmosferă',
      'Deoarece viteza luminii crește vara',
      'Deoarece Pământul emite mai multă căldură din nucleu',
      'Deoarece atmosfera dispare complet la amiază',
    ],
    correctIndex: 0,
    explanation:
      'Fluxul energetic pe unitatea de suprafață este proporțional cu sin(h); la unghiuri mari, suprafața pe care se împrăștie fasciculul este minimă, iar absorbția atmosferică este redusă.',
  },
  {
    id: 'q8',
    topic: 'Viteza orbitală',
    question: 'Conform Legii a II-a a lui Kepler, când se deplasează Pământul cu cea mai mare viteză pe orbita sa în jurul Soarelui?',
    options: [
      'La Afeliu (iulie), când are cel mai mult spațiu de parcurs',
      'La Periheliu (ianuarie), când este cel mai aproape de Soare (~30,29 km/s)',
      'Viteza orbitală este absolut constantă tot anul',
      'Doar la echinocții',
    ],
    correctIndex: 1,
    explanation:
      'Raza vectoare mătură arii egale în intervale de timp egale: la Periheliu (ianuarie), distanța fiind minimă, viteza orbitală este maximă (~30,29 km/s). De aceea toamna și iarna boreală sunt cu câteva zile mai scurte decât primăvara și vara!',
  },
  {
    id: 'q9',
    topic: 'Experiment mental',
    question: 'Ce s-ar întâmpla dacă axa de rotație a Pământului ar fi perpendiculară pe planul orbitei (ε = 0°)?',
    options: [
      'Anotimpurile ar deveni de două ori mai extreme',
      'Nu ar mai exista anotimpuri astronomice; fiecare latitudine ar avea aceeași climă solară și zi egală cu noaptea tot anul',
      'Pământul nu s-ar mai roti în jurul Soarelui',
      'Ziua ar dura 24 de ore peste tot pe Glob',
    ],
    correctIndex: 1,
    explanation:
      'Cu ε = 0°, declinația solară ar rămâne permanent 0°: la fiecare latitudine unghiul Soarelui la amiază și durata zilei (12 h) ar fi neschimbate tot anul.',
  },
  {
    id: 'q10',
    topic: 'România (45° N)',
    question: 'Care este diferența dintre înălțimea Soarelui la amiază pe 21 iunie și cea de pe 21 decembrie la latitudinea de 45° N?',
    options: [
      '23°26′',
      '45°00′',
      '46°52′ (dublul înclinării axei)',
      '90°00′',
    ],
    correctIndex: 2,
    explanation:
      'La 45° N, Soarele urcă la 68°26′ pe 21 iunie și la 21°34′ pe 21 decembrie; diferența este 68°26′ − 21°34′ = 46°52′ = 2 × 23°26′.',
  },
];

export const RELATED_LESSONS = [
  {
    title: 'Mișcarea de rotație a Pământului',
    category: 'Mișcare și Astronomie',
    summary: 'Alternanța zi–noapte, forța Coriolis, pendulul lui Foucault și fusurile orare.',
  },
  {
    title: 'Formarea anotimpurilor (Lecția activă)',
    category: 'Mișcare și Astronomie',
    summary: 'Mișcarea de revoluție, înclinarea axei N–S (23°26′), solstiții și echinocții.',
  },
  {
    title: 'Eclipsele de Soare și de Lună',
    category: 'Mișcare și Astronomie',
    summary: 'Alinierea Soare–Pământ–Lună, conul de umbră, penumbra și nodurile orbitale.',
  },
  {
    title: 'Legile lui Kepler și gravitația universală',
    category: 'Mecanică cerească',
    summary: 'Orbite eliptice, legea ariilor și viteza orbitală la periheliu și afeliu.',
  },
];
