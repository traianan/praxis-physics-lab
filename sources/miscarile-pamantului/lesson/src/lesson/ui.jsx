import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import { Minus, Plus, Pause, Play, RotateCcw, ExternalLink, Info, Lightbulb, AlertTriangle } from 'lucide-react';
import { sfx } from './sound.js';

export const LessonCtx = createContext({ speed: 1, reduceMotion: false, openSheet: () => {} });
export const useLesson = () => useContext(LessonCtx);

// requestAnimationFrame cu pas de timp (s); se oprește când componenta nu e vizibilă
export function useRaf(cb, active = true, ref = null) {
  const cbRef = useRef(cb);
  cbRef.current = cb;
  const inView = useInView(ref);
  const run = active && inView;
  useEffect(() => {
    if (!run) return undefined;
    let id;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      cbRef.current(dt);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [run]);
}

export function useInView(ref) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!ref?.current || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return visible;
}

export function useWidth(ref, fallback = 600) {
  const [w, setW] = useState(fallback);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

export function TeX({ children, block = false }) {
  const i18n = globalThis.PraxisI18n;
  const terms = i18n?.language === 'en'
    ? i18n.getNamespace('courses/miscarile-pamantului/ui')?.formulaText
    : null;
  const raw = String(children);
  const tex = terms ? raw.replaceAll('{,}', '{.}').replace(/(\\(?:text|mathrm)|_)\{([^{}]+)\}/g,
    (original, command, content) => {
      const term = content.trim();
      const translated = terms[term];
      if (!translated) return original;
      const label = content.replace(term, translated);
      return command === '_' ? '_{\\text{' + label + '}}' : command + '{' + label + '}';
    }) : raw;
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: false }),
    [tex, block],
  );
  return <span className={block ? 'mp-tex-block' : 'mp-tex'} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function SubTabs({ tabs, value, onChange }) {
  return (
    <div className="mp-subtabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          className={value === t.id ? 'is-active' : ''}
          onClick={() => { if (t.id !== value) { sfx.tab(); onChange(t.id); } }}
        >
          {t.icon && <t.icon size={14} />}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="mp-seg">
      {options.map((o) => (
        <button
          key={o.id}
          className={value === o.id ? 'is-active' : ''}
          onClick={() => { sfx.click(); onChange(o.id); }}
        >
          {o.icon && <o.icon size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stats({ items }) {
  return (
    <div className="mp-stats">
      {items.map((s) => (
        <div key={s.label} className="mp-stat">
          <div className="mp-stat-label">{s.label}</div>
          <div className="mp-stat-value">{s.value}</div>
          {s.hint && <div className="mp-stat-hint">{s.hint}</div>}
        </div>
      ))}
    </div>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, format = (v) => v, accent }) {
  const bump = (d) => {
    sfx.tick();
    onChange(Math.min(max, Math.max(min, +(value + d * step).toFixed(6))));
  };
  return (
    <div className="mp-slider">
      <div className="mp-slider-head">
        <span>{label}</span>
        <strong>{format(value)}</strong>
      </div>
      <div className="mp-slider-row praxis-range-stepper">
        <button className="mp-icon-btn" onClick={() => bump(-1)} aria-label="Scade"><Minus size={14} /></button>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          style={accent ? { '--mp-thumb': accent } : undefined}
          onChange={(e) => onChange(parseFloat(e.target.value))}
        />
        <button className="mp-icon-btn" onClick={() => bump(1)} aria-label="Crește"><Plus size={14} /></button>
      </div>
    </div>
  );
}

export function PlayButton({ playing, onToggle, onReset }) {
  return (
    <div className="mp-play">
      <button className="mp-play-btn" onClick={() => { sfx.click(); onToggle(); }} aria-label={playing ? 'Pauză' : 'Pornește'}>
        {playing ? <Pause size={16} /> : <Play size={16} />}
        <span>{playing ? 'Pauză' : 'Pornește'}</span>
      </button>
      {onReset && (
        <button className="mp-icon-btn" onClick={() => { sfx.whoosh(); onReset(); }} aria-label="Resetează">
          <RotateCcw size={15} />
        </button>
      )}
    </div>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="mp-chips">
      {options.map((o) => (
        <button
          key={o.label}
          className={value === o.value ? 'is-active' : ''}
          onClick={() => { sfx.click(); onChange(o.value); }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="mp-toggle">
      <input type="checkbox" checked={checked} onChange={(e) => { sfx.click(); onChange(e.target.checked); }} />
      <span className="mp-toggle-track"><span /></span>
      {label}
    </label>
  );
}

export function Section({ title, subtitle, tag, children, dark = false }) {
  return (
    <section className={`mp-section ${dark ? 'is-dark' : ''}`}>
      <div className="mp-section-head">
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {tag && <span className="mp-tag">{tag}</span>}
      </div>
      {children}
    </section>
  );
}

const CALLOUT_ICONS = { info: Info, idea: Lightbulb, warn: AlertTriangle };
export function Callout({ tone = 'info', title, children }) {
  const Icon = CALLOUT_ICONS[tone];
  return (
    <div className={`mp-callout is-${tone}`}>
      <Icon size={18} />
      <div>
        {title && <strong>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Readouts({ items }) {
  return (
    <div className="mp-readouts">
      {items.map((r) => (
        <div key={r.label} className={`mp-readout ${r.tone ? `is-${r.tone}` : ''}`}>
          <span>{r.label}</span>
          <strong>{r.value}</strong>
        </div>
      ))}
    </div>
  );
}

export function Links({ items }) {
  return (
    <ul className="mp-links">
      {items.map((l) => (
        <li key={l.href}>
          <a href={l.href} target="_blank" rel="noreferrer">
            <ExternalLink size={13} />
            <span>{l.label}</span>
          </a>
          {l.note && <small>{l.note}</small>}
        </li>
      ))}
    </ul>
  );
}

export function KeyList({ items }) {
  return (
    <dl className="mp-keylist">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Figure({ src, alt, caption, credit, href }) {
  return (
    <figure className="mp-figure">
      <img src={src} alt={alt} loading="lazy" />
      <figcaption>
        {caption}
        {credit && (
          <small>
            Foto: {href ? <a href={href} target="_blank" rel="noreferrer">{credit}</a> : credit}
          </small>
        )}
      </figcaption>
    </figure>
  );
}

// Fundal înstelat determinist (SVG)
export function Stars({ w, h, n = 120, seed = 7 }) {
  const stars = useMemo(() => {
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    return Array.from({ length: n }, () => ({ x: rnd() * w, y: rnd() * h, r: rnd() ** 3 * 1.4 + 0.25, o: 0.3 + rnd() * 0.7 }));
  }, [w, h, n, seed]);
  return (
    <g className="mp-stars">
      {stars.map((st, i) => <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff" opacity={st.o} />)}
    </g>
  );
}

// Săgeată SVG
export function Arrow({ x1, y1, x2, y2, color = '#fff', width = 2, head = 7, dash }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p1 = [x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45)];
  const p2 = [x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45)];
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`} fill={color} />
    </g>
  );
}
