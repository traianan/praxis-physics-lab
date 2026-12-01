import { useState } from 'react';
import { Sigma, BookA, Library, Search, FileDown } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, TeX, KeyList, Links, useLesson } from '../ui.jsx';

export const FORMULAS = [
  ['Rotația', [
    ['Viteza unghiulară', '\\omega = \\frac{2\\pi}{T_{sid}} = 7{,}292\\cdot10^{-5}\\ \\text{rad/s} = 15{,}04^\\circ/\\text{h}'],
    ['Viteza liniară la latitudinea φ', 'v = \\omega R\\cos\\varphi = 465{,}1\\cos\\varphi\\ \\text{m/s}'],
    ['Ziua siderală', 'T_{sid} = \\frac{T_{sol}}{1 + T_{sol}/T_{an}} \\approx 23\\ \\text{h}\\ 56\\ \\text{min}\\ 4\\ \\text{s}'],
    ['Diferența de oră locală', '\\Delta t = \\Delta\\lambda \\cdot 4\\ \\text{min}/^\\circ \\quad (15^\\circ = 1\\ \\text{h})'],
    ['Pendulul Foucault', 'T_F = \\frac{T_{sid}}{\\sin\\varphi}, \\qquad \\omega_F = 15{,}04^\\circ\\sin\\varphi\\ /\\text{h}'],
    ['Accelerația Coriolis', '\\vec a_C = -2\\,\\vec\\omega \\times \\vec v'],
  ]],
  ['Revoluția', [
    ['Legea I a lui Kepler (ecuația orbitei)', '\\begin{gathered} r = \\frac{a(1-e^2)}{1+e\\cos\\nu} \\\\ r_{min} = a(1-e),\\ r_{max} = a(1+e) \\end{gathered}'],
    ['Legea a III-a a lui Kepler', '\\frac{T^2}{a^3} = \\frac{4\\pi^2}{GM_{\\odot}} \\ \\Rightarrow\\ T[\\text{ani}] = a[\\text{UA}]^{3/2}'],
    ['Viteza orbitală (vis-viva)', 'v = \\sqrt{GM_{\\odot}\\left(\\frac{2}{r} - \\frac{1}{a}\\right)}'],
    ['Declinația Soarelui', '\\sin\\delta = \\sin\\varepsilon\\,\\sin\\lambda_{\\odot}, \\quad \\varepsilon = 23{,}44^\\circ'],
    ['Înălțimea Soarelui la amiază', 'h = 90^\\circ - |\\varphi - \\delta|'],
    ['Durata zilei', '\\cos H_0 = -\\tan\\varphi\\tan\\delta, \\quad T_{zi} = \\frac{2H_0}{15^\\circ/\\text{h}}'],
  ]],
  ['Eclipse', [
    ['Diametrul aparent', '\\alpha \\approx \\frac{2R}{d}\\ \\text{rad} = \\frac{2R}{d}\\cdot 3437{,}75^{\\prime}'],
    ['Lungimea conului de umbră', 'L = \\frac{D\\,R_{L}}{R_{S} - R_{L}} \\approx 3{,}73\\cdot10^{5}\\ \\text{km}'],
    ['Latitudinea ecliptică a Lunii', '\\beta = \\arcsin(\\sin i\\,\\sin u), \\quad i = 5{,}145^\\circ'],
    ['Magnitudinea eclipsei', 'M = \\frac{R_{1} + R_{2} - d}{2R_{2}}'],
    ['Ciclul Saros', '223\\,S \\approx 242\\,D \\approx 239\\,A \\approx 6585{,}32\\ \\text{zile}'],
    ['Anul eclipselor', '\\begin{gathered} \\frac{1}{T_{ecl}} = \\frac{1}{T_{an}} + \\frac{1}{18{,}61\\ \\text{ani}} \\\\ \\Rightarrow T_{ecl} = 346{,}62\\ \\text{zile} \\end{gathered}'],
  ]],
];

