import { useId, useRef, useState } from 'react';
import { Arrow, PlayButton, Readouts, Section, Slider, TeX, useLesson, useRaf } from '../ui.jsx';
import { DEG, EARTH, nf } from '../astro.js';

const precessionPeriod = 25772;
const nutationPeriod = 18.6;
const turn = 2 * Math.PI;
const omega = phase => -turn * phase;
const longitude = phase => -17.2064 * Math.sin(omega(phase));
const obliquity = phase => 9.2052 * Math.cos(omega(phase));
const samples = Array.from({ length: 121 }, (_, i) => i / 120);
const center = [308, 257];
const axis = 224;
const tilt = EARTH.tilt * DEG;
const camera = 32 * DEG;

function project(x, y, z) {
  return [center[0] + x, center[1] - z * Math.cos(camera) + y * Math.sin(camera)];
}

function pole(phase, tiltOffset = 0, longitudeOffset = 0) {
  const phi = omega(phase) + Math.PI / 3 + longitudeOffset;
  const angle = tilt + tiltOffset;
  return project(axis * Math.sin(angle) * Math.cos(phi), axis * Math.sin(angle) * Math.sin(phi), axis * Math.cos(angle));
}

const poleTrack = samples.map(phase => pole(phase).join(',')).join(' ');
const schematicCycles = 24;
const schematicMagnification = 400;
const schematicScale = schematicMagnification * DEG / 3600;
function combinedPole(phase) {
  const nutationPhase = phase * schematicCycles;
  return pole(phase, schematicScale * obliquity(nutationPhase), schematicScale * longitude(nutationPhase));
}
const combinedTrack = Array.from({ length: 961 }, (_, i) => combinedPole(i / 960).join(',')).join(' ');
const orbitPlane = samples.map(phase => project(242 * Math.cos(turn * phase), 150 * Math.sin(turn * phase), 0)).map(point => point.join(',')).join(' ');
const normal = project(0, 0, 240);
const poleReference = pole(0);
const coneEdge = project(axis * Math.sin(tilt), 0, axis * Math.cos(tilt));
const plot = { x: 69, y: 30, width: 483, height: 226, max: 20 };
const chartX = phase => plot.x + phase * plot.width;
const chartY = angle => plot.y + plot.height * (1 - angle / plot.max) / 2;
const chartLine = fn => samples.map(phase => [chartX(phase), chartY(fn(phase))].join(',')).join(' ');

const longitudeCurve = chartLine(longitude);
const obliquityCurve = chartLine(obliquity);
const nutationMagnification = 6000;
const nutationOrigin = [160, 253];
const nutationAxisLength = 177;

function nutationPole(phase) {
  const scale = nutationMagnification * DEG / 3600;
  const x = longitude(phase) * Math.sin(tilt) * scale;
  const y = obliquity(phase) * scale;
  return [
    nutationOrigin[0] + nutationAxisLength * (x + .42 * y),
    nutationOrigin[1] - nutationAxisLength * Math.sqrt(1 - x * x - y * y) + nutationAxisLength * .65 * y,
  ];
}

const nutationTrack = samples.map(nutationPole).map(point => point.join(',')).join(' ');

function NutationAxis({ phase }) {
  const [cx, cy] = nutationOrigin;
  const [x, y] = nutationPole(phase);

  return (
    <svg viewBox="0 0 320 343" role="img" aria-label="Mișcarea axei instantanee în jurul axei medii">
      <text x="160" y="24" textAnchor="middle">Mișcarea axei de rotație</text>
      <line x1={cx} y1={cy} x2={cx} y2={cy - nutationAxisLength} className="mp-axis-guide" />
      <polyline points={nutationTrack} className="mp-axis-track" />
      <circle cx={cx} cy={cy - nutationAxisLength} r="4" className="mp-axis-reference" />
      <circle cx={cx} cy={cy} r="36" fill="#367daa" />
      <ellipse cx={cx} cy={cy} rx="36" ry="12" className="mp-axis-globe-grid" />
      <ellipse cx={cx} cy={cy} rx="15" ry="36" className="mp-axis-globe-grid" />
      <path d={`M${cx} ${cy}V${cy - 38}`} className="mp-axis-guide" />
      <Arrow x1={cx} y1={cy} x2={x} y2={y} color="#f4b65f" width={3} head={10} />
      <circle data-nutation-pole cx={x} cy={y} r="5" className="mp-axis-marker" />
      <line x1="25" x2="50" y1="310" y2="310" className="mp-axis-guide" />
      <text x="58" y="315">Axa medie</text>
      <line x1="155" x2="180" y1="310" y2="310" className="mp-axis-longitude" />
      <text x="188" y="315">Axa instantanee</text>
    </svg>
  );
}

