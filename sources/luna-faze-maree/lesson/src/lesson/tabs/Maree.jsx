import { useEffect, useRef, useState } from 'react';
import { Waves, Magnet, Clock, Scale, MapPin, BookOpen, HelpCircle, Anchor } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Segmented, Slider, PlayButton, Chips, Readouts, Callout, KeyList, TeX, Figure, useRaf, useLesson } from '../ui.jsx';
import { TidalField, TideGlobe, TideChart, tideHeight, SpringNeap, SpringNeapChart } from '../viz/Tides.jsx';
import { MOON, fmtHM, nf, norm360 } from '../astro.js';
import { A_TIDE_MOON, A_TIDE_SUN, SUN_MOON_RATIO, LUNAR_DAY_H, TIDE_PERIOD_H, K_TIDE, springNeap, phaseName, ageFromE, PHASES } from '../lunar.js';
import { sfx } from '../sound.js';

export default function Maree() {
  const [tab, setTab] = useState('force');
  const [side, setSide] = useState('def');
  return (
    <ModuleLayout
      title="Mareele"
      subtitle="Creșterea și scăderea periodică a nivelului oceanului, produse de diferența dintre atracția Lunii (și a Soarelui) asupra diferitelor părți ale Pământului"
      badge="Modul 2 din 3"
      stats={[
        { label: 'Perioada mareei', value: '12 h 25 min', hint: 'două maree pe zi lunară' },
        { label: 'Ziua lunară', value: '24 h 50 min', hint: 'între două treceri ale Lunii' },
        { label: 'Soare / Lună', value: '≈ 0,46', hint: 'efectul mareic al Soarelui' },
        { label: 'Record', value: '≈ 16 m', hint: 'Golful Fundy, Canada' },
      ]}
      tabs={[
        { id: 'force', label: 'Forța mareică', icon: Magnet },
        { id: 'two', label: 'Două maree pe zi', icon: Clock },
        { id: 'sn', label: 'Maree vii și moarte', icon: Scale },
        { id: 'real', label: 'Mareele reale', icon: MapPin },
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
                { id: 'terms', label: 'Termeni', icon: Anchor },
                { id: 'myth', label: 'Mituri', icon: HelpCircle },
              ]}
            />
          </div>
          {side === 'def' && <SideTheory />}
          {side === 'terms' && <SideTerms />}
          {side === 'myth' && <SideMyths />}
        </>
      }
    >
      {tab === 'force' && <ForceTab />}
      {tab === 'two' && <TwoTab />}
      {tab === 'sn' && <SpringTab />}
      {tab === 'real' && <RealTab />}
    </ModuleLayout>
  );
}

function SideTheory() {
  return (
    <>
      <SideHero title="Ce sunt mareele?" tag="Definiție" meta="Gravitație diferențială">
        <p>
          Luna atrage mai tare partea Pământului aflată mai aproape de ea și mai slab partea opusă. Pământul ca întreg
          „cade” spre Lună cu accelerația din <b>centrul</b> său. Diferența dintre atracția locală și cea din centru este
          <b> forța mareică</b>.
        </p>
        <p>
          Ea întinde oceanul de-a lungul direcției Pământ – Lună: apar <b>două umflături</b>, una spre Lună și una pe partea
          opusă. Pământul se rotește pe sub ele, așa că un loc trece prin două <b>flux</b>uri (maree înalte) și două
          <b> reflux</b>uri pe zi lunară.
        </p>
        <p>Forța mareică scade cu <b>cubul</b> distanței: <TeX>{'a_m \\approx \\frac{2GMR}{d^3}'}</TeX>.</p>
      </SideHero>
      <SideBlock title="Valori">
        <KeyList
          items={[
            ['Accelerația mareică a Lunii', `${nf(A_TIDE_MOON * 1e6, 2)}·10⁻⁶ m/s²`],
            ['Accelerația mareică a Soarelui', `${nf(A_TIDE_SUN * 1e6, 2)}·10⁻⁶ m/s²`],
            ['Raport Soare / Lună', nf(SUN_MOON_RATIO, 2)],
            ['Comparată cu g', '≈ 1 / 9 000 000'],
            ['Mareea de echilibru (Lună)', `±${nf(K_TIDE * 100, 0)} cm`],
            ['Mareea scoarței terestre', '≈ 20 – 30 cm'],
          ]}
        />
      </SideBlock>
    </>
  );
}

