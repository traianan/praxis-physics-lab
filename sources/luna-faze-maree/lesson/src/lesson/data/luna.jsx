import { Moon, Waves, Orbit as OrbitIcon } from 'lucide-react';

// Datele lecției „Luna: faze și maree”: teme, probleme, întrebări, formule, glosar, resurse.
// Componentele generice (Probleme, Test, Ghid, Fișa PDF) le citesc din contextul lecției.

export const PROBLEMS = [
  {
    id: 'l1', cat: 'faz', level: 1,
    title: 'Cu cât întârzie zilnic răsăritul Lunii',
    text: 'Luna face un ocol complet față de Soare (de la o Lună nouă la următoarea) în 29,53 zile. Cu câte minute răsare Luna, în medie, mai târziu de la o zi la alta?',
    given: ['T_{sin} = 29{,}53\\ \\text{zile}', '1\\ \\text{zi} = 24\\ \\text{h} = 1440\\ \\text{min}'],
    steps: [
      ['În 29,53 zile solare Luna rămâne în urma Soarelui cu un ocol întreg, deci pe cer se produc doar 29,53 − 1 = 28,53 „răsărituri de Lună”.', 'n = 29{,}53 - 1 = 28{,}53'],
      ['Ziua lunară (intervalul dintre două răsărituri ale Lunii) este deci:', 'T_L = \\frac{29{,}53 \\cdot 24\\ \\text{h}}{28{,}53} \\approx 24{,}84\\ \\text{h}'],
      ['Întârzierea zilnică:', '\\Delta t = \\frac{1440\\ \\text{min}}{28{,}53} \\approx 50{,}5\\ \\text{min}'],
    ],
    answer: { value: 50.5, tol: 0.6, unit: 'min' },
    note: 'Valoarea e o medie: în funcție de anotimp și latitudine întârzierea variază între ~20 min și peste 1 h (de aici „Luna recoltei” din septembrie, care răsare aproape la aceeași oră câteva seri la rând).',
  },
  {
    id: 'l2', cat: 'faz', level: 2,
    title: 'Luna sinodică din luna siderală',
    text: 'Luna face o rotație completă în jurul Pământului față de stele în 27,32 zile (luna siderală), iar Pământul face o rotație în jurul Soarelui în 365,26 zile. Calculează luna sinodică (intervalul dintre două Luni noi).',
    given: ['T_{sid} = 27{,}32\\ \\text{zile}', 'T_{an} = 365{,}26\\ \\text{zile}'],
    steps: [
      ['Vitezele unghiulare (ocoluri pe zi) ale Lunii față de stele și ale Soarelui pe cer:', '\\omega_L = \\frac{1}{27{,}32}, \\quad \\omega_S = \\frac{1}{365{,}26}'],
      ['Față de Soare, Luna avansează cu diferența lor; un ocol complet față de Soare durează:', '\\frac{1}{T_{sin}} = \\frac{1}{T_{sid}} - \\frac{1}{T_{an}}'],
      ['Calculul:', 'T_{sin} = \\frac{27{,}32 \\cdot 365{,}26}{365{,}26 - 27{,}32} = \\frac{9978{,}9}{337{,}94} \\approx 29{,}53\\ \\text{zile}'],
    ],
    answer: { value: 29.53, tol: 0.03, unit: 'zile' },
    note: 'Aceeași formulă dă diferența dintre ziua siderală și cea solară a Pământului (ca la problema „zilei siderale” din lecția despre mișcările Pământului).',
  },
  {
    id: 'l3', cat: 'faz', level: 2,
    title: 'Ce fracțiune din Lună e luminată la 5 zile',
    text: 'Câte procente din discul Lunii sunt luminate la 5 zile după Luna nouă? Consideră că elongația crește uniform cu 360° într-o lună sinodică de 29,53 zile.',
    given: ['t = 5\\ \\text{zile}', 'T_{sin} = 29{,}53\\ \\text{zile}', 'k = \\frac{1-\\cos E}{2}'],
    steps: [
      ['Elongația (unghiul Soare – Pământ – Lună):', 'E = 360^\\circ \\cdot \\frac{5}{29{,}53} \\approx 60{,}96^\\circ'],
      ['Fracțiunea iluminată a discului:', 'k = \\frac{1 - \\cos 60{,}96^\\circ}{2} = \\frac{1 - 0{,}485}{2} \\approx 0{,}257'],
      ['Rezultatul:', 'k \\approx 25{,}7\\ \\%'],
    ],
    answer: { value: 25.7, tol: 0.6, unit: '%' },
    note: 'Faza este o „seceră în creștere” (în formă de D subțire). La primul pătrar (E = 90°) k = 50 %, la Lună plină k = 100 %.',
  },
  {
    id: 'l4', cat: 'faz', level: 1,
    title: 'Viteza orbitală a Lunii',
    text: 'Considerând orbita Lunii un cerc cu raza de 384 400 km, parcurs într-o lună siderală (27,32 zile), calculează viteza orbitală medie a Lunii în km/s.',
    given: ['d = 384\\,400\\ \\text{km}', 'T_{sid} = 27{,}32\\ \\text{zile}'],
    steps: [
      ['Lungimea orbitei:', 'L = 2\\pi d = 2\\pi \\cdot 384\\,400 \\approx 2{,}415\\cdot10^{6}\\ \\text{km}'],
      ['Perioada în secunde:', 'T = 27{,}32 \\cdot 86\\,400 \\approx 2{,}360\\cdot10^{6}\\ \\text{s}'],
      ['Viteza:', 'v = \\frac{L}{T} \\approx 1{,}02\\ \\text{km/s} \\approx 3680\\ \\text{km/h}'],
    ],
    answer: { value: 1.02, tol: 0.02, unit: 'km/s' },
    note: 'Pe cer, Luna se deplasează printre stele cu ~13,2° pe zi, adică aproximativ cu propriul diametru (0,5°) pe oră.',
  },
  {
    id: 'l5', cat: 'mar', level: 2,
    title: 'Mareea Lunii față de mareea Soarelui',
    text: 'Forța mareică este proporțională cu M/d³. De câte ori este efectul mareic al Lunii mai mare decât al Soarelui? (Bonus: de câte ori e mai mare atracția gravitațională a Soarelui, proporțională cu M/d²?)',
    given: ['M_L = 7{,}342\\cdot10^{22}\\ \\text{kg}', 'd_L = 3{,}844\\cdot10^{5}\\ \\text{km}', 'M_S = 1{,}989\\cdot10^{30}\\ \\text{kg}', 'd_S = 1{,}496\\cdot10^{8}\\ \\text{km}'],
    steps: [
      ['Raportul maselor și al distanțelor:', '\\frac{M_L}{M_S} = 3{,}69\\cdot10^{-8}, \\qquad \\frac{d_S}{d_L} = 389{,}2'],
      ['Raportul forțelor mareice (cu cubul distanței):', '\\frac{a_L}{a_S} = \\frac{M_L}{M_S}\\left(\\frac{d_S}{d_L}\\right)^3 = 3{,}69\\cdot10^{-8} \\cdot 5{,}89\\cdot10^{7} \\approx 2{,}18'],
      ['Bonus: raportul atracțiilor (cu pătratul distanței):', '\\frac{F_S}{F_L} = \\frac{M_S}{M_L}\\left(\\frac{d_L}{d_S}\\right)^2 = \\frac{2{,}71\\cdot10^{7}}{1{,}515\\cdot10^{5}} \\approx 179'],
    ],
    answer: { value: 2.18, tol: 0.05, unit: '' },
    note: 'Soarele atrage Pământul de ~179 de ori mai tare decât Luna, dar e atât de departe încât diferența de atracție între fețele Pământului e mică: efectul său mareic e doar 1/2,18 ≈ 46 % din al Lunii.',
  },
  {
    id: 'l6', cat: 'mar', level: 1,
    title: 'Ora mareei înalte de a doua zi',
    text: 'Într-un port de la Oceanul Atlantic, mareea înaltă de dimineață are loc astăzi la ora 06:10. La ce oră va avea loc mareea înaltă de dimineață de mâine? Exprimă rezultatul în ore zecimale (de exemplu 7,5 pentru 07:30).',
    given: ['t_0 = 06{:}10', 'T_{maree} = 12\\ \\text{h}\\ 25\\ \\text{min}'],
    steps: [
      ['Mareele înalte se repetă la jumătate de zi lunară: 12 h 25 min. A doua maree înaltă de azi:', '06{:}10 + 12{:}25 = 18{:}35'],
      ['Următoarea (mâine dimineață):', '18{:}35 + 12{:}25 = 31{:}00 \\Rightarrow 07{:}00'],
      ['Adică ~50 de minute mai târziu decât azi:', 't = 7{,}0\\ \\text{h}'],
    ],
    answer: { value: 7.0, tol: 0.05, unit: 'h' },
    note: 'Tabelele de maree ale porturilor folosesc exact această regularitate, corectată cu constantele locale ale fiecărui port.',
  },
  {
    id: 'l7', cat: 'mar', level: 2,
    title: 'Mareele la perigeu și la apogeu',
    text: 'De câte ori este mai mare forța mareică a Lunii când aceasta se află la perigeu (356 500 km) decât la apogeu (406 700 km)?',
    given: ['d_{p} = 356\\,500\\ \\text{km}', 'd_{a} = 406\\,700\\ \\text{km}', 'a_m \\sim \\frac{1}{d^3}'],
    steps: [
      ['Forța mareică scade cu cubul distanței:', '\\frac{a_p}{a_a} = \\left(\\frac{d_a}{d_p}\\right)^3'],
      ['Raportul distanțelor:', '\\frac{406\\,700}{356\\,500} \\approx 1{,}1408'],
      ['Ridicat la cub:', '1{,}1408^3 \\approx 1{,}48'],
    ],
    answer: { value: 1.48, tol: 0.02, unit: '' },
    note: 'Prin comparație, diametrul aparent al Lunii crește doar cu 14 %, iar atracția gravitațională cu 30 %. Mareele vii de la perigeu („maree de superlună”) sunt cele mai mari ale anului.',
  },
  {
    id: 'l8', cat: 'mar', level: 2,
    title: 'Mareele vii față de mareele moarte',
    text: 'Efectul mareic al Soarelui este 0,46 din cel al Lunii. Consideră că la Lună nouă și plină cele două efecte se adună, iar la pătrare se scad. De câte ori este mai mare amplitudinea mareelor vii decât a mareelor moarte?',
    given: ['\\frac{a_S}{a_L} = 0{,}46'],
    steps: [
      ['La sizigii (Lună nouă, Lună plină) umflăturile sunt pe aceeași direcție:', 'A_{vii} = 1 + 0{,}46 = 1{,}46'],
      ['La pătrare umflătura Soarelui e perpendiculară și se scade:', 'A_{moarte} = 1 - 0{,}46 = 0{,}54'],
      ['Raportul:', '\\frac{A_{vii}}{A_{moarte}} = \\frac{1{,}46}{0{,}54} \\approx 2{,}70'],
    ],
    answer: { value: 2.7, tol: 0.05, unit: '' },
    note: 'În porturile reale raportul e de obicei între 1,5 și 3, în funcție de forma bazinului.',
  },
  {
    id: 'l9', cat: 'sis', level: 2,
    title: 'Unde se află centrul de masă Pământ – Lună',
    text: 'Masa Pământului este de 81,3 ori mai mare decât a Lunii, iar distanța medie dintre centre este 384 400 km. La ce distanță de centrul Pământului se află centrul de masă al sistemului? Este în interiorul Pământului (R = 6371 km)?',
    given: ['\\frac{M_P}{M_L} = 81{,}3', 'd = 384\\,400\\ \\text{km}', 'R_P = 6371\\ \\text{km}'],
    steps: [
      ['Centrul de masă împarte distanța invers proporțional cu masele:', 'M_P\\, r_P = M_L\\, r_L, \\qquad r_P + r_L = d'],
      ['Distanța față de centrul Pământului:', 'r_P = \\frac{d}{1 + M_P/M_L} = \\frac{384\\,400}{82{,}3} \\approx 4671\\ \\text{km}'],
      ['Comparația cu raza Pământului:', '6371 - 4671 = 1700\\ \\text{km sub suprafață}'],
    ],
    answer: { value: 4671, tol: 15, unit: 'km' },
    note: 'Pentru Pluto și Charon (raport de mase 8,2) centrul de masă se află în afara lui Pluto, între cele două corpuri.',
  },
  {
    id: 'l10', cat: 'sis', level: 1,
    title: 'Cât dura ziua în Devonian',
    text: 'Coralii fosili din Devonian (acum ~380 de milioane de ani) arată ~400 de straturi zilnice într-un an. Durata anului (8766 h) nu s-a schimbat. Câte ore avea atunci o zi?',
    given: ['T_{an} = 365{,}25 \\cdot 24 = 8766\\ \\text{h}', 'n = 400\\ \\text{zile/an}'],
    steps: [
      ['Anul are aceeași durată, dar e împărțit în mai multe zile:', 'T_{zi} = \\frac{T_{an}}{n}'],
      ['Calculul:', 'T_{zi} = \\frac{8766\\ \\text{h}}{400} \\approx 21{,}9\\ \\text{h}'],
    ],
    answer: { value: 21.9, tol: 0.1, unit: 'h' },
    note: 'Ziua s-a lungit de atunci cu ~2,1 h din cauza frânării mareice produse de Lună. Ritmul actual este de ~2 ms pe secol.',
  },
];