function Cone({ phase, combined = false }) {
  const id = useId();
  const [meanX, meanY] = pole(phase);
  const [x, y] = combined ? combinedPole(phase) : [meanX, meanY];
  const [cx, cy] = center;
  const equatorAngle = Math.atan2(y - cy, x - cx) / DEG + 90;

  return (
    <svg viewBox="0 0 620 343" role="img" aria-label={combined ? 'Nutația suprapusă peste conul precesiei' : 'Conul de precesie al axei Pământului'}>
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="75%">
          <stop offset="0" stopColor="#92cde3" />
          <stop offset=".55" stopColor="#367daa" />
          <stop offset="1" stopColor="#153a62" />
        </radialGradient>
      </defs>
      <polygon points={orbitPlane} className="mp-axis-plane" />
      <path d="M66 257H550" className="mp-axis-grid" />
      <text x="54" y="310">Planul eclipticii</text>
      <path d={`M54 294L90 273 M${2 * cx - coneEdge[0]} ${coneEdge[1]}L${cx} ${cy}L${coneEdge[0]} ${coneEdge[1]}`} className="mp-axis-guide" />
      <line x1={cx} y1={cy} x2={normal[0]} y2={normal[1]} className="mp-axis-guide" />
      <text x="319" y="27">Normala la ecliptică</text>
      <polyline points={poleTrack} className="mp-axis-track" />
      {combined && <polyline points={combinedTrack} fill="none" stroke="#f4b65f" strokeWidth="2.5" />}
      <text x="25" y="64">Traseul polului ceresc</text>
      <path d={`M182 65L${2 * cx - coneEdge[0]} ${coneEdge[1]}`} className="mp-axis-guide" />
      <circle cx={poleReference[0]} cy={poleReference[1]} r="4" className="mp-axis-reference" />
      <circle cx={cx} cy={cy} r="42" fill={`url(#${id})`} />
      <g transform={`rotate(${equatorAngle} ${cx} ${cy})`} className="mp-axis-globe-grid">
        <ellipse cx={cx} cy={cy} rx="42" ry="12" />
        <ellipse cx={cx} cy={cy} rx="17" ry="42" />
        <path d={`M${cx - 38} ${cy - 17}q38 14 76 0 M${cx - 38} ${cy + 17}q38 -14 76 0`} />
      </g>
      <Arrow x1={cx - (x - cx) * .28} y1={cy - (y - cy) * .28} x2={x} y2={y} color="#f4b65f" width={3} head={10} />
      {combined && (
        <g>
          <line x1={cx} y1={cy} x2={meanX} y2={meanY} className="mp-axis-guide" />
          <circle cx={meanX} cy={meanY} r="4" className="mp-axis-reference" />
        </g>
      )}
      <circle data-combined-pole={combined || undefined} cx={x} cy={y} r="5" className="mp-axis-marker" />
      <text x="365" y="307">Pământ</text>
      <text x="414" y="162" className="mp-axis-highlight">Axa de rotație</text>
      <path d="M407 167h-22" className="mp-axis-guide" />
    </svg>
  );
}

function NutationChart({ phase }) {
  return (
    <svg viewBox="0 0 620 343" role="img" aria-label="Graficul nutației în longitudine și în oblicitate">
      <text x="16" y="17">″</text>
      {[-20, -10, 0, 10, 20].map(tick => (
        <g key={tick}>
          <line x1={plot.x} x2={plot.x + plot.width} y1={chartY(tick)} y2={chartY(tick)} className="mp-axis-grid" />
          <text x="56" y={chartY(tick) + 5} textAnchor="end">{tick}</text>
        </g>
      ))}
      {[0, .25, .5, .75, 1].map(tick => (
        <g key={tick}>
          <line x1={chartX(tick)} x2={chartX(tick)} y1={plot.y} y2={plot.y + plot.height} className="mp-axis-grid" />
          <text x={chartX(tick)} y="280" textAnchor="middle">{nf(tick * nutationPeriod, tick === 0 ? 0 : 1)}</text>
        </g>
      ))}
      <text x="552" y="306" textAnchor="end">Timp (ani)</text>
      <polyline points={longitudeCurve} className="mp-axis-longitude" />
      <polyline points={obliquityCurve} className="mp-axis-obliquity" />
      <line x1={chartX(phase)} x2={chartX(phase)} y1={plot.y} y2={plot.y + plot.height} className="mp-axis-guide" />
      <circle cx={chartX(phase)} cy={chartY(longitude(phase))} r="5" className="mp-axis-marker" />
      <circle cx={chartX(phase)} cy={chartY(obliquity(phase))} r="5" className="mp-axis-reference" />
      <line x1="70" x2="95" y1="319" y2="319" className="mp-axis-longitude" />
      <text x="105" y="324">Δψ · longitudine</text>
      <line x1="298" x2="323" y1="319" y2="319" className="mp-axis-obliquity" />
      <text x="333" y="324">Δε · oblicitate</text>
    </svg>
  );
}