function SideTerms() {
  return (
    <SideHero title="Vocabularul mareelor" tag="Termeni">
      <KeyList
        items={[
          ['Flux', 'creșterea nivelului apei (mareea care urcă)'],
          ['Reflux', 'scăderea nivelului apei (mareea care coboară)'],
          ['Mare înaltă / joasă', 'nivelul maxim / minim dintr-un ciclu'],
          ['Amplitudinea mareei', 'diferența de nivel între mare înaltă și joasă'],
          ['Maree vii (de sizigie)', 'amplitudine maximă, la Lună nouă și plină'],
          ['Maree moarte (de cuadratură)', 'amplitudine minimă, la pătrare'],
          ['Inegalitate diurnă', 'cele două maree ale zilei au înălțimi diferite'],
          ['Mascaret (bore)', 'val de flux care urcă pe un râu, ca un zid de apă'],
          ['Estran', 'zona de țărm acoperită la flux și descoperită la reflux'],
        ]}
      />
    </SideHero>
  );
}

function SideMyths() {
  return (
    <SideHero title="Greșeli frecvente" tag="Mituri">
      <div className="mp-myths">
        <p><b>„Luna ridică apa pentru că o atrage.”</b> Incomplet. Dacă ar conta doar atracția, ar exista o singură
          umflătură. Contează <b>diferența</b> de atracție, de aceea există și umflătura de pe partea opusă Lunii.</p>
        <p><b>„Mareea înaltă e când Luna e sus pe cer.”</b> Doar în modelul ideal. Continentele blochează umflăturile, iar
          în multe porturi mareea înaltă vine cu ore întârziere („ora portului”).</p>
        <p><b>„Soarele e mai masiv, deci produce maree mai mari.”</b> Fals. Atracția Soarelui e de ~179 de ori mai mare,
          dar fiind mult mai departe, <b>diferența</b> de atracție (care scade cu d³) e doar 46 % din a Lunii.</p>
        <p><b>„Luna plină afectează oamenii prin maree.”</b> Fals. Mareele există doar pe scara întregului Pământ; într-un
          corp mic diferența de atracție e neglijabilă.</p>
      </div>
    </SideHero>
  );
}

function ForceTab() {
  const [d, setD] = useState(MOON.mean);
  const [mode, setMode] = useState('g');
  const k3 = (MOON.mean / d) ** 3;
  return (
    <Section title="De unde vin cele două umflături" subtitle="Atracția Lunii minus atracția din centrul Pământului = forța mareică." tag="Model" dark>
      <TidalField d={d} mode={mode} />
      <div className="mp-controls">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { id: 'g', label: '1 · Atracția Lunii' },
            { id: 't', label: '2 · Forța mareică' },
          ]}
        />
        <Slider label="Distanța Pământ – Lună" value={d} min={MOON.perigee} max={MOON.apogee} step={100} onChange={setD} format={(v) => `${nf(v, 0)} km`} />
      </div>
      <Chips
        value={d}
        onChange={setD}
        options={[
          { label: 'Perigeu', value: MOON.perigee },
          { label: 'Medie', value: MOON.mean },
          { label: 'Apogeu', value: MOON.apogee },
        ]}
      />
      <Readouts
        items={[
          { label: 'Accelerația mareică', value: `${nf(A_TIDE_MOON * k3 * 1e6, 2)}·10⁻⁶ m/s²`, tone: 'accent' },
          { label: 'Față de distanța medie', value: `${nf(k3 * 100, 0)} %` },
          { label: 'Mareea de echilibru', value: `±${nf(K_TIDE * k3 * 100, 0)} cm` },
        ]}
      />
      <Callout tone="idea" title="De ce și pe partea opusă?">
        Pe fața dinspre Lună apa e trasă <b>mai tare</b> decât centrul Pământului, deci rămâne „în față”. Pe fața opusă
        apa e trasă <b>mai slab</b> decât centrul, deci rămâne „în urmă”. Față de centrul Pământului, ambele umflături se
        îndepărtează de el. La perigeu forța mareică e cu ~48 % mai mare decât la apogeu.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'a_m = \\frac{GM}{(d-R)^2} - \\frac{GM}{d^2} \\approx \\frac{2GMR}{d^3} = \\frac{2\\cdot 4{,}9\\cdot10^{12}\\cdot 6{,}371\\cdot10^{6}}{(3{,}844\\cdot10^{8})^3} \\approx 1{,}1\\cdot10^{-6}\\ \\text{m/s}^2'}</TeX>
      </div>
    </Section>
  );
}