export const QUESTIONS = [
  { cat: 'Faze', q: 'Care este cauza fazelor Lunii?', o: ['umbra Pământului care cade pe Lună', 'unghiul diferit din care vedem jumătatea luminată de Soare a Lunii', 'variația distanței Pământ – Lună', 'norii din atmosfera Lunii'], a: 1, e: 'Soarele luminează mereu jumătate din Lună; pe parcursul orbitei vedem o parte mai mare sau mai mică din această jumătate. Umbra Pământului produce doar eclipsele de Lună.' },
  { cat: 'Faze', q: 'Luna sinodică (de la o Lună nouă la următoarea) durează aproximativ:', o: ['27,32 zile', '29,53 zile', '30,44 zile', '28 de zile exact'], a: 1, e: '29,53 zile. 27,32 zile este luna siderală (față de stele).' },
  { cat: 'Faze', q: 'De ce luna sinodică este mai lungă decât cea siderală?', o: ['pentru că Luna încetinește la apogeu', 'pentru că între timp Pământul înaintează pe orbită, iar Luna trebuie să mai parcurgă ~29° ca să revină între Pământ și Soare', 'din cauza rotației Pământului', 'din cauza refracției atmosferice'], a: 1, e: 'În 27,3 zile Pământul parcurge ~27° pe orbită; Luna mai are nevoie de ~2,2 zile pentru a reveni în aceeași poziție față de Soare.' },
  { cat: 'Faze', q: 'La Luna plină, Luna se află:', o: ['între Soare și Pământ', 'de partea opusă Soarelui față de Pământ', 'la 90° de Soare', 'în umbra Pământului'], a: 1, e: 'Elongația este 180°: vedem întreaga jumătate luminată. De obicei Luna plină trece pe deasupra sau pe dedesubtul umbrei Pământului, de aceea nu avem eclipsă în fiecare lună.' },
  { cat: 'Faze', q: 'Luna plină răsare aproximativ:', o: ['la răsăritul Soarelui', 'la amiază', 'la apusul Soarelui', 'la miezul nopții'], a: 2, e: 'Fiind opusă Soarelui, Luna plină răsare când apune Soarele și apune când răsare Soarele: stă pe cer toată noaptea.' },
  { cat: 'Faze', q: 'În medie, Luna răsare în fiecare zi mai târziu cu aproximativ:', o: ['4 minute', '12 minute', '50 de minute', '2 ore'], a: 2, e: 'Luna avansează ~12,2° pe zi față de Soare; Pământul are nevoie de ~50 min ca să se rotească în plus cu acest unghi.' },
  { cat: 'Faze', q: 'Ce procent din discul Lunii este luminat la primul pătrar?', o: ['25 %', '50 %', '75 %', '100 %'], a: 1, e: 'La pătrar elongația e 90° și k = (1 − cos 90°)/2 = 0,5: vedem jumătate din disc luminat, deși Luna a parcurs doar un sfert din ciclu.' },
  { cat: 'Faze', q: 'În emisfera nordică, o Lună în formă de literă „D” este:', o: ['în descreștere', 'în creștere', 'plină', 'nouă'], a: 1, e: '„Luna e mincinoasă”: D (descrește) apare când Luna crește, iar C (crește) când Luna descrește. În emisfera sudică forma e întoarsă.' },
  { cat: 'Faze', q: 'Secera subțire a Lunii în creștere se vede:', o: ['dimineața, la est, înainte de răsăritul Soarelui', 'seara, la vest, după apusul Soarelui', 'la miezul nopții, la sud', 'toată noaptea'], a: 1, e: 'La 2–3 zile după Luna nouă, Luna e la ~30° est de Soare și apune la scurt timp după el. Secera în descreștere se vede dimineața, la est.' },
  { cat: 'Faze', q: 'Lumina cenușie (palidă) de pe partea neluminată a unei seceri lunare este:', o: ['lumina proprie a rocilor lunare', 'lumina Soarelui reflectată de Pământ spre Lună', 'lumina stelelor', 'un efect al atmosferei lunare'], a: 1, e: 'Văzut de pe Lună, Pământul e atunci aproape „plin” și o luminează de ~50 de ori mai puternic decât Luna plină luminează Pământul.' },
  { cat: 'Faze', q: 'O „superlună” este:', o: ['o Lună plină aflată aproape de perigeu, cu diametrul aparent cu până la ~14 % mai mare decât la apogeu', 'o Lună de două ori mai mare decât de obicei', 'a doua Lună plină dintr-o lună calendaristică', 'o Lună eclipsată'], a: 0, e: 'Diferența perigeu – apogeu (356 500 vs 406 700 km) face Luna cu ~14 % mai mare și cu ~30 % mai strălucitoare. A doua Lună plină dintr-o lună se numește „lună albastră”.' },
  { cat: 'Faze', q: 'Ultimul pătrar se vede cel mai bine:', o: ['seara, imediat după apus', 'dimineața, sus pe cer la răsăritul Soarelui', 'la amiază, lângă Soare', 'niciodată, pentru că e întunecat'], a: 1, e: 'Ultimul pătrar răsare pe la miezul nopții și ajunge cel mai sus pe cer la răsăritul Soarelui; poate fi văzut și dimineața pe cerul albastru.' },
  { cat: 'Faze', q: 'Viteza orbitală medie a Lunii în jurul Pământului este aproximativ:', o: ['0,1 km/s', '1 km/s', '30 km/s', '465 m/s'], a: 1, e: 'v = 2π · 384 400 km / 27,32 zile ≈ 1,02 km/s. 30 km/s este viteza Pământului în jurul Soarelui.' },
  { cat: 'Faze', q: 'Cu cât se deplasează Luna pe cer printre stele într-o zi?', o: ['≈ 1°', '≈ 13°', '≈ 30°', '≈ 90°'], a: 1, e: '360° / 27,32 zile ≈ 13,2° pe zi – aproximativ propriul diametru (0,5°) pe oră.' },

  { cat: 'Maree', q: 'Mareele sunt produse în principal de:', o: ['vânturile puternice', 'diferența dintre atracția Lunii asupra părților apropiate și depărtate ale Pământului', 'rotația Pământului singură', 'cutremurele submarine'], a: 1, e: 'Forța mareică este diferența dintre atracția locală și cea din centrul Pământului; ea scade cu cubul distanței.' },
  { cat: 'Maree', q: 'De ce există o umflătură mareică și pe partea Pământului opusă Lunii?', o: ['din cauza forței centrifuge a rotației zilnice', 'pentru că acolo apa e atrasă mai slab decât centrul Pământului și „rămâne în urmă”', 'din cauza Soarelui', 'nu există o asemenea umflătură'], a: 1, e: 'Față de centrul Pământului, apa de pe fața opusă e trasă mai puțin spre Lună, deci se îndepărtează de centru în sens opus. Rotația zilnică nu are rol aici.' },
  { cat: 'Maree', q: 'Intervalul mediu dintre două maree înalte consecutive este:', o: ['12 h', '12 h 25 min', '24 h', '6 h'], a: 1, e: 'Jumătate din ziua lunară de 24 h 50 min: 12 h 25 min.' },
  { cat: 'Maree', q: 'Forța mareică a unui corp ceresc scade cu distanța d proporțional cu:', o: ['1/d', '1/d²', '1/d³', 'nu depinde de distanță'], a: 2, e: 'Atracția scade cu 1/d², dar diferența de atracție dintre două puncte (forța mareică) scade cu 1/d³.' },
  { cat: 'Maree', q: 'Efectul mareic al Soarelui, comparat cu al Lunii, este:', o: ['de 179 de ori mai mare', 'aproximativ egal', 'aproximativ 46 % din al Lunii', 'neglijabil'], a: 2, e: 'Atracția Soarelui e de 179 de ori mai mare, dar efectul mareic (∝ M/d³) e doar ~0,46 din al Lunii.' },
  { cat: 'Maree', q: 'Mareele vii (cu amplitudinea cea mai mare) au loc:', o: ['la Lună nouă și la Lună plină', 'la primul și ultimul pătrar', 'doar vara', 'doar la apogeu'], a: 0, e: 'La sizigii Soarele, Pământul și Luna sunt aliniați, iar umflăturile lor mareice se adună.' },
  { cat: 'Maree', q: 'Mareele moarte (cu amplitudinea cea mai mică) au loc:', o: ['la Lună plină', 'la pătrare, când Soarele și Luna sunt la 90° unul de altul', 'în timpul eclipselor', 'la solstiții'], a: 1, e: 'Umflătura Soarelui e perpendiculară pe a Lunii și le reduce amplitudinea: 1 − 0,46 = 0,54.' },
  { cat: 'Maree', q: 'Unde se înregistrează cele mai mari maree de pe Pământ (~16 m)?', o: ['Marea Neagră', 'Golful Fundy (Canada)', 'Marea Mediterană', 'în mijlocul Oceanului Pacific'], a: 1, e: 'Golful Fundy, în formă de pâlnie, oscilează în rezonanță cu perioada mareei (~12,4 h) și amplifică mareea.' },
  { cat: 'Maree', q: 'De ce mareele din Marea Neagră sunt aproape imperceptibile (sub 10 cm)?', o: ['pentru că e prea la nord', 'pentru că e o mare aproape închisă, legată de ocean doar prin strâmtori înguste', 'pentru că apa ei e sărată', 'pentru că Luna nu trece niciodată deasupra ei'], a: 1, e: 'Mareea oceanică nu poate pătrunde prin Bosfor și Dardanele, iar bazinul mic produce o maree proprie de doar câțiva centimetri.' },
  { cat: 'Maree', q: 'De ce mareele înalte au loc în fiecare zi cu ~50 de minute mai târziu?', o: ['pentru că Pământul încetinește', 'pentru că Luna înaintează pe orbită și Pământul trebuie să se rotească ~50 min în plus ca un loc să ajungă din nou sub Lună', 'din cauza vânturilor', 'din cauza Soarelui'], a: 1, e: 'Ziua lunară are 24 h 50 min, la fel ca intervalul dintre două răsărituri ale Lunii.' },
  { cat: 'Maree', q: 'La perigeu, forța mareică a Lunii este față de apogeu mai mare cu aproximativ:', o: ['4 %', '14 %', '48 %', '200 %'], a: 2, e: '(406 700 / 356 500)³ ≈ 1,48. Diametrul aparent crește doar cu 14 %.' },
  { cat: 'Maree', q: 'Accelerația mareică produsă de Lună la suprafața Pământului este aproximativ:', o: ['9,8 m/s²', '0,01 m/s²', '1,1·10⁻⁶ m/s² (≈ g / 9 000 000)', '0'], a: 2, e: 'a ≈ 2GMR/d³ ≈ 1,1·10⁻⁶ m/s². E minusculă, dar acționează asupra întregului ocean, așa că ridică nivelul apei cu zeci de centimetri.' },
  { cat: 'Maree', q: 'Ce înseamnă reflux?', o: ['creșterea nivelului apei', 'scăderea nivelului apei între o maree înaltă și una joasă', 'un val produs de cutremur', 'o maree fără Lună'], a: 1, e: 'Fluxul este creșterea nivelului mării, refluxul scăderea lui. Zona de țărm acoperită și descoperită alternativ se numește estran.' },

  { cat: 'Pământ–Lună', q: 'De ce vedem mereu aceeași față a Lunii?', o: ['Luna nu se rotește în jurul axei sale', 'perioada de rotație a Lunii este egală cu perioada ei de revoluție (rotație sincronă)', 'Pământul ascunde cealaltă față', 'cealaltă față nu e niciodată luminată'], a: 1, e: 'Luna se rotește o dată la 27,32 zile, exact cât îi trebuie să ocolească Pământul. Fără rotație am vedea pe rând toate fețele ei.' },
  { cat: 'Pământ–Lună', q: 'Rotația sincronă a Lunii a fost produsă de:', o: ['o coliziune cu un asteroid', 'frânarea mareică produsă de Pământ asupra Lunii', 'atracția Soarelui', 'câmpul magnetic al Pământului'], a: 1, e: 'Umflăturile mareice ridicate de Pământ pe Lună au frânat-o până când rotația ei a devenit egală cu revoluția (blocare mareică).' },
  { cat: 'Pământ–Lună', q: 'Datorită librațiilor, de pe Pământ putem vedea în timp aproximativ:', o: ['50 % din suprafața Lunii', '59 % din suprafața Lunii', '75 % din suprafața Lunii', 'toată suprafața Lunii'], a: 1, e: 'Librațiile în longitudine (±7,9°) și în latitudine (±6,7°) ne permit să privim puțin dincolo de margini: 59 % în total.' },
  { cat: 'Pământ–Lună', q: 'Librația în longitudine apare pentru că:', o: ['Luna se rotește neuniform', 'rotația Lunii e uniformă, dar viteza ei pe orbita eliptică variază', 'axa Lunii e înclinată', 'Pământul se rotește'], a: 1, e: 'Aproape de perigeu Luna merge mai repede pe orbită decât „ține pasul” rotația, iar aproape de apogeu mai încet.' },
  { cat: 'Pământ–Lună', q: 'Centrul de masă al sistemului Pământ – Lună se află:', o: ['în centrul Pământului', 'la ~4700 km de centrul Pământului, încă în interiorul acestuia', 'la jumătatea distanței dintre Pământ și Lună', 'în centrul Lunii'], a: 1, e: 'r = 384 400 / (1 + 81,3) ≈ 4671 km, adică ~1700 km sub suprafața Pământului.' },
  { cat: 'Pământ–Lună', q: 'Masa Lunii, comparată cu masa Pământului, este aproximativ:', o: ['1/4', '1/81', '1/1000', '1/6'], a: 1, e: 'M_P / M_L ≈ 81,3. Raza Lunii este ~0,27 din raza Pământului, iar gravitația la suprafață ~1/6 din g.' },
  { cat: 'Pământ–Lună', q: 'Măsurătorile cu laser (pe oglinzile lăsate de misiunile Apollo) arată că Luna:', o: ['se apropie de Pământ cu 3,8 cm pe an', 'se îndepărtează de Pământ cu 3,8 cm pe an', 'stă la distanță constantă', 'se îndepărtează cu 1 km pe an'], a: 1, e: 'Umflătura mareică purtată înaintea Lunii o trage înainte pe orbită, iar Luna urcă încet pe o orbită mai largă.' },
  { cat: 'Pământ–Lună', q: 'Ce se întâmplă cu durata zilei terestre din cauza mareelor produse de Lună?', o: ['se scurtează', 'se lungește încet (~2 ms pe secol)', 'rămâne constantă', 'oscilează cu perioada unei luni'], a: 1, e: 'Frecarea mareelor frânează rotația Pământului. Momentul cinetic pierdut de Pământ este preluat de orbita Lunii.' },
  { cat: 'Pământ–Lună', q: 'Coralii fosili din Devonian arată ~400 de zile pe an. Asta înseamnă că atunci ziua dura:', o: ['~26 h', '~24 h', '~21,9 h', '~12 h'], a: 2, e: '8766 h / 400 ≈ 21,9 h. Anul avea aceeași durată, dar Pământul se rotea mai repede.' },
  { cat: 'Pământ–Lună', q: 'Fața ascunsă a Lunii este:', o: ['permanent întunecată', 'luminată de Soare la Luna nouă, dar niciodată vizibilă de pe Pământ (în afara librațiilor)', 'acoperită cu mări de bazalt mai mult decât fața vizibilă', 'imposibil de fotografiat'], a: 1, e: 'Fața ascunsă primește lumină la fel ca cea vizibilă. A fost fotografiată prima dată de Luna 3 (1959) și are foarte puține mări.' },
  { cat: 'Pământ–Lună', q: 'Mările lunare (zonele întunecate) sunt:', o: ['oceane de apă înghețată', 'câmpii de lavă bazaltică solidificată', 'umbre ale munților', 'zone acoperite cu praf de cărbune'], a: 1, e: 'S-au format acum 3–4 miliarde de ani, când lava a umplut bazinele mari de impact. Acoperă ~16 % din Lună, aproape toate pe fața vizibilă.' },
  { cat: 'Pământ–Lună', q: 'Pentru Pluto și Charon (raport de mase ~8), centrul de masă comun se află:', o: ['în centrul lui Pluto', 'în interiorul lui Pluto, aproape de suprafață', 'în afara lui Pluto, în spațiul dintre cele două corpuri', 'în centrul lui Charon'], a: 2, e: 'Cu un raport de mase mic, baricentrul ajunge în afara corpului mare; Pluto și Charon sunt blocați mareic unul față de celălalt.' },
  { cat: 'Pământ–Lună', q: 'Umflăturile mareice ridicate de Pământ pe Lună, comparate cu cele ridicate de Lună pe Pământ, sunt:', o: ['mai mici', 'aproximativ egale', 'de ~20 de ori mai mari', 'inexistente'], a: 2, e: 'Raportul este (M_P/M_L)·(R_L/R_P) ≈ 81,3 · 0,27 ≈ 22. De aceea Luna a fost blocată mareic cu mult înaintea Pământului.' },
];

