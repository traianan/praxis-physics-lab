import { useEffect, useRef, useState } from 'react';
import { Moon, Orbit as OrbitIcon, Eye, Maximize2, BookOpen, Clock, HelpCircle } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Segmented, Slider, PlayButton, Chips, Toggle, Readouts, Callout, KeyList, TeX, Figure, Stars, useRaf, useLesson } from '../ui.jsx';
import { PhaseOrbit, MoonClock, Synodic, moonTimes } from '../viz/Phases.jsx';
import { MoonFace } from '../viz/MoonDisk.jsx';
import { MOON, ORBIT, fmtHM, nf } from '../astro.js';
import { PHASES, phaseName, illum, ageFromE, moonDiam } from '../lunar.js';
import { sfx } from '../sound.js';

const E_OF_AGE = (age) => (age / MOON.synodic) * 360;

export default function Faze() {
  const [tab, setTab] = useState('orb');
  const [side, setSide] = useState('def');
  return (
    <ModuleLayout
      title="Fazele Lunii"
      subtitle="Luna nu are lumină proprie: vedem partea ei luminată de Soare din unghiuri diferite pe parcursul unei luni sinodice"
      badge="Modul 1 din 3"
      stats={[
        { label: 'Luna sinodică', value: '29,53 zile', hint: 'de la Lună nouă la Lună nouă' },
        { label: 'Luna siderală', value: '27,32 zile', hint: 'o rotație față de stele' },
        { label: 'Întârzierea zilnică', value: '≈ 50 min', hint: 'răsăritul Lunii' },
        { label: 'Albedoul Lunii', value: '0,12', hint: 'reflectă ~12 % din lumină' },
      ]}
      tabs={[
        { id: 'orb', label: 'Orbita și fazele', icon: OrbitIcon },
        { id: 'sky', label: 'Când vedem Luna', icon: Clock },
        { id: 'syn', label: 'Sinodic vs sideral', icon: Moon },
        { id: 'face', label: 'Fața Lunii', icon: Eye },
        { id: 'size', label: 'Superluna', icon: Maximize2 },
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
                { id: 'names', label: 'Faze', icon: Moon },
                { id: 'myth', label: 'Mituri', icon: HelpCircle },
              ]}
            />
          </div>
          {side === 'def' && <SideTheory />}
          {side === 'names' && <SideNames />}
          {side === 'myth' && <SideMyths />}
        </>
      }
    >
      {tab === 'orb' && <OrbitTab />}
      {tab === 'sky' && <SkyTab />}
      {tab === 'syn' && <SynodicTab />}
      {tab === 'face' && <FaceTab />}
      {tab === 'size' && <SizeTab />}
    </ModuleLayout>
  );
}

function SideTheory() {
  return (
    <>
      <SideHero title="De ce are Luna faze?" tag="Definiție" meta="Geometrie Soare – Pământ – Lună">
        <p>
          Soarele luminează mereu <b>jumătate</b> din Lună. Pe măsură ce Luna își parcurge orbita în jurul Pământului,
          noi vedem o parte tot mai mare sau tot mai mică din această jumătate luminată: acestea sunt <b>fazele</b>.
        </p>
        <p>
          Faza depinde de <b>elongație</b> – unghiul Soare – Pământ – Lună: 0° la <b>Lună nouă</b>, 90° la
          <b> primul pătrar</b>, 180° la <b>Lună plină</b>, 270° la <b>ultimul pătrar</b>.
        </p>
        <p>
          Fracțiunea iluminată a discului este <TeX>{'k = \\frac{1-\\cos E}{2}'}</TeX>.
        </p>
      </SideHero>
      <SideBlock title="Date despre Lună">
        <KeyList
          items={[
            ['Raza', '1737,4 km (0,27 R⊕)'],
            ['Masa', '7,35·10²² kg (1/81,3 M⊕)'],
            ['Distanța medie', '384 400 km (≈ 60 R⊕)'],
            ['Perigeu – apogeu', '356 500 – 406 700 km'],
            ['Viteza orbitală medie', '1,02 km/s'],
            ['Gravitația la suprafață', '1,62 m/s² (g/6)'],
            ['Înclinarea orbitei', '5,145° față de ecliptică'],
          ]}
        />
      </SideBlock>
    </>
  );
}

