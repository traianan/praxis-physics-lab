import { useEffect, useMemo, useRef, useState } from 'react';
import { Orbit as OrbitIcon, SunMedium, Map as MapIcon, Telescope, BookOpen, Leaf, ShieldCheck } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Segmented, Slider, PlayButton, Chips, Toggle, Readouts, Callout, KeyList, Links, TeX, useRaf, useLesson, useWidth, Stars } from '../ui.jsx';
import Orbit from '../viz/Orbit.jsx';
import DayNightMap from '../viz/DayNightMap.jsx';
import { SeasonSide, SunBeam, YearChart } from '../viz/Seasons.jsx';
import { ORBIT, EARTH, DEG, orbitState, fmtDate, nf, seasonNH, dayLength, noonAltitude, declination, subsolar, fmtHM, fmtDuration, doyForSunLon } from '../astro.js';
import { sfx } from '../sound.js';

const KEY_DATES = [
  { label: '3 ian. (periheliu)', value: 2 },
  { label: '20 mar.', value: 78.6 },
  { label: '21 iun.', value: 171.4 },
  { label: '4 iul. (afeliu)', value: 184 },
  { label: '23 sept.', value: 264.9 },
  { label: '21 dec.', value: 354.4 },
];

const SEASON_LEN = (() => {
  const d = [0, 90, 180, 270].map(doyForSunLon);
  return [d[1] - d[0], d[2] - d[1], d[3] - d[2], 365.2422 - (d[3] - d[0])];
})();

export default function Revolutie() {
  const [tab, setTab] = useState('orbit');
  const [side, setSide] = useState('def');
  return (
    <ModuleLayout
      title="Mișcarea de revoluție"
      subtitle="Pământul se deplasează pe o orbită eliptică în jurul Soarelui, în sens direct (antiorar)"
      badge="Modul 2 din 3"
      stats={[
        { label: 'Perioada (an sideral)', value: '365,256 zile', hint: '365 z 6 h 9 min 10 s' },
        { label: 'Distanța medie', value: '149,6 mil. km', hint: '1 unitate astronomică (UA)' },
        { label: 'Viteza orbitală medie', value: '29,78 km/s', hint: '≈ 107 200 km/h' },
        { label: 'Excentricitatea', value: '0,0167', hint: 'orbită aproape circulară' },
      ]}
      tabs={[
        { id: 'orbit', label: 'Orbita și legile lui Kepler', icon: OrbitIcon },
        { id: 'seasons', label: 'Anotimpuri și unghiul razelor', icon: SunMedium },
        { id: 'map', label: 'Zi și noapte pe hartă', icon: MapIcon },
        { id: 'proof', label: 'Dovezi și tipuri de an', icon: Telescope },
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
                { id: 'cons', label: 'Consecințe', icon: Leaf },
                { id: 'myth', label: 'Mituri', icon: ShieldCheck },
              ]}
            />
          </div>
          {side === 'def' && <SideTheory />}
          {side === 'cons' && <SideConsequences />}
          {side === 'myth' && <SideMyths />}
        </>
      }
    >
      {tab === 'orbit' && <OrbitTab />}
      {tab === 'seasons' && <SeasonsTab />}
      {tab === 'map' && <MapTab />}
      {tab === 'proof' && <ProofTab />}
    </ModuleLayout>
  );
}

function SideTheory() {
  return (
    <>
      <SideHero title="Revoluția" tag="Definiție" meta="Mișcarea Pământului în jurul Soarelui">
        <p>
          <b>Revoluția</b> este mișcarea Pământului pe <b>orbita</b> sa în jurul Soarelui. Orbita este o <b>elipsă</b>
          cu excentricitate foarte mică (e = 0,0167), iar Soarele se află într-unul dintre <b>focare</b>.
        </p>
        <p>
          Planul orbitei se numește <b>planul eclipticii</b>. Axa polilor nu este perpendiculară pe el, ci înclinată
          cu <b>23°26′</b> față de perpendiculară (deci 66°34′ față de planul orbitei) și își păstrează orientarea în
          spațiu (spre Steaua Polară) tot timpul anului. Această înclinare — <b>nu distanța față de Soare</b> —
          produce anotimpurile.
        </p>
      </SideHero>
      <SideBlock title="Legile lui Kepler (1609, 1619)">
        <ol className="mp-list">
          <li><b>Legea I:</b> planetele se mișcă pe elipse, cu Soarele într-unul dintre focare.</li>
          <li><b>Legea a II-a:</b> raza vectoare mătură arii egale în intervale de timp egale → Pământul e mai rapid la periheliu (30,29 km/s) decât la afeliu (29,29 km/s).</li>
          <li><b>Legea a III-a:</b> <TeX>{'T^2 / a^3'}</TeX> este aceeași pentru toate planetele.</li>
        </ol>
      </SideBlock>
      <SideBlock title="Date numerice">
        <KeyList
          items={[
            ['Semiaxa mare a', '149 597 870,7 km'],
            ['Periheliu (~3 ian.)', '147,1 mil. km'],
            ['Afeliu (~4 iul.)', '152,1 mil. km'],
            ['Lungimea orbitei', '≈ 940 mil. km'],
            ['Viteză la periheliu', '30,29 km/s'],
            ['Viteză la afeliu', '29,29 km/s'],
            ['Deplasare zilnică', '≈ 0,9856° ≈ 2,57 mil. km'],
          ]}
        />
      </SideBlock>
    </>
  );
}