export const CONSTANTS = [
  ['Raza ecuatorială', '6378,137 km'],
  ['Raza polară', '6356,752 km'],
  ['Ziua siderală', '86 164,09 s'],
  ['Înclinarea axei ε', '23,44°'],
  ['1 UA', '149 597 870,7 km'],
  ['Excentricitate', '0,0167'],
  ['GM Soare', '1,327·10¹¹ km³/s²'],
  ['Raza Soarelui', '696 000 km'],
  ['Raza Lunii', '1737,4 km'],
  ['Distanța medie a Lunii', '384 400 km'],
  ['Înclinarea orbitei Lunii', '5,145°'],
  ['Luna sinodică', '29,530589 z'],

];

const GLOSSARY = [
  ['Afeliu', 'Punctul orbitei unei planete cel mai depărtat de Soare (pentru Pământ, ~4 iulie).'],
  ['Antumbră', 'Prelungirea conului de umbră dincolo de vârful său; din ea se vede o eclipsă inelară.'],
  ['An sideral', 'Durata unei revoluții complete față de stele: 365,25636 zile.'],
  ['An tropic', 'Intervalul dintre două echinocții de primăvară: 365,24219 zile; baza calendarului.'],
  ['Axa polilor', 'Dreapta în jurul căreia se rotește Pământul; înclinată cu 23,44° față de perpendiculara pe orbită.'],
  ['Cerc polar', 'Paralela de 66,56°; dincolo de ea există cel puțin o zi pe an cu Soare 24 h (zi polară).'],
  ['Coroana solară', 'Atmosfera exterioară a Soarelui, foarte fierbinte și rarefiată; vizibilă cu ochiul liber doar la totalitate.'],
  ['Declinație', 'Unghiul dintre un astru și ecuatorul ceresc; pentru Soare variază între −23,44° și +23,44°.'],
  ['Echinocțiu', 'Momentul în care Soarele trece prin ecuatorul ceresc (δ = 0); ziua egală cu noaptea pe tot globul.'],
  ['Ecliptică', 'Planul orbitei Pământului; pe cer, drumul aparent anual al Soarelui printre stele.'],
  ['Excentricitate', 'Măsura „turtirii” unei elipse (0 = cerc). Pentru orbita Pământului e = 0,0167.'],
  ['Forța Coriolis', 'Forță inerțială care apare într-un sistem în rotație; deviază vânturile și curenții.'],
  ['Fus orar', 'Zonă de ~15° longitudine care folosește aceeași oră legală.'],
  ['Linia nodurilor', 'Dreapta de intersecție dintre planul orbitei Lunii și ecliptică.'],
  ['Lună sinodică', 'Intervalul dintre două faze identice ale Lunii: 29,53 zile.'],
  ['Lună draconitică', 'Intervalul dintre două treceri ale Lunii prin același nod: 27,21 zile.'],
  ['Paralaxă anuală', 'Deplasarea aparentă a unei stele apropiate datorită revoluției Pământului; dovadă a revoluției.'],
  ['Penumbră', 'Zona în care sursa de lumină e acoperită doar parțial.'],
  ['Periheliu', 'Punctul orbitei cel mai apropiat de Soare (pentru Pământ, ~3 ianuarie).'],
  ['Precesie', 'Mișcarea lentă, conică a axei Pământului, cu perioada de ~25 772 de ani.'],
  ['Saros', 'Ciclul de 18 ani, 11 zile și 8 ore după care eclipsele se repetă aproape identic.'],
  ['Solstițiu', 'Momentul în care Soarele atinge declinația maximă (±23,44°); ziua cea mai lungă sau cea mai scurtă.'],
  ['Terminator', 'Linia care separă emisfera luminată de cea neluminată a Pământului.'],
  ['Umbră', 'Zona în care sursa de lumină e complet acoperită.'],
  ['Zi siderală', 'Durata unei rotații complete față de stele: 23 h 56 min 4 s.'],
  ['Zi solară', 'Intervalul dintre două treceri consecutive ale Soarelui la meridian: în medie 24 h.'],
];

