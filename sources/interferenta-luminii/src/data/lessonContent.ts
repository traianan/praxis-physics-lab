import { YoungParams } from '../utils/optics';

export type ActivityKey = 'teorie' | 'diagrama' | 'simulare' | 'exemplu';

export interface GlossaryEntry {
  id: string;
  term: string;
  symbol?: string;
  definition: string;
  formula?: string;
  jumpTopicId?: string;
}

export interface PracticeExample {
  title: string;
  scenario: string;
  given: string[];
  steps: { label: string; detail: string; result: string }[];
  finalAnswer: string;
  simulatorPreset?: Partial<YoungParams>;
}

export interface LessonTopic {
  id: string;
  index: number; // 1-based
  sectionId: string;
  title: string;
  shortTitle: string;
  kind: 'lesson' | 'practice' | 'simulator' | 'calculator' | 'quiz';
  summary: string;
  keyDefinitions: { label: string; text: string }[];
  interactiveLinks: { label: string; glossaryId?: string; targetTopicId?: string; targetActivity?: ActivityKey }[];
  diagramType?:
    | 'coherence'
    | 'superposition'
    | 'fringe-conditions'
    | 'young-geometry'
    | 'young-plate'
    | 'fresnel-mirrors'
    | 'parallel-plate'
    | 'wedge-newton';
  figureObservations: string[];
  example?: PracticeExample;
  simulatorPreset?: Partial<YoungParams>;
}

export interface LessonSection {
  id: string;
  title: string;
}

export const LESSON_SECTIONS: LessonSection[] = [
  { id: 'baze', title: 'Bazele interferenței' },
  { id: 'young', title: 'Dispozitivul Young' },
  { id: 'localizata', title: 'Interferența localizată' },
  { id: 'practica', title: 'Practică, Simulator & Calculator' },
  { id: 'evaluare', title: 'Evaluare finală' },
];

export const GLOSSARY_ITEMS: Record<string, GlossaryEntry> = {
  coerenta: {
    id: 'coerenta',
    term: 'Unde coerente',
    symbol: 'ω = ct., Δφ = ct.',
    definition:
      'Două sau mai multe unde care au aceeași pulsație (frecvență) și o diferență de fază constantă în timp.',
    jumpTopicId: 'coerenta',
  },
  drumOptic: {
    id: 'drumOptic',
    term: 'Drum optic',
    symbol: 'δ = n · d',
    definition:
      'Produsul dintre indicele de refracție n al mediului și distanța geometrică d parcursă de lumină. Echivalează cu distanța pe care ar parcurge-o lumina în vid în același interval de timp.',
    formula: 'δ = n · d',
    jumpTopicId: 'superpozitie',
  },
  superpozitie: {
    id: 'superpozitie',
    term: 'Principiul superpoziției liniare',
    symbol: 'E(t) = E₁(t) + E₂(t)',
    definition:
      'Într-un punct unde ajung simultan mai multe unde, elongația rezultantă este egală cu suma algebrică a elongațiilor produse de fiecare undă în parte.',
    formula: 'A² = A₁² + A₂² + 2·A₁·A₂·cos(2πδ / λ₀)',
    jumpTopicId: 'superpozitie',
  },
  interfranja: {
    id: 'interfranja',
    term: 'Interfranja',
    symbol: 'i',
    definition:
      'Distanța dintre două franje luminoase (sau două franje întunecate) consecutive pe ecran. În dispozitivul Young, franjele sunt echidistante.',
    formula: 'i = (λ · D) / a = (λ₀ · D) / (n · a)',
    jumpTopicId: 'young-geometrie',
  },
  huygens: {
    id: 'huygens',
    term: 'Principiul lui Huygens',
    definition:
      'Fiecare punct al unui front de undă devine la rândul său o sursă secundară de unde sferice elementare; înfășurătoarea lor formează noul front de undă. Astfel, cele două fante din dispozitivul Young emit unde coerente provenite din aceeași sursă.',
    jumpTopicId: 'young-geometrie',
  },
  semiunda: {
    id: 'semiunda',
    term: 'Pierderea semiundei (λ/2)',
    symbol: 'Δδ = λ / 2',
    definition:
      'La reflexia luminii pe suprafața de separație către un mediu optic mai dens (n₂ > n₁), unda reflectată suferă un salt de fază de π radiani, echivalent cu un drum optic suplimentar de λ/2.',
    formula: 'δ = 2·d·n·cos(r) + λ / 2',
    jumpTopicId: 'lama-plan-paralela',
  },
  franjeEgalaGrosime: {
    id: 'franjeEgalaGrosime',
    term: 'Franje de egală grosime',
    definition:
      'Franje localizate în vecinătatea suprafeței unei pene optice sau a stratului de aer dintr-un montaj Newton, fiecare franjă unind punctele în care stratul are aceeași grosime.',
    formula: 'i = λ / (2 · α · n)',
    jumpTopicId: 'pana-newton',
  },
};

