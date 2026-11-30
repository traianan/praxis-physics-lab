/* Lecția „Puterea electrică" — aplicația: navigare, laborator, misiuni, export, tur ghidat */
(function (global) {
  'use strict';
  const PE = global.PE;
  const { $, $$, h, icon, fmt, pct, sig, solve, sweep, Sound, esc, clamp } = PE;

  const STORE = 'pe-puterea-electrica-v1';
  const MAX_SRC = 4;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const app = PE.app = {
    root: null,
    cfg: clone(PE.MODULES[0].preset),
    sol: null,
    module: 'm1',
    view: 'module',
    labTab: 'circuit',
    selected: 0,
    electron: false,
    recording: false,
    samples: [],
    recStart: 0,
    prefs: { sound: false, motion: true, board: false, scale: 1 },
    progress: { done: {}, missions: {}, quizBest: null },
  };

  /* ---------------- Persistență ---------------- */
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE) || '{}');
      if (s.prefs) Object.assign(app.prefs, s.prefs);
      if (s.progress) Object.assign(app.progress, s.progress);
    } catch (e) { /* stocare indisponibilă */ }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ prefs: app.prefs, progress: app.progress })); } catch (e) { /* ignorat */ }
  }
  function emit(name, detail) { app.root.dispatchEvent(new CustomEvent('pe:' + name, { bubbles: true, detail })); }

  /* ---------------- Toast ---------------- */
  app.toast = function (msg, ico = 'check') {
    const box = $('.pe-toasts', app.root);
    const t = h(`<div class="pe-toast" role="status">${icon(ico)}<span>${msg}</span></div>`);
    box.appendChild(t);
    setTimeout(() => t.remove(), 3300);
  };

  /* ---------------- Control slider + / − (touch) ---------------- */
  function gran(v, kind) {
    if (kind === 'E') return 0.5;
    if (v < 0.1) return 0.01;
    if (v < 1) return 0.05;
    if (v < 10) return 0.1;
    return kind === 'r' ? 0.5 : 1;
  }
  function snap(v, kind, min, max) {
    const g = gran(v, kind);
    return clamp(+(Math.round(v / g) * g).toFixed(3), min, max);
  }
  function control({ label, unit, min, max, log, kind, value, onInput }) {
    const toT = (v) => (log ? (Math.log(v / min) / Math.log(max / min)) * 1000 : ((v - min) / (max - min)) * 1000);
    const fromT = (t) => (log ? min * Math.pow(max / min, t / 1000) : min + (t / 1000) * (max - min));
    const id = 'pe-c' + Math.random().toString(36).slice(2, 8);
    const el = h(`
      <div class="pe-ctl">
        <div class="pe-ctl-top"><label for="${id}">${label}</label><output for="${id}"></output></div>
        <div class="pe-ctl-row">
          <button type="button" aria-label="Scade ${esc(label)}">−</button>
          <input id="${id}" type="range" min="0" max="1000" step="1">
          <button type="button" aria-label="Crește ${esc(label)}">+</button>
        </div>
        <div class="pe-ctl-range"><span>${sig(min)} ${unit}</span><span>${sig(max)} ${unit}</span></div>
      </div>`);
    const input = $('input', el), out = $('output', el);
    const [minus, plus] = $$('button', el);
    let cur = value;
    function show(v) {
      cur = v;
      out.textContent = sig(v) + ' ' + unit;
      const t = toT(v);
      input.value = String(Math.round(t));
      input.style.setProperty('--fill', (t / 10).toFixed(1) + '%');
      input.setAttribute('aria-valuetext', sig(v) + ' ' + unit);
    }
    input.addEventListener('input', () => {
      const v = snap(fromT(+input.value), kind, min, max);
      if (v !== cur) { show(v); onInput(v); Sound.tick(); }
      else input.style.setProperty('--fill', (+input.value / 10).toFixed(1) + '%');
    });
    input.addEventListener('change', () => show(cur));
    function bump(dir) {
      const g = gran(dir > 0 ? cur : cur - 1e-9, kind);
      const v = snap(cur + dir * g, kind, min, max);
      if (v !== cur) { show(v); onInput(v); Sound.click(); }
    }
    // apăsare lungă = repetare (util pe touch)
    [[minus, -1], [plus, 1]].forEach(([b, d]) => {
      let tmr, rep;
      const stop = () => { clearTimeout(tmr); clearInterval(rep); };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); bump(d); tmr = setTimeout(() => { rep = setInterval(() => bump(d), 70); }, 380); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, stop));
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bump(d); } });
    });
    show(value);
    el.set = show;
    return el;
  }

  /* ---------------- Întrebare cu variante (comună) ---------------- */
  PE.renderMCQ = function (host, item, onDone) {
    const keys = 'ABCD';
    host.innerHTML = `<div class="pe-check-q">${item.q}</div>
      <div class="pe-opts">${item.opts.map((o, i) => `<button type="button" class="pe-opt" data-i="${i}"><span class="pe-key">${keys[i]}</span><span>${o}</span></button>`).join('')}</div>
      <div class="pe-fb" role="status" aria-live="polite"></div>`;
    const fb = $('.pe-fb', host);
    $$('.pe-opt', host).forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.i;
      const ok = i === item.correct;
      if (ok) {
        $$('.pe-opt', host).forEach((x) => (x.disabled = true));
        b.classList.add('is-right');
        fb.className = 'pe-fb is-ok';
        fb.innerHTML = '<b>Corect!</b> ' + item.expl;
        Sound.correct();
      } else {
        b.classList.add('is-wrong'); b.disabled = true;
        fb.className = 'pe-fb is-bad';
        fb.innerHTML = '<b>Mai încearcă.</b> Recitește formula din „Teorie pe scurt" sau testează valorile în laborator.';
        Sound.wrong();
      }
      onDone && onDone(ok);
    }));
  };

  /* ---------------- Schelet ---------------- */
  function shell() {
    const tabs = PE.MODULES.map((m, i) => `
      <button class="pe-modtab" role="tab" id="pe-tab-${m.id}" data-mod="${m.id}" aria-selected="false" aria-controls="pe-modpanel">
        <span class="pe-num-badge">${i + 1}</span>${m.tab}</button>`).join('');
    return `
    <div class="pe-wrap">
      <header class="pe-hero">
        <h1>Puterea electrică</h1>
        <p>Energie și putere, efect Joule, bilanțul puterilor, transfer maxim, randament și grupări de surse; calculator, aplicații, glosar și test interactiv — 7 module</p>
      </header>
      <div class="pe-shell">
        <div class="pe-toolbar">
          <div role="group" aria-label="Secțiuni">
            <button class="pe-btn is-active" data-view="module">${icon('flask')}<span>Laborator interactiv</span></button>
            <button class="pe-btn" data-view="guide">${icon('book')}<span>Ghid și formule</span></button>
            <button class="pe-btn" data-view="gloss">${icon('library')}<span>Dicționar</span></button>
          </div>
          <div>
            <button class="pe-btn" data-act="missions" aria-haspopup="dialog">${icon('target')}<span>Misiuni: <b data-mcount>0/6</b></span></button>
            <button class="pe-btn" data-act="tour">${icon('compass')}<span>Tur ghidat</span></button>
            <button class="pe-btn" data-act="sound" aria-pressed="true">${icon('volume')}<span class="pe-lbl-long">Sunet activ</span></button>
            <button class="pe-btn" data-act="prefs" aria-haspopup="dialog">${icon('sliders')}<span class="pe-lbl-long">Preferințe laborator</span></button>
          </div>
        </div>
        <nav class="pe-modtabs" role="tablist" aria-label="Modulele lecției">${tabs}</nav>
        <div class="pe-progress"><span>Progres lecție</span><div class="pe-progress-bar"><i></i></div><span data-prog>0/7</span></div>

        <section id="pe-modpanel" data-viewpanel="module" role="tabpanel">
          <div class="pe-lab" data-kind="lab"></div>
          <div class="pe-view" data-kind="calc" hidden></div>
          <div class="pe-view" data-kind="examples" hidden></div>
          <div class="pe-view" data-kind="quiz" hidden></div>
        </section>
        <section class="pe-view" data-viewpanel="guide" hidden></section>
        <section class="pe-view" data-viewpanel="gloss" hidden></section>
      </div>
    </div>
    <div class="pe-pop" data-pop="missions" role="dialog" aria-label="Misiuni" hidden></div>
    <div class="pe-pop" data-pop="prefs" role="dialog" aria-label="Preferințe laborator" hidden></div>
    <div class="pe-toasts" aria-live="polite"></div>`;
  }

  /* ---------------- Laborator ---------------- */
  function labHTML() {
    return `
      <aside class="pe-side" aria-label="Comenzi pentru circuit">
        <div class="pe-h3">Gruparea surselor</div>
        <div class="pe-seg" role="group" aria-label="Gruparea surselor">
          <button type="button" data-mode="serie">Serie</button>
          <button type="button" data-mode="paralel">Paralel</button>
        </div>
        <div class="pe-h3"><span>Surse electrice (<span data-l="nsrc">1</span>/${MAX_SRC})</span>
          <button class="pe-btn pe-btn--sm" data-act="add">${icon('plus')}Adaugă sursă</button></div>
        <div class="pe-sources" data-l="sources"></div>

        <div data-l="rctl" style="margin-top:12px"></div>
        <button class="pe-btn pe-btn--block" data-act="toggleK" style="margin-top:12px">${icon('power')}<span>Închide întrerupătorul K</span></button>
      </aside>

      <div class="pe-workspace">
      <div class="pe-main">
        <div class="pe-subbar">
          <div role="tablist" aria-label="Vizualizare laborator">
            <button class="pe-btn" role="tab" data-labtab="circuit">${icon('circuit')}Circuit și măsurători</button>
            <button class="pe-btn" role="tab" data-labtab="charts">${icon('chart')}Grafice P(R), η(R), U(I)</button>
          </div>
          <div>
            <button class="pe-btn pe-btn--rec" data-act="rec" aria-pressed="false"><span class="pe-dot"></span><span data-l="reclbl">Înregistrează</span></button>
            <button class="pe-btn" data-act="csv">${icon('file')}CSV</button>
            <button class="pe-btn" data-act="json">${icon('file')}JSON</button>
          </div>
        </div>

        <div class="pe-panel" data-labpanel="circuit">
          <div class="pe-panel-head">
            <div>
              <h3>${icon('flask')}Schema circuitului și măsurători în timp real</h3>
              <p>Apasă pe întrerupătorul K direct pe schemă sau modifică parametrii surselor din panou. Apasă pe o sursă pentru a o selecta.</p>
            </div>
            <div class="pe-seg" role="group" aria-label="Sensul curentului" style="min-width:230px">
              <button type="button" data-dir="conv" aria-pressed="true">Sens convențional<br><small>(+ → −)</small></button>
              <button type="button" data-dir="elec" aria-pressed="false">Flux electroni<br><small>(− → +)</small></button>
            </div>
          </div>
          <div class="pe-metrics" data-l="metrics"></div>
          <div class="pe-stage"><div data-l="svg"></div></div>
          <div class="pe-flowbar" aria-label="Fluxul de putere">
            <div class="pe-h3" style="margin-top:0"><span>Fluxul de putere</span><span data-l="ptot" style="text-transform:none;letter-spacing:0;font-family:var(--pe-num)"></span></div>
            <div class="pe-flowbar-track"><div class="pe-fb-u" data-l="fbu"></div><div class="pe-fb-l" data-l="fbl"></div></div>
            <div class="pe-flowbar-legend">
              <span><i class="pe-sw" style="background:var(--pe-s-useful)"></i>Putere utilă Pᵤ = U·I (în R)</span>
              <span><i class="pe-sw" style="background:var(--pe-s-loss)"></i>Pierderi în surse P<sub>int</sub> = Σ rₖ·Iₖ²</span>
            </div>
          </div>
          <div class="pe-insight" aria-live="polite">${icon('info')}<div data-l="insight"></div></div>
        </div>

        <div class="pe-panel" data-labpanel="charts" hidden>
          <div class="pe-panel-head"><div>
            <h3>${icon('chart')}Grafice și caracteristici</h3>
            <p>Curbele se recalculează pentru sursele curente. Punctul marcat este punctul de funcționare (R ales). Atinge sau trece cu mouse-ul peste grafic pentru valori.</p>
          </div></div>
          <div class="pe-charts">
            <div class="pe-chart pe-chart--wide">
              <h4>Puterile în funcție de rezistența de sarcină — P(R)</h4>
              <div class="pe-legend">
                <span><i style="background:var(--pe-s-useful)"></i>Pᵤ utilă</span>
                <span><i style="background:var(--pe-s-loss)"></i>P<sub>int</sub> pierdută</span>
                <span><i style="background:var(--pe-s-total);height:0;border-top:2px dashed var(--pe-s-total)"></i>Pₜ totală</span>
              </div>
              <div data-chart="p"></div>
            </div>
            <div class="pe-chart">
              <h4>Randamentul — η(R)</h4>
              <div class="pe-chart-sub">η = Pᵤ / Pₜ (= R/(R + rₑ) fără curenți de circulație)</div>
              <div data-chart="eta"></div>
            </div>
            <div class="pe-chart">
              <h4>Caracteristica externă — U(I)</h4>
              <div class="pe-chart-sub">U = Eₑ − rₑ·I</div>
              <div data-chart="ui"></div>
            </div>
          </div>
          <button class="pe-btn pe-table-toggle" data-act="table" aria-expanded="false">${icon('eye')}Arată tabelul valorilor</button>
          <div data-l="table" hidden></div>
        </div>
      </div>
      <details class="pe-acc pe-module-context" data-l="theorybox">
        <summary>Obiectiv, teorie și verificare</summary>
        <div class="pe-module-context-body">
          <h2>${icon('book')}<span data-l="heading"></span></h2>
          <p class="pe-lead" data-l="lead"></p>
          <div class="pe-goal"><b>Obiectiv:</b> <span data-l="goal"></span></div>
          <div class="pe-prose" data-l="theory"></div>
          <div class="pe-module-extras">
            <div class="pe-h3">Valori uzuale (repere rapide)</div>
            <div class="pe-presets">${PE.PRESETS.map((p, i) => `<button class="pe-btn" data-preset="${i}">${p.label}</button>`).join('')}</div>
            <div class="pe-check" data-l="check"></div>
          </div>
          <button class="pe-btn pe-btn--primary" data-act="next"><span>Modulul următor</span>${icon('arrowR')}</button>
        </div>
      </details>
      </div>`;
  }

  function buildLab() {
    const lab = $('[data-kind="lab"]', app.root);
    lab.innerHTML = labHTML();
    const sidebar = $('.pe-side', lab);
    const sidebarHeadings = $$('.pe-h3', sidebar);
    sidebarHeadings[0]?.setAttribute('data-board-role', 'grouping-heading');
    sidebarHeadings[1]?.setAttribute('data-board-role', 'sources-heading');
    const presetsHeading = $('.pe-module-extras > .pe-h3', lab);
    const presets = $('.pe-presets', lab);
    const check = $('.pe-check', lab);
    if (presetsHeading && presets && check) {
      const extras = document.createElement('section');
      extras.className = 'pe-board-secondary';
      extras.dataset.boardSecondary = '';
      extras.innerHTML = '<button type="button" class="pe-board-secondary-toggle" data-board-secondary-toggle aria-expanded="false">Valori uzuale și verificare<span aria-hidden="true">+</span></button><div class="pe-board-secondary-body" hidden></div>';
      extras.querySelector('.pe-board-secondary-body').append(presetsHeading, presets, check);
      $('.pe-module-extras', lab).append(extras);
    }
    const rctl = control({
      label: 'Rezistența de sarcină (R)', unit: 'Ω', min: 0.1, max: 250, log: true, kind: 'R', value: app.cfg.R,
      onInput: (v) => { app.cfg.R = v; update(); },
    });
    $('[data-l="rctl"]', lab).appendChild(rctl);
    app.rctl = rctl;

    lab.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.mode) { setMode(b.dataset.mode); }
      else if (b.dataset.dir) { app.electron = b.dataset.dir === 'elec'; Sound.click(); syncDir(); update(); }
      else if (b.dataset.labtab) { setLabTab(b.dataset.labtab); }
      else if (b.dataset.preset != null) { applyCfg(PE.PRESETS[+b.dataset.preset].cfg); app.toast('Reper încărcat: ' + PE.PRESETS[+b.dataset.preset].label, 'zap'); }
      else switch (b.dataset.act) {
        case 'add': addSource(); break;
        case 'toggleK': toggleK(); break;
        case 'rec': toggleRec(); break;
        case 'csv': exportCSV(); break;
        case 'json': exportJSON(); break;
        case 'table': toggleTable(b); break;
        case 'next': gotoNext(); break;
      }
    });
    const svgHost = $('[data-l="svg"]', lab);
    svgHost.addEventListener('click', (e) => {
      if (e.target.closest('[data-switch]')) toggleK();
      const g = e.target.closest('[data-src]');
      if (g) selectSource(+g.dataset.src);
    });
    svgHost.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('[data-switch]')) { e.preventDefault(); toggleK(); setTimeout(() => $('[data-switch]', svgHost)?.focus(), 0); }
      const g = e.target.closest('[data-src]');
      if (g) { e.preventDefault(); selectSource(+g.dataset.src); }
    });
  }

  function syncDir() {
    $$('[data-dir]', app.root).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.dir === 'elec') === app.electron)));
  }

  function renderSources() {
    const list = $('[data-l="sources"]', app.root);
    list.innerHTML = '';
    app.cfg.sources.forEach((s, i) => {
      const card = h(`<div class="pe-src" data-card="${i}">
        <div class="pe-src-head"><b>G${i + 1}</b>
          <button type="button" class="pe-src-select" data-select aria-pressed="${app.selected === i}" aria-label="${app.selected === i ? 'Activă' : 'Alege'} — Selectează sursa G${i + 1} pentru editare">${app.selected === i ? 'Activă' : 'Alege'}</button>
          <div class="pe-actions">
            <button class="pe-icon-btn" data-rev aria-pressed="${s.rev}" title="Inversează polaritatea (opoziție)" aria-label="Inversează polaritatea sursei G${i + 1}">${icon('swap')}</button>
            <button class="pe-icon-btn" data-del title="Elimină sursa" aria-label="Elimină sursa G${i + 1}" ${app.cfg.sources.length < 2 ? 'disabled style="opacity:.4"' : ''}>${icon('trash')}</button>
          </div>
        </div></div>`);
      card.classList.toggle('is-expanded', app.selected === i);
      card.appendChild(control({ label: 'T.e.m. (E)', unit: 'V', min: 1, max: 24, kind: 'E', value: s.E, onInput: (v) => { s.E = v; update(); } }));
      card.appendChild(control({ label: 'Rez. internă (r)', unit: 'Ω', min: 0.01, max: 20, log: true, kind: 'r', value: s.r, onInput: (v) => { s.r = v; update(); } }));
      $('[data-select]', card).addEventListener('click', () => {
        app.selected = i;
        Sound.click(); renderSources(); update();
      });
      $('[data-rev]', card).addEventListener('click', (e) => {
        s.rev = !s.rev; e.currentTarget.setAttribute('aria-pressed', String(s.rev)); Sound.click(); update();
      });
      $('[data-del]', card).addEventListener('click', () => {
        if (app.cfg.sources.length < 2) return;
        app.cfg.sources.splice(i, 1); app.selected = null; Sound.click(); renderSources(); update();
      });
      list.appendChild(card);
    });
    $('[data-l="nsrc"]', app.root).textContent = app.cfg.sources.length;
    $('[data-act="add"]', app.root).disabled = app.cfg.sources.length >= MAX_SRC;
  }

  function addSource() {
    if (app.cfg.sources.length >= MAX_SRC) return;
    const last = app.cfg.sources[app.cfg.sources.length - 1];
    app.cfg.sources.push({ E: last.E, r: last.r, rev: false });
    Sound.click();
    renderSources(); update();
    const list = $('[data-l="sources"]', app.root);
    list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }
  function selectSource(i) {
    app.selected = i;
    Sound.click();
    renderSources();
    update();
    const card = $(`[data-card="${i}"]`, app.root);
    if (card && app.selected === i) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      card.classList.remove('pe-flash'); void card.offsetWidth; card.classList.add('pe-flash');
    }
  }
  function setMode(mode) {
    if (app.cfg.mode === mode) return;
    app.cfg.mode = mode; Sound.click(); update();
    app.toast(mode === 'serie' ? 'Grupare serie: t.e.m.-urile și rezistențele interne se adună.' : 'Grupare paralel: rₑ scade, Eₑ se calculează cu teorema lui Millman.', 'info');
  }
  function toggleK() {
    app.cfg.closed = !app.cfg.closed;
    app.cfg.closed ? Sound.switchOn() : Sound.switchOff();
    update();
  }
  function applyCfg(cfg) {
    app.cfg = clone(cfg);
    app.selected = 0;
    renderSources();
    app.rctl.set(app.cfg.R);
    update();
  }
  app.loadPreset = function (cfg, tab) {
    const firstLab = PE.MODULES.find((m) => m.kind === 'lab' && (m.preset.mode === cfg.mode)) || PE.MODULES[0];
    setModule(cfg.mode === 'paralel' ? 'm4' : firstLab.id, true);
    applyCfg(cfg);
    if (tab) setLabTab(tab);
    app.root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    app.toast('Datele exemplului au fost încărcate în laborator.', 'flask');
  };

  function setLabTab(t) {
    app.labTab = t;
    $$('[data-labtab]', app.root).forEach((b) => { b.classList.toggle('is-active', b.dataset.labtab === t); b.setAttribute('aria-selected', String(b.dataset.labtab === t)); });
    $$('[data-labpanel]', app.root).forEach((p) => (p.hidden = p.dataset.labpanel !== t));
    Sound.click();
    update();
  }

  /* ---------------- Actualizare ---------------- */
  let raf = 0;
  function update() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; doUpdate(); });
  }
  app.update = update;

  function doUpdate() {
    const cfg = app.cfg, sol = app.sol = solve(cfg);
    const r = app.root;
    $$('[data-mode]', r).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === cfg.mode)));
    const kb = $('[data-act="toggleK"] span', r);
    if (kb) kb.textContent = cfg.closed ? 'Deschide întrerupătorul K' : 'Închide întrerupătorul K';

    if (app.labTab === 'circuit') {
      PE.Circuit.render($('[data-l="svg"]', r), cfg, sol, { electron: app.electron, selected: app.selected, motion: app.prefs.motion });
      renderMetrics(sol);
      renderFlowbar(sol);
      $('[data-l="insight"]', r).innerHTML = insight(cfg, sol);
    } else {
      renderCharts(cfg, sol);
    }
    checkMissions(sol);
    if (app.recording) record(sol);
  }

  function renderMetrics(s) {
    const box = $('[data-l="metrics"]', app.root);
    const html = `
      <div class="pe-metric"><div class="pe-metric-label">Eₑ / U la borne</div>
        <div class="pe-metric-val">${fmt(s.Ee, 'V')}</div><div class="pe-metric-val pe-c-volt" style="font-size:1em">U = ${fmt(s.U, 'V')}</div></div>
      <div class="pe-metric"><div class="pe-metric-label">Rezistența de sarcină</div>
        <div class="pe-metric-val">${fmt(s.R, 'Ω')}</div><div class="pe-metric-sub">rₑ = ${fmt(s.re, 'Ω')}</div></div>
      <div class="pe-metric"><div class="pe-metric-label">Curent (I)</div>
        <div class="pe-metric-val pe-c-amp">${fmt(s.I, 'A')}</div><div class="pe-metric-sub">I<sub>sc</sub> = ${fmt(s.Isc, 'A')}</div></div>
      <div class="pe-metric"><div class="pe-metric-label">Putere &amp; randament</div>
        <div class="pe-metric-val pe-c-amp">${fmt(s.Pu, 'W')}</div><div class="pe-metric-sub">Pₜ = ${fmt(s.Pgen, 'W')} · η = ${pct(s.eta)}</div></div>`;
    box.innerHTML = html;
  }

  function renderFlowbar(s) {
    const u = Math.max(0, s.Pu), l = Math.max(0, s.Ploss), tot = u + l;
    const fu = $('[data-l="fbu"]', app.root), fl = $('[data-l="fbl"]', app.root);
    $('[data-l="ptot"]', app.root).textContent = tot > 1e-6 ? `Pₜ = ${fmt(s.Pgen, 'W')} = ${fmt(u, 'W')} + ${fmt(l, 'W')}` : 'nu se transferă putere';
    fu.style.flexGrow = tot > 1e-6 ? u : 0;
    fl.style.flexGrow = tot > 1e-6 ? l : 0;
    fu.style.display = u > 1e-6 ? '' : 'none';
    fl.style.display = l > 1e-6 ? '' : 'none';
    fu.style.borderRadius = l > 1e-6 ? '8px 0 0 8px' : '8px';
    fl.style.borderRadius = u > 1e-6 ? '0 8px 8px 0' : '8px';
    fu.textContent = u / (tot || 1) > 0.18 ? `Pᵤ ${fmt(u, 'W')} (${pct(u / tot)})` : '';
    fl.textContent = l / (tot || 1) > 0.18 ? `Pᵢₙₜ ${fmt(l, 'W')} (${pct(l / tot)})` : '';
  }

  function insight(cfg, s) {
    const unequal = cfg.mode === 'paralel' && s.branches.some((b) => Math.abs(b.I - s.branches[0].I) > 1e-3);
    if (!cfg.closed) {
      let t = `<b>Circuit deschis:</b> I = 0, deci P<sub>u</sub> = 0. Voltmetrul indică t.e.m. echivalentă: U = Eₑ = ${fmt(s.Ee, 'V')}. Închide K pentru a transfera putere.`;
      if (s.Ploss > 1e-4) t += ` <br><b>Atenție:</b> sursele din paralel au t.e.m. diferite, deci între ele circulă curent și se pierd ${fmt(s.Ploss, 'W')} chiar fără consumator!`;
      return t;
    }
    if (Math.abs(s.Ee) < 1e-6) return '<b>T.e.m.-urile se anulează</b> (surse egale în opoziție): nu circulă curent prin R.';
    if (s.Ee < 0) return '<b>Sursa netă este inversată</b> (opoziție): curentul circulă în sens invers, dar puterea pe R este tot I²·R.';
    const ratio = s.R / s.re;
    let t;
    if (Math.abs(ratio - 1) <= 0.05) t = `<b>Transfer maxim de putere!</b> R ≈ rₑ, deci Pᵤ = Eₑ²/(4rₑ) = ${fmt(s.Pmax, 'W')}, iar randamentul este doar ${pct(s.eta)}.`;
    else if (ratio < 1) t = `<b>R &lt; rₑ:</b> curent mare (${fmt(s.I, 'A')}), dar ${pct(s.Ploss / s.Pgen)} din putere se pierde în surse. Pᵤ este ${pct(s.Pu / s.Pmax)} din maximul posibil (${fmt(s.Pmax, 'W')} la R = ${fmt(s.re, 'Ω')}).`;
    else t = `<b>R &gt; rₑ:</b> randament ${pct(s.eta)}, iar Pᵤ este ${pct(s.Pu / s.Pmax)} din maximul de ${fmt(s.Pmax, 'W')} (atins la R = ${fmt(s.re, 'Ω')}).`;
    if (unequal) t += ' Sursele din paralel nu sunt identice, deci curenții de ramură diferă (vezi Iₖ pe schemă).';
    if (cfg.sources.some((x) => x.rev) && cfg.mode === 'serie') t += ' O sursă în opoziție <b>absoarbe</b> putere (se „încarcă").';
    return t;
  }

  /* ---------------- Grafice ---------------- */
  // capăt de axă „rotund" care cuprinde sigur valoarea maximă
  function niceMax(v) {
    const t = PE.Charts.niceTicks(0, v, 4), step = t[1] - t[0] || v;
    return Math.ceil((v * 1.02) / step) * step;
  }
  function renderCharts(cfg, s) {
    const data = sweep(cfg, 0.1, 250, 140);
    const xFmt = (v) => (v < 1 ? v : v.toFixed(0));
    const pMax = Math.max(1e-6, ...data.map((d) => Math.max(d.Pgen, d.Pu, d.Ploss)));
    const yMaxP = niceMax(pMax);
    const rowTip = (i) => {
      const d = data[i];
      return `R = <b>${fmt(d.R, 'Ω')}</b><br>Pᵤ = <b>${fmt(d.Pu, 'W')}</b> · P<sub>int</sub> = <b>${fmt(d.Ploss, 'W')}</b><br>Pₜ = <b>${fmt(d.Pgen, 'W')}</b> · η = <b>${pct(d.eta)}</b>`;
    };
    const cur = solve(Object.assign({}, cfg, { closed: true }));
    PE.Charts.line($('[data-chart="p"]', app.root), {
      aria: `Graficul puterilor în funcție de R. Puterea utilă maximă ${fmt(s.Pmax, 'W')} la R = ${fmt(s.re, 'Ω')}.`,
      xLog: true, xMin: 0.1, xMax: 250, yMin: 0, yMax: yMaxP, xLabel: 'R (Ω, scară logaritmică)', yLabel: 'P (W)', xFmt,
      yFmt: (v) => sig(v, 2),
      vline: { x: s.re, label: 'R = rₑ' },
      series: [
        { name: 'Pu', color: '#00897b', points: data.map((d) => [d.R, d.Pu]) },
        { name: 'Pint', color: '#d9480f', points: data.map((d) => [d.R, d.Ploss]) },
        { name: 'Pt', color: '#3b5bdb', dash: '6 4', points: data.map((d) => [d.R, d.Pgen]) },
      ],
      markers: [{ x: cfg.R, y: cur.Pu, color: '#00897b' }],
      tip: rowTip, height: 230,
    });
    PE.Charts.line($('[data-chart="eta"]', app.root), {
      aria: `Graficul randamentului în funcție de R. Randamentul curent ${pct(cur.eta)}.`,
      xLog: true, xMin: 0.1, xMax: 250, yMin: 0, yMax: 100, xLabel: 'R (Ω)', yLabel: 'η (%)', xFmt,
      yFmt: (v) => v + '%',
      vline: { x: s.re, label: '50%' },
      series: [{ name: 'eta', color: '#3b5bdb', points: data.map((d) => [d.R, Math.max(0, d.eta * 100)]) }],
      markers: [{ x: cfg.R, y: cur.eta * 100, color: '#3b5bdb' }],
      tip: (i) => `R = <b>${fmt(data[i].R, 'Ω')}</b><br>η = <b>${pct(data[i].eta)}</b>`,
    });
    const Isc = Math.abs(s.Isc), Ee = s.Ee;
    const N = 60;
    const ui = Array.from({ length: N + 1 }, (_, i) => { const I = (Isc * i) / N; return [I, Ee - s.re * I * Math.sign(Ee || 1)]; });
    const uMax = niceMax(Math.max(1, Math.abs(Ee)));
    PE.Charts.line($('[data-chart="ui"]', app.root), {
      aria: `Caracteristica externă U de I: de la ${fmt(Ee, 'V')} în gol la zero în scurtcircuit (${fmt(Isc, 'A')}).`,
      xMin: 0, xMax: Isc || 1, yMin: 0, yMax: uMax, xLabel: 'I (A)', yLabel: 'U (V)',
      xFmt: (v) => sig(v, 2), yFmt: (v) => sig(v, 2),
      series: [{ name: 'U', color: '#1f62c9', points: ui.map((p) => [p[0], Math.abs(p[1])]) }],
      markers: [{ x: Math.abs(cur.I), y: Math.abs(cur.U), color: '#c23b0a' }],
      tip: (i) => `I = <b>${fmt(ui[i][0], 'A')}</b><br>U = <b>${fmt(Math.abs(ui[i][1]), 'V')}</b><br>Pᵤ = U·I = <b>${fmt(Math.abs(ui[i][0] * ui[i][1]), 'W')}</b>`,
    });
    const tb = $('[data-l="table"]', app.root);
    if (!tb.hidden) tb.innerHTML = tableHTML(cfg, s);
  }

  function tableHTML(cfg, s) {
    const Rs = [0.1, 0.5, 1, 2, 5, 10, 20, 50, 100, 250, cfg.R, s.re].filter((v, i, a) => v >= 0.1 && v <= 250 && a.findIndex((x) => Math.abs(x - v) < 1e-9) === i).sort((a, b) => a - b);
    const rows = Rs.map((R) => {
      const d = solve(Object.assign({}, cfg, { closed: true }), R);
      const hi = Math.abs(R - cfg.R) < 1e-9 ? 'is-hi' : '';
      const tag = Math.abs(R - s.re) < 1e-9 ? ' (= rₑ)' : Math.abs(R - cfg.R) < 1e-9 ? ' (curent)' : '';
      return `<tr class="${hi}"><td>${sig(R)} Ω${tag}</td><td>${fmt(d.I, 'A')}</td><td>${fmt(d.U, 'V')}</td><td>${fmt(d.Pu, 'W')}</td><td>${fmt(d.Ploss, 'W')}</td><td>${fmt(d.Pgen, 'W')}</td><td>${pct(d.eta)}</td></tr>`;
    }).join('');
    return `<div class="pe-table-wrap"><table class="pe-table"><caption class="pe-sr">Valorile mărimilor pentru diferite rezistențe de sarcină</caption>
      <thead><tr><th>R</th><th>I</th><th>U</th><th>Pᵤ</th><th>P<sub>int</sub></th><th>Pₜ</th><th>η</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function toggleTable(b) {
    const tb = $('[data-l="table"]', app.root);
    tb.hidden = !tb.hidden;
    b.setAttribute('aria-expanded', String(!tb.hidden));
    b.lastChild.textContent = tb.hidden ? 'Arată tabelul valorilor' : 'Ascunde tabelul';
    if (!tb.hidden) tb.innerHTML = tableHTML(app.cfg, app.sol);
  }

  /* ---------------- Înregistrare și export ---------------- */
  let lastRec = 0, lastKey = '';
  function sampleOf(s) {
    const c = app.cfg;
    return {
      t_s: +((performance.now() - app.recStart) / 1000).toFixed(2),
      grupare: c.mode, n_surse: c.sources.length,
      surse: c.sources.map((x, i) => `G${i + 1}:${x.rev ? '-' : ''}${x.E}V/${x.r}Ω`).join(' '),
      K: c.closed ? 'inchis' : 'deschis',
      R_ohm: +c.R.toFixed(4), Ee_V: +s.Ee.toFixed(4), re_ohm: +s.re.toFixed(4),
      I_A: +s.I.toFixed(5), U_V: +s.U.toFixed(4), Pu_W: +s.Pu.toFixed(5), Pint_W: +s.Ploss.toFixed(5),
      Pt_W: +s.Pgen.toFixed(5), randament_pct: +(s.eta * 100).toFixed(2), Pmax_W: +s.Pmax.toFixed(5),
    };
  }
  function record(s) {
    const now = performance.now();
    const smp = sampleOf(s);
    const key = JSON.stringify(Object.assign({}, smp, { t_s: 0 }));
    if (key === lastKey || now - lastRec < 150) return;
    lastKey = key; lastRec = now;
    app.samples.push(smp);
    $('[data-l="reclbl"]', app.root).textContent = `Înregistrare (${app.samples.length})`;
  }
  function toggleRec() {
    app.recording = !app.recording;
    const b = $('[data-act="rec"]', app.root);
    b.setAttribute('aria-pressed', String(app.recording));
    Sound.rec();
    if (app.recording) {
      app.samples = []; app.recStart = performance.now(); lastKey = '';
      app.toast('Înregistrare pornită: fiecare modificare a circuitului este salvată.', 'rec');
      record(app.sol);
    } else {
      $('[data-l="reclbl"]', app.root).textContent = `Înregistrează (${app.samples.length})`;
      app.toast(`Înregistrare oprită: ${app.samples.length} măsurători. Exportă-le în CSV sau JSON.`, 'file');
    }
  }
  function exportRows() {
    if (app.samples.length) return { kind: 'masuratori', rows: app.samples };
    // fără înregistrare: baleiaj R pentru configurația curentă
    const rows = sweep(app.cfg, 0.1, 250, 60).map((d) => {
      const smp = sampleOf(d); delete smp.t_s; smp.K = 'inchis'; smp.R_ohm = +d.R.toFixed(4); return smp;
    });
    return { kind: 'baleiaj_R', rows };
  }
  function stamp() { return new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'); }
  function exportCSV() {
    const { kind, rows } = exportRows();
    const cols = Object.keys(rows[0]);
    const q = (v) => (typeof v === 'string' && /[",;\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const csv = '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => q(r[c])).join(','))].join('\n');
    PE.download(`puterea-electrica-${kind}-${stamp()}.csv`, csv, 'text/csv;charset=utf-8');
    exported(kind, rows.length, 'CSV');
  }
  function exportJSON() {
    const { kind, rows } = exportRows();
    const s = app.sol;
    const doc = {
      lectie: 'Puterea electrică', generat: new Date().toISOString(), tip_date: kind,
      configuratie: { grupare: app.cfg.mode, K: app.cfg.closed ? 'inchis' : 'deschis', R_ohm: app.cfg.R, surse: app.cfg.sources.map((x, i) => ({ id: 'G' + (i + 1), E_V: x.E, r_ohm: x.r, inversata: x.rev })) },
      stare_curenta: { Ee_V: s.Ee, re_ohm: s.re, I_A: s.I, U_V: s.U, Pu_W: s.Pu, Pint_W: s.Ploss, Pt_W: s.Pgen, randament: s.eta, Pmax_W: s.Pmax, R_optim_ohm: s.Ropt, curenti_ramura_A: s.branches.map((b) => b.I) },
      date: rows,
    };
    PE.download(`puterea-electrica-${kind}-${stamp()}.json`, JSON.stringify(doc, null, 2), 'application/json');
    exported(kind, rows.length, 'JSON');
  }
  function exported(kind, n, f) {
    Sound.click();
    app.toast(kind === 'masuratori' ? `${n} măsurători exportate în ${f}.` : `Nu ai înregistrări: s-a exportat baleiajul P(R) (${n} puncte) în ${f}.`, 'file');
    completeMission('export');
    emit('export', { format: f, kind, rows: n });
  }

  /* ---------------- Misiuni ---------------- */
  function completeMission(id) {
    if (app.progress.missions[id]) return;
    app.progress.missions[id] = true; save();
    const m = PE.MISSIONS.find((x) => x.id === id);
    Sound.mission();
    app.toast('Misiune îndeplinită: ' + m.text, 'trophy');
    renderMissions(); emit('mission', { id });
  }
  function checkMissions(s) {
    PE.MISSIONS.forEach((m) => { if (!app.progress.missions[m.id] && m.test(s)) completeMission(m.id); });
  }
  function renderMissions() {
    const n = PE.MISSIONS.filter((m) => app.progress.missions[m.id]).length;
    $('[data-mcount]', app.root).textContent = `${n}/${PE.MISSIONS.length}`;
    const pop = $('[data-pop="missions"]', app.root);
    pop.innerHTML = `<h3>Misiuni în laborator <button class="pe-icon-btn" data-close aria-label="Închide">${icon('x')}</button></h3>
      <p class="pe-lead">Rezolvă provocările folosind laboratorul. Se bifează automat.</p>
      ${PE.MISSIONS.map((m, i) => `<div class="pe-mission ${app.progress.missions[m.id] ? 'is-done' : ''}"><span class="pe-mcheck">${app.progress.missions[m.id] ? icon('check') : ''}</span><span class="pe-mtext"><b>${i + 1}.</b> ${m.text}</span></div>`).join('')}`;
  }

  /* ---------------- Module și progres ---------------- */
  app.markDone = function (id) {
    if (app.progress.done[id]) return;
    app.progress.done[id] = true; save(); renderProgress();
    emit('progress', { module: id, done: Object.keys(app.progress.done).length, total: PE.MODULES.length });
  };
  function renderProgress() {
    const n = PE.MODULES.filter((m) => app.progress.done[m.id]).length;
    $('.pe-progress-bar i', app.root).style.width = (n / PE.MODULES.length) * 100 + '%';
    $('[data-prog]', app.root).textContent = `${n}/${PE.MODULES.length} module`;
    PE.MODULES.forEach((m) => $(`[data-mod="${m.id}"]`, app.root).classList.toggle('is-done', !!app.progress.done[m.id]));
  }

  function shouldOpenTheory(id) {
    return !app.progress.done[id] && (
      (!app.prefs.board && innerWidth < 1180) ||
      (innerWidth >= 1240 && innerHeight >= 960)
    );
  }

  function setModule(id, silent) {
    const m = PE.MODULES.find((x) => x.id === id);
    app.module = id;
    setView('module', true);
    $$('.pe-modtab', app.root).forEach((t) => { const on = t.dataset.mod === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    const panel = $('#pe-modpanel', app.root);
    panel.setAttribute('aria-labelledby', 'pe-tab-' + id);
    $$('[data-kind]', panel).forEach((el) => { el.hidden = el.dataset.kind !== m.kind; });
    panel.setAttribute('data-workspace-layout', '');
    if (!silent) Sound.click();
    if (m.kind === 'lab') {
      const lab = $('[data-kind="lab"]', app.root);
      $('[data-l="heading"]', lab).textContent = m.heading;
      $('[data-l="lead"]', lab).innerHTML = m.lead;
      $('[data-l="goal"]', lab).innerHTML = m.goal;
      $('[data-l="theory"]', lab).innerHTML = m.theory;
      $('[data-l="theorybox"]', lab).open = shouldOpenTheory(id);
      const moduleExtras = $('.pe-board-secondary', lab);
      if (moduleExtras) {
        const toggle = $('.pe-board-secondary-toggle', moduleExtras);
        const body = $('.pe-board-secondary-body', moduleExtras);
        toggle?.setAttribute('aria-expanded', 'false');
        if (body) body.hidden = true;
      }
      const chk = $('[data-l="check"]', lab);
      chk.innerHTML = '';
      const inner = h('<div></div>');
      chk.appendChild(h(`<div class="pe-h3" style="margin-top:0">Verifică-te${app.progress.done[id] ? ' · rezolvat ✓' : ''}</div>`));
      chk.appendChild(inner);
      PE.renderMCQ(inner, m.check, (ok) => { if (ok) { app.markDone(id); } });
      const idx = PE.MODULES.indexOf(m);
      $('[data-act="next"] span', lab).textContent = 'Continuă: ' + PE.MODULES[idx + 1].tab;
      if (!silent) { applyCfg(m.preset); setLabTab(m.view); }
    } else if (m.kind === 'calc') PE.Views.calc($('[data-kind="calc"]', panel));
    else if (m.kind === 'examples') PE.Views.examples($('[data-kind="examples"]', panel));
    else if (m.kind === 'quiz') PE.Views.quiz($('[data-kind="quiz"]', panel));
    emit('module', { module: id });
  }
  app.goto = (id) => { setModule(id); $('.pe-modtabs', app.root).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  function gotoNext() {
    const i = PE.MODULES.findIndex((m) => m.id === app.module);
    app.goto(PE.MODULES[Math.min(i + 1, PE.MODULES.length - 1)].id);
  }

  function setView(v, silent) {
    app.view = v;
    $$('[data-view]', app.root).forEach((b) => b.classList.toggle('is-active', b.dataset.view === v));
    $$('[data-viewpanel]', app.root).forEach((p) => (p.hidden = p.dataset.viewpanel !== v));
    const panel = $('#pe-modpanel', app.root);
    if (v === 'module') panel.setAttribute('data-workspace-layout', '');
    else panel.removeAttribute('data-workspace-layout');
    $$('[data-viewpanel="guide"],[data-viewpanel="gloss"]', app.root).forEach((p) => {
      if (p.dataset.viewpanel === v) p.setAttribute('data-workspace-layout', '');
      else p.removeAttribute('data-workspace-layout');
    });
    $('.pe-modtabs', app.root).style.opacity = v === 'module' ? '' : '.55';
    if (v === 'guide') PE.Views.guide($('[data-viewpanel="guide"]', app.root));
    if (v === 'gloss') PE.Views.glossary($('[data-viewpanel="gloss"]', app.root));
    if (!silent) Sound.click();
  }

  /* ---------------- Preferințe ---------------- */
  function applyPrefs() {
    const r = app.root;
    Sound.enabled = app.prefs.sound && (global.PraxisSound?.enabled ?? false);
    r.classList.toggle('no-motion', !app.prefs.motion);
    r.classList.toggle('is-board', app.prefs.board);
    const theorybox = $('[data-l="theorybox"]', r);
    if (theorybox) theorybox.open = shouldOpenTheory(app.module);
    r.style.setProperty('--pe-scale', app.prefs.scale);
    const sb = $('[data-act="sound"]', r);
    sb.setAttribute('aria-pressed', String(app.prefs.sound));
    sb.innerHTML = `${icon(app.prefs.sound ? 'volume' : 'mute')}<span class="pe-lbl-long">${app.prefs.sound ? 'Sunet activ' : 'Sunet oprit'}</span>`;
    renderPrefs();
  }
  function renderPrefs() {
    const p = app.prefs;
    const tg = (k, on) => `<button class="pe-btn pe-btn--sm" data-pref="${k}" aria-pressed="${on}">${on ? 'Activ' : 'Oprit'}</button>`;
    $('[data-pop="prefs"]', app.root).innerHTML = `
      <h3>Preferințe laborator <button class="pe-icon-btn" data-close aria-label="Închide">${icon('x')}</button></h3>
      <div class="pe-pref"><span>Feedback audio (sunete)</span>${tg('sound', p.sound)}</div>
      <div class="pe-pref"><span>Animații (flux de curent, tranziții)</span>${tg('motion', p.motion)}</div>
      <div class="pe-pref"><span>Mod tablă / proiector</span>${tg('board', p.board)}</div>
      <div class="pe-pref"><span>Mărime text</span><span style="display:flex;gap:6px">
        <button class="pe-btn pe-btn--sm" data-scale="-1" aria-label="Micșorează textul">A−</button>
        <button class="pe-btn pe-btn--sm" data-scale="1" aria-label="Mărește textul">A+</button></span></div>
      <div class="pe-pref"><span>Progres, misiuni și scor</span><button class="pe-btn pe-btn--sm" data-reset>Resetează</button></div>`;
  }

  /* ---------------- Popover-uri ---------------- */
  function togglePop(name) {
    $$('.pe-pop', app.root).forEach((p) => { p.hidden = p.dataset.pop !== name ? true : !p.hidden; });
    Sound.click();
    const p = $(`[data-pop="${name}"]`, app.root);
    if (!p.hidden) $('[data-close]', p)?.focus();
  }

  /* ---------------- Tur ghidat ---------------- */
  const TOUR = [
    { sel: '.pe-modtabs', t: 'Modulele lecției', p: 'Lecția are 7 module. Parcurge-le în ordine: teorie + laborator (1–4), calculator, aplicații practice și testul final. Modulele rezolvate se bifează.' },
    { sel: '.pe-side', t: 'Teorie și comenzi', p: 'Citește „Teorie pe scurt", apoi modifică t.e.m. E și rezistența internă r a fiecărei surse, numărul de surse, gruparea și sarcina R.' },
    { sel: '.pe-stage', t: 'Circuitul în timp real', p: 'Atinge întrerupătorul K pe schemă. Punctele portocalii arată sensul și intensitatea curentului. Rezistența internă este inclusă în fiecare sursă (caseta punctată).' },
    { sel: '.pe-metrics', t: 'Măsurători', p: 'Aici citești tensiunea, curentul, puterea utilă, puterea totală și randamentul — calculate instantaneu.' },
    { sel: '.pe-subbar', t: 'Grafice și export', p: 'Comută la grafice P(R), η(R), U(I). Cu „Înregistrează" salvezi măsurătorile, apoi le exporți în CSV sau JSON.' },
    { sel: '[data-act="missions"]', t: 'Misiuni', p: 'Șase provocări practice care se bifează automat când le rezolvi în laborator. Succes!' },
  ];
  function tour() {
    setModule('m1'); setLabTab('circuit');
    let i = 0;
    const mask = h('<div class="pe-tour-mask"></div>');
    const hole = h('<div class="pe-tour-hole"></div>');
    const card = h('<div class="pe-tour-card" role="dialog" aria-live="polite"></div>');
    app.root.append(mask, hole, card);
    function place() {
      const st = TOUR[i];
      const el = $(st.sel, app.root);
      const r = el.getBoundingClientRect();
      const pad = 6;
      Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: Math.min(r.height, innerHeight - 20) + pad * 2 + 'px' });
      card.innerHTML = `<h4>${st.t}</h4><p>${st.p}</p><div class="pe-tour-foot"><span>${i + 1} / ${TOUR.length}</span><span style="display:flex;gap:6px">
        <button class="pe-btn pe-btn--sm" data-t="x">Închide</button>
        ${i ? '<button class="pe-btn pe-btn--sm" data-t="-1">Înapoi</button>' : ''}
        <button class="pe-btn pe-btn--sm pe-btn--primary" data-t="1">${i === TOUR.length - 1 ? 'Gata' : 'Următorul'}</button></span></div>`;
      const cw = card.offsetWidth, ch = card.offsetHeight;
      let top = r.bottom + 14;
      if (top + ch > innerHeight - 10) top = Math.max(10, r.top - ch - 14);
      if (top < 10 || top + ch > innerHeight) top = innerHeight - ch - 12;
      card.style.top = top + 'px';
      card.style.left = clamp(r.left, 12, innerWidth - cw - 12) + 'px';
      $('[data-t="1"]', card).focus();
    }
    function go(d) {
      if (d === 'x' || i + d >= TOUR.length) return end();
      i = clamp(i + d, 0, TOUR.length - 1);
      Sound.tick();
      const el = $(TOUR[i].sel, app.root);
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(place, 380);
    }
    function end() { mask.remove(); hole.remove(); card.remove(); removeEventListener('resize', place); removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }
    card.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) go(b.dataset.t === 'x' ? 'x' : +b.dataset.t); });
    mask.addEventListener('click', () => go(1));
    addEventListener('resize', place);
    addEventListener('keydown', key);
    $(TOUR[0].sel, app.root).scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(place, 380);
  }

  /* ---------------- Inițializare ---------------- */
  PE.init = function (root) {
    app.root = root;
    root.classList.add('pe');
    load();
    root.innerHTML = shell();
    buildLab();
    global.addEventListener('pageshow', () => {
      $$('.pe-board-secondary', root).forEach((section) => { section.open = false; });
    }, { once: true });
    root.querySelector('#pe-modpanel')?.setAttribute('data-workspace-layout', '');
    renderSources();

    root.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-board-secondary-toggle')) {
        const panel = b.closest('[data-board-secondary]');
        const body = $('.pe-board-secondary-body', panel);
        const open = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(open));
        body.hidden = !open;
        return;
      }
      if (b.dataset.view) return setView(b.dataset.view);
      if (b.dataset.mod) return setModule(b.dataset.mod);
      if (b.dataset.close != null) return togglePop(b.closest('.pe-pop').dataset.pop);
      if (b.dataset.goto) { setView('module', true); return app.goto(b.dataset.goto); }
      if (b.dataset.pref) { app.prefs[b.dataset.pref] = !app.prefs[b.dataset.pref]; save(); applyPrefs(); Sound.click(); update(); return; }
      if (b.dataset.scale) { app.prefs.scale = clamp(+(app.prefs.scale + 0.08 * +b.dataset.scale).toFixed(2), 0.84, 1.4); save(); applyPrefs(); return; }
      if (b.dataset.reset != null) {
        if (!confirm('Ștergi progresul, misiunile și scorul salvat?')) return;
        app.progress = { done: {}, missions: {}, quizBest: null }; save(); renderProgress(); renderMissions(); setModule(app.module, true);
        app.toast('Progresul a fost resetat.', 'refresh'); return;
      }
      switch (b.dataset.act) {
        case 'missions': return togglePop('missions');
        case 'prefs': return togglePop('prefs');
        case 'tour': return tour();
        case 'sound': app.prefs.sound = !app.prefs.sound; save(); applyPrefs(); Sound.click(); return;
      }
    });
    // navigare cu săgeți între taburile modulelor
    $('.pe-modtabs', root).addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      const tabs = $$('.pe-modtab', root);
      let i = tabs.indexOf(document.activeElement);
      i = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[i].focus(); setModule(tabs[i].dataset.mod); e.preventDefault();
    });
    let rz;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => app.labTab === 'charts' && update(), 150); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.pe-pop', root).forEach((p) => (p.hidden = true)); });
    // primul gest al utilizatorului deblochează audio pe iOS/Android
    root.addEventListener('pointerdown', () => app.prefs.sound && Sound.ensure(), { once: true });
    global.addEventListener('praxis-sound-change', () => {
      Sound.enabled = app.prefs.sound && (global.PraxisSound?.enabled ?? false);
    });

    applyPrefs();
    renderMissions();
    renderProgress();
    setModule('m1', true);
    applyCfg(PE.MODULES[0].preset);
    setLabTab('circuit');
  };

  document.addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById('pe-lesson');
    if (el && !el.hasAttribute('data-manual')) PE.init(el);
  });
})(window);
