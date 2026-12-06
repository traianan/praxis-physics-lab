/* ============================================================
   Transformatorul · logica lecției interactive
   Fără dependențe externe. Totul rulează în browser.
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fmt = (value, digits = 1) =>
    new Intl.NumberFormat(window.PraxisI18n?.locale || 'ro-RO', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

  const fmtAdaptive = (value) => {
    if (!Number.isFinite(value)) return '0';
    const abs = Math.abs(value);
    if (abs > 0 && abs < 0.1) return fmt(value, 3);
    if (abs < 10) return fmt(value, 2);
    if (abs >= 1000) return fmt(value, 0);
    return fmt(value, 1);
  };

  const fmtPower = (value) => {
    if (!Number.isFinite(value)) return '0 W';
    if (Math.abs(value) >= 1000) return `${fmt(value / 1000, 2)} kW`;
    return `${fmt(value, 1)} W`;
  };

  /* Shared Praxis audio; silence is the session default. */
  let humStop = null;
  const Sound = {
    click: () => window.PraxisSound?.play('select'),
    success: () => window.PraxisSound?.play('event'),
    error: () => window.PraxisSound?.play('reset'),
    whoosh: () => window.PraxisSound?.play('move'),
    hum(level) {
      if (!window.PraxisSound?.enabled || level <= 0) {
        humStop?.();
        humStop = null;
        return;
      }
      if (!humStop) humStop = window.PraxisSound.startTone({ frequency: 100, gain: Math.min(.012, level * 1.5) });
    }
  };
  window.addEventListener('praxis-sound-change', event => { if (!event.detail.enabled) { humStop?.(); humStop = null; } });

  /* ======================= TOAST ======================= */
  const toastEl = $('#toast');
  let toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  /* ======================= SUNET / CITIRE ======================= */
  const soundToggle = $('#soundToggle');
  const soundLabel = $('#soundLabel');
  const soundIconUse = $('#soundIconUse');
  soundToggle?.addEventListener('click', () => {
    const on = Sound.toggle();
    soundToggle.setAttribute('aria-pressed', String(on));
    if (soundLabel) soundLabel.textContent = on ? 'Sunet: Activ' : 'Sunet: Inactiv';
    soundIconUse?.setAttribute('href', on ? '#i-sound-on' : '#i-sound-off');
    toast(on ? 'Sunet activat' : 'Sunet dezactivat');
  });

  const readingToggle = $('#readingToggle');
  const readingLabel = $('#readingLabel');
  readingToggle?.addEventListener('click', () => {
    const on = document.body.classList.toggle('reading-mode');
    readingToggle.setAttribute('aria-pressed', String(on));
    if (readingLabel) readingLabel.textContent = on ? 'Mod citire: activ' : 'Text / afișare';
    toast(on ? 'Mod citire activat' : 'Mod citire dezactivat');
    Sound.click();
    window.dispatchEvent(new Event('resize'));
  });

  /* ======================= TABURI ======================= */
  const tabButtons = $$('.tab');
  const panels = $$('.panel');
  const tabNames = tabButtons.map((tab) => tab.dataset.tab);
  const visited = new Set();
  const tabsAnchor = $('#moduleTabs');
  const theoryTopics = $$('.lesson-section');
  const theoryLinks = $$('.toc__link');
  let activeTopic = theoryTopics[0]?.id;

  function activateTheoryTopic(id, { scroll = false, focus = false } = {}) {
    if (!theoryTopics.some(section => section.id === id)) return;
    activeTopic = id;
    theoryTopics.forEach(section => {
      const active = section.id === id;
      section.classList.toggle('is-current', active);
      section.hidden = !active;
      section.setAttribute('role', 'tabpanel');
      section.setAttribute('aria-labelledby', `topic-tab-${section.id}`);
    });
    theoryLinks.forEach((link, index) => {
      const active = link.hash === `#${id}`;
      link.id = `topic-tab-${link.hash.slice(1)}`;
      link.classList.toggle('is-active', active);
      link.setAttribute('aria-selected', String(active));
      link.tabIndex = active ? 0 : -1;
    });
    if (scroll) $('#panel-teorie')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }
  theoryLinks.forEach((link, index) => {
    link.setAttribute('role', 'tab');
    link.setAttribute('id', `topic-tab-${link.hash.slice(1)}`);
    link.setAttribute('aria-controls', link.hash.slice(1));
    link.addEventListener('click', event => { event.preventDefault(); activateTheoryTopic(link.hash.slice(1), { scroll: true }); Sound.click(); });
    link.addEventListener('keydown', event => {
      const next = event.key === 'ArrowRight' ? index + 1 : event.key === 'ArrowLeft' ? index - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? theoryLinks.length - 1 : null;
      if (next === null) return;
      event.preventDefault();
      const target = theoryLinks[(next + theoryLinks.length) % theoryLinks.length];
      activateTheoryTopic(target.hash.slice(1)); target.focus();
    });
  });
  activateTheoryTopic(activeTopic);

  function updateProgress() {
    const total = tabNames.length;
    const count = Math.min(visited.size, total);
    const pct = Math.round((count / total) * 100);
    const fill = $('#progressFill');
    const label = $('#progressLabel');
    if (fill) fill.style.width = `${pct}%`;
    const bar = fill?.parentElement;
    if (bar) bar.setAttribute('aria-valuenow', String(count));
    if (label) label.textContent = `${count} din ${total} module vizitate`;
    tabButtons.forEach((tab) => tab.classList.toggle('is-visited', visited.has(tab.dataset.tab)));
  }

  function activateTab(name, { focus = false, updateHash = true, scroll = false } = {}) {
    if (!tabNames.includes(name)) name = 'teorie';
    tabButtons.forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    panels.forEach((panel) => {
      const active = panel.id === `panel-${name}`;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
    visited.add(name);
    updateProgress();
    if (updateHash && window.location.hash !== `#${name}`) {
      history.pushState(null, '', `#${name}`);
    }
    if (scroll && tabsAnchor) {
      const top = tabsAnchor.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top, behavior: REDUCED ? 'auto' : 'smooth' });
    }
    if (name === 'experiment') {
      resizeScope();
      updateLab();
      scheduleScope();
    } else {
      Sound.hum(0);
    }
    if (name === 'teorie') activateTheoryTopic(activeTopic);
  }

  tabButtons.forEach((tab) => {
    tab.addEventListener('click', () => {
      activateTab(tab.dataset.tab);
      Sound.click();
    });
    tab.addEventListener('keydown', (event) => {
      const current = tabButtons.indexOf(tab);
      let next = null;
      if (event.key === 'ArrowRight') next = (current + 1) % tabButtons.length;
      if (event.key === 'ArrowLeft') next = (current - 1 + tabButtons.length) % tabButtons.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabButtons.length - 1;
      if (next !== null) {
        event.preventDefault();
        activateTab(tabButtons[next].dataset.tab, { focus: true });
      }
    });
  });

  $$('[data-goto-tab]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      activateTab(trigger.dataset.gotoTab, { scroll: true });
      Sound.click();
    });
  });

  window.addEventListener('popstate', () => {
    const name = window.location.hash.replace('#', '');
    if (tabNames.includes(name)) activateTab(name, { updateHash: false });
  });

  /* ======================= DIALOGURI ======================= */
  const openDialog = (id) => {
    const dialog = document.getElementById(id);
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
  };
  ['#resourcesBtn', '#resourcesBtn2', '#resourcesBtn3'].forEach((sel) => {
    $(sel)?.addEventListener('click', () => openDialog('resourcesDialog'));
  });
  ['#labHelpBtn', '#labHelpBtn2'].forEach((sel) => {
    $(sel)?.addEventListener('click', () => openDialog('labHelpDialog'));
  });
  $$('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => document.getElementById(btn.dataset.closeDialog)?.close());
  });
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  /* ======================= DEMO INDUCȚIE ======================= */
  const induction = $('#inductionDemo');
  const magnetBtn = $('#moveMagnet');
  const inductionCaption = $('#inductionCaption');
  magnetBtn?.addEventListener('click', () => {
    if (induction.classList.contains('is-moving')) return;
    induction.classList.add('is-moving');
    Sound.whoosh();
    if (inductionCaption) inductionCaption.textContent = 'Fluxul crește → apare o tensiune indusă în bobină.';
    setTimeout(() => {
      if (induction.classList.contains('is-moving') && inductionCaption) {
        inductionCaption.textContent = 'Fluxul scade → tensiunea indusă are sens opus.';
      }
    }, 1250);
  });
  induction?.addEventListener('animationend', (event) => {
    if (event.animationName !== 'magnetMove') return;
    induction.classList.remove('is-moving');
    if (inductionCaption) inductionCaption.textContent = 'Fluxul magnetic prin bobină este constant → tensiunea indusă este 0.';
  });

  /* ======================= CA vs CC ======================= */
  const lampIndicator = $('#lampIndicator');
  const currentCaption = $('#currentCaption');
  const currentSegments = $$('.seg[data-current]');
  function setCurrentType(type) {
    const isAC = type === 'ac';
    currentSegments.forEach((seg) => seg.classList.toggle('is-active', seg.dataset.current === type));
    lampIndicator?.classList.toggle('is-on', isAC);
    if (currentCaption) {
      currentCaption.textContent = isAC
        ? 'Fluxul se schimbă continuu, deci becul din secundar luminează. Transformatorul funcționează.'
        : 'Fluxul magnetic este constant. Becul rămâne stins: nu apare tensiune indusă. Transformatorul nu funcționează cu CC stabil.';
    }
  }
  currentSegments.forEach((seg) => {
    seg.addEventListener('click', () => {
      setCurrentType(seg.dataset.current);
      Sound.click();
    });
  });
  setCurrentType('ac');

  /* ======================= LABORATOR ======================= */
  const lab = {
    n1: $('#n1'), n2: $('#n2'), u1: $('#u1'), rload: $('#rload'),
    n1Out: $('#n1Out'), n2Out: $('#n2Out'), u1Out: $('#u1Out'), rloadOut: $('#rloadOut'),
    losses: $('#losses'), runToggle: $('#runToggle'), reset: $('#resetLab'),
    primaryCoil: $('#primaryCoil'), secondaryCoil: $('#secondaryCoil'),
    fluxPath: $('#fluxPath'), schematic: $('#schematic'), svgU1: $('#svgU1'), svgU2: $('#svgU2'),
    svgN1: $('#svgN1'), svgN2: $('#svgN2'),
    lampGlow: $('#lampGlow'), transformerType: $('#transformerType'), ratioBadge: $('#ratioBadge'),
    outU2: $('#outU2'), outU1: $('#outU1'), outI2: $('#outI2'), outI1: $('#outI1'),
    outP2: $('#outP2'), outP1: $('#outP1'), outK: $('#outK'), outEta: $('#outEta'),
    etaBar: $('#etaBar'), lossNote: $('#lossNote'), balP1: $('#balP1'), balP2: $('#balP2'),
    balLoss: $('#balLoss'), liveDot: $('#liveDot'), challengeCount: $('#challengeCount'),
    challengeRows: $$('.challenge'), presetButtons: $$('.pill[data-preset]')
  };

  const PRESETS = {
    adaptor: { n1: 1000, n2: 500, u1: 24, r: 100, losses: false },
    retea: { n1: 200, n2: 1000, u1: 20, r: 200, losses: false },
    sonerie: { n1: 1000, n2: 330, u1: 24, r: 50, losses: false },
    incarcator: { n1: 1000, n2: 210, u1: 24, r: 100, losses: false }
  };

  const labState = { running: true, losses: false, ratio: 1, u1: 0, u2: 0, i1: 0, i2: 0, p1: 0, p2: 0, eta: 1 };
  const challengeDone = { v6: false, stepup: false, losses: false };
  let lastCoilKey = '';

  function paintRange(input) {
    if (!input) return;
    const min = Number(input.min);
    const max = Number(input.max);
    const pct = max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--fill', `${pct}%`);
  }

  function mapRange(value, inMin, inMax, outMin, outMax) {
    const t = (value - inMin) / (inMax - inMin);
    return outMin + Math.max(0, Math.min(1, t)) * (outMax - outMin);
  }

  function coilTurns(n) {
    return Math.round(mapRange(n, 100, 1200, 6, 15));
  }

  function renderCoils(n1, n2) {
    const key = `${n1}:${n2}`;
    if (key === lastCoilKey) return;
    lastCoilKey = key;
    const build = (turns, cx, palette) => {
      const top = 105;
      const bottom = 225;
      const gap = (bottom - top) / turns;
      let markup = '';
      for (let i = 0; i < turns; i++) {
        const y = top + i * gap + gap / 2;
        const fill = i % 2 === 0 ? palette[0] : palette[1];
        markup += `<ellipse class="coil-turn" cx="${cx}" cy="${y.toFixed(1)}" rx="32" ry="5.6" fill="none" stroke="${fill}" stroke-width="4.2"/><path class="coil-highlight" d="M${cx - 28} ${y.toFixed(1)}a28 4.4 0 0 1 56 0" fill="none" stroke="#fff8e9" stroke-opacity=".62" stroke-width="1"/>`;
      }
      return markup;
    };
    if (lab.primaryCoil) lab.primaryCoil.innerHTML = build(coilTurns(n1), 300, ['#b17b26', '#8e611e']);
    if (lab.secondaryCoil) lab.secondaryCoil.innerHTML = build(coilTurns(n2), 420, ['#17685f', '#21877b']);
  }

  function setOutput(el, value) {
    if (el) el.textContent = value;
  }

  function updateChallenges() {
    const ratio = labState.ratio;
    const isV6 = labState.running && Number(lab.u1?.value) === 24 && Math.abs(labState.u2 - 6) <= 0.4;
    const isStepUp = labState.running && ratio >= 10;
    const isLosses = labState.losses && labState.running && labState.p2 > 0;
    const current = { v6: isV6, stepup: isStepUp, losses: isLosses };
    let completed = 0;
    Object.keys(current).forEach((key) => {
      if (current[key] && !challengeDone[key]) {
        challengeDone[key] = true;
        Sound.success();
        toast('Provocare îndeplinită!');
      }
      if (challengeDone[key]) completed++;
      const row = lab.challengeRows.find((item) => item.dataset.challenge === key);
      if (row) {
        row.classList.toggle('is-done', challengeDone[key]);
        const status = row.querySelector('.challenge__status');
        if (status) status.textContent = challengeDone[key] ? 'Reușit' : 'În lucru';
      }
    });
    setOutput(lab.challengeCount, `${completed} / 3`);
  }

  function currentComputation() {
    const n1 = Number(lab.n1?.value || 0);
    const n2 = Number(lab.n2?.value || 0);
    const u1Set = Number(lab.u1?.value || 0);
    const r = Number(lab.rload?.value || 1);
    const ratio = n1 > 0 ? n2 / n1 : 0;
    const u1 = labState.running ? u1Set : 0;
    const coupling = labState.losses ? 0.97 : 1;
    const u2 = u1 * ratio * coupling;
    const i2 = u2 / r;
    const p2 = u2 * i2;
    const eta = labState.losses ? (p2 > 0 ? 0.95 : 0) : 1;
    const p1 = labState.losses ? p2 / 0.95 : p2;
    const i1 = u1 > 0 ? p1 / u1 : 0;
    return { n1, n2, u1Set, r, ratio, u1, u2, i2, p2, eta, p1, i1 };
  }

  function updateLab() {
    if (!lab.n1) return;
    labState.running = lab.runToggle?.dataset.running !== 'false';
    labState.losses = lab.losses?.getAttribute('aria-checked') === 'true';
    const c = currentComputation();
    Object.assign(labState, {
      ratio: c.ratio, u1: c.u1, u2: c.u2, i1: c.i1, i2: c.i2,
      p1: c.p1, p2: c.p2, eta: c.eta
    });

    [lab.n1, lab.n2, lab.u1, lab.rload].forEach(paintRange);
    setOutput(lab.n1Out, String(c.n1));
    setOutput(lab.n2Out, String(c.n2));
    setOutput(lab.u1Out, `${c.u1Set} V`);
    setOutput(lab.rloadOut, `${c.r} Ω`);

    renderCoils(c.n1, c.n2);

    const type = c.ratio > 1.001 ? 'Ridicător' : c.ratio < 0.999 ? 'Coborâtor' : 'Izolator 1:1';
    setOutput(lab.transformerType, type);
    setOutput(lab.ratioBadge, `k = ${fmt(c.ratio, 2)}`);
    setOutput(lab.svgN1, c.n1);
    setOutput(lab.svgN2, c.n2);
    setOutput(lab.svgU1, `U₁ = ${labState.running ? c.u1Set : 0} V`);
    setOutput(lab.svgU2, `U₂ = ${fmt(c.u2, c.u2 >= 100 ? 0 : 1)} V`);
    setOutput(lab.outU2, fmt(c.u2, c.u2 >= 100 ? 0 : 1));
    setOutput(lab.outU1, `${fmt(c.u1, 0)} V`);
    setOutput(lab.outI2, `${fmtAdaptive(c.i2)} A`);
    setOutput(lab.outI1, `${fmtAdaptive(c.i1)} A`);
    setOutput(lab.outP2, fmtPower(c.p2));
    setOutput(lab.outP1, fmtPower(c.p1));
    setOutput(lab.outK, fmt(c.ratio, 2));

    const loaded = labState.running && c.u2 > 0;
    setOutput(lab.outEta, loaded ? `${Math.round(c.eta * 100)} %` : '—');
    if (lab.etaBar) lab.etaBar.style.width = `${loaded ? Math.round(c.eta * 100) : 0}%`;
    if (lab.lossNote) {
      lab.lossNote.textContent = !labState.running
        ? 'Circuitul este oprit: nu circulă energie.'
        : labState.losses
          ? 'Pierderi în cupru și miez: ~5 % din putere.'
          : 'Transformator ideal: fără pierderi.';
    }
    setOutput(lab.balP1, fmtPower(c.p1));
    setOutput(lab.balP2, fmtPower(c.p2));
    setOutput(lab.balLoss, fmtPower(Math.max(0, c.p1 - c.p2)));

    const glow = labState.running ? Math.min(1, 0.22 + c.p2 / 10) : 0;
    lab.lampGlow?.setAttribute('opacity', glow.toFixed(2));
    lab.liveDot?.classList.toggle('is-off', !labState.running);
    lab.schematic?.classList.toggle('is-off', !labState.running);
    lab.schematic?.querySelector('svg')?.classList.toggle('is-live', labState.running && c.u1Set > 0);

    updateChallenges();
    Sound.hum(labState.running && c.u1Set > 0 ? 0.004 + (c.u1Set / 24) * 0.006 : 0);
  }

  function setPreset(name) {
    const preset = PRESETS[name];
    if (!preset) return;
    lab.n1.value = preset.n1;
    lab.n2.value = preset.n2;
    lab.u1.value = preset.u1;
    lab.rload.value = preset.r;
    lab.losses.setAttribute('aria-checked', String(preset.losses));
    lab.presetButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.preset === name));
    setRunning(true);
    updateLab();
  }

  function clearPresets() {
    lab.presetButtons.forEach((btn) => btn.classList.remove('is-active'));
  }

  function setRunning(running) {
    labState.running = running;
    if (lab.runToggle) {
      lab.runToggle.dataset.running = String(running);
      const span = lab.runToggle.querySelector('span');
      if (span) span.textContent = running ? 'Oprește' : 'Pornește';
      const use = lab.runToggle.querySelector('use');
      use?.setAttribute('href', running ? '#i-pause' : '#i-play');
    }
    updateLab();
  }

  [lab.n1, lab.n2, lab.u1, lab.rload].forEach((input) => {
    input?.addEventListener('input', () => {
      clearPresets();
      updateLab();
    });
  });

  lab.losses?.addEventListener('click', () => {
    const next = lab.losses.getAttribute('aria-checked') !== 'true';
    lab.losses.setAttribute('aria-checked', String(next));
    Sound.click();
    updateLab();
  });

  lab.presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setPreset(btn.dataset.preset);
      Sound.click();
    });
  });

  lab.runToggle?.addEventListener('click', () => {
    setRunning(!labState.running);
    Sound.click();
  });

  lab.reset?.addEventListener('click', () => {
    setPreset('adaptor');
    Sound.click();
    toast('Laboratorul a fost resetat');
  });

  /* ======================= OSCILOSCOP ======================= */
  const canvas = $('#scopeCanvas');
  const sctx = canvas ? canvas.getContext('2d') : null;
  const scopeScaleEl = $('#scopeScale');
  const pauseScopeBtn = $('#pauseScope');
  const resetScopeBtn = $('#resetScope');
  let scopeW = 0;
  let scopeH = 0;
  let scopePhase = 0;
  let scopeScale = 25;
  let scopePaused = REDUCED;
  let lastFrame = 0;
  let lastScaleLabel = '';
  let scopeFrame = null;

  function scheduleScope() {
    if (scopeFrame !== null || document.hidden || $('#panel-experiment')?.hidden) return;
    scopeFrame = requestAnimationFrame(drawScope);
  }

  function resizeScope() {
    if (!canvas || !sctx) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scopeW = rect.width;
    scopeH = rect.height;
  }

  function niceCeil(value) {
    const steps = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 250, 300, 400, 500, 800, 1000];
    for (const step of steps) if (value <= step) return step;
    return Math.ceil(value / 500) * 500;
  }

  function updateScopeButton() {
    if (!pauseScopeBtn) return;
    pauseScopeBtn.setAttribute('aria-pressed', String(scopePaused));
    pauseScopeBtn.setAttribute('aria-label', scopePaused ? 'Pornește osciloscopul' : 'Îngheață osciloscopul');
    pauseScopeBtn.setAttribute('title', scopePaused ? 'Pornește osciloscopul' : 'Îngheață osciloscopul');
    pauseScopeBtn.querySelector('use')?.setAttribute('href', scopePaused ? '#i-play' : '#i-pause');
  }

  pauseScopeBtn?.addEventListener('click', () => {
    scopePaused = !scopePaused;
    updateScopeButton();
    Sound.click();
  });
  resetScopeBtn?.addEventListener('click', () => {
    scopePhase = 0;
    Sound.click();
  });
  updateScopeButton();

  function drawScope(time) {
    scopeFrame = null;
    if (document.hidden || $('#panel-experiment')?.hidden) { lastFrame = 0; return; }
    if (!scopeW || !scopeH) resizeScope();
    if (!sctx || !scopeW || !scopeH) return;
    const dt = lastFrame ? Math.min(64, time - lastFrame) : 16;
    lastFrame = time;
    if (!scopePaused) scopePhase += (dt / 1000) * Math.PI * 2 * 1.35;

    const u1 = labState.running ? labState.u1 : 0;
    const u2 = labState.running ? labState.u2 : 0;
    const amp1 = u1 * Math.SQRT2;
    const amp2 = u2 * Math.SQRT2;
    const targetScale = niceCeil(Math.max(5, amp1, amp2) * 1.12);
    scopeScale += (targetScale - scopeScale) * 0.12;

    const w = scopeW;
    const h = scopeH;
    const mid = h / 2;
    const half = h / 2 - 16;

    sctx.clearRect(0, 0, w, h);
    sctx.fillStyle = '#0e241d';
    sctx.fillRect(0, 0, w, h);

    // grilă
    sctx.lineWidth = 1;
    sctx.strokeStyle = 'rgba(198, 224, 211, 0.07)';
    for (let i = 1; i < 10; i++) {
      const x = (w / 10) * i;
      sctx.beginPath();
      sctx.moveTo(x, 0);
      sctx.lineTo(x, h);
      sctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const y = (h / 6) * i;
      sctx.beginPath();
      sctx.moveTo(0, y);
      sctx.lineTo(w, y);
      sctx.stroke();
    }
    sctx.strokeStyle = 'rgba(198, 224, 211, 0.14)';
    sctx.beginPath();
    sctx.moveTo(0, mid);
    sctx.lineTo(w, mid);
    sctx.stroke();

    const drawWave = (amp, color) => {
      sctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const y = mid - Math.sin((x / w) * Math.PI * 4 + scopePhase) * (amp / scopeScale) * half;
        if (x === 0) sctx.moveTo(x, y);
        else sctx.lineTo(x, y);
      }
      sctx.lineWidth = 2;
      sctx.strokeStyle = color;
      sctx.shadowBlur = 7;
      sctx.shadowColor = color;
      sctx.stroke();
      sctx.shadowBlur = 0;
    };

    sctx.globalAlpha = 0.95;
    drawWave(amp1, '#7fc3a7');
    drawWave(amp2, '#f0a15d');
    sctx.globalAlpha = 1;

    const label = `Scară: 0–${targetScale} V vârf`;
    if (label !== lastScaleLabel) {
      lastScaleLabel = label;
      if (scopeScaleEl) scopeScaleEl.textContent = label;
    }
    scheduleScope();
  }
  window.addEventListener('resize', () => { resizeScope(); scheduleScope(); });
  if (window.ResizeObserver && canvas?.parentElement) {
    new ResizeObserver(() => { resizeScope(); scheduleScope(); }).observe(canvas.parentElement);
  }
  resizeScope();
  document.addEventListener('visibilitychange', scheduleScope);
  scheduleScope();

  /* inițializare laborator */
  updateLab();

  /* ======================= APLICAȚII ======================= */
  const chainData = [
    { badge: 'Pasul 1', title: 'Centrala electrică', text: 'Generatorul produce curent alternativ la aproximativ 20 kV. De aici energia trebuie să călătorească sute de kilometri.' },
    { badge: 'Pasul 2', title: 'Transformator ridicător', text: 'Tensiunea urcă la 220–400 kV. Curentul scade în aceeași proporție, iar pierderile pe linie scad dramatic.' },
    { badge: 'Pasul 3', title: 'Linii de transport', text: 'La 400 kV, cablurile pot transporta sute de megawați cu pierderi de sub câteva procente. Energia ajunge între regiuni.' },
    { badge: 'Pasul 4', title: 'Substația de transformare', text: 'Tensiunea coboară în trepte (400 → 220 → 110 kV) pentru rețelele regionale și orașe.' },
    { badge: 'Pasul 5', title: 'Distribuție urbană', text: 'La 20 kV, energia circulă prin cabluri subterane sau linii aeriene până aproape de consumatori.' },
    { badge: 'Pasul 6', title: 'Transformatorul de cartier', text: 'Ultimul pas: 20 kV → 400 V între faze (230 V fază–neutru). De aici, direct în prizele caselor.' }
  ];
  const chainButtons = $$('.chain__step');
  const chainBadge = $('#chainBadge');
  const chainTitle = $('#chainTitle');
  const chainText = $('#chainText');
  const chainPlay = $('#chainPlay');
  let chainIndex = 0;
  let chainTimer = null;

  function setChainStep(index) {
    chainIndex = Math.max(0, Math.min(chainData.length - 1, index));
    chainButtons.forEach((btn, i) => btn.classList.toggle('is-active', i === chainIndex));
    if (chainBadge) chainBadge.textContent = chainData[chainIndex].badge;
    if (chainTitle) chainTitle.textContent = chainData[chainIndex].title;
    if (chainText) chainText.textContent = chainData[chainIndex].text;
  }

  function stopChain() {
    if (chainTimer) clearInterval(chainTimer);
    chainTimer = null;
    if (chainPlay) {
      chainPlay.querySelector('span').textContent = 'Parcurge lanțul';
      chainPlay.querySelector('use')?.setAttribute('href', '#i-play');
    }
  }

  chainButtons.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      stopChain();
      setChainStep(i);
      Sound.click();
    });
  });

  chainPlay?.addEventListener('click', () => {
    if (chainTimer) {
      stopChain();
      return;
    }
    if (chainIndex >= chainData.length - 1) setChainStep(0);
    chainPlay.querySelector('span').textContent = 'Oprește';
    chainPlay.querySelector('use')?.setAttribute('href', '#i-pause');
    chainTimer = setInterval(() => {
      if (chainIndex >= chainData.length - 1) {
        stopChain();
        return;
      }
      setChainStep(chainIndex + 1);
    }, 2100);
    Sound.click();
  });

  const filterButtons = $$('.filter');
  const appCards = $$('.app-card');
  const appsCount = $('#appsCount');
  const appsLive = $('#appsLive');
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      let visible = 0;
      appCards.forEach((card) => {
        const show = filter === 'toate' || card.dataset.cat === filter;
        card.hidden = !show;
        if (show) visible++;
      });
      if (appsCount) appsCount.textContent = `${visible} ${visible === 1 ? 'domeniu' : 'domenii'}`;
      if (appsLive) appsLive.textContent = filter === 'toate' ? 'Se afișează toate aplicațiile.' : `Se afișează ${visible} aplicații din categoria selectată.`;
      Sound.click();
    });
  });

  $$('.app-card .link-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      btn.closest('.app-card')?.classList.toggle('is-open', !expanded);
      Sound.click();
    });
  });

  /* ======================= QUIZ ======================= */
  const QUIZ = [
    {
      tag: 'Principiu',
      question: 'Pe ce fenomen se bazează funcționarea unui transformator?',
      options: ['Efectul Joule', 'Inducția electromagnetică', 'Forța Lorentz', 'Efectul fotoelectric'],
      correct: 1,
      explain: 'Fluxul magnetic variabil din miez induce tensiune în înfășurări, conform legii lui Faraday.'
    },
    {
      tag: 'Calcul',
      question: 'Un transformator ideal are N₁ = 1000 spire, N₂ = 250 spire și U₁ = 230 V. Cât este U₂?',
      options: ['57,5 V', '92 V', '230 V', '920 V'],
      correct: 0,
      explain: 'U₂ = U₁ · N₂/N₁ = 230 V · 250/1000 = 57,5 V.'
    },
    {
      tag: 'Curent',
      question: 'De ce nu funcționează un transformator alimentat cu curent continuu stabil?',
      options: [
        'Miezul se saturează imediat',
        'Nu există deloc flux magnetic',
        'Fluxul este constant, deci nu se induce tensiune',
        'Curentul continuu nu poate intra în bobine'
      ],
      correct: 2,
      explain: 'Inducția are nevoie de variație de flux. Cu CC stabil, fluxul este constant, deci e = 0. Există doar un impuls scurt la conectare sau deconectare.'
    },
    {
      tag: 'Curenți',
      question: 'La un transformator coborâtor, dacă tensiunea secundară scade, curentul secundar…',
      options: ['scade proporțional', 'crește (pentru aceeași putere)', 'rămâne același', 'devine întotdeauna zero'],
      correct: 1,
      explain: 'Pentru un transformator ideal, P₁ = P₂. Dacă U₂ scade, I₂ crește astfel încât produsul U₂·I₂ să rămână același.'
    },
    {
      tag: 'Transformatorul real',
      question: 'Care sunt principalele surse de pierderi într-un transformator real?',
      options: [
        'Doar frecarea dintre piese',
        'Doar căldura din miez',
        'Rezistența înfășurărilor, histerezisul și curenții Foucault',
        'Câmpul electrostatic dintre spire'
      ],
      correct: 2,
      explain: 'Pierderile în cupru (R·I²) și cele din miez (histerezis + curenți turbionari) reduc randamentul.'
    },
    {
      tag: 'Aplicație',
      question: 'De ce se transportă energia electrică la 400 kV în loc de 400 V?',
      options: [
        'Transformatorul se încălzește mai puțin la 400 kV',
        'La aceeași putere, curentul este mult mai mic, iar pierderile R·I² scad',
        'Tensiunea mare mărește puterea transportată',
        'Cablurile rezistă mai bine la tensiune mare'
      ],
      correct: 1,
      explain: 'P = U·I. Pentru aceeași putere, o tensiune de 1000 de ori mai mare înseamnă un curent de 1000 de ori mai mic și pierderi de un milion de ori mai mici pe linie.'
    }
  ];

  const quizBody = $('#quizBody');
  const quizResult = $('#quizResult');
  const quizQuestion = $('#quizQuestion');
  const quizOptions = $('#quizOptions');
  const quizFeedback = $('#quizFeedback');
  const quizNext = $('#quizNext');
  const quizCounter = $('#quizCounter');
  const quizDots = $('#quizDots');
  const quizTag = $('#quizTag');
  const quizScoreMini = $('#quizScoreMini');
  const scoreValue = $('#scoreValue');
  const scoreBar = $('#scoreBar');
  const scoreNote = $('#scoreNote');
  const resultPercent = $('#resultPercent');
  const resultFraction = $('#resultFraction');
  const resultTitle = $('#resultTitle');
  const resultMessage = $('#resultMessage');
  const scoreRingValue = $('#scoreRingValue');

  let qIndex = 0;
  let qScore = 0;
  let qAnswered = false;
  const qAnswers = [];

  function renderQuizDots() {
    if (!quizDots) return;
    quizDots.innerHTML = QUIZ.map((_, i) => {
      let cls = 'dot';
      if (qAnswers[i] === true) cls += ' is-correct';
      else if (qAnswers[i] === false) cls += ' is-wrong';
      if (i === qIndex && quizResult?.hidden) cls += ' is-current';
      return `<span class="${cls}"></span>`;
    }).join('');
  }

  function updateQuizScore() {
    const answered = qAnswers.filter((value) => value !== undefined).length;
    if (scoreValue) scoreValue.textContent = String(qScore);
    if (scoreBar) scoreBar.style.width = `${(qScore / QUIZ.length) * 100}%`;
    if (scoreNote) scoreNote.textContent = answered ? `Ai răspuns la ${answered} din ${QUIZ.length} întrebări.` : 'Răspunde la întrebări pentru a-ți vedea progresul.';
    if (quizScoreMini) quizScoreMini.textContent = `Scor: ${qScore} / ${QUIZ.length}`;
  }

  function renderQuestion() {
    const q = QUIZ[qIndex];
    quizResult.hidden = true;
    quizBody.hidden = false;
    qAnswered = false;
    if (quizTag) quizTag.textContent = q.tag;
    if (quizQuestion) quizQuestion.textContent = q.question;
    if (quizCounter) quizCounter.textContent = `Întrebarea ${qIndex + 1} din ${QUIZ.length}`;
    if (quizFeedback) {
      quizFeedback.hidden = true;
      quizFeedback.className = 'quiz__feedback';
      quizFeedback.textContent = '';
    }
    if (quizNext) {
      quizNext.disabled = true;
      quizNext.innerHTML = qIndex === QUIZ.length - 1
        ? 'Vezi rezultatul <svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg>'
        : 'Următoarea întrebare <svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg>';
    }
    if (quizOptions) {
      quizOptions.innerHTML = '';
      q.options.forEach((text, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option';
        btn.dataset.option = String(i);
        const letter = document.createElement('span');
        letter.className = 'option__letter';
        letter.textContent = 'ABCD'[i];
        const span = document.createElement('span');
        span.className = 'option__text';
        span.textContent = text;
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('class', 'icon option__icon');
        icon.setAttribute('aria-hidden', 'true');
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#i-check');
        icon.appendChild(use);
        btn.append(letter, span, icon);
        btn.addEventListener('click', () => answerQuestion(i));
        quizOptions.appendChild(btn);
      });
    }
    renderQuizDots();
    updateQuizScore();
  }

  function answerQuestion(choice) {
    if (qAnswered) return;
    qAnswered = true;
    const q = QUIZ[qIndex];
    const correct = choice === q.correct;
    qAnswers[qIndex] = correct;
    if (correct) qScore++;

    $$('.option', quizOptions).forEach((btn) => {
      const index = Number(btn.dataset.option);
      btn.disabled = true;
      if (index === q.correct) btn.classList.add('is-correct');
      else if (index === choice) btn.classList.add('is-wrong');
      else btn.classList.add('is-dim');
      const use = btn.querySelector('.option__icon use');
      if (index === choice && !correct) use?.setAttribute('href', '#i-close');
    });

    if (quizFeedback) {
      quizFeedback.hidden = false;
      quizFeedback.className = `quiz__feedback ${correct ? 'is-success' : 'is-error'}`;
      const title = document.createElement('strong');
      title.textContent = correct ? 'Corect!' : 'Nu chiar.';
      quizFeedback.append(title, document.createTextNode(q.explain));
    }
    if (quizNext) quizNext.disabled = false;
    renderQuizDots();
    updateQuizScore();
    if (correct) Sound.success();
    else Sound.error();
  }

  quizNext?.addEventListener('click', () => {
    if (!qAnswered) return;
    if (qIndex < QUIZ.length - 1) {
      qIndex++;
      renderQuestion();
      Sound.click();
    } else {
      showQuizResult();
    }
  });

  function showQuizResult() {
    const percent = Math.round((qScore / QUIZ.length) * 100);
    if (quizBody) quizBody.hidden = true;
    if (quizResult) quizResult.hidden = false;
    if (resultPercent) resultPercent.textContent = `${percent}%`;
    if (resultFraction) resultFraction.textContent = `${qScore} din ${QUIZ.length}`;
    if (scoreRingValue) {
      scoreRingValue.style.stroke = percent >= 60 ? '#1b5e4b' : '#c9652a';
      scoreRingValue.style.strokeDashoffset = String(364.4 * (1 - qScore / QUIZ.length));
    }
    if (resultTitle) {
      resultTitle.textContent = percent === 100 ? 'Perfect!' : percent >= 67 ? 'Foarte bine!' : percent >= 34 ? 'Bun început' : 'Mai exersăm';
    }
    if (resultMessage) {
      resultMessage.textContent = percent === 100
        ? 'Stăpânești transformatorul: principiu, formule și aplicații.'
        : percent >= 67
          ? 'Reia doar noțiunile la care ai ezitat și treci din nou prin simulator.'
          : percent >= 34
            ? 'Recitește secțiunile despre formule și pierderi, apoi încearcă din nou.'
            : 'Hai să reluăm teoria: inducția electromagnetică este cheia întregului subiect.';
    }
    if (quizCounter) quizCounter.textContent = 'Evaluare încheiată';
    renderQuizDots();
    updateQuizScore();
    if (percent >= 67) Sound.success();
  }

  function restartQuiz() {
    qIndex = 0;
    qScore = 0;
    qAnswered = false;
    qAnswers.length = 0;
    if (scoreRingValue) scoreRingValue.style.strokeDashoffset = '364.4';
    renderQuestion();
  }

  $('#quizReset')?.addEventListener('click', () => { restartQuiz(); Sound.click(); });
  $('#quizRestart')?.addEventListener('click', () => { restartQuiz(); Sound.click(); });
  renderQuestion();

  const initialTab = window.location.hash.replace('#', '');
  activateTab(tabNames.includes(initialTab) ? initialTab : 'teorie', { updateHash: false });
})();