export const LESSON_TOPICS: LessonTopic[] = [
  {
    id: 'coerenta',
    index: 1,
    sectionId: 'baze',
    title: 'Coerența undelor luminoase',
    shortTitle: 'Coerența luminii',
    kind: 'lesson',
    summary:
      'Interferența luminii este fenomenul de superpoziție a două sau mai multe unde electromagnetice coerente. Efectele luminoase observabile sunt determinate de intensitatea câmpului electric E, de aceea analiza urmărește compunerea oscilațiilor electrice.',
    keyDefinitions: [
      {
        label: 'Surse necoerente',
        text: 'Într-o sursă obișnuită (de exemplu, un filament incandescent), atomii emit trenuri de unde în mod aleator și nesincronizat; diferența de fază variază extrem de rapid și nu se observă franje stabile.',
      },
      {
        label: 'Unde coerente',
        text: 'Două sau mai multe unde care au aceeași pulsație ω și o diferență de fază constantă în timp (Δφ = constant).',
      },
      {
        label: 'Câmp de interferență',
        text: 'Regiunea din spațiu în care undele coerente se suprapun și formează o distribuție staționară de maxime și minime luminoase.',
      },
    ],
    interactiveLinks: [
      { label: 'Ce este o undă coerentă?', glossaryId: 'coerenta' },
      { label: 'Principiul superpoziției', glossaryId: 'superpozitie', targetTopicId: 'superpozitie' },
      { label: 'Cum obținem surse coerente (Young)', targetTopicId: 'young-geometrie' },
    ],
    diagramType: 'coherence',
    figureObservations: [
      'În cazul surselor coerente, crestele și văile undelor păstrează o relație de fază fixă în fiecare punct din spațiu.',
      'La sursele termice obișnuite, faza se schimbă rapid și aleator; în timpul de integrare al ochiului, termenul de interferență se mediază și franjele nu rămân stabile.',
      'Pentru a observa interferența cu surse clasice, un fascicul unic este divizat în două fascicule coerente prin fante (Young) sau reflexii (oglinzi, lame subțiri).',
    ],
    example: {
      title: 'De ce două lanterne nu produc franje pe perete?',
      scenario:
        'Două lanterne identice cu LED alb sau bec cu incandescență luminează aceeași zonă a unui ecran. Calculăm de ce nu apar benzi luminoase și întunecate.',
      given: [
        'Două surse independente S₁ și S₂',
        'Sursă albă cu lățime spectrală Δλ ≈ 100 nm în jurul lui λ₀ ≈ 600 nm',
        'Timp de integrare vizuală considerat: aproximativ 0,1 s',
      ],
      steps: [
        {
          label: '1. Variația fazei relative',
          detail: 'Pentru această bandă, ordinul de mărime al timpului de coerență este τc ≈ λ₀²/(c·Δλ) ≈ 1,2 × 10⁻¹⁴ s. Fazele celor două surse independente nu sunt corelate.',
          result: 'τc ≪ timpul de integrare vizuală',
        },
        {
          label: '2. Media termenului de interferență',
          detail: 'Pe intervalul de observare, diferența de fază variază de multe ori; media temporală a termenului încrucișat este nulă pentru surse independente.',
          result: '<cos(Δφ)> = 0',
        },
        {
          label: '3. Intensitatea rezultantă percepută',
          detail: 'Intensitățile se adună simplu, fără termen de interferență: I_total = I₁ + I₂.',
          result: 'Iluminare uniformă, fără franje',
        },
      ],
      finalAnswer: 'Două surse independente sunt necoerente; pentru interferență stabilă este necesară divizarea aceluiași fascicul primar.',
    },
    simulatorPreset: { wavelengthNm: 632, slitDistanceMm: 0.6, screenDistanceM: 1.5, mediumIndex: 1, hasPlate: false, whiteLight: false },
  },
  {
    id: 'superpozitie',
    index: 2,
    sectionId: 'baze',
    title: 'Superpoziția și drumul optic',
    shortTitle: 'Superpoziție & drum optic',
    kind: 'lesson',
    summary:
      'Când două unde coerente provenite de la sursele S₁ și S₂ ajung într-un punct P după ce au parcurs distanțele geometrice r₁ și r₂ printr-un mediu cu indicele de refracție n, oscilațiile lor electrice se compun algebric.',
    keyDefinitions: [
      {
        label: 'Drum optic (δ)',
        text: 'Produsul dintre indicele de refracție n al mediului și drumul geometric d parcurs de lumină: δ = n · d.',
      },
      {
        label: 'Principiul superpoziției liniare',
        text: 'Elongația rezultantă a câmpului electric în punctul P la momentul t este suma algebrică a elongațiilor individuale: E(t) = E₁(t) + E₂(t).',
      },
      {
        label: 'Amplitudinea rezultantă',
        text: 'Pentru două unde cu aceeași amplitudine E₀ și diferență de drum optic δ = δ₂ − δ₁, amplitudinea oscilației rezultante este A = 2E₀ · |cos(π · δ / λ₀)|.',
      },
    ],
    interactiveLinks: [
      { label: 'Formula drumului optic δ = n·d', glossaryId: 'drumOptic' },
      { label: 'Principiul superpoziției', glossaryId: 'superpozitie' },
      { label: 'Vezi condițiile de maxim și minim', targetTopicId: 'maxime-minime' },
    ],
    diagramType: 'fringe-conditions',
    figureObservations: [
      'În vid, lungimea de undă este λ₀ = c·T, iar într-un mediu cu indice de refracție n devine λ = λ₀ / n.',
      'Diferența de fază dintre cele două unde în punctul P este Δφ = (2π / λ₀) · (δ₂ − δ₁).',
      'Dacă amplitudinile nu sunt egale (E₀₁ ≠ E₀₂), formula generală este A² = E₀₁² + E₀₂² + 2·E₀₁·E₀₂·cos(Δφ).',
    ],
    example: {
      title: 'Diferența de drum optic în apă față de aer',
      scenario:
        'O undă luminoasă roșie (λ₀ = 600 nm) ajunge în punctul P parcurgând r₁ = 10,000 mm și r₂ = 10,0015 mm. Comparați diferența de drum optic în aer (n = 1) și în apă (n = 4/3).',
      given: ['λ₀ = 600 nm', 'Δr = r₂ − r₁ = 1,5 μm = 1500 nm', 'n_aer = 1,00 ; n_apă = 1,333'],
      steps: [
        {
          label: '1. Diferența de drum optic în aer',
          detail: 'δ_aer = n_aer · (r₂ − r₁) = 1 · 1500 nm.',
          result: 'δ_aer = 1500 nm = 2,5 · λ₀ (minim)',
        },
        {
          label: '2. Diferența de drum optic în apă',
          detail: 'δ_apă = n_apă · (r₂ − r₁) = (4/3) · 1500 nm.',
          result: 'δ_apă = 2000 nm ≈ 3,33 · λ₀',
        },
      ],
      finalAnswer: 'Același traseu geometric produce diferențe de drum optic și stări de interferență distincte în funcție de indicele de refracție al mediului.',
      simulatorPreset: { wavelengthNm: 600, slitDistanceMm: 0.5, screenDistanceM: 1.2, mediumIndex: 1.33, hasPlate: false, whiteLight: false },
    },
  },
  {
    id: 'maxime-minime',
    index: 3,
    sectionId: 'baze',
    title: 'Condiții de maxim și minim. Franje',
    shortTitle: 'Maxime și minime',
    kind: 'lesson',
    summary:
      'Deoarece intensitatea luminoasă I este proporțională cu pătratul amplitudinii (I ~ A²), distribuția luminii în câmpul de interferență depinde de cos²(π·δ / λ₀).',
    keyDefinitions: [
      {
        label: 'Maxim de interferență (interferență constructivă)',
        text: 'Apare în punctele unde diferența de drum optic este un multiplu par de semilungimi de undă: δ = 2k · (λ₀ / 2) = k · λ₀, cu k ∈ ℤ. Amplitudinea devine A = 2E₀ și intensitatea I_max = 4I₀.',
      },
      {
        label: 'Minim de interferență (interferență distructivă)',
        text: 'Apare în punctele unde diferența de drum optic este un multiplu impar de semilungimi de undă: δ = (2k + 1) · (λ₀ / 2). Amplitudinea scade la 0 (pentru surse identice).',
      },
      {
        label: 'Franje de interferență',
        text: 'Curbele (sau benzile pe un ecran) care unesc punctele de maximă intensitate, respectiv de minimă intensitate. Pentru două surse punctiforme în spațiu, suprafețele de egală diferență de drum sunt hiperboloizi.',
      },
    ],
    interactiveLinks: [
      { label: 'Testează în Simulator 2D', targetTopicId: 'simulator-export' },
      { label: 'Formula intensității I(x)', glossaryId: 'superpozitie' },
      { label: 'Calculează în Dispozitivul Young', targetTopicId: 'young-geometrie' },
    ],
    diagramType: 'superposition',
    figureObservations: [
      'Toate maximele de interferență ale două unde identice au aceeași intensitate luminoasă (4I₀), independent de ordinul k (în absența difracției pe fante largi).',
      'Energia luminoasă nu se pierde la minimele de interferență: ea este redistribuită din zonele întunecate către zonele maxime luminoase.',
      'Pe un ecran paralel cu segmentul S₁S₂, hiperbolele de interferență apar ca benzi drepte, paralele și practic echidistante în apropierea axei centrale.',
    ],
    example: {
      title: 'Starea de interferență pentru o diferență de drum dată',
      scenario:
        'Două unde coerente cu λ₀ = 520 nm (lumină verde) ajung într-un punct P cu o diferență de drum optic δ = 1,82 μm. Stabiliți ce se observă în punctul P.',
      given: ['λ₀ = 520 nm', 'δ = 1,82 μm = 1820 nm'],
      steps: [
        {
          label: '1. Raportul δ / (λ₀/2)',
          detail: 'Semilungimea de undă este λ₀/2 = 260 nm. Împărțim δ la 260 nm: 1820 / 260 = 7.',
          result: 'δ = 7 · (λ₀ / 2)',
        },
        {
          label: '2. Identificarea parității',
          detail: 'Coeficientul 7 este un număr impar (2k + 1, cu k = 3).',
          result: 'Minim de interferență de ordin k = 3',
        },
      ],
      finalAnswer: 'În punctul P se formează un minim de interferență (întuneric), de ordinul k = 3.',
      simulatorPreset: { wavelengthNm: 520, slitDistanceMm: 0.5, screenDistanceM: 1.0, mediumIndex: 1, hasPlate: false, whiteLight: false },
    },
  },
  {
    id: 'young-geometrie',
    index: 4,
    sectionId: 'young',
    title: 'Dispozitivul Young și interfranja',
    shortTitle: 'Dispozitivul Young',
    kind: 'lesson',
    summary:
      'Pentru a obține două surse coerente dintr-o singură sursă S, un fascicul monocromatic trece printr-un ecran cu două fante paralele înguste S₁ și S₂ separate prin distanța a (sub 1 mm). Conform principiului lui Huygens, fantele devin surse secundare coerente ce luminează un ecran situat la distanța D (D ≫ a).',
    keyDefinitions: [
      {
        label: 'Diferența de drum geometric',
        text: 'În aproximația unghiurilor mici (D ≫ a și D ≫ x), sin α ≈ tg α ≈ x / D, deci diferența de drum este d = a · sin α = (a · x) / D.',
      },
      {
        label: 'Poziția maximului de ordin k',
        text: 'Din condiția n · d = k · λ₀ rezultă xₖ = k · (D / a) · λ, unde λ = λ₀ / n. Pentru k = 0 obținem x₀ = 0 (franja centrală).',
      },
      {
        label: 'Interfranja (i)',
        text: 'Distanța constantă dintre două maxime (sau două minime) vecine: i = x_{k+1} − x_k = (D / a) · λ = (λ₀ · D) / (n · a).',
      },
    ],
    interactiveLinks: [
      { label: 'Principiul lui Huygens', glossaryId: 'huygens' },
      { label: 'Interfranja i', glossaryId: 'interfranja' },
      { label: 'Deschide în Simulatorul complet', targetTopicId: 'simulator-export' },
      { label: 'Calculator Young', targetTopicId: 'calculator' },
    ],
    diagramType: 'young-geometry',
    figureObservations: [
      'Fantele S₁ și S₂ trebuie să fie foarte apropiate (0,1 – 1 mm) și înguste, deoarece interfranja i este invers proporțională cu distanța a dintre fante.',
      'Măsurând experimental interfranja i, distanța a dintre fante și distanța D până la ecran, se poate determina cu precizie lungimea de undă: λ = (a · i) / D.',
      'În centrul C al ecranului (x = 0) drumurile r₁ și r₂ sunt egale, formând întotdeauna maximul central de ordin k = 0.',
    ],
    example: {
      title: 'Determinarea interfranjei și modificarea geometriei',
      scenario:
        'Un dispozitiv Young are distanța dintre fante a = 0,5 mm și distanța până la ecran D = 1,2 m, fiind iluminat cu lumină verde-albăstruie de λ₀ = 500 nm. Să se afle interfranja i și noua distanță a′ pentru care interfranja se dublează.',
      given: ['a = 0,5 mm = 5·10⁻⁴ m', 'D = 1,2 m', 'λ₀ = 500 nm = 5·10⁻⁷ m', 'n = 1 (aer)'],
      steps: [
        {
          label: '1. Calculul interfranjei inițiale',
          detail: 'i = (λ₀ · D) / a = (5·10⁻⁷ · 1,2) / (5·10⁻⁴)',
          result: 'i = 1,2 mm',
        },
        {
          label: '2. Dublarea interfranjei (i′ = 2i)',
          detail: 'Deoarece i ~ 1/a, pentru i′ = 2i trebuie ca a′ = a / 2.',
          result: 'a′ = 0,25 mm',
        },
      ],
      finalAnswer: 'Interfranja este i = 1,2 mm; pentru a o dubla, fantele trebuie apropiate la a′ = 0,25 mm.',
      simulatorPreset: { wavelengthNm: 500, slitDistanceMm: 0.5, screenDistanceM: 1.2, mediumIndex: 1, hasPlate: false, whiteLight: false },
    },
  },
  {
    id: 'young-avansat',
    index: 5,
    sectionId: 'young',
    title: 'Lumină albă, medii și lame transparente',
    shortTitle: 'Lumină albă & lamă',
    kind: 'lesson',
    summary:
      'Când dispozitivul Young este iluminat cu lumină albă, cufundat într-un lichid transparent sau modificat prin introducerea unei lame cu fețe plan-paralele pe traseul unei fante, figura de interferență suferă transformări caracteristice.',
    keyDefinitions: [
      {
        label: 'Interferența în lumină albă',
        text: 'Radiațiile cu lungimi de undă diferite nu interferă între ele, ci formează sisteme proprii de franje. În centrul C (x = 0) toate culorile au maxim și recompun franja centrală albă, flancată simetric de benzi irizate (violet spre interior, roșu spre exterior).',
      },
      {
        label: 'Cufundarea în lichid (indice n)',
        text: 'Lungimea de undă scade în mediu la λ = λ₀ / n, astfel încât figura de interferență se comprimă: i′ = i / n.',
      },
      {
        label: 'Introducerea unei lame transparente (grosime e, indice n)',
        text: 'O lamă plasată în fața unei fante mărește drumul optic pe acel braț cu (n − 1)·e (în aer). Întreaga figură de interferență se deplasează rigid către acea fantă cu distanța Δ_k = (n − 1) · e · (D / a), independent de k și de λ.',
      },
    ],
    interactiveLinks: [
      { label: 'Drum optic prin lamă', glossaryId: 'drumOptic' },
      { label: 'Simulează lumina albă acum', targetTopicId: 'simulator-export' },
      { label: 'Calculator deplasare lamă', targetTopicId: 'calculator' },
    ],
    diagramType: 'young-plate',
    figureObservations: [
      'În lumină albă, după ordinul k = 2–3, franjele colorate ale diferitelor componente spectrale se suprapun și se estompează spre alb uniform.',
      'Deplasarea Δ_k produsă de o lamă cu fețe plan-paralele este aceeași pentru toate ordinele k: întreaga figură glisează ca un tot unitar, fără a modifica interfranja i.',
      'Această metodă permite măsurarea cu mare precizie a indicilor de refracție ai gazelor și lamelor subțiri (principiul interferometrului).',
    ],
    example: {
      title: 'Deplasarea franjelor cu o lamă transparentă',
      scenario:
        'Un dispozitiv Young în aer (a = 2 mm, D = 1 m, λ₀ = 680 nm) primește în fața fantei F₁ o lamă de sticlă cu n = 1,56, astfel încât prima franjă luminoasă (k = 1) ajunge în locul franjei centrale. Aflați grosimea e a lamei.',
      given: ['λ₀ = 680 nm', 'n = 1,56', 'Deplasarea Δ = 1 · i (un ordin k = 1)'],
      steps: [
        {
          label: '1. Egalarea deplasării cu o interfranjă',
          detail: 'Δ_k = (n − 1) · e · (D / a) = 1 · (λ₀ · D) / a',
          result: '(n − 1) · e = λ₀',
        },
        {
          label: '2. Calculul grosimii e',
          detail: 'e = λ₀ / (n − 1) = 680 nm / (1,56 − 1) = 680 / 0,56',
          result: 'e ≈ 1,21 μm',
        },
      ],
      finalAnswer: 'Grosimea necesară a lamei este e ≈ 1,21 μm (aproximativ 1,2 μm).',
      simulatorPreset: {
        wavelengthNm: 680,
        slitDistanceMm: 1.0,
        screenDistanceM: 1.0,
        mediumIndex: 1,
        hasPlate: true,
        plateThicknessUm: 1.2,
        plateIndex: 1.56,
        whiteLight: false,
      },
    },
  },
  {
    id: 'fresnel-irizatii',
    index: 6,
    sectionId: 'localizata',
    title: 'Oglinzile Fresnel și culorile lamelor subțiri',
    shortTitle: 'Oglinzi Fresnel & irizații',
    kind: 'lesson',
    summary:
      'Divizarea fasciculului de lumină se poate realiza și prin reflexie. Oglinzile lui Fresnel generează două imagini virtuale coerente ale aceleiași surse, iar peliculele subțiri (baloane de săpun, straturi de ulei pe apă, pene de păun) produc spectaculoase franje de interferență localizate.',
    keyDefinitions: [
      {
        label: 'Oglinzile lui Fresnel',
        text: 'Două oglinzi plane OA și OB înclinate între ele sub un unghi foarte mic α (aproape 180° între suprafețe) formează două imagini virtuale coerente S₁ și S₂ aflate pe un cerc de rază r = SO.',
      },
      {
        label: 'Interferența localizată',
        text: 'Când fasciculele coerente rezultă prin reflexie și refracție pe pelicule sau lame, franjele clare apar doar într-o anumită regiune din spațiu (pe lamă sau la infinit).',
      },
      {
        label: 'Culorile lamelor subțiri',
        text: 'Într-o peliculă iluminată cu lumină albă, pentru o anumită grosime și un anumit unghi de observație, anumite lungimi de undă suferă interferență constructivă, iar altele distructivă, generând irizații colorate.',
      },
    ],
    interactiveLinks: [
      { label: 'Pierderea semiundei la reflexie', glossaryId: 'semiunda', targetTopicId: 'lama-plan-paralela' },
      { label: 'Lama cu fețe plane și paralele', targetTopicId: 'lama-plan-paralela' },
    ],
    diagramType: 'fresnel-mirrors',
    figureObservations: [
      'E₁ este ecranul opac care blochează raza directă de la S către punctul P de pe ecranul E₂. Astfel, la P ajung fasciculele reflectate de cele două oglinzi, care pot interfera.',
      'Unghiul dintre direcțiile OS₁ și OS₂ este 2α, unde α este unghiul mic dintre planul prelungirii unei oglinzi și cealaltă oglindă.',
      'Irizațiile de pe scoicile sidefate, aripile unor fluturi sau peliculele de benzină pe asfalt umed sunt exemple directe de interferență pe structuri subțiri.',
    ],
    example: {
      title: 'De ce își schimbă culoarea o peliculă de săpun?',
      scenario:
        'Un balon de săpun iluminat cu lumină albă prezintă benzi verzi, magenta și albastre care curg și se modifică înainte de spargere.',
      given: ['Lumină incidentă albă (380 – 750 nm)', 'Indice de refracție soluție: n ≈ 1,33', 'Grosime variabilă d(y, t) sub influența gravitației și evaporării'],
      steps: [
        {
          label: '1. Scurgerea gravitațională',
          detail: 'Partea superioară a balonului devine mai subțire (d < 100 nm), iar baza mai groasă.',
          result: 'Variația continuă a drumului optic δ',
        },
        {
          label: '2. Selecția cromatică',
          detail: 'Acolo unde δ = k·λ, acea culoare este reflectată intens; unde δ = (2k+1)λ/2, culoarea este suprimată.',
          result: 'Benzi irizate succesive; zona foarte subțire (d → 0) devine neagră datorită saltului λ/2!',
        },
      ],
      finalAnswer: 'Chiar înainte să se spargă, zona cea mai subțire a peliculei apare neagră deoarece diferența de drum se reduce la saltul de semiundă λ/2 (minim de reflexie pentru toate culorile).',
    },
  },
  {
    id: 'lama-plan-paralela',
    index: 7,
    sectionId: 'localizata',
    title: 'Lama cu fețe plane și paralele',
    shortTitle: 'Lama cu fețe plane',
    kind: 'lesson',
    summary:
      'O rază incidentă sub unghiul i pe o lamă transparentă de grosime d și indice de refracție n se divizează: o parte se reflectă pe fața superioară (raza 2), iar o parte pătrunde în lamă, se reflectă pe fața inferioară și iese paralelă cu prima (raza 3).',
    keyDefinitions: [
      {
        label: 'Pierderea semiundei (λ₀/2)',
        text: 'La reflexia pe suprafața aer → lamă (mediu optic mai dens), raza 2 capătă un salt de fază de π, echivalent cu o diferență suplimentară de drum de λ₀ / 2.',
      },
      {
        label: 'Diferența de drum optic în lamă',
        text: 'δ = 2 · d · n · cos(r) + λ₀ / 2, unde r este unghiul de refracție determinat de legea lui Snell: sin(i) = n · sin(r).',
      },
      {
        label: 'Localizarea la infinit',
        text: 'Razele 2 și 3 părăsesc lama paralel; ele interferă în planul focal al unei lentile convergente (sau pe retina ochiului acomodat la infinit). Franjele se numesc de egală înclinație.',
      },
      {
        label: 'Inelele lui Haidinger',
        text: 'La iluminarea unei lame plane și paralele cu un fascicul extins, punctele de aceeași înclinație au aceeași diferență de fază. O lentilă convergentă le proiectează în planul focal ca inele concentrice; acestea sunt franje de egală înclinație, localizate la infinit.',
      },
      {
        label: 'Raza inelelor în planul focal',
        text: 'În lumină reflectată, δ = 2·n·d·cos(r) + λ₀/2, iar I/Iₘₐₓ = cos²(πδ/λ₀) pentru fascicule de amplitudini egale. Pentru unghiuri mici în aer, distanța radială ρ(q) față de centrul figurii satisface ρ(q)² ≈ q·n·λ₀·f²/d, deci ρ(q) ≈ f·√(q·n·λ₀/d). q este diferența de ordin față de centru; maximul sau minimul central depinde de faza centrală.',
      },
    ],
    interactiveLinks: [
      { label: 'Saltul de semiundă λ/2', glossaryId: 'semiunda' },
      { label: 'Calculator lamă plan-paralelă', targetTopicId: 'calculator' },
      { label: 'Simulează pelicule antireflex', targetTopicId: 'simulator-export' },
    ],
    diagramType: 'parallel-plate',
    figureObservations: [
      'În cazul incidenței normale (i = 0, r = 0), formula devine δ = 2·d·n + λ₀ / 2.',
      'Condiția de minim în reflexie (pentru ca pelicula să apară întunecată, principiu folosit la straturile antireflex de pe obiectivele foto) este 2·d·n·cos(r) + λ₀/2 = (2k+1)·λ₀/2, adică 2·d·n·cos(r) = k·λ₀.',
      'Pentru straturile antireflex cu o altă reflexie pe sticlă mai densă decât pelicula (n_aer < n_peliculă < n_sticlă), ambele raze suferă salt de λ/2, astfel că grosimea minimă de anulare a reflexiei este d = λ₀ / (4·n_peliculă).',
    ],
    example: {
      title: 'Grosimea minimă a unei pelicule întunecate în reflexie',
      scenario:
        'O peliculă de soluție glicerică (n = 1,73) în aer este iluminată cu radiație λ₀ = 500 nm sub un unghi de incidență i = 60°. Ce grosime minimă nenulă trebuie să aibă pelicula pentru a apărea întunecată în lumină reflectată?',
      given: ['n = 1,73', 'λ₀ = 500 nm', 'i = 60° (sin 60° = √3 / 2 ≈ 0,866)'],
      steps: [
        {
          label: '1. Unghiul de refracție r',
          detail: 'sin r = sin 60° / 1,73 ≈ 0,866 / 1,73 = 0,5 ⇒ r = 30° ⇒ cos r = √3 / 2 ≈ 0,866',
          result: 'cos r ≈ 0,866',
        },
        {
          label: '2. Condiția de minim (k = 1 pentru d > 0)',
          detail: 'δ = 2·d·n·cos r + λ₀/2 = (2k + 1)·λ₀/2 ⇒ 2·d·n·cos r = k·λ₀',
          result: 'd_min = λ₀ / (2 · n · cos r)',
        },
        {
          label: '3. Valoarea numerică',
          detail: 'd_min = 500 nm / (2 · 1,73 · 0,866) = 500 / 2,996',
          result: 'd_min ≈ 167 nm ≈ 0,17 μm',
        },
      ],
      finalAnswer: 'Grosimea minimă a peliculei pentru ca aceasta să apară întunecată este d_min ≈ 0,17 μm.',
    },
  },
  {
    id: 'pana-newton',
    index: 8,
    sectionId: 'localizata',
    title: 'Pana optică și inelele lui Newton',
    shortTitle: 'Pana optică & Newton',
    kind: 'lesson',
    summary:
      'Când cele două suprafețe reflectătoare nu sunt paralele, grosimea stratului variază spațial. Franjele de interferență se localizează chiar în vecinătatea suprafeței și unesc punctele de egală grosime.',
    keyDefinitions: [
      {
        label: 'Pana optică',
        text: 'Două suprafețe plane care formează un unghi diedru mic α. Sub incidență normală, condiția de maxim este 2·d_k·n + λ₀/2 = k·λ₀, iar interfranja dintre benzi drepte paralele cu muchia este i = λ₀ / (2·α·n).',
      },
      {
        label: 'Inelele lui Newton',
        text: 'Se obțin între o lentilă plan-convexă cu rază mare de curbură R și o lamă plană. Grosimea stratului de aer (indice n₁) la distanța radială r_k este d_k ≈ r_k² / (2R).',
      },
      {
        label: 'Diferența de drum la inelele lui Newton',
        text: 'δ = 2·d_k·n₁ + λ₀ / 2 = n₁ · (r_k² / R) + λ₀ / 2. În centru (r = 0, d = 0) apare o pată întunecată datorită saltului de semiundă λ₀/2.',
      },
    ],
    interactiveLinks: [
      { label: 'Franje de egală grosime', glossaryId: 'franjeEgalaGrosime' },
      { label: 'Simulează Inelele lui Newton', targetTopicId: 'simulator-export' },
      { label: 'Calculator Pană & Newton', targetTopicId: 'calculator' },
    ],
    diagramType: 'wedge-newton',
    figureObservations: [
      'Spre deosebire de dispozitivul Young, la inelele lui Newton inelele nu sunt echidistante: pe măsură ce ordinul k crește, inelele concentrice devin din ce în ce mai dese (r_k ~ √k).',
      'În optică de precizie, inelele lui Newton și pana optică sunt folosite ca etaloane interferometrice pentru a verifica planeitatea sau curbura suprafețelor șlefuite la nivel de nanometri.',
      'La pana optică, trecerea de la o franjă luminoasă la următoarea corespunde unei variații de grosime Δd = λ₀ / (2n).',
    ],
    example: {
      title: 'Variația grosimii unei pene optice',
      scenario:
        'Un fascicul monocromatic cu λ₀ = 630 nm cade normal pe o pană optică cu n = 1,5. Pe o porțiune a penei se observă 10 franje luminoase și 9 franje întunecoase între ele. Cu cât variază grosimea penei între prima și a 10-a franjă luminoasă?',
      given: ['λ₀ = 630 nm', 'n = 1,5', '10 franje luminoase ⇒ 9 intervale (interfranje) între prima și ultima'],
      steps: [
        {
          label: '1. Variația de grosime pe o interfranjă',
          detail: 'Din condiția de maxim consecutiv: 2·n·(d_{k+1} − d_k) = λ₀',
          result: 'Δd₁ = λ₀ / (2n) = 630 / (2 · 1,5) = 210 nm',
        },
        {
          label: '2. Variația totală pe 9 intervale',
          detail: 'Între 10 maxime consecutive există 9 interfranje: Δd_total = 9 · Δd₁',
          result: 'Δd_total = 9 · 210 nm = 1890 nm ≈ 1,89 μm',
        },
      ],
      finalAnswer: 'Grosimea penei optice variază cu aproximativ 1,89 μm (≈ 1,9 μm).',
    },
  },
  {
    id: 'exemple-aplicatii',
    index: 9,
    sectionId: 'practica',
    title: 'Aplicații practice și probleme ghidate',
    shortTitle: 'Aplicații & probleme',
    kind: 'practice',
    summary:
      'Explorează aplicațiile tehnologice și naturale ale interferenței luminii și rezolvă pas cu pas probleme practice reprezentative, cu posibilitatea de a trimite parametrii direct în simulatorul în timp real.',
    keyDefinitions: [
      {
        label: 'Straturi antireflex',
        text: 'Lentilele camerelor foto, ochelarilor și panourilor solare folosesc depuneri nanometrice (MgF₂) pentru a anula lumina reflectată prin interferență distructivă.',
      },
      {
        label: 'Interferometria metrologică',
        text: 'Măsurarea deplasărilor sub-nanometrice, controlul planeității oglinzilor astronomice și detectarea undelor gravitaționale (LIGO).',
      },
      {
        label: 'Colorația structurală în natură',
        text: 'Penele de păun, aripile fluturilor Morpho și sideful scoicilor produc culori metalice intense prin interferență în microstructuri stratificate.',
      },
    ],
    interactiveLinks: [
      { label: 'Deschide Simulatorul complet', targetTopicId: 'simulator-export' },
      { label: 'Deschide Calculatorul optic', targetTopicId: 'calculator' },
      { label: 'Mergi la Testul final', targetTopicId: 'test-final' },
    ],
    figureObservations: [],
  },
  {
    id: 'simulator-export',
    index: 10,
    sectionId: 'practica',
    title: 'Simulator în timp real & Export CSV/JSON',
    shortTitle: 'Simulator & Export',
    kind: 'simulator',
    summary:
      'Manipulează parametrii fizici în timp real (lungime de undă, fante, distanță, mediu optic, lamă transparentă, peliculă subțire sau inele Newton), sondează intensitatea cu cursorul tactil, ascultă sonificarea interferenței și exportă datele simulate în format CSV sau JSON.',
    keyDefinitions: [],
    interactiveLinks: [
      { label: 'Formula interfranjei', glossaryId: 'interfranja' },
      { label: 'Efectul lamei transparente', targetTopicId: 'young-avansat' },
      { label: 'Calculează valori exacte', targetTopicId: 'calculator' },
    ],
    figureObservations: [],
  },
  {
    id: 'calculator',
    index: 11,
    sectionId: 'practica',
    title: 'Calculator optic interactiv',
    shortTitle: 'Calculator optic',
    kind: 'calculator',
    summary:
      'Calculează instantaneu mărimile caracteristice pentru dispozitivul Young, lama cu fețe plane și paralele, pana optică și inelele lui Newton, cu afișarea pas cu pas a formulei substituite.',
    keyDefinitions: [],
    interactiveLinks: [
      { label: 'Verifică în Simulator', targetTopicId: 'simulator-export' },
      { label: 'Exersează la Testul final', targetTopicId: 'test-final' },
    ],
    figureObservations: [],
  },
  {
    id: 'test-final',
    index: 12,
    sectionId: 'evaluare',
    title: 'Test final de verificare interactiv',
    shortTitle: 'Test final',
    kind: 'quiz',
    summary:
      'Evaluează-ți cunoștințele teoretice și practice printr-un test interactiv cu 12 itemi (grilă, adevărat/fals, analiză de diagrame și probleme numerice), calculator integrat și feedback audio instant.',
    keyDefinitions: [],
    interactiveLinks: [],
    figureObservations: [],
  },
];

