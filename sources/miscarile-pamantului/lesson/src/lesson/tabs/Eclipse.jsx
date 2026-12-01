import { useEffect, useMemo, useRef, useState } from 'react';
import { Sun, Eye, Moon, Orbit as OrbitIcon, CalendarDays, BookOpen, Layers, ShieldAlert } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Segmented, Slider, PlayButton, Chips, Toggle, Readouts, Callout, KeyList, Links, TeX, Figure, useRaf, useLesson } from '../ui.jsx';
import SolarGeometry, { solarGeometry } from '../viz/SolarGeometry.jsx';
import SolarSky, { eclipseState, contacts, EclipseTimeline } from '../viz/SolarSky.jsx';
import LunarEclipse, { LunarRefraction, lunarState, lunarContacts, DANJON, LUNAR } from '../viz/LunarEclipse.jsx';
import Nodes from '../viz/Nodes.jsx';
import { MOON, ORBIT, nf } from '../astro.js';
import { sfx } from '../sound.js';

const fmtRel = (t) => {
  const a = Math.abs(t);
  const m = Math.floor(a);
  const s = Math.round((a - m) * 60);
  const [mm, ss] = s === 60 ? [m + 1, 0] : [m, s];
  return `${t < 0 ? '−' : '+'}${mm} min ${String(ss).padStart(2, '0')} s`;
};
const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min` : `${Math.floor(m)} min ${String(Math.round((m % 1) * 60)).padStart(2, '0')} s`);

export default function Eclipse() {
  const [tab, setTab] = useState('geo');
  const [side, setSide] = useState('def');
  return (
    <ModuleLayout
      title="Eclipsele de Soare și de Lună"
      subtitle="Alinieri Soare – Lună – Pământ care au loc numai când Luna nouă sau plină se află lângă un nod al orbitei sale"
      badge="Modul 3 din 3"
      stats={[
        { label: 'Înclinarea orbitei Lunii', value: '5,145°', hint: 'față de ecliptică' },
        { label: 'Luna sinodică', value: '29,53 zile', hint: 'de la Lună nouă la Lună nouă' },
        { label: 'Ciclul Saros', value: '18 a 11 z 8 h', hint: '6585,32 zile' },
        { label: 'Totalitate maximă', value: '7 min 32 s', hint: 'Soare · Lună: ~1 h 47 min' },
      ]}
      tabs={[
        { id: 'geo', label: 'Umbra Lunii', icon: Layers },
        { id: 'sky', label: 'Eclipsa de Soare pe cer', icon: Sun },
        { id: 'lunar', label: 'Eclipsa de Lună', icon: Moon },
        { id: 'nodes', label: 'Noduri și sezoane', icon: OrbitIcon },
        { id: 'cal', label: 'Calendar și Saros', icon: CalendarDays },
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
                { id: 'types', label: 'Tipuri', icon: Eye },
                { id: 'safe', label: 'Siguranță', icon: ShieldAlert },
              ]}
            />
          </div>
          {side === 'def' && <SideTheory />}
          {side === 'types' && <SideTypes />}
          {side === 'safe' && <SideSafety />}
        </>
      }
    >
      {tab === 'geo' && <GeoTab />}
      {tab === 'sky' && <SkyTab />}
      {tab === 'lunar' && <LunarTab />}
      {tab === 'nodes' && <NodesTab />}
      {tab === 'cal' && <CalendarTab />}
    </ModuleLayout>
  );
}

function SideTheory() {
  return (
    <>
      <SideHero title="Ce este o eclipsă?" tag="Definiție" meta="Umbre în Sistemul Solar">
        <p>
          <b>Eclipsa de Soare</b> are loc când <b>Luna</b> trece între Soare și Pământ, iar umbra ei cade pe Pământ.
          Se produce numai la <b>Lună nouă</b>.
        </p>
        <p>
          <b>Eclipsa de Lună</b> are loc când <b>Luna</b> intră în umbra Pământului. Se produce numai la
          <b> Lună plină</b> și este vizibilă de pe toată emisfera de noapte.
        </p>
        <p>
          Orbita Lunii e înclinată cu <b>5,1°</b> față de ecliptică, așa că de obicei Luna trece pe deasupra sau pe
          dedesubtul Soarelui (ori al umbrei Pământului). Eclipsa are loc doar dacă sizigia se produce lângă unul dintre
          cele două <b>noduri</b> – punctele în care orbita Lunii intersectează ecliptica.
        </p>
      </SideHero>
      <SideBlock title="Coincidența cosmică">
        <p className="mp-small">
          Soarele are diametrul de ~400 de ori mai mare decât al Lunii, dar e și de ~390 de ori mai departe. De aceea
          discurile lor au aproape același diametru aparent (~0,5°) și sunt posibile atât eclipsele totale, cât și cele inelare.
        </p>
        <KeyList
          items={[
            ['Diametrul Lunii', '3474,8 km'],
            ['Distanța Lunii', '356 500 – 406 700 km'],
            ['Diametrul aparent al Lunii', '29,4′ – 33,5′'],
            ['Diametrul aparent al Soarelui', '31,5′ – 32,5′'],
            ['Lungimea umbrei Lunii', '≈ 367 000 – 380 000 km'],
            ['Luna draconitică (nod → nod)', '27,2122 zile'],
            ['Anul eclipselor', '346,62 zile'],
          ]}
        />
      </SideBlock>
    </>
  );
}

function SideTypes() {
  return (
    <>
      <SideHero title="Tipuri de eclipse" tag="Clasificare">
        <h5 className="mp-h5">De Soare</h5>
        <ul className="mp-list">
          <li><b>Totală</b> – observatorul e în <b>umbra</b> Lunii; se văd coroana, protuberanțele, stelele.</li>
          <li><b>Inelară</b> – Luna e prea departe, umbra nu ajunge la Pământ; din <b>antumbră</b> se vede „inelul de foc”.</li>
          <li><b>Parțială</b> – observatorul e în <b>penumbră</b>; Luna acoperă doar o parte a Soarelui.</li>
          <li><b>Hibridă</b> – inelară în unele locuri și totală în altele (curbura Pământului).</li>
        </ul>
        <h5 className="mp-h5">De Lună</h5>
        <ul className="mp-list">
          <li><b>Totală</b> – toată Luna e în umbra Pământului și devine roșie-arămie.</li>
          <li><b>Parțială</b> – doar o parte a Lunii intră în umbră.</li>
          <li><b>Prin penumbră</b> – Luna atinge doar penumbra; se întunecă foarte puțin.</li>
        </ul>
      </SideHero>
      <SideBlock title="Fazele unei eclipse de Soare">
        <KeyList items={[['C1', 'primul contact exterior'], ['C2', 'începutul totalității'], ['max.', 'mijlocul eclipsei'], ['C3', 'sfârșitul totalității'], ['C4', 'ultimul contact']]} />
      </SideBlock>
    </>
  );
}

function SideSafety() {
  return (
    <>
      <SideHero title="Observă în siguranță!" tag="Important">
        <Callout tone="warn" title="Nu privi niciodată Soarele direct">
          Chiar și când 99 % din disc e acoperit, lumina rămasă poate arde retina în câteva secunde, fără durere.
          Ochelarii de soare obișnuiți, filmele foto, CD-urile sau sticla afumată <b>nu protejează</b>.
        </Callout>
        <ul className="mp-list">
          <li>Folosește ochelari de eclipsă certificați <b>ISO 12312-2</b>, nezgâriați.</li>
          <li>Pentru telescop / binoclu: filtru solar montat <b>în fața</b> obiectivului.</li>
          <li>Metoda sigură și ieftină: <b>proiecția prin orificiu</b> (camera obscură) sau printre frunzele unui copac.</li>
          <li>Doar în timpul <b>totalității</b> poți privi fără filtru; pune filtrul la loc la prima rază (C3).</li>
          <li>Eclipsele de <b>Lună</b> sunt complet sigure pentru ochi.</li>
        </ul>
      </SideHero>
      <Links
        items={[
          { label: 'AAS – Solar Eclipse Safety', href: 'https://eclipse.aas.org/eye-safety' },
          { label: 'NASA – Eclipse Safety', href: 'https://science.nasa.gov/eclipses/safety/' },
        ]}
      />
    </>
  );
}

const SUN_DIST = [
  { label: 'Periheliu (ian.)', value: ORBIT.periKm },
  { label: 'Distanță medie', value: ORBIT.a },
  { label: 'Afeliu (iul.)', value: ORBIT.apheKm },
];

function GeoTab() {
  const [dMoon, setDMoon] = useState(MOON.perigee);
  const [dSun, setDSun] = useState(ORBIT.apheKm);
  const [gamma, setGamma] = useState(0.2);
  const g = solarGeometry(dMoon, dSun, gamma);
  const prev = useRef(g.type);
  useEffect(() => {
    if (prev.current !== g.type) {
      if (g.type.startsWith('totală')) sfx.diamond();
      else if (g.type.startsWith('inelară')) sfx.chime(660);
      else if (g.type === 'parțială') sfx.reveal();
      prev.current = g.type;
    }
  }, [g.type]);

  return (
    <Section title="Umbra, penumbra și antumbra Lunii" subtitle="Mută Luna mai aproape sau mai departe și observă unde se termină conul de umbră." tag="Vedere laterală" dark>
      <SolarGeometry dMoon={dMoon} dSun={dSun} gamma={gamma} />
      <div className="mp-controls">
        <Slider label="Distanța Pământ – Lună (centre)" value={dMoon} min={MOON.perigee} max={MOON.apogee} step={100} onChange={setDMoon} format={(v) => `${nf(v, 0)} km`} />
        <Slider label="Decalajul axei umbrei γ (raze terestre)" value={gamma} min={-1.6} max={1.6} step={0.02} onChange={setGamma} format={(v) => nf(v, 2)} accent="#ff8a5c" />
      </div>
      <Chips
        value={dMoon}
        onChange={setDMoon}
        options={[
          { label: 'Perigeu 356 500 km', value: MOON.perigee },
          { label: 'Medie 384 400 km', value: MOON.mean },
          { label: 'Apogeu 406 700 km', value: MOON.apogee },
        ]}
      />
      <Chips value={dSun} onChange={setDSun} options={SUN_DIST} />
      <Readouts
        items={[
          { label: 'Tipul eclipsei', value: g.type, tone: 'accent' },
          { label: 'Diametrul aparent Lună / Soare', value: `${nf(g.angMoon, 1)}′ / ${nf(g.angSun, 1)}′` },
          { label: 'Lungimea conului de umbră', value: `${nf(g.L, 0)} km` },
          { label: 'Distanța Lună – suprafață', value: `${nf(g.toSurf, 0)} km` },
          { label: g.rU > 0 ? 'Lățimea umbrei pe Pământ' : 'Lățimea antumbrei pe Pământ', value: `≈ ${nf(2 * Math.abs(g.rU), 0)} km*` },
          { label: 'Diametrul penumbrei', value: `≈ ${nf(2 * g.rP, 0)} km*` },
        ]}
      />
      <p className="mp-small">* În planul perpendicular pe axa umbrei; pe suprafața curbă a Pământului banda e mai lată. Benzile reale de totalitate au de obicei 100 – 270 km.</p>
      <Callout tone="idea" title="Totală sau inelară?">
        Conul de umbră al Lunii are ~373 000 km. Când Luna e aproape de perigeu, vârful conului trece de suprafața
        Pământului → <b>eclipsă totală</b>. Când e aproape de apogeu, conul se termină înainte de Pământ și ajunge la noi
        doar prelungirea lui, <b>antumbra</b> → <b>eclipsă inelară</b>. La distanța medie eclipsa ar fi tot inelară, de aceea
        eclipsele inelare sunt ceva mai frecvente decât cele totale.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'L = \\frac{D\\,R_{L}}{R_{S}-R_{L}} \\approx \\frac{1{,}492\\cdot10^{8}\\cdot 1737}{694\\,263}\\ \\text{km} \\approx 3{,}73\\cdot10^{5}\\ \\text{km}'}</TeX>
      </div>
    </Section>
  );
}

const SKY_PRESETS = [
  { label: 'Totală · 2 aug. 2027 (Luxor)', value: 'tot', k: 1.079, b: 0.02 },
  { label: 'Totală scurtă', value: 'short', k: 1.012, b: 0.0 },
  { label: 'Inelară · 6 feb. 2027', value: 'ann', k: 0.928, b: 0.03 },
  { label: 'Parțială', value: 'part', k: 1.03, b: 1.05 },
];

function SkyTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [preset, setPreset] = useState('tot');
  const [k, setK] = useState(1.079);
  const [b, setB] = useState(0.02);
  const [filter, setFilter] = useState(false);
  const c = useMemo(() => contacts(k, b), [k, b]);
  const tMax = (c.C4 ?? 60) + 8;
  const [t, setT] = useState(-(tMax - 2));
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(6);
  const s = eclipseState(k, b, t);
  const drone = useRef(null);

  useRaf((dt) => {
    setT((x) => {
      const slow = s.obs > 0.96 ? 0.12 : 1;
      const nx = x + dt * rate * speed * slow;
      return nx > tMax ? tMax : nx;
    });
  }, playing, box);

  useEffect(() => { if (t >= tMax && playing) setPlaying(false); }, [t, tMax, playing]);

  useEffect(() => {
    if (!playing || k < 0.98) return undefined;
    drone.current = sfx.drone(55);
    return () => { drone.current?.stop(); drone.current = null; };
  }, [playing, k]);
  useEffect(() => { drone.current?.set(Math.pow(s.obs, 5)); }, [s.obs]);

  const phase = s.phase;
  const prevPhase = useRef(phase);
  useEffect(() => {
    if (prevPhase.current === phase) return;
    if (phase === 'TOTALITATE') sfx.totality();
    else if (phase.startsWith('fază inelară')) sfx.chime(880);
    else sfx.contact();
    prevPhase.current = phase;
  }, [phase]);
  const diamondOn = k >= 1 && s.gap > 0 && s.gap < 0.03;
  const prevDiamond = useRef(false);
  useEffect(() => {
    if (diamondOn && !prevDiamond.current) sfx.diamond();
    prevDiamond.current = diamondOn;
  }, [diamondOn]);

  const choose = (v) => {
    const p = SKY_PRESETS.find((x) => x.value === v);
    setPreset(v);
    setK(p.k);
    setB(p.b);
    const cc = contacts(p.k, p.b);
    setT(-((cc.C4 ?? 60) + 6));
  };
  const centralDur = c.C2 !== undefined ? c.C3 - c.C2 : null;

  return (
    <Section title="Eclipsa de Soare văzută de la sol" subtitle="Derulează eclipsa: contactele, coroana, inelul cu diamant și perlele lui Baily." tag="Simulare" dark>
      <div ref={box}>
        <SolarSky k={k} b={b} t={t} filter={filter} />
      </div>
      <EclipseTimeline t={t} min={-tMax} max={tMax} marks={c} onChange={(v) => { sfx.tick(); setT(v); }} />
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setT(-tMax + 2)} />
        <Slider label="Viteza simulării" value={rate} min={1} max={20} step={1} onChange={setRate} format={(v) => `${v} min / s`} />
        <Slider label="Raport diametre Lună/Soare k" value={k} min={0.9} max={1.08} step={0.001} onChange={(v) => { setPreset(null); setK(v); }} format={(v) => nf(v, 3)} />
        <Slider label="Distanța minimă între centre" value={b} min={0} max={2} step={0.01} onChange={(v) => { setPreset(null); setB(v); }} format={(v) => `${nf(v, 2)} R☉`} />
      </div>
      <Chips options={SKY_PRESETS} value={preset} onChange={choose} />
      <div className="mp-controls mp-toggles">
        <Toggle checked={filter} onChange={setFilter} label="Privește prin filtru solar" />
      </div>
      <Readouts
        items={[
          { label: 'Momentul față de maxim', value: fmtRel(t) },
          { label: 'Faza', value: phase, tone: phase === 'TOTALITATE' ? 'night' : 'accent' },
          { label: 'Suprafață acoperită (obscurație)', value: `${nf(s.obs * 100, 1)} %` },
          { label: 'Magnitudine', value: nf(s.mag, 3) },
          { label: centralDur ? (k >= 1 ? 'Durata totalității' : 'Durata fazei inelare') : 'Durata eclipsei', value: centralDur ? fmtMin(centralDur) : c.C4 ? fmtMin(c.C4 - c.C1) : '—' },
        ]}
      />
      <Callout tone="info" title="Ce observi la totalitate">
        Lumina scade brusc (cerul devine albastru-închis, ca la amurg), temperatura coboară cu câteva grade, apar Venus și
        stelele strălucitoare, iar la orizont, de jur împrejur, se vede o lumină portocalie – un „apus de 360°”. Coroana
        solară (aflată la peste 1 milion °C) devine vizibilă doar acum. Perlele lui Baily sunt razele care trec prin văile
        de pe marginea Lunii.
      </Callout>
      {filter ? null : (
        <Callout tone="warn" title="Atenție">
          Simularea arată Soarele fără filtru doar pentru înțelegere. În realitate folosește mereu ochelari ISO 12312-2, cu
          excepția celor câteva minute de totalitate.
        </Callout>
      )}
    </Section>
  );
}

const LUNAR_PRESETS = [
  { label: 'Totală centrală', value: 0 },
  { label: 'Totală necentrală', value: 18 },
  { label: 'Parțială', value: 40 },
  { label: 'Prin penumbră', value: 66 },
];

function LunarTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [b, setB] = useState(18);
  const [danjon, setDanjon] = useState(2);
  const [shadow, setShadow] = useState(true);
  const c = useMemo(() => lunarContacts(b), [b]);
  const tMax = (c.P4 ?? 150) + 15;
  const [t, setT] = useState(-tMax + 5);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(15);
  const s = lunarState(b, t);

  useRaf((dt) => setT((x) => Math.min(tMax, x + dt * rate * speed)), playing, box);
  useEffect(() => { if (t >= tMax && playing) setPlaying(false); }, [t, tMax, playing]);
  const prev = useRef(s.phase);
  useEffect(() => {
    if (prev.current === s.phase) return;
    if (s.phase.startsWith('TOTAL')) sfx.totality(); else sfx.contact();
    prev.current = s.phase;
  }, [s.phase]);

  const dur = (a, z) => (c[a] !== undefined ? fmtMin(c[z] - c[a]) : '—');

  return (
    <>
      <Section title="Luna trece prin umbra Pământului" subtitle="Alege cât de aproape de centrul umbrei trece Luna și cât de luminoasă e atmosfera Pământului." tag="Simulare" dark>
        <div ref={box}>
          <LunarEclipse b={b} t={t} danjon={danjon} showShadow={shadow} />
        </div>
        <EclipseTimeline t={t} min={-tMax} max={tMax} marks={c} onChange={(v) => { sfx.tick(); setT(v); }} />
        <div className="mp-controls">
          <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setT(-tMax + 5)} />
          <Slider label="Viteza simulării" value={rate} min={2} max={40} step={1} onChange={setRate} format={(v) => `${v} min / s`} />
          <Slider label="Distanța minimă de centrul umbrei" value={b} min={0} max={95} step={0.5} onChange={setB} format={(v) => `${nf(v, 1)}′`} />
        </div>
        <Chips options={LUNAR_PRESETS} value={b} onChange={(v) => { setB(v); setT(-((lunarContacts(v).P4 ?? 150) + 10)); }} />
        <Chips options={DANJON.map((d) => ({ label: d.name, value: d.L }))} value={danjon} onChange={setDanjon} />
        <p className="mp-small"><b>Scara Danjon:</b> {DANJON[danjon].desc}</p>
        <div className="mp-controls mp-toggles">
          <Toggle checked={shadow} onChange={setShadow} label="Arată conturul umbrei și al penumbrei" />
        </div>
        <Readouts
          items={[
            { label: 'Momentul față de maxim', value: fmtRel(t) },
            { label: 'Faza', value: s.phase, tone: s.phase.startsWith('TOTAL') ? 'night' : 'accent' },
            { label: 'Magnitudinea umbrală', value: nf(Math.max(0, s.umag), 3) },
            { label: 'Magnitudinea penumbrală', value: nf(Math.max(0, s.pmag), 3) },
            { label: 'Durata totalității (U2–U3)', value: dur('U2', 'U3') },
            { label: 'Durata fazei umbrale (U1–U4)', value: dur('U1', 'U4') },
          ]}
        />
        <div className="mp-formula-row">
          <TeX block>{`R_{umbră} \\approx ${LUNAR.Ru}' \\qquad R_{penumbră} \\approx ${LUNAR.Rp}' \\qquad R_{Lună} \\approx ${LUNAR.Rm}' \\qquad \\text{totalitate dacă } d < R_{umbră}-R_{Lună}`}</TeX>
        </div>
      </Section>
      <Section title="De ce devine Luna roșie?" subtitle="„Luna sângerie” este colorată de atmosfera Pământului." tag="Refracție și împrăștiere">
        <LunarRefraction />
        <Callout tone="idea" title="Explicație">
          Atmosfera Pământului se comportă ca o lentilă: refractă (curbează) lumina solară spre interiorul umbrei.
          Pe drum, lumina albastră este împrăștiată de molecule (de aceea cerul e albastru), iar ajunge la Lună mai ales
          lumina roșie-portocalie. Cu cât atmosfera conține mai mult praf sau cenușă vulcanică, cu atât Luna e mai întunecată
          (Danjon L0–L1). Banda turcoaz de la marginea umbrei vine de la lumina filtrată de stratul de ozon.
        </Callout>
      </Section>
    </>
  );
}

