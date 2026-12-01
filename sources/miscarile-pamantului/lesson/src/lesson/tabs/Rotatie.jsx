import { useMemo, useRef, useState } from 'react';
import { Globe2, Gauge, Clock3, Orbit as OrbitIcon, MapPinned, BookOpen, Sparkles, ShieldCheck } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Segmented, Slider, PlayButton, Chips, Toggle, Readouts, Callout, KeyList, Links, TeX, useRaf, useLesson, useWidth, Figure } from '../ui.jsx';
import Globe from '../viz/Globe.jsx';
import DayNightMap from '../viz/DayNightMap.jsx';
import LatitudeSpeed from '../viz/LatitudeSpeed.jsx';
import SiderealDay from '../viz/SiderealDay.jsx';
import Foucault from '../viz/Foucault.jsx';
import { CITIES } from '../viz/geo.js';
import { DEG, EARTH, vEquator, subsolar, fmtHM, nf, norm180 } from '../astro.js';

const DATES = [
  { label: '20 martie', value: 78.6 },
  { label: '21 iunie', value: 171.4 },
  { label: '23 septembrie', value: 264.9 },
  { label: '21 decembrie', value: 354.4 },
];

const BUC = { name: 'București', lon: 26.1, lat: 44.43, color: '#ffd166' };

export function sunAltitude(lat, lon, sub) {
  const H = (lon - sub.lon) * DEG;
  const s = Math.sin(lat * DEG) * Math.sin(sub.lat * DEG) + Math.cos(lat * DEG) * Math.cos(sub.lat * DEG) * Math.cos(H);
  return Math.asin(s) / DEG;
}

export default function Rotatie() {
  const [tab, setTab] = useState('globe');
  const [side, setSide] = useState('def');

  return (
    <ModuleLayout
      title="Mișcarea de rotație"
      subtitle="Pământul se rotește în jurul axei polilor, de la vest la est"
      badge="Modul 1 din 3"
      stats={[
        { label: 'Perioada (zi siderală)', value: '23 h 56 min 4 s' },
        { label: 'Viteza unghiulară', value: '15,04°/h' },
        { label: 'Viteza la Ecuator', value: '465 m/s', hint: '≈ 1 674 km/h' },
        { label: 'Înclinarea axei', value: '23°26′', hint: 'față de perpendiculara pe orbită' },
      ]}
      tabs={[
        { id: 'globe', label: 'Globul în rotație', icon: Globe2 },
        { id: 'speed', label: 'Viteza și latitudinea', icon: Gauge },
        { id: 'sid', label: 'Zi siderală vs. solară', icon: OrbitIcon },
        { id: 'fouc', label: 'Foucault și Coriolis', icon: Sparkles },
        { id: 'zones', label: 'Ora și fusurile orare', icon: Clock3 },
      ]}
      tab={tab}
      onTab={setTab}
      side={
        <>
          <div className="mp-side-block mp-side-seg">
            <Segmented
              value={side}
              onChange={setSide}
              options={[
                { id: 'def', label: 'Teorie', icon: BookOpen },
                { id: 'cons', label: 'Consecințe', icon: MapPinned },
                { id: 'proof', label: 'Dovezi', icon: ShieldCheck },
              ]}
            />
          </div>
          {side === 'def' && <SideTheory />}
          {side === 'cons' && <SideConsequences />}
          {side === 'proof' && <SideProofs />}
        </>
      }
    >
      {tab === 'globe' && <GlobeTab />}
      {tab === 'speed' && <SpeedTab />}
      {tab === 'sid' && <SidTab />}
      {tab === 'fouc' && <FoucTab />}
      {tab === 'zones' && <ZonesTab />}
    </ModuleLayout>
  );
}