export interface PracticalScenario {
  id: string;
  category: 'Tehnologie' | 'Natură' | 'Problemă rezolvată';
  title: string;
  description: string;
  formulaLabel: string;
  given: string[];
  solutionSteps: string[];
  result: string;
  preset?: Partial<YoungParams>;
}

export const PRACTICAL_SCENARIOS: PracticalScenario[] = [
  {
    id: 'antireflex',
    category: 'Tehnologie',
    title: 'Strat antireflex pe o lentilă foto (λ₀ = 550 nm)',
    description:
      'Pentru a reduce reflexia nedorită în mijlocul spectrului vizibil (550 nm), pe sticlă (n_s = 1,52) se depune un strat subțire de fluorură de magneziu (n_p = 1,38). Deoarece ambele reflexii au loc pe medii mai dense, saltul λ/2 se compensează.',
    formulaLabel: '2 · n_p · d_min = λ₀ / 2  ⇒  d_min = λ₀ / (4 · n_p)',
    given: ['λ₀ = 550 nm', 'n_p = 1,38 (MgF₂)', 'Incidență normală (cos r = 1)'],
    solutionSteps: [
      'Pentru interferență distructivă între raza 1 (aer→MgF₂) și raza 2 (MgF₂→sticlă), diferența de drum este δ = 2·n_p·d.',
      'Condiția de prim minim este 2·n_p·d = λ₀ / 2.',
      'd_min = 550 nm / (4 · 1,38) ≈ 99,6 nm.',
    ],
    result: 'd_min ≈ 100 nm (de aceea lentilele tratate au o ușoară tentă violet-verzuie în reflexie)',
  },
  {
    id: 'young-apa',
    category: 'Problemă rezolvată',
    title: 'Dispozitiv Young cu determinare de λ₀ și cufundare în apă',
    description:
      'Pe un ecran situat la distanța necunoscută D de planul fantelor (a = 2 mm), primul maxim de interferență pentru λ₀ = 680 nm se află la x₁ = 0,34 mm. Să se afle D, deplasarea Δx₁ la îndepărtarea ecranului cu d = 0,5 m și interfranja în apă (v = 0,75·c).',
    formulaLabel: 'i = (λ₀ · D) / (n · a) ;  n = c / v',
    given: ['a = 2 mm', 'λ₀ = 680 nm', 'x₁ = 0,34 mm', 'd = 0,5 m', 'v = 0,75·c ⇒ n = 4/3'],
    solutionSteps: [
      'Deoarece k = 1, x₁ = i = 0,34 mm. Rezultă D = (i · a) / λ₀ = (0,34·10⁻³ · 2·10⁻³) / (680·10⁻⁹) = 1,0 m.',
      'La D′ = D + d = 1,5 m, noua poziție este x₁′ = x₁ · (1,5 / 1,0) = 0,51 mm ⇒ Δx₁ = 0,51 − 0,34 = 0,17 mm.',
      'În apă (n = 1 / 0,75 = 4/3), i_apă = i / n = 0,34 · 0,75 = 0,255 mm ≈ 0,25 mm.',
    ],
    result: 'D = 1 m ; Δx₁ = 0,17 mm ; i_apă ≈ 0,25 mm',
    preset: { wavelengthNm: 680, slitDistanceMm: 2.0, screenDistanceM: 1.0, mediumIndex: 1.33, hasPlate: false, whiteLight: false },
  },
  {
    id: 'young-lama',
    category: 'Problemă rezolvată',
    title: 'Măsurarea indicelui de refracție cu lama plan-paralelă',
    description:
      'Un dispozitiv Young (λ₀ = 589 nm, a = 0,8 mm, D = 1,6 m) are inițial franja centrală în C. După plasarea unei foițe transparente de grosime e = 4,0 μm în fața fantei S₁, franja centrală se deplasează cu Δ = 4,0 mm.',
    formulaLabel: 'Δ = (n − 1) · e · (D / a)',
    given: ['a = 0,8 mm', 'D = 1,6 m', 'e = 4,0 μm', 'Δ = 4,0 mm'],
    solutionSteps: [
      'Raportul geometric D / a = 1,6 m / (0,8·10⁻³ m) = 2000.',
      'Din Δ = (n − 1) · e · (D / a) obținem n − 1 = Δ / (e · 2000) = 4,0·10⁻³ / (4,0·10⁻⁶ · 2000) = 0,5.',
      'Rezultă n = 1 + 0,5 = 1,50.',
    ],
    result: 'n = 1,50 (sticlă crown / polimer optic)',
    preset: {
      wavelengthNm: 589,
      slitDistanceMm: 0.8,
      screenDistanceM: 1.6,
      mediumIndex: 1,
      hasPlate: true,
      plateThicknessUm: 4.0,
      plateIndex: 1.5,
      whiteLight: false,
    },
  },
  {
    id: 'newton-curbura',
    category: 'Tehnologie',
    title: 'Controlul razei de curbură a unei lentile prin inele Newton',
    description:
      'Într-un montaj cu inelele lui Newton în aer (n₁ = 1), iluminat cu lumină de sodiu (λ₀ = 589 nm), al 10-lea inel întunecat are raza r₁₀ = 3,43 mm. Determinați raza de curbură R a lentilei.',
    formulaLabel: 'δ = r_k² / R + λ₀ / 2  ⇒  pentru minim k: r_k² = k · λ₀ · R',
    given: ['k = 10 (inel întunecat)', 'λ₀ = 589 nm', 'r₁₀ = 3,43 mm = 3,43·10⁻³ m'],
    solutionSteps: [
      'Pentru minimul de ordin k, condiția δ = (2k+1)λ₀/2 conduce la r_k² / R = k · λ₀.',
      'R = r₁₀² / (10 · λ₀) = (3,43·10⁻³)² / (10 · 589·10⁻⁹).',
      'R = 11,765·10⁻⁶ / 5,89·10⁻⁶ ≈ 2,00 m.',
    ],
    result: 'R ≈ 2,00 m',
  },
  {
    id: 'irizatii-natura',
    category: 'Natură',
    title: 'Colorația structurală a penelor de păun și a uleiului pe apă',
    description:
      'Spre deosebire de pigmenții chimici care absorb lumina, culorile metalice ale penelor de păun sau irizațiile unei pelicule de ulei pe asfalt provin din interferența selectivă pe straturi subțiri de ordinul sutei de nanometri.',
    formulaLabel: 'δ = 2 · d · n · cos(r) + λ₀ / 2',
    given: ['Indice ulei: n ≈ 1,45', 'Grosime peliculă: d = 200 – 600 nm', 'Lumină naturală (albă)'],
    solutionSteps: [
      'Pe măsură ce unghiul de privire i variază, cos(r) se modifică și modifică drumul optic δ.',
      'Lungimea de undă care satisface δ = k·λ₀ este amplificată în direcția ochiului.',
      'De aceea nuanța percepută virează spectaculos (de ex. din verde în albastru-violet) când înclini capul.',
    ],
    result: 'Culoare dependentă de unghi (iridescență) — semnătura interferenței localizate.',
  },
];