const PLACES = [
  { label: 'Ecuator', value: 0 },
  { label: 'România (45° N)', value: 45 },
  { label: 'Norvegia (65° N)', value: 65 },
];

function TwoTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [t, setT] = useState(0);
  const [lat, setLat] = useState(45);
  const [dec, setDec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const T = 2 * LUNAR_DAY_H;
  useRaf((dt) => setT((x) => (x + dt * 3 * speed) % T), playing, box);
  const h = tideHeight(lat, dec, t);
  const high = h > 0.9 * tideHeight(lat, dec, 0) && h > 0.05;
  const prev = useRef(high);
  useEffect(() => {
    if (high && !prev.current) sfx.noise(0.9, { from: 400, to: 1400, gain: 0.25 });
    prev.current = high;
  }, [high]);
  const h0 = tideHeight(lat, dec, 0);
  const h12 = tideHeight(lat, dec, LUNAR_DAY_H / 2);
  return (
    <Section title="Două maree înalte în 24 h 50 min" subtitle="Rotește Pământul pe sub umflături și urmărește nivelul apei într-un loc dat." tag="Simulare" dark>
      <div className="mp-grid-wide" ref={box}>
        <TideGlobe lat={lat} dec={dec} t={t} />
        <div className="mp-stack">
          <Slider label="Latitudinea observatorului" value={lat} min={-80} max={80} step={1} onChange={setLat} format={(v) => `${Math.abs(v)}° ${v >= 0 ? 'N' : 'S'}`} />
          <Chips value={lat} onChange={setLat} options={PLACES} />
          <Slider label="Declinația Lunii" value={dec} min={-28.6} max={28.6} step={0.1} onChange={setDec} format={(v) => `${v > 0 ? '+' : ''}${nf(v, 1)}°`} accent="#e9e4d6" />
          <Readouts
            items={[
              { label: 'Ora (de la trecerea Lunii)', value: fmtHM(t % LUNAR_DAY_H) },
              { label: 'Nivelul apei', value: `${h >= 0 ? '+' : '−'}${nf(Math.abs(h) * 100, 0)} cm`, tone: high ? 'accent' : undefined },
              { label: 'Mareele înalte ale zilei', value: `${nf(h0 * 100, 0)} cm și ${nf(h12 * 100, 0)} cm` },
            ]}
          />
        </div>
      </div>
      <TideChart lat={lat} dec={dec} t={t} onPick={(v) => { sfx.tick(); setT(v); }} />
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setT(0)} />
        <Slider label="Timpul" value={+t.toFixed(2)} min={0} max={+T.toFixed(2)} step={0.05} onChange={setT} format={(v) => `${nf(v, 1)} h`} />
      </div>
      <div className="mp-grid-2">
        <Callout tone="info" title="De ce 24 h 50 min și nu 24 h?">
          În timp ce Pământul se rotește o dată, Luna avansează pe orbită cu ~12°. Pământul mai are nevoie de ~50 min ca
          locul să ajungă din nou sub Lună. Deci mareele înalte se repetă la <b>{nf(TIDE_PERIOD_H, 2)} h</b>
          ({fmtHM(TIDE_PERIOD_H)}) și vin în fiecare zi cu ~50 min mai târziu.
        </Callout>
        <Callout tone="idea" title="Inegalitatea diurnă">
          Pune declinația Lunii la ±20° și latitudinea la 45°: cele două maree înalte ale zilei devin inegale. La latitudini
          mari, una dintre ele poate dispărea – în unele locuri (Golful Mexic) există o singură maree pe zi.
        </Callout>
      </div>
      <div className="mp-formula-row">
        <TeX block>{'T_{maree} = \\frac{1}{2}\\cdot\\frac{24\\ \\text{h}}{1-\\frac{1}{29{,}53}} \\approx 12\\ \\text{h}\\ 25\\ \\text{min}, \\qquad h = K\\cdot\\frac{3\\cos^2 z - 1}{2}'}</TeX>
      </div>
    </Section>
  );
}