export const FORMULAS = [
  ['Fazele Lunii', [
    ['Luna sinodică', '\\frac{1}{T_{sin}} = \\frac{1}{T_{sid}} - \\frac{1}{T_{an}} \\Rightarrow T_{sin} \\approx 29{,}53\\ \\text{zile}'],
    ['Elongația după t zile', 'E = 360^\\circ \\cdot \\frac{t}{29{,}53}'],
    ['Fracțiunea iluminată', 'k = \\frac{1-\\cos E}{2}'],
    ['Întârzierea zilnică a Lunii', '\\Delta t = \\frac{1440\\ \\text{min}}{T_{sin}-1} \\approx 50{,}5\\ \\text{min}'],
    ['Viteza orbitală', 'v = \\frac{2\\pi d}{T_{sid}} \\approx 1{,}02\\ \\text{km/s}'],
    ['Diametrul aparent', '\\delta \\approx \\frac{2R_L}{d}\\cdot 3437{,}75^{\\prime}'],
  ]],
  ['Mareele', [
    ['Accelerația mareică', 'a_m \\approx \\frac{2GMR}{d^3}'],
    ['Raportul Soare / Lună', '\\frac{a_S}{a_L} = \\frac{M_S}{M_L}\\left(\\frac{d_L}{d_S}\\right)^3 \\approx 0{,}46'],
    ['Ziua lunară și perioada mareei', 'T_L = \\frac{24\\ \\text{h}}{1-1/T_{sin}} \\approx 24{,}84\\ \\text{h}, \\quad T_{m} = \\frac{T_L}{2} \\approx 12{,}42\\ \\text{h}'],
    ['Mareea de echilibru', 'h = K\\,\\frac{3\\cos^2 z - 1}{2}, \\quad K \\approx 0{,}36\\ \\text{m}'],
    ['Maree vii / moarte', '\\frac{A_{vii}}{A_{moarte}} = \\frac{1+0{,}46}{1-0{,}46} \\approx 2{,}7'],
  ]],
  ['Sistemul Pământ–Lună', [
    ['Centrul de masă', 'r_b = \\frac{d}{1+M_P/M_L} \\approx 4671\\ \\text{km}'],
    ['Rotația sincronă', 'T_{rot} = T_{rev} = 27{,}32\\ \\text{zile}'],
    ['Durata zilei în trecut', 'T_{zi} = \\frac{8766\\ \\text{h}}{n_{zile/an}}'],
    ['Îndepărtarea Lunii', '\\Delta d = 3{,}8\\ \\text{cm/an} \\cdot \\Delta t'],
  ]],
];