export interface QuizQuestion {
  id: number;
  category: 'Teorie' | 'Adevărat / Fals' | 'Diagrame' | 'Calcul practic';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint?: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    category: 'Teorie',
    question: 'Ce condiție esențială trebuie să îndeplinească două unde luminoase pentru a produce o figură de interferență staționară?',
    options: [
      'Să aibă aceeași pulsație și o diferență de fază constantă în timp (să fie coerente)',
      'Să provină de la două becuri cu incandescență identice, alimentate la aceeași tensiune',
      'Să aibă lungimi de undă cât mai diferite pentru a acoperi tot spectrul vizibil',
      'Să se propage în direcții perpendiculare fără să se suprapună',
    ],
    correctIndex: 0,
    explanation:
      'Interferența staționară necesită unde coerente: aceeași frecvență/pulsație și diferență de fază constantă în timp.',
  },
  {
    id: 2,
    category: 'Teorie',
    question: 'Cum se definește drumul optic δ asociat unui drum geometric d într-un mediu transparent cu indicele de refracție n?',
    options: ['δ = d / n', 'δ = n · d', 'δ = (n − 1) · d', 'δ = n · d²'],
    correctIndex: 1,
    explanation: 'Drumul optic este produsul dintre indicele de refracție al mediului și distanța geometrică parcursă: δ = n · d.',
  },
  {
    id: 3,
    category: 'Adevărat / Fals',
    question: 'Apreciați afirmația: „Franjele de interferență formate de o pană optică sunt localizate la infinit.”',
    options: [
      'Adevărat — razele ies paralele și interferă doar la infinit',
      'Fals — franjele penei optice sunt localizate chiar în vecinătatea suprafeței penei',
    ],
    correctIndex: 1,
    explanation:
      'La lama cu fețe plane și paralele franjele sunt localizate la infinit, însă la pana optică ele sunt franje de egală grosime localizate pe pană.',
  },
  {
    id: 4,
    category: 'Adevărat / Fals',
    question:
      'Apreciați afirmația: „Atunci când dispozitivul Young este iluminat cu lumină albă, maximele de ordin k > 0 de culoare roșie sunt mai îndepărtate de centrul ecranului decât cele violete.”',
    options: [
      'Adevărat — deoarece λ_roșu > λ_violet, iar x_k ~ λ',
      'Fals — toate culorile au interfranja identică',
    ],
    correctIndex: 0,
    explanation:
      'Poziția maximului de ordin k este x_k = k · (D/a) · λ. Deoarece λ_roșu (≈650–700 nm) > λ_violet (≈400 nm), franjele roșii sunt mai depărtate de axul central.',
  },
  {
    id: 5,
    category: 'Teorie',
    question: 'Ce valoare are diferența de drum optic δ pentru apariția unui minim de interferență?',
    options: [
      'δ = 2k · (λ₀ / 2)',
      'δ = (2k + 1) · (λ₀ / 2)',
      'δ = k · λ₀',
      'δ = 0',
    ],
    correctIndex: 1,
    explanation:
      'Minimul de interferență (interferența distructivă) apare când diferența de drum optic este un multiplu impar de semilungimi de undă: δ = (2k + 1)·λ₀/2.',
  },
  {
    id: 6,
    category: 'Diagrame',
    question:
      'În dispozitivul Young, dacă în fața fantei superioare S₁ se așază o lamă transparentă cu fețe plan-paralele (n > 1), în ce direcție se deplasează franja centrală?',
    options: [
      'Se deplasează spre partea fantei S₁ (în fața căreia s-a pus lama)',
      'Se deplasează spre fanta liberă S₂',
      'Rămâne nemișcată în centrul C, dar se modifică interfranja',
      'Dispare complet figura de interferență',
    ],
    correctIndex: 0,
    explanation:
      'Lama mărește drumul optic pe traseul care iese din S₁. Pentru ca drumurile optice totale să redevină egale (δ = 0), drumul geometric din S₁ trebuie să fie mai mic, deci franja centrală se mută spre S₁.',
  },
  {
    id: 7,
    category: 'Calcul practic',
    question:
      'Un dispozitiv Young are distanța dintre fante a = 1 mm, distanța până la ecran D = 100 cm și folosește lumină cu λ₀ = 0,5 μm (500 nm) în aer. Care este interfranja i?',
    options: ['0,25 mm', '0,50 mm', '1,00 mm', '2,00 mm'],
    correctIndex: 1,
    explanation: 'i = (λ₀ · D) / a = (0,5·10⁻⁶ m · 1 m) / (1·10⁻³ m) = 0,5·10⁻³ m = 0,50 mm.',
    hint: 'Folosește formula i = (λ · D) / a cu λ = 500 nm = 5·10⁻⁷ m, D = 1 m, a = 10⁻³ m.',
  },
  {
    id: 8,
    category: 'Calcul practic',
    question:
      'Dacă întregul dispozitiv Young de la o experiență (cu interfranja în aer i = 1,2 mm) este cufundat într-un lichid transparent cu indicele de refracție n = 1,5, cât devine noua interfranjă i′?',
    options: ['1,8 mm', '1,2 mm', '0,8 mm', '0,6 mm'],
    correctIndex: 2,
    explanation: 'În lichid λ = λ₀ / n, deci interfranja scade de n ori: i′ = i / n = 1,2 mm / 1,5 = 0,8 mm.',
    hint: 'Împarte interfranja din aer la indicele de refracție n.',
  },
  {
    id: 9,
    category: 'Teorie',
    question:
      'De ce apare termenul suplimentar λ₀ / 2 în formula diferenței de drum la reflexia pe lama cu fețe plane și paralele (δ = 2·d·n·cos r + λ₀/2)?',
    options: [
      'Datorită absorbției luminii în interiorul lamei',
      'Datorită pierderii semiundei (salt de fază de π) la reflexia pe mediul optic mai dens',
      'Datorită difracției la marginile ecranului',
      'Datorită dispersiei luminii monocromatice',
    ],
    correctIndex: 1,
    explanation:
      'La reflexia undei electromagnetice pe suprafața de separație către un mediu optic mai dens (n_lamă > n_aer), câmpul electric își inversează sensul, echivalent cu un drum suplimentar de λ₀/2.',
  },
  {
    id: 10,
    category: 'Diagrame',
    question:
      'În montajul pentru obținerea inelelor lui Newton (lentilă plan-convexă pe lamă plană în aer), ce se observă chiar în punctul central de contact (r = 0, d = 0) în lumină reflectată?',
    options: [
      'O pată centrală foarte luminoasă',
      'O pată centrală întunecată (minim de interferență)',
      'Un inel de culoare roșie',
      'Nicio figură, deoarece stratul de aer lipsește',
    ],
    correctIndex: 1,
    explanation:
      'În punctul de contact d = 0, însă diferența de drum δ = 2·d·n + λ₀/2 devine δ = λ₀/2 (număr impar de semilungimi de undă), producând un minim central (pată neagră).',
  },
  {
    id: 11,
    category: 'Calcul practic',
    question:
      'Un fascicul monocromatic (λ₀ = 600 nm) cade normal pe o pană optică cu n = 1,5. Cu cât crește grosimea penei între două franje luminoase consecutive?',
    options: ['150 nm', '200 nm', '300 nm', '450 nm'],
    correctIndex: 1,
    explanation: 'Din 2·n·Δd = λ₀ rezultă Δd = λ₀ / (2·n) = 600 nm / (2 · 1,5) = 200 nm.',
    hint: 'Între două maxime consecutive, drumul optic dus-întors 2·n·Δd crește cu λ₀.',
  },
  {
    id: 12,
    category: 'Calcul practic',
    question:
      'Într-un dispozitiv Young în aer (D = 1 m, a = 1 mm), se introduce pe traseul unei fante o lamă cu fețe plan-paralele (e = 2 μm, n = 1,5). Cu cât se deplasează întreaga figură de interferență?',
    options: ['0,5 mm', '1,0 mm', '1,5 mm', '2,0 mm'],
    correctIndex: 1,
    explanation:
      'Δ = (n − 1) · e · (D / a) = (1,5 − 1) · (2·10⁻⁶ m) · (1 m / 10⁻³ m) = 0,5 · 2·10⁻³ m = 1,0 mm.',
    hint: 'Aplică formula Δ = (n − 1) · e · D / a.',
  },
];

const subscriptMap: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', k: 'ₖ', l: 'ₗ',
  m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ',
  u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

function formatLessonIndices(value: unknown): void {
  if (!value || typeof value !== 'object') return;
  for (const [key, nested] of Object.entries(value)) {
    if (typeof nested === 'string') {
      (value as Record<string, unknown>)[key] = nested.replace(/_\{([^{}]+)\}|_([\p{Letter}\p{Number}]+)/gu, (_match, grouped: string | undefined, plain: string | undefined) => {
        const index = grouped ?? plain ?? '';
        const plainIndex = index.normalize('NFD').replace(/\p{Diacritic}/gu, '');
        return [...plainIndex].map((character) => subscriptMap[character] ?? subscriptMap[character.toLowerCase()] ?? character).join('');
      });
    } else {
      formatLessonIndices(nested);
    }
  }
}

for (const lessonData of [LESSON_SECTIONS, GLOSSARY_ITEMS, LESSON_TOPICS, PRACTICAL_SCENARIOS, QUIZ_QUESTIONS]) {
  formatLessonIndices(lessonData);
}
