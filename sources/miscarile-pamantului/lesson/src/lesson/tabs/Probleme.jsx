import { useState } from 'react';
import { Globe2, Orbit as OrbitIcon, Moon, ListChecks, ChevronRight, Eye, CheckCircle2, XCircle, Footprints, FileDown } from 'lucide-react';
import { ModuleLayout, SideBlock } from '../Layout.jsx';
import { Section, Callout, TeX, useLesson } from '../ui.jsx';
import { sfx } from '../sound.js';

// Fiecare problemă: enunț, date, pași (text + formulă), răspuns verificabil
export const PROBLEMS = [
  {
    id: 'p1', cat: 'rot', level: 1,
    title: 'Viteza de rotație la latitudinea de 45°',
    text: 'Calculează viteza liniară cu care se deplasează, datorită rotației Pământului, un punct aflat la latitudinea de 45° (de exemplu, lângă Bordeaux sau Torino). Exprimă rezultatul în m/s.',
    given: ['R_{ec} = 6378{,}137\\ \\text{km}', 'T_{sid} = 86\\,164\\ \\text{s}', '\\varphi = 45^\\circ'],
    steps: [
      ['Punctul descrie un cerc (paralela) cu raza r = R·cos φ.', 'r = R\\cos\\varphi = 6378{,}137 \\cdot \\cos 45^\\circ \\approx 4510\\ \\text{km}'],
      ['O rotație completă față de stele durează o zi siderală, deci viteza este lungimea cercului împărțită la perioadă.', 'v = \\frac{2\\pi r}{T_{sid}} = \\frac{2\\pi \\cdot 4{,}510\\cdot10^{6}\\ \\text{m}}{86\\,164\\ \\text{s}}'],
      ['Rezultatul:', 'v \\approx 328{,}9\\ \\text{m/s} \\approx 1184\\ \\text{km/h}'],
    ],
    answer: { value: 328.9, tol: 3, unit: 'm/s' },
    note: 'La Ecuator viteza este 465,1 m/s, iar la poli este zero: v = v_ec · cos φ.',
  },
  {
    id: 'p2', cat: 'rot', level: 1,
    title: 'Ora solară locală: București și Londra',
    text: 'București se află la longitudinea 26,10° E, iar Observatorul din Greenwich (Londra) la 0°. Cu câte minute este ora solară locală din București înaintea celei de la Greenwich?',
    given: ['\\lambda_{B} = 26{,}10^\\circ\\ \\text{E}', '\\lambda_{G} = 0^\\circ', '360^\\circ \\leftrightarrow 24\\ \\text{h}'],
    steps: [
      ['Pământul se rotește 360° în 24 h solare, deci 15° pe oră, adică 1° la fiecare 4 minute.', '\\frac{24\\cdot 60\\ \\text{min}}{360^\\circ} = 4\\ \\text{min}/^\\circ'],
      ['Diferența de longitudine:', '\\Delta\\lambda = 26{,}10^\\circ - 0^\\circ = 26{,}10^\\circ'],
      ['Diferența de timp (Bucureștiul este la est, deci are ora mai târzie):', '\\Delta t = 26{,}10 \\cdot 4 = 104{,}4\\ \\text{min} \\approx 1\\ \\text{h}\\ 44\\ \\text{min}'],
    ],
    answer: { value: 104.4, tol: 1, unit: 'min' },
    note: 'Ora legală diferă cu 2 h (fusul orar EET = UTC+2 față de UTC), nu cu 1 h 44 min: fusele orare rotunjesc ora solară.',
  },
  {
    id: 'p3', cat: 'rev', level: 2,
    title: 'Înălțimea Soarelui la amiază în București',
    text: 'Calculează înălțimea maximă a Soarelui deasupra orizontului (la amiază) în București (φ = 44,43° N) la solstițiul de vară, la echinocții și la solstițiul de iarnă. Introdu valoarea pentru solstițiul de vară.',
    given: ['\\varphi = 44{,}43^\\circ\\ \\text{N}', '\\delta_{vară} = +23{,}44^\\circ', '\\delta_{echinocțiu} = 0^\\circ', '\\delta_{iarnă} = -23{,}44^\\circ'],
    steps: [
      ['La amiază, înălțimea Soarelui depinde de latitudine și de declinația Soarelui:', 'h = 90^\\circ - \\varphi + \\delta'],
      ['Solstițiul de vară (21 iunie):', 'h = 90^\\circ - 44{,}43^\\circ + 23{,}44^\\circ = 69{,}01^\\circ'],
      ['Echinocții (20 martie, 22–23 septembrie):', 'h = 90^\\circ - 44{,}43^\\circ = 45{,}57^\\circ'],
      ['Solstițiul de iarnă (21–22 decembrie):', 'h = 90^\\circ - 44{,}43^\\circ - 23{,}44^\\circ = 22{,}13^\\circ'],
    ],
    answer: { value: 69.01, tol: 0.2, unit: '°' },
    note: 'Diferența vară–iarnă este 2 × 23,44° = 46,88°. Vara razele cad mai abrupt și încălzesc mai mult: energia pe m² este proporțională cu sin h.',
  },
  {
    id: 'p4', cat: 'rev', level: 1,
    title: 'Viteza orbitală medie a Pământului',
    text: 'Considerând orbita Pământului un cerc cu raza de 1 UA = 149,6 milioane km, parcurs într-un an sideral (365,256 zile), calculează viteza orbitală medie în km/s.',
    given: ['a = 1{,}496\\cdot10^{8}\\ \\text{km}', 'T = 365{,}256\\ \\text{zile}'],
    steps: [
      ['Lungimea orbitei:', 'L = 2\\pi a = 2\\pi \\cdot 1{,}496\\cdot10^{8} \\approx 9{,}40\\cdot10^{8}\\ \\text{km}'],
      ['Perioada în secunde:', 'T = 365{,}256 \\cdot 86\\,400 \\approx 3{,}156\\cdot10^{7}\\ \\text{s}'],
      ['Viteza medie:', 'v = \\frac{L}{T} \\approx 29{,}78\\ \\text{km/s} \\approx 107\\,200\\ \\text{km/h}'],
    ],
    answer: { value: 29.78, tol: 0.1, unit: 'km/s' },
    note: 'Într-o zi Pământul parcurge ≈ 2,57 milioane km pe orbită. Viteza reală variază între 29,29 km/s (afeliu) și 30,29 km/s (periheliu).',
  },
  {
    id: 'p5', cat: 'rot', level: 2,
    title: 'De ce ziua siderală e mai scurtă decât cea solară',
    text: 'Într-o zi solară Pământul avansează pe orbită cu aproximativ 360°/365,2422. Calculează cu câte minute este ziua siderală mai scurtă decât ziua solară medie (24 h).',
    given: ['T_{sol} = 24\\ \\text{h}', '\\text{avans orbital zilnic} = \\frac{360^\\circ}{365{,}2422} \\approx 0{,}9856^\\circ'],
    steps: [
      ['Ca Soarele să revină la meridian, Pământul trebuie să se rotească 360° plus unghiul cu care a avansat pe orbită:', '\\theta = 360^\\circ + 0{,}9856^\\circ = 360{,}9856^\\circ\\ \\text{în}\\ 24\\ \\text{h}'],
      ['Timpul pentru exact 360° (ziua siderală):', 'T_{sid} = 24\\ \\text{h}\\cdot\\frac{360}{360{,}9856} \\approx 23{,}9345\\ \\text{h} = 23\\ \\text{h}\\ 56\\ \\text{min}\\ 4\\ \\text{s}'],
      ['Diferența:', '\\Delta T = 24\\ \\text{h} - 23{,}9345\\ \\text{h} \\approx 0{,}0655\\ \\text{h} \\approx 3{,}93\\ \\text{min} \\approx 3\\ \\text{min}\\ 56\\ \\text{s}'],
    ],
    answer: { value: 3.93, tol: 0.05, unit: 'min' },
    note: 'De aceea o stea răsare în fiecare seară cu ~4 minute mai devreme, iar cerul de noapte se schimbă de-a lungul anului.',
  },
  {
    id: 'p6', cat: 'ecl', level: 2,
    title: 'Diametrele aparente ale Lunii și Soarelui',
    text: 'Calculează diametrul aparent (în minute de arc) al Lunii la distanța medie de 384 400 km (R = 1737,4 km) și al Soarelui la 1 UA (R = 696 000 km). Ce tip de eclipsă centrală ar fi posibil? Introdu diametrul aparent al Lunii.',
    given: ['R_{L} = 1737{,}4\\ \\text{km},\\ d_{L} = 384\\,400\\ \\text{km}', 'R_{S} = 696\\,000\\ \\text{km},\\ d_{S} = 1{,}496\\cdot10^{8}\\ \\text{km}'],
    steps: [
      ['Pentru unghiuri mici, diametrul aparent (în radiani) este diametrul împărțit la distanță:', '\\alpha \\approx \\frac{2R}{d}\\ \\text{rad},\\quad 1\\ \\text{rad} = 3437{,}75^{\\prime}'],
      ['Luna:', '\\alpha_{L} = \\frac{3474{,}8}{384\\,400}\\cdot 3437{,}75^{\\prime} \\approx 31{,}08^{\\prime}'],
      ['Soarele:', '\\alpha_{S} = \\frac{1\\,392\\,000}{1{,}496\\cdot10^{8}}\\cdot 3437{,}75^{\\prime} \\approx 31{,}99^{\\prime}'],
      ['Comparație: Luna pare puțin mai mică, deci o eclipsă centrală ar fi inelară. La apogeu (406 700 km) Luna are doar 29,37′; la perigeu (356 500 km) 33,5′ – eclipsă totală.', '\\alpha_{L} < \\alpha_{S} \\Rightarrow \\text{eclipsă inelară}'],
    ],
    answer: { value: 31.08, tol: 0.15, unit: '′' },
    note: 'Valorile sunt pentru un observator din centrul Pământului; pentru unul de la suprafață, cu Luna sus pe cer, Luna e cu ~6400 km mai aproape și pare cu ~1,7 % mai mare.',
  },
  {
    id: 'p7', cat: 'ecl', level: 2,
    title: 'Predicția cu ciclul Saros',
    text: 'Eclipsa totală de Soare din 11 august 1999 (vizibilă în România) face parte din seria Saros 145. Saros-ul durează 6585,32 zile. Cu câte grade spre vest se deplasează zona de vizibilitate a următoarei eclipse din serie din cauza fracțiunii de zi?',
    given: ['\\text{Saros} = 6585{,}32\\ \\text{zile} = 18\\ \\text{ani}\\ 10\\text{–}11\\ \\text{zile} + 0{,}32\\ \\text{zile}', '1\\ \\text{zi} \\leftrightarrow 360^\\circ'],
    steps: [
      ['Între 1999 și 2017 sunt 5 ani bisecți, deci 18 ani = 18·365 + 5 = 6575 zile.', '6585{,}32 - 6575 = 10{,}32\\ \\text{zile} \\Rightarrow 11\\ \\text{aug.} + 10\\ \\text{zile} = 21\\ \\text{august}\\ 2017'],
      ['Fracțiunea de 0,32 zile ≈ 7,7 h. În acest timp Pământul se mai rotește:', '0{,}32 \\cdot 360^\\circ \\approx 116^\\circ'],
      ['Eclipsa se produce cu ~8 ore mai târziu în zi, deci în locuri situate cu ~116° (aproximativ 120°) mai la vest: din Europa (1999) în SUA (2017).', '\\Rightarrow\\ \\text{„Great American Eclipse” – 21 august 2017}'],
    ],
    answer: { value: 116, tol: 5, unit: '°' },
    note: 'După 3 Saros-uri (exeligmos, ~54 de ani și o lună) deplasarea e de ~3 × 120° ≈ 360°, iar eclipsa revine aproximativ în aceeași zonă.',
  },
  {
    id: 'p8', cat: 'rev', level: 3,
    title: 'Durata zilei la solstițiul de vară în București',
    text: 'Calculează durata zilei (de la răsărit la apus, geometric, fără refracție) în București (φ = 44,43°) la solstițiul de vară (δ = 23,44°). Exprimă rezultatul în ore (zecimal).',
    given: ['\\varphi = 44{,}43^\\circ', '\\delta = 23{,}44^\\circ'],
    steps: [
      ['Unghiul orar al apusului H₀ se obține din condiția ca înălțimea Soarelui să fie 0:', '\\cos H_0 = -\\tan\\varphi\\,\\tan\\delta = -0{,}9801\\cdot0{,}4335 \\approx -0{,}4249'],
      ['Unghiul:', 'H_0 = \\arccos(-0{,}4249) \\approx 115{,}15^\\circ'],
      ['Soarele parcurge 15° pe oră, iar ziua cuprinde intervalul de la −H₀ la +H₀:', 'T = \\frac{2H_0}{15^\\circ/\\text{h}} = \\frac{230{,}3}{15} \\approx 15{,}35\\ \\text{h} = 15\\ \\text{h}\\ 21\\ \\text{min}'],
    ],
    answer: { value: 15.35, tol: 0.05, unit: 'h' },
    note: 'Datorită refracției atmosferice și diametrului discului solar, durata reală e de ~15 h 32 min (răsărit ≈ 5:32, apus ≈ 21:04, ora de vară).',
  },
  {
    id: 'p9', cat: 'rot', level: 3,
    title: 'Pendulul lui Foucault de la Panthéon',
    text: 'În 1851 Léon Foucault a suspendat în Panthéonul din Paris (φ = 48,85°) un pendul cu firul de 67 m. În cât timp face planul de oscilație o rotație completă?',
    given: ['\\varphi = 48{,}85^\\circ', 'T_{sid} = 23{,}934\\ \\text{h}'],
    steps: [
      ['Componenta rotației Pământului pe verticala locului este ω·sin φ, deci planul se rotește cu:', '\\omega_F = 15{,}04^\\circ/\\text{h}\\cdot\\sin\\varphi = 15{,}04\\cdot0{,}7530 \\approx 11{,}33^\\circ/\\text{h}'],
      ['Perioada de rotație a planului:', 'T_F = \\frac{T_{sid}}{\\sin\\varphi} = \\frac{23{,}934}{0{,}7530} \\approx 31{,}79\\ \\text{h} \\approx 31\\ \\text{h}\\ 47\\ \\text{min}'],
      ['Perioada oscilațiilor (pendul simplu):', 'T = 2\\pi\\sqrt{\\ell/g} = 2\\pi\\sqrt{67/9{,}81} \\approx 16{,}4\\ \\text{s}'],
    ],
    answer: { value: 31.79, tol: 0.1, unit: 'h' },
    note: 'La pol planul face o rotație în 23 h 56 min, iar la Ecuator nu se rotește deloc. În emisfera nordică se rotește în sens orar.',
  },
  {
    id: 'p10', cat: 'rev', level: 2,
    title: 'Legea a III-a a lui Kepler: anul marțian',
    text: 'Semiaxa mare a orbitei planetei Marte este 1,524 UA. Folosind legea a III-a a lui Kepler, calculează durata anului marțian în ani tereștri.',
    given: ['a_{Marte} = 1{,}524\\ \\text{UA}', 'a_{P} = 1\\ \\text{UA},\\ T_{P} = 1\\ \\text{an}'],
    steps: [
      ['Pentru planetele care orbitează Soarele raportul T²/a³ este același:', '\\frac{T_{M}^2}{a_{M}^3} = \\frac{T_{P}^2}{a_{P}^3} = 1\\ \\frac{\\text{an}^2}{\\text{UA}^3}'],
      ['Deci:', 'T_{M} = a_{M}^{3/2} = 1{,}524^{1{,}5} = \\sqrt{3{,}540} \\approx 1{,}881\\ \\text{ani}'],
      ['În zile:', 'T_{M} \\approx 1{,}881 \\cdot 365{,}25 \\approx 687\\ \\text{zile}'],
    ],
    answer: { value: 1.881, tol: 0.01, unit: 'ani' },
    note: 'Legea a fost publicată de Kepler în 1619 (Harmonices Mundi). Newton a arătat că T² = 4π²a³ / (GM), deci ea „cântărește” Soarele.',
  },
];

