/* Lecția „Puterea electrică" — schema circuitului (SVG) și graficele */
(function (global) {
  'use strict';
  const PE = global.PE;
  const { fmt, pct, esc } = PE;

  /* =========================================================
     Schema circuitului
     ========================================================= */
  const G = { W: 560, H: 330, xL: 60, xBus: 250, yTop: 50, yBot: 292, xR: 510, sw1: 400, sw2: 450, rx: 360 };
  const BAND = ['#111', '#7b3f00', '#d1281f', '#f07a12', '#f2d01a', '#2a9d3c', '#2457c5', '#7a3cc2', '#8a8a8a', '#fff'];

  function bands(R) {
    let d1, d2, m;
    if (R < 1) { d1 = Math.floor(R * 10); d2 = Math.round((R * 10 - d1) * 10); m = -2; }
    else if (R < 10) { d1 = Math.floor(R); d2 = Math.round((R - d1) * 10); m = -1; }
    else { const s = String(Math.round(R)); d1 = +s[0]; d2 = +s[1]; m = s.length - 2; }
    if (d2 > 9) d2 = 9;
    const mc = m === -1 ? '#c9a227' : m === -2 ? '#b8bcc2' : BAND[m];
    return [BAND[d1], BAND[d2], mc, '#c9a227'];
  }

  function battery(cx, cy, rev) {
    // placă lungă = borna +, placă scurtă și groasă = borna −  (+ în dreapta implicit)
    const pos = rev ? cx - 5 : cx + 5, neg = rev ? cx + 5 : cx - 5;
    return `
      <line x1="${cx - 22}" y1="${cy}" x2="${Math.min(pos, neg)}" y2="${cy}" class="pe-wire"/>
      <line x1="${Math.max(pos, neg)}" y1="${cy}" x2="${cx + 22}" y2="${cy}" class="pe-wire"/>
      <line x1="${pos}" y1="${cy - 10}" x2="${pos}" y2="${cy + 10}" stroke="#10231f" stroke-width="2"/>
      <line x1="${neg}" y1="${cy - 5.5}" x2="${neg}" y2="${cy + 5.5}" stroke="#10231f" stroke-width="4"/>
      <text x="${pos + (rev ? -6 : 3)}" y="${cy - 8}" class="pe-svg-small" font-size="8">+</text>
      <text x="${neg + (rev ? 3 : -7)}" y="${cy - 8}" class="pe-svg-small" font-size="8">−</text>`;
  }

  function sourceG(i, s, cx, cy, sel) {
    return `
      <g class="pe-src-g ${s.rev ? 'is-rev' : ''} ${sel ? 'is-sel' : ''}" data-src="${i}" tabindex="0" role="button" aria-label="Sursa G${i + 1}: E ${PE.sig(s.E)} volți, r ${PE.sig(s.r)} ohmi. Apasă pentru a o selecta.">
        <rect x="${cx - 22}" y="${cy - 14}" width="44" height="28" rx="5" class="pe-src-hit" fill="transparent" pointer-events="all"/><rect x="${cx - 12}" y="${cy - 14}" width="24" height="28" rx="5" class="pe-src-box"/>
        ${battery(cx, cy, s.rev)}
        <text x="${cx}" y="${cy + 25}" text-anchor="middle" class="pe-svg-label" font-size="8.5" font-weight="600">G${i + 1}: ${PE.sig(s.E)} V${s.rev ? ' ⇄' : ''}</text>
        <text x="${cx}" y="${cy + 34}" text-anchor="middle" class="pe-svg-small" font-size="7.5">r = ${PE.sig(s.r)} Ω</text>
      </g>`;
  }

  function meter(cx, cy, letter, cls) {
    return `<circle cx="${cx}" cy="${cy}" r="13" fill="#fff" stroke="${cls === 'v' ? '#1f62c9' : '#10231f'}" stroke-width="1.8"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${cls === 'v' ? '#1f62c9' : '#10231f'}" font-family="Lexend, sans-serif">${letter}</text>`;
  }

  // vitezele animației (px/s) memorate per traseu, fazele avansate în bucla rAF
  const flows = new Map();
  let rafId = 0, lastT = 0, motionOn = true;
  function speedFor(I) {
    const a = Math.abs(I);
    if (a < 1e-4) return 0;
    return Math.sign(I) * (9 + 75 * (1 - Math.exp(-a / 1.6)));
  }
  function loop(t) {
    const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0;
    lastT = t;
    flows.forEach((f) => {
      if (!f.el.isConnected) return;
      f.phase = (f.phase + f.v * f.dir * dt) % 1400;
      f.el.style.strokeDashoffset = String(-f.phase);
    });
    rafId = requestAnimationFrame(loop);
  }
  function startLoop() { if (!rafId && motionOn) rafId = requestAnimationFrame(loop); }
  function stopLoop() { cancelAnimationFrame(rafId); rafId = 0; lastT = 0; }
  document.addEventListener('visibilitychange', () => (document.hidden ? stopLoop() : startLoop()));

  function renderCircuit(host, cfg, sol, opts) {
    const { xL, xBus, yTop, yBot, xR, sw1, sw2, rx } = G;
    const on = cfg.closed;
    const n = cfg.sources.length;
    let parts = '', wires = '';
    let flowPaths = [];

    // fire + surse
    if (cfg.mode === 'serie') {
      const x0 = 118, step = n > 1 ? Math.min(84, (sw1 - x0 - 44) / (n - 1)) : 64;
      wires += `<path class="pe-wire ${on ? '' : 'is-off'}" d="M${sw2},${yTop} H${xR} V${yBot} H${xL} V${yTop} H${x0 - 22}"/>`;
      cfg.sources.forEach((_, i) => {
        const right = x0 + i * step + 22;
        const next = i < n - 1 ? x0 + (i + 1) * step - 22 : sw1;
        wires += `<path class="pe-wire ${on ? '' : 'is-off'}" d="M${right},${yTop} H${next}"/>`;
      });
      flowPaths.push({ id: 'main', d: `M${xL},${yTop} H${xR} V${yBot} H${xL} Z`, I: sol.I });
      cfg.sources.forEach((s, i) => { parts += sourceG(i, s, x0 + i * step, yTop, opts.selected === i); });
      cfg.sources.slice(1).forEach((_, i) => {
        parts += `<circle cx="${x0 + i * step + step / 2}" cy="${yTop}" r="4.4" class="pe-node pe-node-junction"/>`;
      });
      parts += `<text x="${xL + 4}" y="${yTop - 22}" class="pe-svg-small">Grupare serie · Eₑ = ${PE.sig(sol.Ee)} V · rₑ = ${PE.sig(sol.re)} Ω</text>`;
    } else {
      const ys = cfg.sources.map((_, i) => yTop + i * 58);
      const yLast = ys[ys.length - 1];
      wires += `<path class="pe-wire ${on ? '' : 'is-off'}" d="M${sw2},${yTop} H${xR} V${yBot} H${xL} V${yTop}"/>`;
      // Fiecare bornă de polaritate intră într-un colector continuu, comun
      // tuturor ramurilor; cele două colectoare rămân noduri distincte.
      wires += `<path class="pe-wire" d="M${xBus},${yTop} H${sw1}"/>`;
      flowPaths.push({ id: 'main', d: `M${xBus},${yTop} H${xR} V${yBot} H${xL} V${yTop}`, I: sol.I });
      ys.forEach((y, i) => {
        const sourceX = 155;
        wires += `<path class="pe-wire" d="M${xL},${y} H${sourceX - 22} M${sourceX + 22},${y} H${xBus}"/>`;
        flowPaths.push({ id: 'b' + i, d: `M${xL},${y} H${xBus}`, I: sol.branches[i].I });
      });
      cfg.sources.forEach((s, i) => { parts += sourceG(i, s, 155, ys[i], opts.selected === i); });
      parts += `<path class="pe-bus" data-common-node="A" aria-label="Nodul comun A al surselor grupate" d="M${xL},${yTop} V${yLast}"/><path class="pe-bus" data-common-node="B" aria-label="Nodul comun B al surselor grupate" d="M${xBus},${yTop} V${yLast}"/>`;
      parts += `<text x="${xL - 10}" y="${yLast + 14}" text-anchor="end" class="pe-svg-node-label">A</text><text x="${xBus + 10}" y="${yLast + 14}" class="pe-svg-node-label">B</text>`;
      ys.forEach((y, i) => {
        parts += `<circle cx="${xL}" cy="${y}" r="5.2" class="pe-node pe-node-junction"/><circle cx="${xBus}" cy="${y}" r="5.2" class="pe-node pe-node-junction"/>`;
        const sourceX = 155;
        const source = cfg.sources[i];
        const leftPolarity = source.rev ? '+' : '−';
        const rightPolarity = source.rev ? '−' : '+';
        parts += `<circle cx="${sourceX - 22}" cy="${y}" r="3.8" class="pe-node pe-node-terminal" data-terminal-polarity="${leftPolarity}" aria-hidden="true"/><circle cx="${sourceX + 22}" cy="${y}" r="3.8" class="pe-node pe-node-terminal" data-terminal-polarity="${rightPolarity}" aria-hidden="true"/>`;
        const Ik = sol.branches[i].I;
        parts += `<text x="${xBus + 8}" y="${y - 6}" class="pe-svg-small pe-svg-amp">I${i + 1}: ${fmt(Ik, 'A')}</text>`;
      });
      parts += `<text x="${xL + 4}" y="${yTop - 22}" class="pe-svg-small">Grupare paralel (Millman) · Eₑ = ${PE.sig(sol.Ee)} V · rₑ = ${PE.sig(sol.re)} Ω</text>`;
      if (!on && sol.branches.some((b) => Math.abs(b.I) > 1e-4)) {
        parts += `<text x="${xL + 4}" y="${yTop - 10}" class="pe-svg-small pe-svg-amp">K deschis: curent de circulație între surse!</text>`;
      }
    }

    // flux (puncte în mișcare) — desenate sub componente
    let flowSvg = '';
    flowPaths.forEach((f) => {
      const active = Math.abs(f.I) > 1e-4 && (f.id !== 'main' || on);
      if (active) flowSvg += `<path class="pe-flow" data-flow="${f.id}" d="${f.d}"/>`;
    });

    // întrerupătorul K
    const ang = on ? 0 : -32;
    const lx = sw1 + 50 * Math.cos((ang * Math.PI) / 180), ly = yTop + 50 * Math.sin((ang * Math.PI) / 180);
    const sw = `
      <g class="pe-switch" data-switch tabindex="0" role="switch" aria-checked="${on}" aria-label="Întrerupătorul K, ${on ? 'închis' : 'deschis'}. Apasă pentru a comuta.">
        <rect class="pe-switch-hit" x="${sw1 - 12}" y="${yTop - 36}" width="${sw2 - sw1 + 24}" height="50" rx="10" fill="transparent"/>
        <line x1="${sw1}" y1="${yTop}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="#10231f" stroke-width="2.6" stroke-linecap="round" style="transition:all .25s"/>
        <circle cx="${sw1}" cy="${yTop}" r="3.6" class="pe-node"/><circle cx="${sw2}" cy="${yTop}" r="3.6" class="pe-node"/>
        <text x="${(sw1 + sw2) / 2}" y="${yTop - 32}" text-anchor="middle" class="pe-svg-label" font-size="9" font-weight="600">K: ${on ? 'ÎNCHIS' : 'DESCHIS'}</text>
      </g>`;

    // rezistorul de sarcină + voltmetru
    const b = bands(cfg.R);
    const heat = on ? Math.min(1, sol.Pu / Math.max(5, sol.Pmax)) : 0;
    const res = `
      <ellipse cx="${rx}" cy="${yBot}" rx="${44 + heat * 10}" ry="${14 + heat * 8}" fill="#ff5a1f" opacity="${(heat * 0.45).toFixed(2)}" style="filter:blur(6px)"/>
      <path class="pe-wire" d="M${rx - 40},${yBot} V${yBot - 42} H${rx - 13} M${rx + 13},${yBot - 42} H${rx + 40} V${yBot}" stroke="#1f62c9" stroke-width="1.4" style="stroke:#1f62c9"/>
      <circle cx="${rx - 40}" cy="${yBot}" r="3.2" class="pe-node"/><circle cx="${rx + 40}" cy="${yBot}" r="3.2" class="pe-node"/>
      ${meter(rx, yBot - 42, 'V', 'v')}
      <text x="${rx - 18}" y="${yBot - 45}" text-anchor="end" class="pe-svg-label pe-svg-volt" font-size="9.5">U = ${fmt(sol.U, 'V')}</text>
      <rect x="${rx - 32}" y="${yBot - 9}" width="64" height="18" rx="7" fill="#efd5a3" stroke="#a07a3c"/>
      ${b.map((c, i) => `<rect x="${rx - 22 + i * 11 + (i === 3 ? 8 : 0)}" y="${yBot - 9}" width="5" height="18" fill="${c}"/>`).join('')}
      <text x="${rx}" y="${yBot - 14}" text-anchor="middle" class="pe-svg-label" font-size="8.5" font-weight="600">R = ${fmt(cfg.R, 'Ω')}</text>
      <text x="${rx}" y="${yBot + 24}" text-anchor="middle" class="pe-svg-small pe-svg-amp" font-size="8.5">Pᵤ = ${fmt(sol.Pu, 'W')} · η = ${pct(sol.eta)}</text>`;

    const amm = `${meter(xR, 172, 'A', 'a')}
      <text x="${xR - 24}" y="${176}" text-anchor="end" class="pe-svg-label pe-svg-amp" font-size="9.5">${fmt(Math.abs(sol.I), 'A')}</text>`;

    const dirTxt = opts.electron ? 'sens electroni (− → +)' : 'sens convențional (+ → −)';
    const svg = `
      <svg viewBox="0 0 ${G.W} ${G.H}" role="img" aria-label="Schema circuitului: ${n} surse în ${cfg.mode}, rezistor R = ${PE.sig(cfg.R)} ohmi, întrerupător ${on ? 'închis' : 'deschis'}. Curent ${fmt(sol.I, 'A')}, tensiune ${fmt(sol.U, 'V')}, putere utilă ${fmt(sol.Pu, 'W')}.">
        ${wires}
        ${flowSvg}
        ${parts}
        ${sw}${res}${amm}
        <text x="${G.W - 8}" y="${G.H - 6}" text-anchor="end" class="pe-svg-small pe-svg-direction" font-size="8">${dirTxt}</text>
      </svg>`;
    host.innerHTML = svg;

    // reține fazele pentru o animație continuă între re-desenări
    host.querySelectorAll('[data-flow]').forEach((el) => {
      const id = el.getAttribute('data-flow');
      const fp = flowPaths.find((f) => f.id === id);
      const prev = flows.get(id);
      flows.set(id, { el, phase: prev ? prev.phase : 0, v: speedFor(fp.I), dir: opts.electron ? -1 : 1 });
    });
    [...flows.keys()].forEach((k) => { if (!host.querySelector(`[data-flow="${k}"]`)) flows.delete(k); });
    motionOn = opts.motion !== false;
    if (motionOn) startLoop(); else stopLoop();
  }

  /* =========================================================
     Grafice (SVG, cu hover crosshair + tooltip)
     ========================================================= */
  function niceTicks(min, max, count = 5) {
    const span = max - min || 1;
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const out = [];
    for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(+v.toFixed(10));
    return out;
  }

  function lineChart(host, spec) {
    const W = Math.max(280, Math.round(host.clientWidth) || 520), H = spec.height || 220, m = { l: 46, r: 14, t: 14, b: 34 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const xs = spec.xLog
      ? (v) => m.l + ((Math.log10(v) - Math.log10(spec.xMin)) / (Math.log10(spec.xMax) - Math.log10(spec.xMin))) * iw
      : (v) => m.l + ((v - spec.xMin) / (spec.xMax - spec.xMin || 1)) * iw;
    const yMax = spec.yMax, yMin = spec.yMin || 0;
    const ys = (v) => m.t + ih - ((v - yMin) / (yMax - yMin || 1)) * ih;

    const xt = spec.xLog ? [0.1, 1, 10, 100].filter((v) => v >= spec.xMin && v <= spec.xMax) : niceTicks(spec.xMin, spec.xMax, 5);
    const yt = niceTicks(yMin, yMax, 4);

    let g = `<g class="pe-grid">${yt.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${ys(v)}" y2="${ys(v)}"/>`).join('')}</g>`;
    g += `<g class="pe-axis">${yt.map((v) => `<text x="${m.l - 6}" y="${ys(v) + 3}" text-anchor="end">${spec.yFmt ? spec.yFmt(v) : v}</text>`).join('')}
      ${xt.map((v) => `<text x="${xs(v)}" y="${H - m.b + 14}" text-anchor="middle">${spec.xFmt ? spec.xFmt(v) : v}</text>`).join('')}</g>`;
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${ys(yMin)}" y2="${ys(yMin)}" stroke="#9aa6a3"/>`;
    g += `<text class="pe-axis-title" x="${W - m.r}" y="${H - 4}" text-anchor="end">${spec.xLabel}</text>`;
    g += `<text class="pe-axis-title" x="8" y="${m.t + 2}" transform="rotate(-90 8 ${m.t + 2})" text-anchor="end">${spec.yLabel}</text>`;

    if (spec.vline && spec.vline.x >= spec.xMin && spec.vline.x <= spec.xMax) {
      const x = xs(spec.vline.x);
      g += `<line x1="${x}" x2="${x}" y1="${m.t}" y2="${m.t + ih}" stroke="#10231f" stroke-dasharray="3 3" opacity=".55"/>
            <text x="${x + 4}" y="${m.t + 10}" class="pe-axis-title">${spec.vline.label}</text>`;
    }
    spec.series.forEach((s) => {
      const d = s.points.filter((p) => isFinite(p[1])).map((p, i) => `${i ? 'L' : 'M'}${xs(p[0]).toFixed(1)},${ys(PE.clamp(p[1], yMin, yMax)).toFixed(1)}`).join(' ');
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>`;
      if (s.label) {
        const lp = s.points[s.labelAt != null ? s.labelAt : s.points.length - 1];
        g += `<text x="${xs(lp[0]) - 4}" y="${ys(lp[1]) - 6}" text-anchor="end" class="pe-axis-title" style="fill:var(--pe-ink)">${s.label}</text>`;
      }
    });
    (spec.markers || []).forEach((mk) => {
      if (!isFinite(mk.y) || mk.x < spec.xMin || mk.x > spec.xMax) return;
      g += `<circle cx="${xs(mk.x)}" cy="${ys(PE.clamp(mk.y, yMin, yMax))}" r="5" fill="${mk.color}" stroke="#fff" stroke-width="2"/>`;
    });
    g += `<g class="pe-hover" style="display:none"><line y1="${m.t}" y2="${m.t + ih}" stroke="#10231f" opacity=".35"/>${spec.series.map((s) => `<circle r="4.5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`).join('')}</g>`;
    g += `<rect class="pe-hit" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent"/>`;

    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(spec.aria)}">${g}</svg><div class="pe-tip"></div>`;
    const svg = host.querySelector('svg'), tip = host.querySelector('.pe-tip'), hov = host.querySelector('.pe-hover');
    const hit = host.querySelector('.pe-hit');
    const base = spec.series[0].points;
    function move(ev) {
      const r = svg.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * W;
      let best = 0, bd = Infinity;
      base.forEach((p, i) => { const d = Math.abs(xs(p[0]) - px); if (d < bd) { bd = d; best = i; } });
      const x = xs(base[best][0]);
      hov.style.display = '';
      hov.querySelector('line').setAttribute('x1', x); hov.querySelector('line').setAttribute('x2', x);
      hov.querySelectorAll('circle').forEach((c, i) => {
        const p = spec.series[i].points[best];
        c.setAttribute('cx', x); c.setAttribute('cy', ys(PE.clamp(p[1], yMin, yMax)));
      });
      tip.innerHTML = spec.tip(best);
      tip.classList.add('is-on');
      const hr = host.getBoundingClientRect();
      const left = (x / W) * r.width + (r.left - hr.left);
      const tw = tip.offsetWidth;
      tip.style.left = Math.max(4, Math.min(hr.width - tw - 4, left + 12 > hr.width - tw ? left - tw - 12 : left + 12)) + 'px';
      tip.style.top = Math.max(4, ((ev.clientY - hr.top) - 40)) + 'px';
    }
    function leave() { hov.style.display = 'none'; tip.classList.remove('is-on'); }
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', leave);
  }

  PE.Circuit = { render: renderCircuit, bands };
  PE.Charts = { line: lineChart, niceTicks };
})(window);