function NodesTab() {
  return (
    <Section title="De ce nu avem eclipse în fiecare lună?" subtitle="Urmărește Soarele, Luna și linia nodurilor între 2027 și 2030." tag="Model dinamic" dark>
      <Nodes />
      <Callout tone="idea" title="Sezoanele de eclipse">
        Eclipsele pot avea loc doar când Soarele se află la mai puțin de ~18° de linia nodurilor (zona aurie). Soarele trece
        prin această zonă de două ori pe an, câte ~5 săptămâni, de aceea eclipsele vin în <b>perechi</b> (de Soare și de Lună,
        la două săptămâni distanță). Linia nodurilor se rotește înapoi (retrogradează) cu 19,35° pe an, o rotație completă
        la 18,6 ani; de aceea sezoanele de eclipse vin cu ~19 zile mai devreme în fiecare an (anul eclipselor = 346,62 zile).
      </Callout>
      <Callout tone="info" title="Un model simplu, dar surprinzător de bun">
        Simularea folosește doar mișcările medii (Soare, Lună, noduri). Prezice corect datele tuturor eclipselor din
        2027–2030 (cu ±1 zi), dar uneori greșește tipul: pentru tip exact trebuie incluse orbita eliptică a Lunii și
        perturbațiile ei, ca în calculele NASA.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'\\beta = \\arcsin\\big(\\sin i\\,\\sin(\\lambda_{L}-\\Omega)\\big),\\quad i=5{,}145^\\circ \\qquad \\text{eclipsă de Soare: } |\\beta| \\lesssim 1{,}5^\\circ \\text{ la Lună nouă}'}</TeX>
      </div>
    </Section>
  );
}