const CATS = [
  { id: 'all', label: 'Toate', icon: ListChecks },
  { id: 'rot', label: 'Rotația', icon: Globe2 },
  { id: 'rev', label: 'Revoluția', icon: OrbitIcon },
  { id: 'ecl', label: 'Eclipse', icon: Moon },
];
export const CAT_NAME = { rot: 'Rotație', rev: 'Revoluție', ecl: 'Eclipse' };
export const LEVEL = ['', 'ușor', 'mediu', 'avansat'];

export default function Probleme() {
  const { openSheet } = useLesson();
  const [cat, setCat] = useState('all');
  const [current, setCurrent] = useState('p1');
  const [solved, setSolved] = useState({});
  const list = PROBLEMS.filter((p) => cat === 'all' || p.cat === cat);
  const p = PROBLEMS.find((x) => x.id === current);
  const onCat = (c) => {
    setCat(c);
    const first = PROBLEMS.find((x) => c === 'all' || x.cat === c);
    if (first && c !== 'all' && p.cat !== c) setCurrent(first.id);
  };

  return (
    <ModuleLayout
      title="Probleme rezolvate"
      subtitle="Aplică formulele pe exemple reale. Încearcă întâi singur, apoi deschide rezolvarea pas cu pas."
      badge={`${Object.keys(solved).length} / ${PROBLEMS.length} rezolvate`}
      stats={[
        { label: 'Probleme', value: String(PROBLEMS.length), hint: '3 niveluri de dificultate' },
        { label: 'Rotația', value: String(PROBLEMS.filter((x) => x.cat === 'rot').length), hint: 'viteze, ore, Foucault' },
        { label: 'Revoluția', value: String(PROBLEMS.filter((x) => x.cat === 'rev').length), hint: 'anotimpuri, Kepler' },
        { label: 'Eclipse', value: String(PROBLEMS.filter((x) => x.cat === 'ecl').length), hint: 'diametre, Saros' },
      ]}
      tabs={CATS}
      tab={cat}
      onTab={onCat}
      side={
        <SideBlock title="Alege problema">
          <ol className="mp-problem-list">
            {list.map((x) => (
              <li key={x.id}>
                <button className={x.id === current ? 'is-active' : ''} onClick={() => { sfx.click(); setCurrent(x.id); }}>
                  <span className="mp-num">{PROBLEMS.indexOf(x) + 1}</span>
                  <span className="mp-ptitle">{x.title}</span>
                  {solved[x.id] ? <CheckCircle2 size={16} className="mp-ok" /> : <span className={`mp-level l${x.level}`}>{LEVEL[x.level]}</span>}
                </button>
              </li>
            ))}
          </ol>
          <Callout tone="idea" title="Cum lucrezi">
            Citește enunțul, notează datele, estimează ordinul de mărime, calculează și verifică răspunsul în caseta „Încearcă tu”.
            Abia apoi deschide pașii.
          </Callout>
          <button className="mp-btn is-ghost mp-full" onClick={openSheet}><FileDown size={15} /> Descarcă problemele (PDF)</button>
        </SideBlock>
      }
    >
      <Problem key={p.id} p={p} index={PROBLEMS.indexOf(p) + 1} onSolved={() => setSolved((s) => ({ ...s, [p.id]: true }))} onNext={() => {
        const i = list.indexOf(p);
        const n = list[(i + 1) % list.length];
        sfx.whoosh();
        setCurrent(n.id);
      }} />
    </ModuleLayout>
  );
}