function SideConsequences() {
  return (
    <>
      <SideHero title="Consecințele revoluției" tag="Efecte" meta="Împreună cu înclinarea axei">
        <ol className="mp-list">
          <li><b>Anotimpurile</b> și inversarea lor între emisfere.</li>
          <li><b>Durata inegală a zilelor și nopților</b> de-a lungul anului (egale doar la echinocții și la Ecuator).</li>
          <li><b>Variația înălțimii Soarelui la amiază</b> și a cantității de energie primite.</li>
          <li><b>Zonele de climă</b> (zonele de iluminare): caldă între tropice, temperate, reci dincolo de cercurile polare.</li>
          <li><b>Ziua și noaptea polară</b>, de la 24 h la cercul polar până la ~6 luni la poli.</li>
          <li><b>Mișcarea aparentă anuală</b> a Soarelui prin constelațiile zodiacului.</li>
        </ol>
      </SideHero>
      <SideBlock title="Durata anotimpurilor astronomice (emisfera nordică)">
        <KeyList
          items={[
            ['Primăvara', `${nf(SEASON_LEN[0], 1)} zile`],
            ['Vara', `${nf(SEASON_LEN[1], 1)} zile`],
            ['Toamna', `${nf(SEASON_LEN[2], 1)} zile`],
            ['Iarna', `${nf(SEASON_LEN[3], 1)} zile`],
          ]}
        />
        <p className="mp-small">Vara boreală e cu ~4,6 zile mai lungă decât iarna, pentru că Pământul e la afeliu (mai lent) în iulie — legea a II-a a lui Kepler.</p>
      </SideBlock>
    </>
  );
}

function SideMyths() {
  return (
    <>
      <SideHero title="Concepții greșite frecvente" tag="Atenție">
        <ul className="mp-list mp-myths">
          <li><b>„E vară pentru că suntem mai aproape de Soare.”</b> Fals: în ianuarie Pământul e cel mai aproape (periheliu), iar în emisfera nordică e iarnă.</li>
          <li><b>„Axa Pământului se înclină spre Soare vara.”</b> Axa nu se mișcă pe parcursul anului; Pământul se deplasează pe orbită, iar axa păstrează aceeași direcție în spațiu.</li>
          <li><b>„La echinocțiu ziua e exact 12 h peste tot.”</b> Aproape: din cauza refracției și a diametrului discului solar, ziua e cu câteva minute mai lungă.</li>
          <li><b>„Cea mai scurtă zi are cel mai târziu răsărit.”</b> Nu: din cauza ecuației timpului, cele mai târzii răsărituri sunt la început de ianuarie.</li>
        </ul>
      </SideHero>
      <Links
        items={[
          { label: 'NASA – What causes the seasons?', href: 'https://spaceplace.nasa.gov/seasons/en/' },
          { label: 'timeanddate – Echinocții și solstiții', href: 'https://www.timeanddate.com/calendar/seasons.html' },
          { label: 'Wikipedia RO – Revoluția Pământului', href: 'https://ro.wikipedia.org/wiki/Mi%C8%99carea_de_revolu%C8%9Bie_a_P%C4%83m%C3%A2ntului' },
        ]}
      />
    </>
  );
}

function OrbitTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [doy, setDoy] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [rate, setRate] = useState(18);
  const [exag, setExag] = useState(false);
  const [eEx, setEEx] = useState(0.35);
  const [sectors, setSectors] = useState(false);
  const lastSeason = useRef(null);

  useRaf((dt) => {
    setDoy((d) => (d + dt * rate * speed) % 365.25);
  }, playing, box);

  const st = orbitState(doy);
  const season = seasonNH(st.lambdaSun);
  useEffect(() => {
    if (lastSeason.current && lastSeason.current !== season) sfx.chime(season === 'vară' ? 1046 : season === 'iarnă' ? 523 : 784);
    lastSeason.current = season;
  }, [season]);
  const eDraw = exag ? eEx : ORBIT.e;

  return (
    <Section title="Orbita Pământului" subtitle="Urmărește cum se schimbă distanța și viteza pe parcursul anului." tag="Vedere din spațiu" dark>
      <div ref={box}>
        <Orbit doy={doy} eDraw={eDraw} showSectors={sectors} />
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setDoy(0)} />
        <Slider label="Data" value={doy} min={0} max={364} step={0.5} onChange={setDoy} format={(v) => fmtDate(v, true)} />
        <Slider label="Viteza simulării" value={rate} min={2} max={60} step={1} onChange={setRate} format={(v) => `${v} zile / s`} />
      </div>
      <Chips options={KEY_DATES} value={doy} onChange={setDoy} />
      <div className="mp-controls mp-toggles">
        <Toggle checked={exag} onChange={(v) => { setExag(v); if (v) setSectors(true); }} label="Exagerează excentricitatea" />
        <Toggle checked={sectors} onChange={setSectors} label="Arii egale în timpi egali (Kepler II)" />
        {exag && <Slider label="e (didactic)" value={eEx} min={0.05} max={0.6} step={0.01} onChange={setEEx} format={(v) => v.toFixed(2)} />}
      </div>
      <Readouts
        items={[
          { label: 'Data', value: fmtDate(doy, true) },
          { label: 'Distanța Pământ–Soare', value: `${nf(st.r / 1e6, 2)} mil. km` },
          { label: 'Viteza orbitală', value: `${nf(st.v, 2)} km/s`, tone: 'accent' },
          { label: 'Declinația Soarelui δ', value: `${nf(st.decl, 2)}°` },
          { label: 'Anotimp – emisfera nordică', value: season },
          { label: 'Anotimp – emisfera sudică', value: { 'primăvară': 'toamnă', 'vară': 'iarnă', 'toamnă': 'primăvară', 'iarnă': 'vară' }[season] },
        ]}
      />
      {sectors && (
        <Callout tone="idea" title="Legea a II-a a lui Kepler">
          Fiecare sector colorat corespunde unei douăsprezecimi de an (≈ 30,4 zile). Toate au <b>aceeași arie</b>: cele
          de lângă periheliu sunt scurte și late, cele de lângă afeliu lungi și înguste — deci Pământul parcurge un arc
          mai lung în același timp când e aproape de Soare.
        </Callout>
      )}
      <div className="mp-formula-row">
        <TeX block>{'v = \\sqrt{GM_{\\odot}\\left(\\frac{2}{r}-\\frac{1}{a}\\right)} \\qquad r = \\frac{a(1-e^2)}{1+e\\cos\\nu}'}</TeX>
      </div>
    </Section>
  );
}

function SeasonsTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [doy, setDoy] = useState(171.4);
  const [lat, setLat] = useState(44.43);
  const [playing, setPlaying] = useState(false);
  useRaf((dt) => setDoy((d) => (d + dt * 25 * speed) % 365), playing, box);

  const d = declination(doy);
  const h = noonAltitude(lat, d);
  const L = dayLength(lat, d);
  const zone = Math.abs(lat) <= EARTH.tilt ? 'zona caldă (intertropicală)' : Math.abs(lat) < 90 - EARTH.tilt ? 'zona temperată' : 'zona rece (polară)';

  return (
    <Section title="De ce avem anotimpuri?" subtitle="Înclinarea axei schimbă unghiul razelor și durata zilei de-a lungul anului." tag="Vedere laterală">
      <div ref={box} className="mp-grid-2 mp-grid-wide">
        <SeasonSide doy={doy} lat={lat} />
        <div className="mp-stack">
          <SunBeam alt={h} />
          <Readouts
            items={[
              { label: 'Înălțimea Soarelui la amiază', value: `${nf(h, 1)}°`, tone: 'accent' },
              { label: 'Durata zilei', value: fmtDuration(L) },
              { label: 'Energie relativă (∝ sin h)', value: h > 0 ? `${nf(Math.sin(h * DEG) * 100, 0)} %` : '0 %' },
              { label: 'Zona de iluminare', value: zone },
            ]}
          />
        </div>
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
        <Slider label="Data" value={doy} min={0} max={364} step={0.5} onChange={setDoy} format={(v) => fmtDate(v, true)} />
        <Slider label="Latitudinea" value={lat} min={-90} max={90} step={0.1} onChange={setLat} format={(x) => `${nf(Math.abs(x), 1)}° ${x >= 0 ? 'N' : 'S'}`} accent="#ff8a5c" />
      </div>
      <Chips
        value={lat}
        onChange={setLat}
        options={[
          { label: 'București 44,4°N', value: 44.43 },
          { label: 'Ecuator', value: 0 },
          { label: 'Tropicul Racului', value: 23.44 },
          { label: 'Cercul polar 66,6°N', value: 66.56 },
          { label: 'Tromsø 69,6°N', value: 69.65 },
          { label: 'Polul Nord', value: 90 },
          { label: 'Sydney 33,9°S', value: -33.87 },
        ]}
      />
      <YearChart lat={lat} doy={doy} onPick={(v) => { sfx.click(); setDoy(v); }} />
      <p className="mp-small">Click pe grafic pentru a alege o dată. Durata zilei este calculată geometric (fără refracție atmosferică, care adaugă ~6–8 minute la latitudinea României).</p>
      <div className="mp-formula-row">
        <TeX block>{'h_{amiază} = 90^\\circ - |\\varphi - \\delta| \\qquad \\cos H_0 = -\\tan\\varphi\\,\\tan\\delta \\qquad T_{zi} = \\frac{2H_0}{15^\\circ/\\text{h}}'}</TeX>
      </div>
    </Section>
  );
}