export const CONSTANTS = [
  ['Raza Lunii', '1737,4 km'],
  ['Masa Lunii', '7,342·10²² kg'],
  ['Raportul maselor P / L', '81,3'],
  ['Distanța medie', '384 400 km'],
  ['Perigeu / apogeu', '356 500 / 406 700 km'],
  ['Excentricitatea orbitei', '0,0549'],
  ['Luna sinodică', '29,530589 z'],
  ['Luna siderală', '27,321661 z'],
  ['Ziua lunară', '24 h 50 min'],
  ['GM Lună', '4903 km³/s²'],
  ['Îndepărtarea Lunii', '3,8 cm/an'],
  ['Mareea Soare / Lună', '0,46'],
];

export const GLOSSARY = [
  ['Apogeu', 'Punctul orbitei Lunii cel mai depărtat de Pământ (~406 700 km).'],
  ['Baricentru', 'Centrul de masă al unui sistem de corpuri, în jurul căruia se rotesc toate.'],
  ['Blocare mareică', 'Starea în care perioada de rotație a unui corp e egală cu perioada lui de revoluție.'],
  ['Cuadratură', 'Poziția Lunii la 90° de Soare (primul și ultimul pătrar).'],
  ['Elongație', 'Unghiul Soare – Pământ – Lună; determină faza.'],
  ['Estran', 'Zona de țărm acoperită la flux și descoperită la reflux.'],
  ['Flux', 'Creșterea nivelului mării până la mareea înaltă.'],
  ['Frânare mareică', 'Încetinirea rotației unui corp de către frecarea mareelor.'],
  ['Librație', 'Clătinarea aparentă a Lunii care ne permite să vedem 59 % din suprafața ei.'],
  ['Lumină cenușie', 'Lumina Soarelui reflectată de Pământ pe partea neluminată a Lunii.'],
  ['Lună sinodică', 'Intervalul dintre două faze identice: 29,53 zile.'],
  ['Lună siderală', 'O revoluție a Lunii față de stele: 27,32 zile.'],
  ['Mare (lunară)', 'Câmpie întunecată de bazalt pe suprafața Lunii.'],
  ['Maree moarte', 'Maree cu amplitudine minimă, la pătrare.'],
  ['Maree vii', 'Maree cu amplitudine maximă, la Lună nouă și Lună plină.'],
  ['Mascaret', 'Val de flux care urcă pe cursul unui râu ca un zid de apă.'],
  ['Perigeu', 'Punctul orbitei Lunii cel mai apropiat de Pământ (~356 500 km).'],
  ['Reflux', 'Scăderea nivelului mării până la mareea joasă.'],
  ['Sizigie', 'Alinierea Soare – Pământ – Lună (Lună nouă sau plină).'],
  ['Superlună', 'Lună plină aflată aproape de perigeu.'],
  ['Terminator', 'Linia care separă partea luminată de cea întunecată a Lunii.'],
  ['Zi lunară', 'Intervalul dintre două treceri ale Lunii la meridian: ~24 h 50 min.'],
];