function SideTheory() {
  return (
    <>
      <SideHero title="Rotația" tag="Definiție" meta="Mișcarea Pământului în jurul propriei axe">
        <p>
          <b>Rotația</b> este mișcarea Pământului în jurul <b>axei polilor</b> — dreapta imaginară care trece prin
          Polul Nord și Polul Sud geografic. Sensul este <b>de la vest spre est</b> (direct, antiorar privit de deasupra
          Polului Nord). De aceea Soarele, Luna și stelele par să răsară la est și să apună la vest.
        </p>
        <p>
          O rotație completă <b>față de stele</b> durează <b>23 h 56 min 4 s</b> (ziua siderală). Ziua obișnuită de
          <b> 24 h</b> (ziua solară medie) e puțin mai lungă, pentru că între timp Pământul a înaintat pe orbită.
        </p>
      </SideHero>
      <SideBlock title="Date numerice esențiale">
        <KeyList
          items={[
            ['Zi siderală', '86 164,09 s'],
            ['Zi solară medie', '86 400 s'],
            ['Viteză unghiulară ω', '7,292 × 10⁻⁵ rad/s'],
            ['Rază ecuatorială', '6 378,137 km'],
            ['Rază polară', '6 356,752 km'],
            ['Turtire', '1/298,26 (≈ 21,4 km)'],
            ['Viteză la Ecuator', '465,1 m/s'],
            ['Viteză la 45°', '328,9 m/s'],
          ]}
        />
      </SideBlock>
      <SideBlock title="Formule">
        <div className="mp-formula"><TeX>{'\\omega = \\dfrac{2\\pi}{T_{sid}} \\approx 7{,}292\\times10^{-5}\\ \\text{rad/s}'}</TeX></div>
        <div className="mp-formula"><TeX>{'v(\\varphi) = \\omega R \\cos\\varphi'}</TeX></div>
      </SideBlock>
    </>
  );
}

function SideConsequences() {
  return (
    <>
      <SideHero title="Consecințele rotației" tag="Efecte" meta="Ce observăm zilnic datorită rotației">
        <ol className="mp-list">
          <li><b>Alternanța zi–noapte</b> și mișcarea aparentă diurnă a Soarelui și a bolții cerești.</li>
          <li><b>Turtirea la poli</b>: forța centrifugă a făcut Pământul un elipsoid; raza ecuatorială e cu ~21 km mai mare.</li>
          <li><b>Variația lui g</b>: 9,780 m/s² la Ecuator, 9,832 m/s² la poli (rotație + turtire).</li>
          <li><b>Forța Coriolis</b>: corpurile în mișcare deviază spre dreapta în emisfera nordică și spre stânga în cea sudică — vânturi, curenți oceanici, sensul cicloanelor.</li>
          <li><b>Ora locală</b> diferă cu 4 minute la fiecare grad de longitudine → fusuri orare și linia de schimbare a datei.</li>
          <li><b>Mareele</b> apar de două ori pe zi, pentru că Pământul se rotește „sub” bombările mareice.</li>
        </ol>
      </SideHero>
      <Callout tone="idea" title="Știai că?">
        Ziua se lungește foarte lent, cu aproximativ <b>1,7–2,3 milisecunde pe secol</b>, din cauza frecării mareice
        produse de Lună. Acum ~620 de milioane de ani ziua avea circa 22 de ore.
      </Callout>
    </>
  );
}

