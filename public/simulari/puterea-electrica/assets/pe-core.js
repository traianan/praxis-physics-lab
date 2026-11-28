/* Lecția „Puterea electrică" — nucleu: fizică, formatare, sunete, iconițe */
(function (global) {
  'use strict';
  const PE = global.PE = global.PE || {};

  /* ---------------- Fizică ---------------- */
  // Model: surse reale (E, r) grupate în serie sau paralel, sarcină R, întrerupător K.
  // Rezistența internă r este inclusă în sursă (nu se desenează separat).
  function solve(cfg, overrideR) {
    const R = overrideR != null ? overrideR : cfg.R;
    const src = cfg.sources;
    const sign = (s) => (s.rev ? -1 : 1);
    let Ee, re;
    if (cfg.mode === 'serie') {
      Ee = src.reduce((a, s) => a + sign(s) * s.E, 0);
      re = src.reduce((a, s) => a + s.r, 0);
    } else {
      const G = src.reduce((a, s) => a + 1 / s.r, 0);
      Ee = src.reduce((a, s) => a + sign(s) * s.E / s.r, 0) / G; // teorema lui Millman
      re = 1 / G;
    }
    const closed = cfg.closed;
    const I = closed ? Ee / (R + re) : 0;
    const U = closed ? I * R : Ee; // tensiunea la borne
    let branches, Pgen = 0, Ploss = 0;
    if (cfg.mode === 'serie') {
      branches = src.map((s) => ({ I, Pg: sign(s) * s.E * I, Pl: I * I * s.r }));
    } else {
      branches = src.map((s) => {
        const Ik = (sign(s) * s.E - U) / s.r;
        return { I: Ik, Pg: sign(s) * s.E * Ik, Pl: Ik * Ik * s.r };
      });
    }
    branches.forEach((b) => { Pgen += b.Pg; Ploss += b.Pl; });
    const Pu = closed ? I * I * R : 0;
    const eta = Pgen > 1e-9 ? Pu / Pgen : 0;
    const Isc = re > 0 ? Ee / re : 0;
    const Pmax = re > 0 ? (Ee * Ee) / (4 * re) : 0;
    return { R, Ee, re, I, U, Pu, Pgen, Ploss, eta, Isc, Pmax, Ropt: re, branches, closed, mode: cfg.mode, n: src.length };
  }

  // Baleiaj logaritmic al rezistenței de sarcină (pentru grafice și export)
  function sweep(cfg, Rmin = 0.1, Rmax = 250, n = 120) {
    const out = [];
    const c = Object.assign({}, cfg, { closed: true });
    const a = Math.log(Rmin), b = Math.log(Rmax);
    for (let i = 0; i <= n; i++) {
      const R = Math.exp(a + (b - a) * (i / n));
      out.push(solve(c, R));
    }
    return out;
  }

  /* ---------------- Formatare ---------------- */
  function sig(v, d = 3) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0';
    const a = Math.abs(v);
    const dec = a >= 100 ? (d >= 4 ? 1 : 0) : a >= 10 ? Math.max(0, d - 2) : a >= 1 ? d - 1 : d;
    return v.toFixed(Math.min(dec, 4)).replace('.', ',');
  }
  function fmt(v, unit, d = 3) {
    if (!isFinite(v)) return '—';
    const a = Math.abs(v);
    if (unit === 'A' && a > 0 && a < 1) return sig(v * 1000, d) + ' mA';
    if (unit === 'W' && a > 0 && a < 1) return sig(v * 1000, d) + ' mW';
    if (unit === 'W' && a >= 10000) return sig(v / 1000, d) + ' kW';
    if (unit === 'Ω' && a >= 10000) return sig(v / 1000, d) + ' kΩ';
    return sig(v, d) + ' ' + unit;
  }
  const pct = (v) => (isFinite(v) ? Math.round(v * 100) + '%' : '—');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function parseNum(s) {
    if (s == null) return NaN;
    const t = String(s).trim().replace(',', '.');
    return t === '' ? NaN : Number(t);
  }

  /* ---------------- Sunete (Web Audio, sintetizate) ---------------- */
  const Sound = {
    enabled: false,
    ensure() { return Boolean(global.PraxisSound?.enabled); },
    tone(freq, dur, opts = {}) {
      if (!this.enabled || !global.PraxisSound?.enabled) return;
      const play = () => {
        if (!this.enabled || !global.PraxisSound?.enabled) return;
        const stop = global.PraxisSound.startTone({ frequency: freq, type: opts.type || 'sine', gain: opts.vol || 0.035 });
        global.setTimeout(stop, Math.max(0.03, dur) * 1000);
      };
      if (opts.delay) global.setTimeout(play, opts.delay * 1000);
      else play();
    },
    click() { this.tone(1400, 0.035, { type: 'square', vol: 0.03 }); },
    tick() { this.tone(880, 0.03, { type: 'triangle', vol: 0.025 }); },
    switchOn() { this.tone(180, 0.07, { type: 'square', vol: 0.06 }); this.tone(520, 0.12, { type: 'sine', vol: 0.05, delay: 0.05 }); },
    switchOff() { this.tone(420, 0.06, { type: 'square', vol: 0.05 }); this.tone(160, 0.1, { type: 'sine', vol: 0.05, delay: 0.04 }); },
    correct() { [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', vol: 0.12, delay: i * 0.09 })); },
    wrong() { this.tone(220, 0.18, { type: 'sawtooth', vol: 0.05 }); this.tone(165, 0.26, { type: 'sawtooth', vol: 0.05, delay: 0.13 }); },
    mission() { [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => this.tone(f, 0.26, { type: 'triangle', vol: 0.1, delay: i * 0.08 })); },
    finish() { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.1, delay: i * 0.11 })); },
    rec() { this.tone(980, 0.08, { type: 'sine', vol: 0.06 }); },
  };

  /* ---------------- Iconițe (contur, stil lucide) ---------------- */
  const P = {
    flask: '<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>',
    book: '<path d="M2 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z"/>',
    library: '<path d="M4 4v16M8 4v16M12 4l4 16M17 4l3 16"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    volume: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    power: '<path d="M12 3v9"/><path d="M6.4 6.4a8 8 0 1 0 11.2 0"/>',
    rec: '<circle cx="12" cy="12" r="5" fill="currentColor"/>',
    file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 4-6 4 3 5-7"/>',
    circuit: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v4M16 15v4M8 12h8"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 12v4"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    check: '<path d="M5 12.5 10 17 19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>',
    kettle: '<path d="M6 9h11l1 11H5z"/><path d="M8 9V6a4 4 0 0 1 8 0v3M18 12h2a1 1 0 0 1 1 1v3"/>',
    speaker: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="14" r="3.5"/><circle cx="12" cy="7" r="1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    car: '<path d="M5 16h14M3 16v-4l2-5h14l2 5v4"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>',
    flashlight: '<path d="M8 2h8l-1 6H9z"/><path d="M9 8h6v13H9z"/><path d="M12 12v3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9"/><path d="M3 4v5h5M4 13a8 8 0 0 0 14.5 4.5L21 15"/><path d="M21 20v-5h-5"/>',
    board: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20l4-4 4 4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  };
  function icon(name, cls = '') {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
  }

  /* ---------------- Utilitare DOM ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  function h(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  Object.assign(PE, { solve, sweep, fmt, sig, pct, clamp, esc, parseNum, Sound, icon, $, $$, h, download });
})(window);