function Problem({ p, index, onSolved, onNext }) {
  const [shown, setShown] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);

  const check = () => {
    const v = parseFloat(input.replace(',', '.').replace(/\s/g, ''));
    if (Number.isNaN(v)) { setResult({ ok: false, msg: 'Introdu un număr (poți folosi virgula).' }); sfx.error(); return; }
    const ok = Math.abs(v - p.answer.value) <= p.answer.tol;
    if (ok) { sfx.success(); onSolved(); } else sfx.error();
    const hint = v > p.answer.value ? 'prea mare' : 'prea mic';
    setResult({ ok, msg: ok ? 'Corect! Excelent.' : `Nu încă – rezultatul tău e ${hint}. Verifică unitățile și pașii.` });
  };

  return (
    <Section title={`Problema ${index}. ${p.title}`} subtitle={`${CAT_NAME[p.cat]} · nivel ${LEVEL[p.level]}`} tag="Enunț">
      <p className="mp-statement">{p.text}</p>
      <div className="mp-given">
        <span>Se dau:</span>
        {p.given.map((g) => <TeX key={g}>{g}</TeX>)}
      </div>

      <div className="mp-try">
        <label>
          <span>Încearcă tu:</span>
          <input
            value={input}
            onChange={(e) => { setInput(e.target.value); setResult(null); }}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            placeholder="rezultatul"
            inputMode="decimal"
          />
          <em>{p.answer.unit}</em>
        </label>
        <button className="mp-btn" onClick={check}>Verifică</button>
        {result && (
          <span className={`mp-result ${result.ok ? 'is-ok' : 'is-bad'}`}>
            {result.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />} {result.msg}
          </span>
        )}
      </div>

      <div className="mp-steps">
        {p.steps.slice(0, shown).map(([txt, tex], i) => (
          <div key={i} className="mp-step">
            <span className="mp-step-n">{i + 1}</span>
            <div>
              <p>{txt}</p>
              <TeX block>{tex}</TeX>
            </div>
          </div>
        ))}
      </div>
      <div className="mp-step-actions">
        {shown < p.steps.length ? (
          <>
            <button className="mp-btn" onClick={() => { sfx.reveal(); setShown((s) => s + 1); }}>
              <Footprints size={15} /> {shown === 0 ? 'Arată primul pas' : 'Pasul următor'}
            </button>
            <button className="mp-btn is-ghost" onClick={() => { sfx.whoosh(); setShown(p.steps.length); }}>
              <Eye size={15} /> Toată rezolvarea
            </button>
          </>
        ) : (
          <button className="mp-btn" onClick={onNext}>
            Problema următoare <ChevronRight size={15} />
          </button>
        )}
      </div>
      {shown >= p.steps.length && (
        <Callout tone="info" title={`Răspuns: ${p.answer.value.toLocaleString(window.PraxisI18n?.locale || 'ro-RO')} ${p.answer.unit}`}>{p.note}</Callout>
      )}
    </Section>
  );
}