function SideProofs() {
  return (
    <>
      <SideHero title="Dovezi ale rotației" tag="Experimente" meta="Cum știm sigur că Pământul se rotește">
        <ul className="mp-list">
          <li><b>Pendulul Foucault</b> (Paris, Panthéon, 1851): planul de oscilație se rotește în ~31,8 h.</li>
          <li><b>Devierea spre est a corpurilor în cădere liberă</b> de la înălțime (vârful turnului are viteză liniară mai mare).</li>
          <li><b>Turtirea Pământului</b> măsurată geodezic (expedițiile franceze din Laponia și Peru, sec. XVIII).</li>
          <li><b>Imaginile din spațiu</b> și sateliții geostaționari, care se rotesc odată cu Pământul.</li>
        </ul>
      </SideHero>
      <Figure
        src="./img/pamant-apollo17.jpg"
        alt="Pământul fotografiat de Apollo 17"
        caption="„The Blue Marble” — Pământul văzut de echipajul Apollo 17 (7 decembrie 1972)."
        credit="NASA (domeniu public)"
        href="https://commons.wikimedia.org/wiki/File:The_Earth_seen_from_Apollo_17.jpg"
      />
      <Links
        items={[
          { label: 'Pendulul Foucault – Panthéon, Paris', href: 'https://www.paris-pantheon.fr/en/' },
          { label: 'NASA – Earth Fact Sheet', href: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html' },
          { label: 'IERS – durata zilei (LOD)', href: 'https://www.iers.org/IERS/EN/Science/EarthRotation/EarthRotation.html' },
        ]}
      />
    </>
  );
}

function GlobeTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const w = useWidth(box, 700);
  const [utc, setUtc] = useState(9);
  const [doy, setDoy] = useState(78.6);
  const [playing, setPlaying] = useState(true);
  const [rate, setRate] = useState(2);
  const [tilt, setTilt] = useState(true);
  const [arrows, setArrows] = useState(true);
  const [night, setNight] = useState(true);
  const [follow, setFollow] = useState(false);
  const turns = useRef(0);

  useRaf((dt) => {
    setUtc((u) => {
      const nu = u + dt * rate * speed;
      if (nu >= 24) { turns.current += 1; return nu - 24; }
      return nu;
    });
  }, playing, box);

  const sub = useMemo(() => subsolar(doy, utc), [doy, utc]);
  const size = Math.max(240, Math.min(440, w - 40));
  const centerLon = follow ? BUC.lon : sub.lon + 65;
  const alt = sunAltitude(BUC.lat, BUC.lon, sub);
  const localSolar = utc + BUC.lon / 15;

  return (
    <Section title="Pământul în rotație" subtitle="Terminatorul separă emisfera luminată de cea întunecată; benzile mai deschise sunt crepusculul." tag="Proiecție ortografică · d3-geo" dark>
      <div ref={box} className="mp-globe-wrap">
        <Globe
          size={size}
          centerLon={centerLon}
          viewLat={follow ? 25 : 10}
          tilt={tilt ? -EARTH.tilt : 0}
          sub={sub}
          showNight={night}
          showArrows={arrows}
          markers={[BUC]}
        />
        <div className="mp-globe-legend">
          <span><i style={{ background: '#e07a45' }} />România</span>
          <span><i style={{ background: '#ffd166' }} />Ecuatorul / vectori viteză</span>
          <span><i style={{ background: 'rgba(3,8,28,0.7)' }} />Noapte + crepuscul</span>
        </div>
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => { setUtc(9); turns.current = 0; }} />
        <Slider label="Viteza simulării" value={rate} min={0.5} max={8} step={0.5} onChange={setRate} format={(v) => `${nf(v, 1)} h / s`} />
        <Slider label="Ora (UTC)" value={utc} min={0} max={23.99} step={0.05} onChange={setUtc} format={fmtHM} />
      </div>
      <div className="mp-controls">
        <Chips options={DATES} value={doy} onChange={setDoy} />
      </div>
      <div className="mp-controls mp-toggles">
        <Toggle checked={tilt} onChange={setTilt} label="Axa înclinată 23,44°" />
        <Toggle checked={arrows} onChange={setArrows} label="Vectori viteză liniară" />
        <Toggle checked={night} onChange={setNight} label="Zi / noapte" />
        <Toggle checked={follow} onChange={setFollow} label="Urmărește București" />
      </div>
      <Readouts
        items={[
          { label: 'Ora UTC', value: fmtHM(utc) },
          { label: 'Ora solară locală – București', value: fmtHM(localSolar) },
          { label: 'Înălțimea Soarelui – București', value: `${nf(alt, 1)}°`, tone: alt > 0 ? 'day' : 'night' },
          { label: 'În București este', value: alt > 0 ? 'zi' : alt > -6 ? 'crepuscul civil' : alt > -18 ? 'crepuscul' : 'noapte' },
          { label: 'Punctul subsolar', value: `${nf(Math.abs(sub.lat), 1)}° ${sub.lat >= 0 ? 'N' : 'S'}, ${nf(Math.abs(norm180(sub.lon)), 1)}° ${sub.lon >= 0 ? 'E' : 'V'}` },
          { label: 'Rotații complete', value: turns.current },
        ]}
      />
      <Callout tone="info" title="Observă">
        Vectorii galbeni arată viteza liniară: aceeași viteză unghiulară (15°/h) pentru toate punctele, dar viteză liniară
        cu atât mai mică cu cât ne apropiem de poli. Schimbă data: la solstițiul din iunie, zona din jurul Polului Nord
        rămâne luminată toată ziua (ziua polară).
      </Callout>
    </Section>
  );
}