export default function Ghid() {
  const { openSheet } = useLesson();
  const [tab, setTab] = useState('f');
  const [formulaGroup, setFormulaGroup] = useState(0);
  const [q, setQ] = useState('');
  const gl = GLOSSARY.filter(([k, v]) => (k + v).toLowerCase().includes(q.toLowerCase()));
  return (
    <ModuleLayout
      title="Ghid și formule"
      subtitle="Recapitulare rapidă: formule, termeni, surse de încredere."
      badge="Fișă de lucru"
      tabs={[
        { id: 'f', label: 'Formule', icon: Sigma },
        { id: 'g', label: 'Glosar', icon: BookA },
        { id: 'r', label: 'Resurse și credite', icon: Library },
      ]}
      tab={tab}
      onTab={setTab}
      side={
        <>
          <SideHero title="Constante utile" tag="Referință" />
          <SideBlock>
            <KeyList
              items={CONSTANTS}
            />
            <button className="mp-btn is-ghost mp-full" onClick={openSheet}><FileDown size={15} /> Fișă cu formule (PDF)</button>
          </SideBlock>
        </>
      }
    >
      {tab === 'f' && (
        <label className="mp-formula-picker">
          <span>Alege grupa de formule</span>
          <select value={formulaGroup} onChange={(event) => setFormulaGroup(Number(event.target.value))}>
            {FORMULAS.map(([title], index) => <option key={title} value={index}>{title}</option>)}
          </select>
        </label>
      )}
      {tab === 'f' && FORMULAS.slice(formulaGroup, formulaGroup + 1).map(([title, list]) => (
        <Section key={title} title={title} tag="Formule">
          <div className="mp-formula-grid">
            {list.map(([name, tex]) => (
              <div key={name} className="mp-formula-card">
                <span>{name}</span>
                <TeX block>{tex}</TeX>
              </div>
            ))}
          </div>
        </Section>
      ))}
      {tab === 'g' && (
        <Section title="Glosar" subtitle={`${GLOSSARY.length} termeni`} tag="Dicționar">
          <label className="mp-search">
            <Search size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Caută un termen…" />
          </label>
          <dl className="mp-glossary">
            {gl.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </Section>
      )}
      {tab === 'r' && (
        <>
          <Section title="Pentru a afla mai mult" tag="Linkuri">
            <Links
              items={[
                { label: 'NASA – Earth Fact Sheet', href: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html', note: 'date fizice și orbitale oficiale' },
                { label: 'NASA – Moon Fact Sheet', href: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html' },
                { label: 'NASA Eclipse Web Site (F. Espenak)', href: 'https://eclipse.gsfc.nasa.gov/eclipse.html', note: 'cataloage de eclipse pe 5000 de ani' },
                { label: 'timeanddate.com – Eclipse și anotimpuri', href: 'https://www.timeanddate.com/eclipse/', note: 'animații pentru orașul tău' },
                { label: 'IERS – Rotația Pământului', href: 'https://www.iers.org/', note: 'măsurători ale duratei zilei' },
                { label: 'Stellarium (gratuit)', href: 'https://stellarium.org/ro/', note: 'planetariu pe calculator' },
                { label: 'Observatorul Astronomic București', href: 'https://www.astro-urseanu.ro/', note: 'observații publice' },
              ]}
            />
          </Section>
          <Section title="Credite" tag="Licențe">
            <ul className="mp-list mp-small">
              <li>Fotografia „Blue Marble” – Apollo 17, NASA, 1972 (domeniu public).</li>
              <li>Eclipsa totală de Soare din 11 august 1999 – Luc Viatour / www.lucnix.be, CC BY-SA 3.0, Wikimedia Commons.</li>
              <li>Eclipsa totală de Lună din 15 aprilie 2014 – Alfredo Garcia Jr, CC BY-SA 2.0, Wikimedia Commons.</li>
              <li>Contururile continentelor – Natural Earth (domeniu public), prin pachetul world-atlas.</li>
              <li>Toate animațiile și sunetele sunt generate în timp real (SVG, Canvas, Web Audio API).</li>
              <li>Biblioteci open-source: React, d3-geo, topojson-client, KaTeX, Lucide, Fira Sans (OFL).</li>
            </ul>
          </Section>
        </>
      )}
    </ModuleLayout>
  );
}