function SpringTab() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [E, setE] = useState(0);
  const [playing, setPlaying] = useState(false);
  useRaf((dt) => setE((x) => norm360(x + dt * 18 * speed)), playing, box);
  const amp = springNeap(E);
  const kind = amp > 1.3 ? 'vii' : amp < 0.7 ? 'moarte' : '';
  const prev = useRef(kind);
  useEffect(() => {
    if (prev.current === kind) return;
    if (kind === 'vii') sfx.chime(880);
    else if (kind === 'moarte') sfx.chime(330);
    prev.current = kind;
  }, [kind]);
  const max = 1 + SUN_MOON_RATIO;
  const min = 1 - SUN_MOON_RATIO;
  return (
    <Section title="Maree vii și maree moarte" subtitle="Umflătura Soarelui se adună cu a Lunii la Lună nouă și plină și se scade din ea la pătrare." tag="Simulare" dark>
      <div ref={box}>
        <SpringNeap E={E} />
      </div>
      <SpringNeapChart E={E} onPick={(v) => { sfx.tick(); setE(v); }} />
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => setE(0)} />
        <Slider label="Vârsta Lunii" value={+ageFromE(E).toFixed(2)} min={0} max={29.5} step={0.1} onChange={(v) => setE((v / MOON.synodic) * 360)} format={(v) => `${nf(v, 1)} zile`} />
      </div>
      <Chips value={null} onChange={setE} options={PHASES.filter((_, i) => i % 2 === 0).map((p) => ({ label: p.name, value: p.E }))} />
      <Readouts
        items={[
          { label: 'Faza Lunii', value: phaseName(E) },
          { label: 'Amplitudine (Luna singură = 1)', value: nf(amp, 2), tone: 'accent' },
          { label: 'Maree vii / maree moarte', value: `${nf(max, 2)} / ${nf(min, 2)} → ×${nf(max / min, 1)}` },
        ]}
      />
      <Callout tone="info" title="Cu o zi-două întârziere">
        În porturile reale, mareele vii cele mai mari vin de obicei la 1 – 2 zile după Luna nouă sau plină, fiindcă oceanul
        are nevoie de timp să răspundă. Cele mai mari maree ale anului apar când Luna nouă sau plină cade lângă
        <b> perigeu</b> și aproape de echinocții.
      </Callout>
      <div className="mp-formula-row">
        <TeX block>{'\\frac{A_{vii}}{A_{moarte}} = \\frac{1+0{,}46}{1-0{,}46} \\approx 2{,}7'}</TeX>
      </div>
    </Section>
  );
}

