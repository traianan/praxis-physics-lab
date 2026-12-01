import { useEffect, useRef, useState } from 'react';
import { DEG, nf } from '../astro.js';
import { useRaf, useLesson, PlayButton, Slider, Chips, Readouts, Stars } from '../ui.jsx';
import { sfx } from '../sound.js';

const SID_H = 23.9345; // ore

// Pendulul Foucault (vedere de sus) și efectul Coriolis pe un disc rotitor
export default function Foucault() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [lat, setLat] = useState(48.85);
  const [rate, setRate] = useState(2); // ore simulate pe secundă
  const [playing, setPlaying] = useState(true);
  const [hours, setHours] = useState(0);
  const phase = useRef(0);
  const hoursRef = useRef(0);
  const trail = useRef([]);
  // Coriolis
  const [hemi, setHemi] = useState(1);
  const cor = useRef({ t: 0, trace: [] });
  const [, force] = useState(0);

  useEffect(() => { trail.current = []; hoursRef.current = 0; setHours(0); }, [lat]);
  useEffect(() => { cor.current = { t: 0, trace: [] }; }, [hemi]);

  const omegaF = 15 * Math.sin(lat * DEG) * (24 / SID_H); // °/oră (sideral → solar)
  const A = 120;

  useRaf((dt) => {
    const s = dt * speed;
    phase.current += s * 2 * Math.PI * 0.55;
    const nh = hoursRef.current + s * rate;
    hoursRef.current = nh;
    const al = -omegaF * nh * DEG; // în sens orar în emisfera nordică
    const am = A * Math.cos(phase.current);
    trail.current.push([am * Math.cos(al), am * Math.sin(al)]);
    if (trail.current.length > 900) trail.current.shift();
    setHours(nh);
    // disc Coriolis
    const c = cor.current;
    c.t += s;
    const T = 3.2;
    if (c.t > T + 0.8) { c.t = 0; c.trace = []; sfx.tick(); }
    const tt = Math.min(c.t, T);
    const Om = 0.55 * hemi;
    const px = (tt / T) * 125; // în cadrul inerțial: linie dreaptă
    const ang = -Om * tt; // transformare în cadrul discului
    if (c.t <= T) c.trace.push([px * Math.cos(ang), px * Math.sin(ang)]);
    force((n) => n + 1);
  }, playing, box);

  const alpha = -omegaF * hours * DEG;
  const amp = A * Math.cos(phase.current);
  const bob = [amp * Math.cos(alpha), amp * Math.sin(alpha)];
  const periodH = Math.abs(Math.sin(lat * DEG)) < 0.005 ? Infinity : SID_H / Math.abs(Math.sin(lat * DEG));

  const c = cor.current;
  const Om = 0.55 * hemi;
  const discAng = Om * Math.min(c.t, 3.2);
  const ballX = (Math.min(c.t, 3.2) / 3.2) * 125;

  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const toScr = (p, cx, cy) => [cx + p[0], cy - p[1]];

  return (
    <div ref={box}>
      <div className="mp-grid-2">
        <svg viewBox="0 0 360 360" className="mp-svg">
          <defs>
            <radialGradient id="fc-floor">
              <stop offset="0%" stopColor="#f6efe2" />
              <stop offset="100%" stopColor="#dccfb4" />
            </radialGradient>
          </defs>
          <rect width="360" height="360" rx="14" fill="#1a2a2a" />
          <circle cx="180" cy="180" r="150" fill="url(#fc-floor)" stroke="#8a7a5a" strokeWidth="3" />
          {Array.from({ length: 72 }, (_, i) => {
            const a = i * 5 * DEG;
            const r0 = i % 6 === 0 ? 132 : 141;
            return <line key={i} x1={180 + r0 * Math.cos(a)} y1={180 - r0 * Math.sin(a)} x2={180 + 148 * Math.cos(a)} y2={180 - 148 * Math.sin(a)} stroke="#8a7a5a" strokeWidth={i % 6 === 0 ? 2 : 1} />;
          })}
          {['N', 'E', 'S', 'V'].map((l, i) => {
            const a = (90 - i * 90) * DEG;
            return <text key={l} x={180 + 120 * Math.cos(a)} y={184 - 120 * Math.sin(a)} textAnchor="middle" fontSize="13" fontWeight="700" fill="#6d5c3c">{l}</text>;
          })}
          <polyline
            points={trail.current.map((p) => toScr(p, 180, 180).join(',')).join(' ')}
            fill="none"
            stroke="#b5562c"
            strokeWidth="1"
            opacity="0.55"
          />
          <line {...lineProps(alpha, 180, 180, A)} stroke="#123f3a" strokeWidth="1.5" strokeDasharray="5 4" />
          <circle cx="180" cy="180" r="4" fill="#123f3a" />
          <line x1="180" y1="180" x2={180 + bob[0]} y2={180 - bob[1]} stroke="#555" strokeWidth="1.2" />
          <circle cx={180 + bob[0] + 3} cy={180 - bob[1] + 4} r="11" fill="rgba(0,0,0,0.18)" />
          <circle cx={180 + bob[0]} cy={180 - bob[1]} r="11" fill="#c9a227" stroke="#7a5f10" strokeWidth="2" />
          <text x="14" y="24" fill="#e9e2cf" fontSize="12">Pendulul Foucault – vedere de sus</text>
          <text x="14" y="348" fill="#e9e2cf" fontSize="11">Timp scurs: {nf(hours, 1)} h · planul s-a rotit {nf(Math.abs(omegaF * hours) % 360, 0)}°</text>
        </svg>

        <svg viewBox="0 0 360 360" className="mp-svg">
          <rect width="360" height="360" rx="14" fill="#0a1626" />
          <Stars w={360} h={360} n={50} seed={5} />
          <g transform={`rotate(${-discAng / DEG} 180 185)`}>
            <circle cx="180" cy="185" r="130" fill="#1f5f97" stroke="#7fb8e6" strokeWidth="2" />
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1="180" y1="185" x2={180 + 130 * Math.cos(i * 30 * DEG)} y2={185 - 130 * Math.sin(i * 30 * DEG)} stroke="rgba(255,255,255,0.15)" />
            ))}
            <circle cx="180" cy="185" r="65" fill="none" stroke="rgba(255,255,255,0.15)" />
            <polyline points={c.trace.map((p) => toScr(p, 180, 185).join(',')).join(' ')} fill="none" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" />
          </g>
          <line x1="180" y1="185" x2="310" y2="185" stroke="rgba(255,255,255,0.6)" strokeDasharray="5 5" />
          <circle cx={180 + ballX} cy="185" r="8" fill="#ff8a5c" stroke="#fff" strokeWidth="2" />
          <path d={hemi > 0 ? 'M 300 60 A 40 40 0 0 0 240 50' : 'M 240 50 A 40 40 0 0 1 300 60'} fill="none" stroke="#9fd3ff" strokeWidth="2" markerEnd="" />
          <text x="244" y="40" fill="#9fd3ff" fontSize="12">{hemi > 0 ? 'rotație ↺' : 'rotație ↻'}</text>
          <text x="14" y="24" fill="#cfe3f5" fontSize="12">Disc rotitor – efectul Coriolis</text>
          <text x="14" y="334" fill="#ffd166" fontSize="12">Urma pe disc deviază spre {hemi > 0 ? 'DREAPTA' : 'STÂNGA'}</text>
          <text x="14" y="350" fill="rgba(255,255,255,0.6)" fontSize="11">Linia albă = traiectoria reală (dreaptă) văzută din spațiu</text>
        </svg>
      </div>

      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => { trail.current = []; hoursRef.current = 0; setHours(0); }} />
        <Slider label="Latitudinea pendulului" value={lat} min={-90} max={90} step={0.5} onChange={setLat} format={(v) => `${nf(Math.abs(v), 1)}° ${v >= 0 ? 'N' : 'S'}`} />
        <Slider label="Ore simulate pe secundă" value={rate} min={0.5} max={6} step={0.5} onChange={setRate} format={(v) => `${nf(v, 1)} h/s`} />
      </div>
      <Chips
        value={lat}
        onChange={setLat}
        options={[
          { label: 'Paris (Panthéon) 48,85°N', value: 48.85 },
          { label: 'București 44,43°N', value: 44.43 },
          { label: 'Polul Nord', value: 90 },
          { label: 'Ecuator', value: 0 },
          { label: 'Sydney 33,87°S', value: -33.87 },
        ]}
      />
      <div className="mp-controls">
        <Chips value={hemi} onChange={setHemi} options={[{ label: 'Disc: emisfera nordică', value: 1 }, { label: 'Disc: emisfera sudică', value: -1 }]} />
      </div>
      <Readouts
        items={[
          { label: 'Viteza de rotație a planului', value: `${nf(Math.abs(omegaF), 2)} °/h` },
          { label: 'Sensul', value: lat > 0.01 ? 'orar (vedere de sus)' : lat < -0.01 ? 'antiorar' : 'nu se rotește' },
          { label: 'Perioada unei rotații complete', value: periodH === Infinity ? '∞ (la Ecuator)' : `${nf(periodH, 1)} h`, tone: 'accent' },
          { label: 'Formula', value: 'T = 23 h 56 min / sin φ' },
        ]}
      />
    </div>
  );
}

function lineProps(a, cx, cy, L) {
  return { x1: cx - L * Math.cos(a), y1: cy + L * Math.sin(a), x2: cx + L * Math.cos(a), y2: cy - L * Math.sin(a) };
}