function SideNames() {
  return (
    <SideHero title="Cele 8 faze" tag="Ciclul lunar">
      <ul className="mp-list">
        {PHASES.map((p) => (
          <li key={p.E}><b>{p.name}</b> – elongație {p.E}°, ziua ≈ {nf(ageFromE(p.E), 1)}, {nf(illum(p.E) * 100, 0)} % iluminată</li>
        ))}
      </ul>
      <Callout tone="idea" title="„Luna e mincinoasă” (emisfera nordică)">
        Când partea luminată are forma literei <b>D</b> („descrește”), Luna de fapt <b>crește</b>; când seamănă cu
        <b> C</b> („crește”), Luna <b>descrește</b>. În emisfera sudică imaginea e întoarsă și regula nu mai funcționează.
      </Callout>
    </SideHero>
  );
}

function SideMyths() {
  return (
    <SideHero title="Greșeli frecvente" tag="Mituri">
      <div className="mp-myths">
        <p><b>„Fazele apar din cauza umbrei Pământului.”</b> Fals. Umbra Pământului cade pe Lună doar la eclipsele de Lună,
          câteva ore pe an. Fazele vin din unghiul din care privim jumătatea luminată.</p>
        <p><b>„Luna se vede doar noaptea.”</b> Fals. În jurul pătrarelor Luna stă pe cer și ziua câteva ore; primul pătrar
          se vede după-amiaza, ultimul pătrar dimineața.</p>
        <p><b>„Partea întunecată a Lunii nu primește niciodată lumină.”</b> Fals. Fața ascunsă (cea pe care nu o vedem)
          e luminată la Luna nouă. „Partea întunecată” înseamnă doar „necunoscută”.</p>
        <p><b>„La Lună plină Luna e de două ori mai strălucitoare decât la pătrar.”</b> Fals: de ~10 ori, pentru că la pătrar
          umbrele reliefului sunt lungi (efectul de opoziție).</p>
      </div>
    </SideHero>
  );
}

// Animație comună: vârsta Lunii (zile) avansează cu „rate” zile pe secundă
function useAge(initial, rate) {
  const { speed } = useLesson();
  const box = useRef(null);
  const [age, setAge] = useState(initial);
  const [playing, setPlaying] = useState(false);
  useRaf((dt) => setAge((a) => (a + dt * rate * speed) % MOON.synodic), playing, box);
  return { box, age, setAge, playing, setPlaying };
}

// Sunet la trecerea într-o fază nouă
function usePhaseSound(E) {
  const name = phaseName(E);
  const prev = useRef(name);
  useEffect(() => {
    if (prev.current === name) return;
    prev.current = name;
    if (name === 'Lună plină') sfx.chime(880);
    else if (name === 'Lună nouă') sfx.chime(330);
    else sfx.tick();
  }, [name]);
}

function OrbitTab() {
  const { box, age, setAge, playing, setPlaying } = useAge(5, 2.5);
  const [south, setSouth] = useState(false);
  const E = E_OF_AGE(age);
  usePhaseSound(E);
  const t = moonTimes(E);
  return (
    <Section title="Luna pe orbită și faza văzută de pe Pământ" subtitle="Pornește animația sau trage de vârsta Lunii; clic pe orbită pentru o fază anume." tag="Simulare" dark>
      <div ref={box}>
        <PhaseOrbit E={E} south={south} onPick={(e) => { sfx.whoosh(); setAge(ageFromE(e)); }} />
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setAge(0)} />
        <Slider label="Vârsta Lunii (zile de la Luna nouă)" value={+age.toFixed(2)} min={0} max={29.5} step={0.1} onChange={setAge} format={(v) => `${nf(v, 1)} zile`} />
      </div>
      <div className="mp-controls mp-toggles">
        <Toggle checked={south} onChange={setSouth} label="Privesc din emisfera sudică" />
      </div>
      <Readouts
        items={[
          { label: 'Faza', value: phaseName(E), tone: 'accent' },
          { label: 'Fracțiune iluminată', value: `${nf(illum(E) * 100, 1)} %` },
          { label: 'Elongația', value: `${nf(E, 0)}°` },
          { label: 'Răsare / apune (aprox.)', value: `${fmtHM(t.rise)} / ${fmtHM(t.set)}` },
        ]}
      />
      <Callout tone="idea" title="Jumătatea luminată e mereu spre Soare">
        Pe orbită (cercurile mici) Luna are mereu aceeași jumătate luminată – cea dinspre Soare. Doar unghiul din care o
        privim de pe Pământ se schimbă. La Lună nouă vedem fața ei de noapte, la Lună plină fața ei de zi.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'k = \\frac{1-\\cos E}{2}, \\qquad E \\approx 360^\\circ\\cdot\\frac{\\text{vârsta}}{29{,}53\\ \\text{zile}}'}</TeX>
      </div>
    </Section>
  );
}