const RANGES = [
  ['Golful Fundy (Canada)', '≈ 16 m', 'golf în formă de pâlnie, rezonanță cu perioada de 12,4 h'],
  ['Golful Ungava (Canada)', '≈ 15,5 m', 'golf lung și îngust'],
  ['Estuarul Severn (Marea Britanie)', '≈ 14,5 m', 'pâlnie; mascaret pe râu'],
  ['Mont-Saint-Michel (Franța)', '≈ 14 m', 'golf larg cu pantă mică: apa urcă pe km de plajă'],
  ['Ocean deschis', '≈ 0,5 – 1 m', 'aproape de mareea de echilibru'],
  ['Marea Mediterană', '≈ 0,2 – 0,4 m', 'mare aproape închisă (nordul Adriaticii ~1 m)'],
  ['Marea Neagră (Constanța)', '< 10 cm', 'mare închisă, legătură îngustă cu oceanul'],
];

function RealTab() {
  const [img, setImg] = useState('flux');
  const pick = (v) => { if (v !== img) sfx.noise(0.8, { from: 300, to: 1200, gain: 0.2 }); setImg(v); };
  return (
    <>
      <Section title="Golful Fundy: același loc la flux și la reflux" subtitle="Cea mai mare amplitudine a mareelor de pe Pământ." tag="Foto">
        <Chips value={img} onChange={pick} options={[{ label: 'Mare înaltă (flux)', value: 'flux' }, { label: 'Mare joasă (reflux)', value: 'reflux' }]} />
        <div className="mp-grid-2">
          {img === 'flux' ? (
            <Figure
              src="./img/fundy-flux.jpg"
              alt="Portul Alma din Golful Fundy la mare înaltă"
              caption="Alma, Golful Fundy, la mare înaltă: bărcile plutesc lângă chei."
              credit="Dylan Kereluk, CC BY 2.0"
              href="https://commons.wikimedia.org/wiki/File:Bay_of_Fundy_-_Tide_In.jpg"
            />
          ) : (
            <Figure
              src="./img/fundy-reflux.jpg"
              alt="Portul Alma din Golful Fundy la mare joasă"
              caption="Același port la mare joasă: bărcile stau pe fundul golfului, la ~10 m sub nivelul de la flux."
              credit="Dylan Kereluk, CC BY 2.0"
              href="https://commons.wikimedia.org/wiki/File:Bay_of_Fundy_-_Tide_Out.jpg"
            />
          )}
          <div className="mp-prose">
            <h5 className="mp-h5">De ce tocmai aici?</h5>
            <p>
              Mareea de echilibru are doar ~0,5 m. Golfurile lungi în formă de pâlnie o amplifică: apa din Golful Fundy
              oscilează natural cu o perioadă de ~13 h, foarte aproape de perioada mareei (12,4 h). Este o
              <b> rezonanță</b>, ca la un leagăn împins în ritmul potrivit.
            </p>
            <p>
              La fiecare flux intră în golf ~100 miliarde de tone de apă – mai mult decât debitul tuturor râurilor lumii
              la un loc în aceeași perioadă.
            </p>
          </div>
        </div>
      </Section>
      <Section title="Amplitudinea mareelor în lume" subtitle="Aceleași forțe, efecte foarte diferite: forma țărmului decide." tag="Date">
        <div className="mp-table-wrap">
          <table className="mp-table">
            <thead><tr><th>Loc</th><th>Amplitudine (maree vii)</th><th>De ce</th></tr></thead>
            <tbody>
              {RANGES.map(([a, b, c]) => <tr key={a}><td>{a}</td><td><b>{b}</b></td><td>{c}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className="mp-grid-2">
          <Callout tone="info" title="Marea Neagră aproape fără maree">
            Marea Neagră comunică cu oceanul doar prin Bosfor și Dardanele, prea înguste ca mareea oceanică să pătrundă.
            Mareea proprie, produsă direct de Lună în bazinul ei mic, are doar câțiva centimetri – mai puțin decât
            variațiile produse de vânt.
          </Callout>
          <Callout tone="idea" title="Energia mareelor">
            Centrala La Rance (Franța, 1966, 240 MW) și cea de la Sihwa (Coreea de Sud, 254 MW) folosesc diferența
            de nivel dintre flux și reflux. Mareele sunt previzibile cu ani înainte, spre deosebire de vânt.
          </Callout>
        </div>
      </Section>
    </>
  );
}