function SpeedTab() {
  const [lat, setLat] = useState(44.43);
  const v = vEquator * Math.cos(lat * DEG);
  const ac = EARTH.omega ** 2 * EARTH.Req * 1000 * Math.cos(lat * DEG);
  return (
    <Section title="Viteza liniară depinde de latitudine" subtitle="Toate punctele fac o rotație în același timp, dar parcurg cercuri (paralele) de lungimi diferite.">
      <LatitudeSpeed lat={lat} />
      <div className="mp-controls">
        <Slider label="Latitudinea φ" value={lat} min={-90} max={90} step={0.1} onChange={setLat} format={(x) => `${nf(Math.abs(x), 1)}° ${x >= 0 ? 'N' : 'S'}`} />
      </div>
      <Chips
        value={lat}
        onChange={setLat}
        options={[
          { label: 'Ecuator (Quito)', value: 0 },
          { label: 'Tropicul Racului', value: 23.44 },
          { label: 'București', value: 44.43 },
          { label: 'Cercul polar', value: 66.56 },
          { label: 'Polul Nord', value: 90 },
        ]}
      />
      <Readouts
        items={[
          { label: 'Viteza liniară', value: `${nf(v, 1)} m/s`, tone: 'accent' },
          { label: 'În km/h', value: `${nf(v * 3.6, 0)} km/h` },
          { label: 'Lungimea paralelei', value: `${nf(2 * Math.PI * EARTH.Req * Math.cos(lat * DEG), 0)} km` },
          { label: 'Accelerația centripetă', value: `${nf(ac, 4)} m/s²` },
        ]}
      />
      <div className="mp-formula-row">
        <TeX block>{'v = \\frac{2\\pi R\\cos\\varphi}{T_{sid}} = 465{,}1\\,\\cos\\varphi\\ \\ \\text{m/s}'}</TeX>
      </div>
      <Callout tone="idea" title="De ce lansăm rachetele spre est, cât mai aproape de Ecuator?">
        Racheta primește „gratuit” viteza de rotație a locului de lansare. La Kourou (5,2° N) aceasta este ≈ 463 m/s,
        la Cape Canaveral (28,5° N) ≈ 409 m/s, la Baikonur (45,9° N) ≈ 324 m/s — combustibil economisit.
      </Callout>
    </Section>
  );
}

function SidTab() {
  return (
    <Section title="Ziua siderală și ziua solară" subtitle="De ce o rotație completă durează 23 h 56 min, dar ziua noastră are 24 h?" dark>
      <SiderealDay />
      <div className="mp-formula-row">
        <TeX block>{'\\frac{1}{T_{sid}} = \\frac{1}{T_{sol}} + \\frac{1}{T_{an}} \\;\\Rightarrow\\; T_{sid} = \\frac{24\\,\\text{h}\\cdot 365{,}2422}{366{,}2422} = 23\\,\\text{h}\\,56\\,\\text{min}\\,4\\,\\text{s}'}</TeX>
      </div>
      <Callout tone="info" title="Un an are cu o zi siderală în plus">
        Într-un an tropic Pământul face <b>366,24</b> rotații față de stele, dar numai <b>365,24</b> zile solare:
        mișcarea de revoluție „consumă” exact o rotație. Din acest motiv constelațiile răsar în fiecare seară cu
        ~4 minute mai devreme, iar cerul de iarnă diferă de cel de vară.
      </Callout>
    </Section>
  );
}