function SkyTab() {
  const { box, age, setAge, playing, setPlaying } = useAge(7.4, 1.5);
  const E = E_OF_AGE(age);
  usePhaseSound(E);
  const t = moonTimes(E);
  const delay = (24 * 60) / (MOON.synodic - 1);
  return (
    <Section title="Când răsare și când apune Luna" subtitle="Luna rămâne în urma Soarelui cu ~12° pe zi, deci răsare în fiecare zi cu ~50 de minute mai târziu." tag="Cer">
      <div ref={box}>
        <MoonClock E={E} />
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setAge(0)} />
        <Slider label="Vârsta Lunii" value={+age.toFixed(2)} min={0} max={29.5} step={0.1} onChange={setAge} format={(v) => `${nf(v, 1)} zile`} />
      </div>
      <Chips
        value={null}
        onChange={(e) => setAge(ageFromE(e))}
        options={PHASES.filter((_, i) => i % 2 === 0).map((p) => ({ label: p.name, value: p.E }))}
      />
      <Readouts
        items={[
          { label: 'Faza', value: phaseName(E), tone: 'accent' },
          { label: 'Răsare', value: fmtHM(t.rise) },
          { label: 'Cel mai sus pe cer', value: fmtHM(t.transit) },
          { label: 'Apune', value: fmtHM(t.set) },
          { label: 'Întârzierea zilnică medie', value: `${nf(delay, 1)} min` },
        ]}
      />
      <div className="mp-grid-2">
        <Callout tone="info" title="Unde o cauți">
          <b>Luna nouă</b> răsare și apune odată cu Soarele (nu se vede). <b>Primul pătrar</b> e sus pe cer la apus,
          <b> Luna plină</b> răsare când apune Soarele și stă pe cer toată noaptea, <b>ultimul pătrar</b> e sus pe cer
          la răsăritul Soarelui.
        </Callout>
        <Callout tone="idea" title="Secera de seară">
          Secera subțire de după Luna nouă se vede doar seara, joasă la vest, imediat după apus. Secera dinaintea Lunii
          noi se vede doar dimineața, la est, înainte de răsărit.
        </Callout>
      </div>
      <div className="mp-formula-row">
        <TeX block>{'\\Delta t = \\frac{24\\ \\text{h}}{29{,}53 - 1} \\approx 50{,}5\\ \\text{min/zi}'}</TeX>
      </div>
    </Section>
  );
}