function MapTab() {
  const box = useRef(null);
  const w = useWidth(box, 760);
  const [doy, setDoy] = useState(171.4);
  const [utc, setUtc] = useState(10);
  const [lat, setLat] = useState(44.43);
  const sub = useMemo(() => subsolar(doy, utc), [doy, utc]);
  const d = declination(doy);
  return (
    <Section title="Zona de zi și de noapte pe parcursul anului" subtitle="Forma terminatorului se schimbă cu declinația Soarelui; la echinocții trece prin poli." tag="Hartă interactivă">
      <div ref={box} className="mp-map-wrap">
        <DayNightMap width={Math.max(300, w)} sub={sub} latLine={lat} cities={[{ name: 'București', lon: 26.1, lat: 44.43 }]} />
      </div>
      <div className="mp-controls">
        <Slider label="Data" value={doy} min={0} max={364} step={0.5} onChange={setDoy} format={(v) => fmtDate(v, true)} />
        <Slider label="Ora (UTC)" value={utc} min={0} max={23.99} step={0.05} onChange={setUtc} format={fmtHM} />
        <Slider label="Paralela evidențiată" value={lat} min={-89} max={89} step={0.5} onChange={setLat} format={(x) => `${nf(Math.abs(x), 1)}° ${x >= 0 ? 'N' : 'S'}`} />
      </div>
      <Chips options={KEY_DATES.filter((k) => !k.label.includes('periheliu') && !k.label.includes('afeliu'))} value={doy} onChange={setDoy} />
      <Readouts
        items={[
          { label: 'Declinația Soarelui', value: `${nf(d, 2)}°` },
          { label: 'Soarele la zenit deasupra', value: `${nf(Math.abs(d), 1)}° ${d >= 0 ? 'N' : 'S'}` },
          { label: `Durata zilei la ${nf(Math.abs(lat), 1)}°`, value: fmtDuration(dayLength(lat, d)), tone: 'accent' },
          { label: 'Zi polară (24 h lumină)', value: Math.abs(d) < 0.3 ? '— (echinocțiu)' : `dincolo de ${nf(90 - Math.abs(d), 1)}° ${d > 0 ? 'N' : 'S'}`, tone: 'day' },
          { label: 'Noapte polară (24 h întuneric)', value: Math.abs(d) < 0.3 ? '— (echinocțiu)' : `dincolo de ${nf(90 - Math.abs(d), 1)}° ${d > 0 ? 'S' : 'N'}`, tone: 'night' },
        ]}
      />
    </Section>
  );
}

function ProofTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  useRaf((dt) => setT((x) => x + dt * 0.25 * speed), playing, box);
  const L = (t % 1) * 2 * Math.PI;
  const ex = 250 + 110 * Math.cos(L);
  const ey = 280 - 40 * Math.sin(L);
  const star = { x: 250, y: 60 };
  const px = -26 * Math.cos(L);
  const py = 12 * Math.sin(L);

  return (
    <Section title="Dovezi ale revoluției și tipuri de an" subtitle="Paralaxa anuală a stelelor apropiate este dovada directă că Pământul se mișcă pe orbită." tag="Paralaxă stelară" dark>
      <div ref={box} className="mp-grid-2 mp-grid-wide">
        <svg viewBox="0 0 500 380" className="mp-svg mp-space">
          <rect width="500" height="380" rx="14" fill="#07111c" />
          <Stars w={500} h={380} n={90} seed={4} />
          <ellipse cx="250" cy="280" rx="110" ry="40" fill="none" stroke="rgba(255,255,255,0.4)" />
          <circle cx="250" cy="280" r="14" fill="#ffcf3d" />
          <line x1={ex} y1={ey} x2={star.x} y2={star.y} stroke="#9fd3ff" strokeDasharray="5 4" />
          <circle cx={ex} cy={ey} r="8" fill="#3b8fd0" stroke="#fff" strokeWidth="1.5" />
          <circle cx={star.x} cy={star.y} r="5" fill="#fff" />
          <text x={star.x + 10} y={star.y + 4} fill="#fff" fontSize="12">stea apropiată</text>
          <text x="16" y="364" fill="rgba(255,255,255,0.6)" fontSize="11">Schemă – unghiurile reale sunt sub 1″ (exagerate de ~10⁶ ori)</text>
        </svg>
        <svg viewBox="0 0 300 380" className="mp-svg mp-space">
          <rect width="300" height="380" rx="14" fill="#0b1626" />
          <Stars w={300} h={380} n={80} seed={9} />
          <text x="16" y="26" fill="#cfe3f5" fontSize="12">Cerul văzut de pe Pământ</text>
          <ellipse cx="150" cy="190" rx="26" ry="12" fill="none" stroke="rgba(159,211,255,0.5)" strokeDasharray="3 3" />
          <circle cx={150 + px} cy={190 + py} r="6" fill="#fff" />
          <circle cx={150 + px} cy={190 + py} r="14" fill="rgba(255,255,255,0.15)" />
          <text x="16" y="330" fill="#ffd166" fontSize="12">Steaua descrie anual o elipsă mică</text>
          <text x="16" y="348" fill="#ffd166" fontSize="12">față de stelele foarte îndepărtate.</text>
        </svg>
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="mp-cards-3">
        <div className="mp-mini-card">
          <h5>Paralaxa anuală</h5>
          <p>Măsurată prima oară de F. W. Bessel (1838) pentru steaua 61 Cygni: ≈ 0,31″. Cea mai apropiată stea, Proxima Centauri, are 0,768″ (4,24 ani-lumină).</p>
        </div>
        <div className="mp-mini-card">
          <h5>Aberația luminii</h5>
          <p>Descoperită de J. Bradley (1727): stelele par deplasate cu până la 20,5″ în direcția mișcării Pământului, care are 29,8 km/s.</p>
        </div>
        <div className="mp-mini-card">
          <h5>Efectul Doppler anual</h5>
          <p>Liniile spectrale ale stelelor din apropierea eclipticii se deplasează periodic cu ±30 km/s pe parcursul unui an.</p>
        </div>
      </div>
      <div className="mp-table-wrap">
        <table className="mp-table">
          <thead><tr><th>Tipul de an</th><th>Durata</th><th>Definiție</th></tr></thead>
          <tbody>
            <tr><td><b>An sideral</b></td><td>365,25636 z = 365 z 6 h 9 min 10 s</td><td>o revoluție completă față de stele</td></tr>
            <tr><td><b>An tropic</b></td><td>365,24219 z = 365 z 5 h 48 min 45 s</td><td>între două echinocții de primăvară (baza calendarului și a anotimpurilor)</td></tr>
            <tr><td><b>An anomalistic</b></td><td>365,25964 z = 365 z 6 h 13 min 53 s</td><td>între două treceri la periheliu</td></tr>
            <tr><td><b>An calendaristic gregorian</b></td><td>365,2425 z (medie)</td><td>an bisect la 4 ani, exceptând secolele nedivizibile cu 400</td></tr>
          </tbody>
        </table>
      </div>
      <Callout tone="info" title="Precesia: de ce anul tropic e mai scurt decât cel sideral">
        Axa Pământului descrie lent un con, ca un titirez, cu perioada de ~25 772 de ani (precesia). Punctul vernal se
        deplasează astfel spre vest cu ~50,3″ pe an, iar echinocțiul „vine” cu ~20 de minute mai devreme decât revenirea
        completă față de stele. Peste ~12 000 de ani steaua polară va fi Vega.
      </Callout>
    </Section>
  );
}