function FoucTab() {
  return (
    <Section title="Pendulul Foucault și forța Coriolis" subtitle="Două efecte care dovedesc rotația, observabile de pe Pământ." tag="Experiment 1851">
      <Foucault />
      <div className="mp-formula-row">
        <TeX block>{'T_{F} = \\frac{T_{sid}}{|\\sin\\varphi|} \\qquad \\vec F_{C} = -2m\\,\\vec\\omega \\times \\vec v'}</TeX>
      </div>
      <Callout tone="info" title="Cum a fost la Paris">
        Léon Foucault a suspendat în 1851, sub cupola Panthéonului, o sferă de 28 kg pe un fir de 67 m. Perioada de
        oscilație era de ~16,4 s, iar planul de oscilație se rotea cu ~11,3° pe oră în sens orar — o rotație completă
        în ~31,8 ore, exact cum prezice formula pentru 48,85° N.
      </Callout>
    </Section>
  );
}

function ZonesTab() {
  const box = useRef(null);
  const w = useWidth(box, 760);
  const [utc, setUtc] = useState(12);
  const [doy, setDoy] = useState(171.4);
  const sub = useMemo(() => subsolar(doy, utc), [doy, utc]);
  const cities = useMemo(() => CITIES.map((c) => ({ ...c, label: `${c.name} ${fmtHM(utc + c.lon / 15)}` })), [utc]);

  return (
    <Section title="Ora locală, fusurile orare și linia de schimbare a datei" subtitle="În 24 h Pământul se rotește 360° → 15° pe oră → 4 minute pe grad de longitudine." tag="Hartă echirectangulară">
      <div ref={box} className="mp-map-wrap">
        <DayNightMap width={Math.max(300, w)} sub={sub} cities={cities} showZones />
      </div>
      <div className="mp-controls">
        <Slider label="Ora la Greenwich (UTC)" value={utc} min={0} max={23.99} step={0.05} onChange={setUtc} format={fmtHM} />
      </div>
      <Chips options={DATES} value={doy} onChange={setDoy} />
      <div className="mp-table-wrap">
        <table className="mp-table">
          <thead>
            <tr><th>Oraș</th><th>Longitudine</th><th>Ora solară locală</th><th>Diferența față de Greenwich</th><th>Soarele</th></tr>
          </thead>
          <tbody>
            {CITIES.map((c) => {
              const alt = sunAltitude(c.lat, c.lon, sub);
              const diff = c.lon * 4;
              return (
                <tr key={c.name}>
                  <td>{c.name}</td>
                  <td>{nf(Math.abs(c.lon), 2)}° {c.lon >= 0 ? 'E' : 'V'}</td>
                  <td><b>{fmtHM(utc + c.lon / 15)}</b></td>
                  <td>{diff >= 0 ? '+' : '−'}{Math.floor(Math.abs(diff) / 60)} h {String(Math.round(Math.abs(diff) % 60)).padStart(2, '0')} min</td>
                  <td><span className={`mp-dot ${alt > 0 ? 'is-day' : 'is-night'}`} />{alt > 0 ? `zi (h = ${nf(alt, 0)}°)` : 'noapte'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Callout tone="info" title="Ora legală diferă de ora solară">
        România folosește ora fusului 2 (UTC+2, ora Europei de Est), iar vara ora de vară (UTC+3). Ora solară locală a
        Bucureștiului (26,1° E) este UTC + 1 h 44 min, deci la „12:00” pe ceas Soarele nu este exact la meridian.
        Linia de schimbare a datei urmează aproximativ meridianul de 180°: trecând-o spre vest, data crește cu o zi.
      </Callout>
    </Section>
  );
}