function SynodicTab() {
  const { box, age: t, setAge: setT, playing, setPlaying } = useAge(0, 3);
  const prev = useRef(t);
  useEffect(() => {
    if (prev.current < MOON.sidereal && t >= MOON.sidereal) sfx.chime(660);
    if (prev.current > t) sfx.chime(880);
    prev.current = t;
  }, [t]);
  const dEarth = (t / ORBIT.Tsid) * 360;
  return (
    <Section title="Luna siderală și luna sinodică" subtitle="În 27,3 zile Luna face o rotație completă față de stele, dar Pământul a înaintat pe orbită – mai sunt necesare ~2,2 zile până la următoarea Lună nouă." tag="Simulare" dark>
      <div ref={box}>
        <Synodic t={t} />
      </div>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setT(0)} />
        <Slider label="Zile de la Luna nouă" value={+t.toFixed(2)} min={0} max={29.5} step={0.05} onChange={setT} format={(v) => `${nf(v, 2)} zile`} />
      </div>
      <Chips
        value={null}
        onChange={setT}
        options={[
          { label: 'Start: Lună nouă', value: 0 },
          { label: 'O lună siderală (27,32 z)', value: MOON.sidereal },
          { label: 'O lună sinodică (29,53 z)', value: MOON.synodic - 0.001 },
        ]}
      />
      <Readouts
        items={[
          { label: 'Rotația Lunii față de stele', value: `${nf((t / MOON.sidereal) * 360, 0)}°` },
          { label: 'Pământul a parcurs pe orbită', value: `${nf(dEarth, 1)}°` },
          { label: 'Elongația (față de Soare)', value: `${nf(E_OF_AGE(t), 0)}°`, tone: 'accent' },
          { label: 'Faza', value: phaseName(E_OF_AGE(t)) },
        ]}
      />
      <Callout tone="idea" title="De unde vin cele 2,2 zile">
        Într-o lună, Pământul parcurge ~29° pe orbita din jurul Soarelui. Ca Luna să ajungă din nou între Pământ și Soare,
        trebuie să mai parcurgă și ea acești ~29°, ceea ce îi ia ~2,2 zile (Luna face ~13,2° pe zi).
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'\\frac{1}{T_{sin}} = \\frac{1}{T_{sid}} - \\frac{1}{T_{an}} \\ \\Rightarrow\\ T_{sin} = \\frac{27{,}32\\cdot 365{,}26}{365{,}26-27{,}32} \\approx 29{,}53\\ \\text{zile}'}</TeX>
      </div>
    </Section>
  );
}

function FaceTab() {
  const [age, setAge] = useState(4.5);
  const [shine, setShine] = useState(true);
  const [labels, setLabels] = useState(true);
  const [south, setSouth] = useState(false);
  const E = E_OF_AGE(age);
  usePhaseSound(E);
  return (
    <>
      <Section title="Fața vizibilă a Lunii" subtitle="Mările (câmpii de lavă bazaltică) și craterele tinere, în fiecare fază." tag="Model" dark>
        <div className="mp-grid-wide">
          <svg viewBox="0 0 440 440" className="mp-svg mp-space">
            <rect width="440" height="440" rx="14" fill="#07111c" />
            <Stars w={440} h={440} n={80} seed={21} />
            <MoonFace cx={220} cy={220} r={180} E={E} earthshine={shine} labels={labels} south={south} />
          </svg>
          <div className="mp-stack">
            <Slider label="Vârsta Lunii" value={age} min={0} max={29.5} step={0.1} onChange={setAge} format={(v) => `${nf(v, 1)} zile`} />
            <Chips value={null} onChange={(e) => setAge(ageFromE(e))} options={PHASES.map((p) => ({ label: p.short ?? p.name, value: p.E }))} />
            <div className="mp-controls mp-toggles">
              <Toggle checked={shine} onChange={setShine} label="Lumina cenușie" />
              <Toggle checked={labels} onChange={setLabels} label="Numele mărilor" />
              <Toggle checked={south} onChange={setSouth} label="Emisfera sudică" />
            </div>
            <Readouts
              items={[
                { label: 'Faza', value: phaseName(E), tone: 'accent' },
                { label: 'Iluminată', value: `${nf(illum(E) * 100, 0)} %` },
              ]}
            />
            <Callout tone="info" title="Lumina cenușie">
              Partea neluminată a unei seceri subțiri se vede palid: e lumina Soarelui reflectată de <b>Pământ</b> spre
              Lună („lumina Pământului”). Leonardo da Vinci a explicat-o primul, pe la 1510.
            </Callout>
          </div>
        </div>
      </Section>
      <Section title="Luna plină fotografiată" subtitle="Comparați fotografia cu modelul: mările întunecate formează „omul din Lună”." tag="Foto">
        <div className="mp-grid-2">
          <Figure
            src="./img/luna-plina.jpg"
            alt="Luna plină fotografiată de pe Pământ"
            caption="Luna plină: mările (zonele întunecate) și craterul Tycho, cu razele sale luminoase, în partea de jos."
            credit="Gregory H. Revera, CC BY-SA 3.0"
            href="https://commons.wikimedia.org/wiki/File:FullMoon2010.jpg"
          />
          <div className="mp-prose">
            <h5 className="mp-h5">Ce vedem pe fața Lunii</h5>
            <ul className="mp-list">
              <li><b>Mările</b> (lat. <i>maria</i>) sunt câmpii de bazalt formate acum 3,1 – 3,9 miliarde de ani, când lava a umplut marile bazine de impact. Acoperă ~31 % din fața vizibilă, dar doar ~2 % din cea ascunsă.</li>
              <li><b>Podișurile</b> (zonele deschise la culoare) sunt mai vechi și pline de cratere.</li>
              <li><b>Craterele tinere</b>, ca Tycho (~108 milioane de ani), au raze luminoase de material aruncat la impact.</li>
              <li>Cel mai bine vezi relieful <b>pe linia terminatorului</b>, unde umbrele sunt lungi – nu la Lună plină.</li>
            </ul>
          </div>
        </div>
      </Section>
    </>
  );
}