const SOLAR_CAL = [
  ['6 februarie 2027', 'inelară', 'Chile, Argentina, Atlanticul de Sud, Africa de Vest', ''],
  ['2 august 2027', 'totală', 'Spania (sud), Maroc, Algeria, Tunisia, Libia, Egipt, Arabia Saudită, Yemen, Somalia', 'max. 6 min 23 s lângă Luxor; parțială în România'],
  ['26 ianuarie 2028', 'inelară', 'Ecuador, Peru, Brazilia, Atlanticul, Portugalia și Spania (la apus)', ''],
  ['22 iulie 2028', 'totală', 'Australia (inclusiv Sydney), Noua Zeelandă', 'max. 5 min 10 s'],
];
const LUNAR_CAL = [
  ['20 februarie 2027', 'prin penumbră'],
  ['18 iulie 2027', 'prin penumbră (abia atinge penumbra)'],
  ['17 august 2027', 'prin penumbră'],
  ['12 ianuarie 2028', 'parțială'],
  ['6 iulie 2028', 'parțială'],
  ['31 decembrie 2028', 'totală'],
];

function CalendarTab() {
  return (
    <>
      <Section title="Eclipsele următorilor ani" subtitle="Date după catalogul NASA (F. Espenak). Verifică vizibilitatea pentru orașul tău pe timeanddate.com." tag="Calendar">
        <div className="mp-table-wrap">
          <table className="mp-table">
            <thead><tr><th>Eclipse de Soare</th><th>Tip</th><th>Banda de totalitate / inelară</th><th>Detalii</th></tr></thead>
            <tbody>
              {SOLAR_CAL.map(([d, tp, w, n]) => (
                <tr key={d}><td><b>{d}</b></td><td><span className={`mp-type is-${tp}`}>{tp}</span></td><td>{w}</td><td>{n}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mp-table-wrap">
          <table className="mp-table">
            <thead><tr><th>Eclipse de Lună</th><th>Tip</th></tr></thead>
            <tbody>
              {LUNAR_CAL.map(([d, tp]) => (
                <tr key={d}><td><b>{d}</b></td><td>{tp}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <Callout tone="info" title="Recent">
          În 2026 am avut eclipsa totală de Lună din 3 martie, eclipsa totală de Soare din 12 august (Groenlanda, Islanda,
          Spania) și eclipsa parțială de Lună din 28 august.
        </Callout>
        <Links
          items={[
            { label: 'NASA – Catalogul eclipselor de Soare', href: 'https://eclipse.gsfc.nasa.gov/solar.html' },
            { label: 'NASA – Catalogul eclipselor de Lună', href: 'https://eclipse.gsfc.nasa.gov/lunar.html' },
            { label: 'timeanddate – Eclipse vizibile din București', href: 'https://www.timeanddate.com/eclipse/in/romania/bucharest' },
          ]}
        />
      </Section>
      <Section title="Ciclul Saros" subtitle="Eclipsele se repetă aproape identic după 18 ani, 11 zile și 8 ore." tag="Predicție">
        <div className="mp-formula-row">
          <TeX block>{'223\\,S = 6585{,}32\\text{ z} \\;\\approx\\; 242\\,D = 6585{,}36\\text{ z} \\;\\approx\\; 239\\,A = 6585{,}54\\text{ z}'}</TeX>
        </div>
        <p className="mp-prose">
          După 223 de luni sinodice (S) Luna e din nou nouă, după 242 de luni draconitice (D) e din nou la același nod,
          iar după 239 de luni anomalistice (A) e din nou la aceeași distanță. Toate trei se potrivesc, așa că eclipsa se
          repetă cu aceeași geometrie. Cele 8 ore în plus fac ca Pământul să se rotească cu încă ~120°, deci eclipsa
          următoare din serie se vede mai la vest.
        </p>
        <div className="mp-saros">
          <div><b>11 august 1999</b><span>Totală · Europa, inclusiv România (max. lângă Râmnicu Vâlcea, 2 min 23 s)</span></div>
          <i>+ 18 a 10 z 8 h →</i>
          <div><b>21 august 2017</b><span>Totală · SUA („Great American Eclipse”)</span></div>
          <i>+ 18 a 11 z 8 h →</i>
          <div><b>2 septembrie 2035</b><span>Totală · China, Coreea, Japonia</span></div>
        </div>
        <p className="mp-small">Seria Saros 145. Între 1999 și 2017 numărul de zile diferă (10 sau 11) după câți ani bisecți intră în interval.</p>
        <div className="mp-grid-2">
          <Figure
            src="./img/eclipsa-soare-1999.jpg"
            alt="Eclipsa totală de Soare din 11 august 1999, cu coroana solară"
            caption="Eclipsa totală din 11 august 1999 – coroana solară."
            credit="Luc Viatour, CC BY-SA 3.0"
            href="https://commons.wikimedia.org/wiki/File:Solar_eclipse_1999_4_NR.jpg"
          />
          <Figure
            src="./img/eclipsa-luna-2014.jpg"
            alt="Luna roșie în timpul eclipsei totale din 2014"
            caption="Eclipsă totală de Lună (aprilie 2014) – Luna roșie."
            credit="Alfredo Garcia Jr, CC BY-SA 2.0"
            href="https://commons.wikimedia.org/wiki/File:Lunar_eclipse_April_15_2014_California_Alfredo_Garcia_Jr.jpg"
          />
        </div>
      </Section>
    </>
  );
}