export const LINKS = [
  { label: 'NASA – Moon Fact Sheet', href: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html', note: 'date fizice și orbitale oficiale' },
  { label: 'NASA – Moon Phase and Libration', href: 'https://svs.gsfc.nasa.gov/gallery/moonphase/', note: 'faza și librația pentru fiecare oră a anului' },
  { label: 'NOAA – Tides and Water Levels', href: 'https://oceanservice.noaa.gov/education/tutorial_tides/', note: 'curs introductiv despre maree' },
  { label: 'timeanddate.com – Fazele Lunii', href: 'https://www.timeanddate.com/moon/phases/', note: 'calendarul fazelor pentru orașul tău' },
  { label: 'LRO – Lunar Reconnaissance Orbiter', href: 'https://lunar.gsfc.nasa.gov/', note: 'hărți și imagini ale Lunii' },
  { label: 'Stellarium (gratuit)', href: 'https://stellarium.org/ro/', note: 'planetariu pe calculator' },
];

export const CREDITS = [
  'Luna plină – Gregory H. Revera, CC BY-SA 3.0, Wikimedia Commons.',
  'Fața ascunsă a Lunii – NASA / GSFC / Arizona State University (Lunar Reconnaissance Orbiter), domeniu public.',
  'Golful Fundy la flux și reflux (Alma, New Brunswick) – Dylan Kereluk, CC BY 2.0, Wikimedia Commons.',
  'Toate animațiile și sunetele sunt generate în timp real (SVG, Web Audio API).',
  'Biblioteci open-source: React, KaTeX, Lucide, Fira Sans (OFL).',
];

// id = categoria problemelor; label = titlul grupului de formule; name = categoria întrebărilor
export const TOPICS = [
  { id: 'faz', label: 'Fazele Lunii', name: 'Faze', icon: Moon, hint: 'faze, luni, răsărit' },
  { id: 'mar', label: 'Mareele', name: 'Maree', icon: Waves, hint: 'forța mareică, vii / moarte' },
  { id: 'sis', label: 'Sistemul Pământ–Lună', name: 'Pământ–Lună', icon: OrbitIcon, hint: 'baricentru, frânare' },
];

export default {
  title: 'Luna: faze și maree',
  crumb: ['Geografie', 'Pământul în Univers'],
  mastery: 'Stăpânești complet fazele Lunii și mareele.',
  sources: 'NASA Fact Sheets, NOAA, IERS',
  topics: TOPICS,
  problems: PROBLEMS,
  questions: QUESTIONS,
  perCat: 5,
  formulas: FORMULAS,
  constants: CONSTANTS,
  glossary: GLOSSARY,
  links: LINKS,
  credits: CREDITS,
};