function SizeTab() {
  const [d, setD] = useState(MOON.perigee);
  const dia = moonDiam(d);
  const ref = moonDiam(MOON.apogee);
  const bright = (MOON.apogee / d) ** 2;
  const prev = useRef(d);
  useEffect(() => {
    if (prev.current !== d && (d === MOON.perigee || d === MOON.apogee)) sfx.reveal();
    prev.current = d;
  }, [d]);
  const W = 760;
  const H = 300;
  const k = 3.6; // pixeli pe minut de arc
  return (
    <Section title="Superluna și microluna" subtitle="Orbita Lunii e o elipsă: la perigeu Luna pare mai mare și mai strălucitoare decât la apogeu." tag="Comparație" dark>
      <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
        <rect width={W} height={H} rx="14" fill="#07111c" />
        <Stars w={W} h={H} n={90} seed={5} />
        <MoonFace cx={220} cy={145} r={(ref * k) / 2} E={180} />
        <text x={220} y={H - 22} textAnchor="middle" fill="#cfe3f5" fontSize="12">Apogeu · {nf(ref, 1)}′</text>
        <MoonFace cx={540} cy={145} r={(dia * k) / 2} E={180} />
        <text x={540} y={H - 22} textAnchor="middle" fill="#ffd166" fontSize="12" fontWeight="600">{nf(d, 0)} km · {nf(dia, 1)}′</text>
      </svg>
      <div className="mp-controls">
        <Slider label="Distanța Pământ – Lună" value={d} min={MOON.perigee} max={MOON.apogee} step={100} onChange={setD} format={(v) => `${nf(v, 0)} km`} />
      </div>
      <Chips
        value={d}
        onChange={setD}
        options={[
          { label: 'Perigeu (superlună)', value: MOON.perigee },
          { label: 'Distanța medie', value: MOON.mean },
          { label: 'Apogeu (microlună)', value: MOON.apogee },
        ]}
      />
      <Readouts
        items={[
          { label: 'Diametrul aparent', value: `${nf(dia, 1)}′ (${nf(dia / 60, 3)}°)`, tone: 'accent' },
          { label: 'Mai mare decât la apogeu cu', value: `${nf((dia / ref - 1) * 100, 1)} %` },
          { label: 'Mai strălucitoare cu', value: `${nf((bright - 1) * 100, 0)} %` },
        ]}
      />
      <Callout tone="warn" title="Iluzia Lunii">
        Luna pare uriașă la orizont, dar diametrul ei aparent e același (de fapt puțin mai mic, fiindcă e mai departe de
        noi cu ~1 rază terestră). Este o iluzie a creierului, nu un efect optic al atmosferei. O diferență de 14 % între
        perigeu și apogeu e greu de observat cu ochiul liber fără o fotografie de comparație.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'\\delta \\approx \\frac{2R_L}{d}\\ \\text{rad}, \\qquad \\frac{\\delta_{peri}}{\\delta_{apo}} = \\frac{406\\,700}{356\\,500} \\approx 1{,}14'}</TeX>
      </div>
    </Section>
  );
}