export default function Precesie() {
  const [view, setView] = useState('precession');
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(false);
  const scene = useRef(null);
  const { speed } = useLesson();
  const detail = view === 'detail';
  const combined = view === 'combined';
  const period = detail ? nutationPeriod : combined ? 100 : precessionPeriod;
  const digits = detail ? 1 : 0;
  useRaf(dt => setPhase(value => (value + speed * dt / 18) % 1), playing, scene);

  function reset() {
    setPhase(0);
    setPlaying(false);
  }

  function changeView(next) {
    if (view === next) return;
    setView(next);
    reset();
  }

  return (
    <div className="mp-precession">
      <Section title="Mișcarea de precesie și nutație a axei Pământului">
        <div className="mp-axis-modes" role="group" aria-label="Mișcarea axei">
          <button type="button" className="button secondary" aria-pressed={view === 'precession'} onClick={() => changeView('precession')}>Precesie</button>
          <button type="button" className="button secondary" aria-pressed={combined} onClick={() => changeView('combined')}>Precesie și nutație</button>
          <button type="button" className="button secondary" aria-pressed={detail} onClick={() => changeView('detail')}>Nutație · detaliu</button>
        </div>
        <div className="mp-axis-layout">
          <figure className={`mp-axis-figure${detail ? ' mp-axis-figure-detail' : ''}`} ref={scene}>
            {detail ? (
              <div className="mp-nutation-views">
                <NutationAxis phase={phase} />
                <NutationChart phase={phase} />
              </div>
            ) : <Cone phase={phase} combined={combined} />}
            <figcaption>{combined
              ? 'Albastru: traseul polului mediu prin precesie. Auriu: traseul polului instantaneu cu nutație.'
              : detail
                ? 'Abaterea axei este mărită de 6 000 de ori; graficul arată termenul dominant la valori reale. În model, Δψ și Δε variază sinusoidal, cu faze diferite, și descriu aproximativ o elipsă. Nutația reală însumează mai mulți termeni periodici; ciclul de 18,6 ani este dominant.'
                : 'Proiecție oblică. Vârful axei descrie un cerc în jurul normalei la ecliptică.'}</figcaption>
          </figure>
          <div className="mp-axis-controls">
            <PlayButton playing={playing} onToggle={() => setPlaying(value => !value)} onReset={reset} />
            <Slider label={combined ? 'Progres în schemă (%)' : 'Timp (ani)'} min={0} max={period}
              step={detail ? .1 : 1} value={phase * period}
              onChange={value => { setPlaying(false); setPhase(value / period); }}
              format={value => `${nf(value, digits)} / ${nf(period, digits)}`} />
            <Readouts items={combined ? [
              { label: 'Perioada precesiei (ani)', value: nf(precessionPeriod, 0) },
              { label: 'Perioada nutației dominante (ani)', value: nf(nutationPeriod, 1) },
            ] : detail ? [
              { label: 'Δψ · longitudine', value: `${nf(longitude(phase), 2)}″` },
              { label: 'Δε · oblicitate', value: `${nf(obliquity(phase), 2)}″` },
            ] : [
              { label: 'Unghi parcurs', value: `${nf(phase * 360, 1)}°` },
              { label: 'Oblicitate medie', value: `${nf(EARTH.tilt, 2)}°` },
            ]} />
            {combined ? (
              <p>Polul mediu avansează pe conul de precesie. În jurul lui, polul instantaneu oscilează din cauza nutației. Schema mărește abaterea de 400 de ori și arată 24 de oscilații. În realitate, într-un ciclu de precesie se produc aproximativ 1 386 de oscilații ale componentei dominante.</p>
            ) : detail ? (
              <>
                <TeX block>{String.raw`\Delta\psi \simeq -17{,}21''\sin\Omega,\quad \Delta\varepsilon \simeq 9{,}21''\cos\Omega`}</TeX>
                <p>Ω este longitudinea nodului ascendent al orbitei Lunii. Deoarece nodul regresează, în model Ω scade de la 0. La început, Δψ = 0″ și Δε ≈ +9,21″; imediat după pornire, Ω &lt; 0, deci −17,21″ sin Ω &gt; 0: curba Δψ urcă întâi spre valori pozitive, conform convenției din desen. 1″ = 1°/3600.</p>
              </>
            ) : (
              <>
                <TeX block>{String.raw`\lvert\dot\psi\rvert \simeq \frac{360^\circ}{25\,772\,\mathrm{ani}}\simeq 50{,}3''/\mathrm{an}`}</TeX>
                <p>Cuplul gravitațional al Lunii și al Soarelui asupra bombării ecuatoriale schimbă lent direcția axei. Modelul folosește un con cu oblicitate constantă și o rotație retrogradă.</p>
              </>
            )}
            <a href="https://aa.usno.navy.mil/downloads/Circular_179_bw.pdf#page=53">USNO · Precession and Nutation</a>
          </div>
        </div>
      </Section>
    </div>
  );
}
