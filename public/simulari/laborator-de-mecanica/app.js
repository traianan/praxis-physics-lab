/* Aplicația: stare, simulare, taburi, inspector, conținut, preferințe. */
(function (root) {
  'use strict';

  var P = root.MecanicaPhysics;
  var I = root.MecanicaI18n;
  var R = root.MecanicaRender;
  var C = root.MecanicaContent;
  var AU = root.MecanicaAudio;
  var PR = root.MecanicaPresets;
  var CH = root.MecanicaCharts;

  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); };
  var SVG = function (paths, extra) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (extra || '') + '>' + paths + '</svg>';
  };

  var TOOL_ICONS = {
    select: SVG('<path d="m5 3 14 8-6 1.4L10 19 5 3Z"/>'),
    incline: SVG('<path d="M3 20h18L3 7v13Z"/><path d="M3 20 21 7"/>'),
    horizontal: SVG('<path d="M3 14h18M5 14v6M19 14v6"/>'),
    body: SVG('<rect x="5" y="10" width="14" height="9" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
    pulley: SVG('<circle cx="12" cy="10" r="6"/><circle cx="12" cy="10" r="1.6"/><path d="M12 4V2M8 19h8M9 15l-1 4M15 15l1 4"/>'),
    string: SVG('<path d="M4 6c3 0 3 4 0 4s-3 4 0 4 3 4 0 4"/><circle cx="17" cy="8" r="3"/><path d="M17 11v7"/>'),
    spring: SVG('<path d="M4 12h3l2-5 3 10 3-10 2 5h3"/><path d="M3 5v14M21 5v14"/>'),
    force: SVG('<path d="M4 12h14M13 6l6 6-6 6"/><path d="M4 5v14"/>'),
    erase: SVG('<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7M14 10v7"/>')
  };

  var TOOLS = [
    { id: 'select', key: 'select' },
    { id: 'incline', key: 'incline' },
    { id: 'horizontal', key: 'horizontal' },
    { id: 'body', key: 'body' },
    { id: 'pulley', key: 'pulley' },
    { id: 'string', key: 'string' },
    { id: 'spring', key: 'spring' },
    { id: 'force', key: 'force' },
    { id: 'erase', key: 'erase' }
  ];

  var TAB_HASH = {
    lab: 'laborator', theory: 'teorie', charts: 'grafice',
    exercises: 'exercitii', problems: 'probleme', quiz: 'evaluare'
  };
  var HASH_TAB = {};
  Object.keys(TAB_HASH).forEach(function (k) { HASH_TAB[TAB_HASH[k]] = k; });

  var state = null;
  var ui = {
    tab: 'lab',
    tool: 'select',
    aspect: 'realist',
    showForces: true,
    showVelocity: true,
    speed: 1,
    selectedId: null,
    selectedKind: null,
    hoverId: null,
    presetId: 'incline',
    chartMetric: 'v',
    chartWindow: 10,
    pulleyAngle: 0,
    pendingBodies: [],
    sound: false,
    board: false,
    textScale: 100,
    contrast: false,
    reduceMotion: false,
    lang: 'ro'
  };

  var els = {};
  var drag = null;
  var lastFrame = 0;
  var sampleAcc = 0;
  var stillTime = 0;
  var lastLive = 0;
  var lastChart = 0;
  var lastSave = 0;
  var chartHoverX = null;
  var contentBuilt = { theory: false, exercises: false, problems: false, quiz: false };
  var quiz = { index: 0, answers: [], done: false };
  var exerciseDone = {};
  var storageKey = 'mecanica-lab-v1';

  function t(key, vars) { return I.t(key, vars); }
  function nf(v, d) { return I.nf(v, d); }
  function num(v, d) { return I.num(v, d); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function langText(obj) {
    if (!obj) return '';
    return obj[ui.lang] || obj.ro || obj.en || '';
  }

  function toast(message, kind, action) {
    var region = els.toast;
    if (!region) return;
    var node = document.createElement('div');
    node.className = 'toast ' + (kind || '');
    var icon = kind === 'error'
      ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>'
      : kind === 'warn'
        ? '<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5M12 17h.01"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>';
    node.innerHTML = icon;
    var span = document.createElement('span');
    span.textContent = message;
    node.appendChild(span);
    if (action && action.label && action.fn) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label;
      btn.addEventListener('click', function () {
        node.remove();
        action.fn();
      });
      node.appendChild(btn);
    }
    region.appendChild(node);
    window.setTimeout(function () {
      node.style.opacity = '0';
      node.style.transform = 'translateY(6px)';
      window.setTimeout(function () { node.remove(); }, 220);
    }, action ? 7000 : 3200);
  }

  function storageGet() {
    try {
      var raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function storageSet() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        lang: ui.lang,
        textScale: ui.textScale,
        contrast: ui.contrast,
        reduceMotion: ui.reduceMotion,
        showForces: ui.showForces,
        showVelocity: ui.showVelocity,
        aspect: ui.aspect,
        speed: ui.speed,
        presetId: ui.presetId
      }));
    } catch (e) { /* localStorage poate fi blocat */ }
  }

  /* ---------- starea sistemului ---------- */
  function loadPreset(id, quiet) {
    state = PR.get(id);
    ui.presetId = id;
    ui.selectedId = null;
    ui.selectedKind = null;
    ui.pendingBodies = [];
    state.settings.showForces = ui.showForces;
    state.settings.showVelocity = ui.showVelocity;
    state.settings.aspect = ui.aspect;
    state.settings.sound = AU.isEnabled();
    state.settings.timeScale = ui.speed;
    P.syncInitial(state);
    resetChartData();
    updateEmpty();
    renderPresetButtons();
    renderInspector();
    renderMeasurements();
    updateHud();
    drawCharts(true);
    storageSet();
    if (!quiet) {
      var preset = null;
      for (var i = 0; i < PR.PRESETS.length; i++) if (PR.PRESETS[i].id === id) preset = PR.PRESETS[i];
      if (preset) toast(t('toast.preset', { name: ui.lang === 'ro' ? preset.ro : preset.en }), 'ok');
    }
  }

  function resetChartData() {
    state.samples = [];
    state.events = [];
    sampleAcc = 0;
    chartHoverX = null;
    els.sampleCount.textContent = t('charts.samples', { n: 0 });
    renderSummary();
  }

  function systemHasContent() {
    return state && (state.bodies.length || state.planes.length || state.pulleys.length || state.strings.length);
  }

  function updateEmpty() {
    var empty = !systemHasContent();
    if (els.emptyOverlay) els.emptyOverlay.hidden = !empty;
    if (!empty) {
      els.sceneCanvas.removeAttribute('aria-label');
      els.sceneCanvas.setAttribute('aria-label', t('lab.howTo'));
    }
  }

  /* ---------- inițializare ---------- */
  function init() {
    els = {
      topbar: $('#topbar'),
      revealHeader: $('#reveal-header'),
      displayButton: $('#display-button'),
      displayPopover: $('#display-popover'),
      langButton: $('#lang-button'),
      langPopover: $('#lang-popover'),
      langLabel: $('#lang-label'),
      soundButton: $('#sound-button'),
      soundLabel: $('#sound-label'),
      boardButton: $('#board-button'),
      guideButton: $('#guide-button'),
      presetButtons: $('#preset-buttons'),
      customBadge: $('#custom-badge'),
      aspectButton: $('#aspect-button'),
      aspectLabel: $('#aspect-label'),
      playButton: $('#play-button'),
      playLabel: $('#play-label'),
      stepButton: $('#step-button'),
      resetButton: $('#reset-button'),
      speedSelect: $('#speed-select'),
      showForces: $('#show-forces'),
      showVelocity: $('#show-velocity'),
      forcesToggle: $('#forces-toggle'),
      velocityToggle: $('#velocity-toggle'),
      clearButton: $('#clear-button'),
      toolList: $('#tool-list'),
      sceneCanvas: $('#scene-canvas'),
      sceneCard: $('#scene-card'),
      canvasWrap: $('#canvas-wrap'),
      emptyOverlay: $('#empty-overlay'),
      emptyStart: $('#empty-start'),
      sceneHint: $('#scene-hint'),
      legend: $('#legend'),
      sceneGuide: $('#scene-guide'),
      miniChart: $('#mini-chart'),
      miniEnergyLegend: $('#mini-energy-legend'),
      miniTabs: $('#mini-tabs'),
      miniReset: $('#mini-reset'),
      openCharts: $('#open-charts'),
      inspectorName: $('#inspector-name'),
      inspectorBody: $('#inspector-body'),
      deleteButton: $('#delete-button'),
      measureState: $('#measure-state'),
      measureGrid: $('#measure-grid'),
      measureRows: $('#measure-rows'),
      energyTotal: $('#energy-total'),
      barK: $('#bar-k'),
      barU: $('#bar-u'),
      barW: $('#bar-w'),
      valK: $('#val-k'),
      valU: $('#val-u'),
      valW: $('#val-w'),
      measureDetails: $('#measure-details'),
      chartWindow: $('#chart-window'),
      exportCsv: $('#export-csv'),
      chartsReset: $('#charts-reset'),
      chartV: $('#chart-v'),
      chartA: $('#chart-a'),
      chartT: $('#chart-T'),
      chartE: $('#chart-E'),
      chartVnow: $('#chart-v-now'),
      chartAnow: $('#chart-a-now'),
      chartTnow: $('#chart-T-now'),
      chartEnow: $('#chart-E-now'),
      sampleCount: $('#sample-count'),
      experimentSummary: $('#experiment-summary'),
      theoryContent: $('#theory-content'),
      exercisesContent: $('#exercises-content'),
      problemsContent: $('#problems-content'),
      quizContent: $('#quiz-content'),
      guideDialog: $('#guide-dialog'),
      guideBody: $('#guide-body'),
      detailsDialog: $('#details-dialog'),
      detailsBody: $('#details-body'),
      energyDialog: $('#energy-dialog'),
      toast: $('#toast-region'),
      hudTime: $('#hud-time'),
      hudG: $('#hud-g'),
      hudSystem: $('#hud-system'),
      hudStatus: $('#hud-status'),
      liveDot: $('#live-dot'),
      contrastToggle: $('#contrast-toggle'),
      motionToggle: $('#motion-toggle'),
      fullscreenButton: $('#fullscreen-button'),
      heroStart: $('#hero-start'),
      heroGuide: $('#hero-guide'),
      main: $('#main')
    };

    restorePreferences();
    applyPreferences();
    bindChrome();
    bindToolbox();
    bindCanvas();
    bindInspector();
    bindMeasurementDialogs();
    bindChartControls();
    bindGuide();
    bindKeyboard();
    bindMessages();

    I.onChange(function () {
      ui.lang = I.getLang();
      updateLanguageLabel();
      refreshLanguage();
    });
    updateLanguageLabel();

    var initial = 'incline';
    var stored = storageGet();
    if (stored && stored.presetId) initial = stored.presetId;
    loadPreset(initial, true);

    updateTabFromHash();
    renderPresetButtons();
    renderToolbox();
    renderLegend();
    renderInspector();
    renderMeasurements();
    updateHud();
    updateSoundButton();

    requestAnimationFrame(frameLoop);
    notifyReady();
  }

  function restorePreferences() {
    var s = storageGet();
    if (!s) return;
    if (s.lang === 'en') { I.setLang('en'); ui.lang = 'en'; }
    if (typeof s.textScale === 'number') ui.textScale = s.textScale;
    ui.contrast = !!s.contrast;
    ui.reduceMotion = !!s.reduceMotion;
    if (typeof s.showForces === 'boolean') ui.showForces = s.showForces;
    if (typeof s.showVelocity === 'boolean') ui.showVelocity = s.showVelocity;
    if (s.aspect === 'schematic') ui.aspect = 'schematic';
    if ([0.25, 0.5, 1, 2].indexOf(Number(s.speed)) >= 0) ui.speed = Number(s.speed);
    if (s.presetId && s.presetId !== 'empty' && PR.PRESETS.some(function (p) { return p.id === s.presetId; })) {
      ui.presetId = s.presetId;
    }
  }

  function applyPreferences() {
    document.documentElement.style.setProperty('--text-scale', String(ui.textScale / 100));
    document.body.classList.toggle('high-contrast', ui.contrast);
    document.body.classList.toggle('reduce-motion', ui.reduceMotion);
    if (ui.board) document.body.classList.add('board-mode'); else document.body.classList.remove('board-mode');
    els.contrastToggle.checked = ui.contrast;
    els.motionToggle.checked = ui.reduceMotion;
    $$('[data-text-scale]').forEach(function (b) {
      b.setAttribute('aria-pressed', Number(b.getAttribute('data-text-scale')) === ui.textScale ? 'true' : 'false');
    });
    els.showForces.checked = ui.showForces;
    els.showVelocity.checked = ui.showVelocity;
    els.forcesToggle.checked = ui.showForces;
    els.velocityToggle.checked = ui.showVelocity;
    els.aspectLabel.textContent = t(ui.aspect === 'realist' ? 'lab.aspectReal' : 'lab.aspectSchematic');
    els.speedSelect.value = String(ui.speed);
    els.boardButton.setAttribute('aria-pressed', String(ui.board));
    els.sceneCard.classList.toggle('schematic', ui.aspect === 'schematic');
  }

  /* ---------- limbă ---------- */
  function updateLanguageLabel() {
    if (els.langLabel) els.langLabel.textContent = ui.lang.toUpperCase();
    $$('.lang-option').forEach(function (b) {
      b.setAttribute('aria-current', b.getAttribute('data-lang') === ui.lang ? 'true' : 'false');
    });
  }

  function refreshLanguage() {
    applyPreferences();
    renderPresetButtons();
    renderToolbox();
    renderLegend();
    renderInspector();
    renderMeasurements();
    renderSummary();
    updateHud();
    updateSoundButton();
    updatePlayButton();
    els.guideBody.innerHTML = guideHtml();
    ['theory', 'exercises', 'problems', 'quiz'].forEach(function (k) { contentBuilt[k] = false; });
    if (ui.tab !== 'lab') renderTabContent(ui.tab);
    document.title = t('app.title');
    storageSet();
  }

  /* ---------- butoane de sistem ---------- */
  function renderPresetButtons() {
    var html = '';
    for (var i = 0; i < PR.PRESETS.length; i++) {
      var p = PR.PRESETS[i];
      var name = ui.lang === 'ro' ? p.ro : p.en;
      var hint = ui.lang === 'ro' ? p.hintRo : p.hintEn;
      var pressed = ui.presetId === p.id;
      html += '<button type="button" class="model-btn" data-preset="' + p.id + '" aria-pressed="' + pressed + '" title="' + esc(hint) + '">' + esc(name) + '</button>';
    }
    els.presetButtons.innerHTML = html;
    els.customBadge.hidden = !!ui.presetId;
  }

  function renderToolbox() {
    var html = '';
    for (var i = 0; i < TOOLS.length; i++) {
      var tool = TOOLS[i];
      var pressed = ui.tool === tool.id;
      html += '<button type="button" class="tool-btn" data-tool="' + tool.id + '" aria-pressed="' + pressed + '" draggable="' + (tool.id !== 'select' && tool.id !== 'erase') + '">' +
        '<span class="tool-icon">' + TOOL_ICONS[tool.id] + '</span>' +
        '<span class="tool-copy"><span class="tool-name">' + esc(t('tools.' + tool.key)) + '</span>' +
        '<span class="tool-sub">' + esc(t('tools.' + tool.key + '.sub')) + '</span></span></button>';
    }
    els.toolList.innerHTML = html;
  }

  function renderLegend() {
    if (!els.legend) return;
    var items = [
      ['gravity', t('scene.legend.gravity'), R.COLORS.gravity],
      ['normal', t('scene.legend.normal'), R.COLORS.normal],
      ['friction', t('scene.legend.friction'), R.COLORS.friction],
      ['tension', t('scene.legend.tension'), R.COLORS.tension],
      ['velocity', t('scene.legend.velocity'), R.COLORS.velocity]
    ];
    els.legend.innerHTML = items.map(function (it) {
      return '<span class="legend-item"><i class="legend-dot" style="background:' + it[2] + '"></i>' + esc(it[1]) + '</span>';
    }).join('');
  }

  function showSceneHint(text) {
    if (!text) {
      els.sceneHint.classList.remove('visible');
      els.sceneHint.textContent = '';
      return;
    }
    els.sceneHint.textContent = text;
    els.sceneHint.classList.add('visible');
    window.clearTimeout(showSceneHint._timer);
    showSceneHint._timer = window.setTimeout(function () {
      els.sceneHint.classList.remove('visible');
    }, 4600);
  }

  /* ---------- simulare ---------- */
  function updatePlayButton() {
    var running = state && state.running;
    els.playButton.setAttribute('aria-pressed', running ? 'true' : 'false');
    els.playLabel.textContent = t(running ? 'lab.pause' : 'lab.play');
  }

  function togglePlay() {
    if (!state) return;
    if (state.running) {
      state.running = false;
      var lastSample = state.samples[state.samples.length - 1];
      if (lastSample && state.t > lastSample.t + 1e-6) pushSample();
      updatePlayButton();
      AU.stopLoops();
      updateHud();
      renderSummary();
      drawCharts(false);
      return;
    }
    if (systemHasContent()) {
      state.running = true;
      sampleAcc = 0;
      stillTime = 0;
      if (!state.samples.length) pushSample();
      updatePlayButton();
      AU.click();
      updateHud();
    }
  }

  function stepOnce() {
    if (!state || !systemHasContent()) return;
    state.running = false;
    P.evaluate(state);
    P.advance(state, 0.02);
    pushSample();
    updatePlayButton();
    renderMeasurements();
    renderSummary();
    updateHud();
    drawCharts(true);
    AU.click();
  }

  function resetSimulation() {
    if (!state) return;
    P.reset(state);
    resetChartData();
    updatePlayButton();
    renderMeasurements();
    updateHud();
    drawCharts(true);
    AU.click();
  }

  function pushSample() {
    var m = P.measure(state);
    var maxV = 0, maxA = 0, maxT = 0;
    var bodies = {};
    for (var i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      if (Math.abs(b.v) > maxV) maxV = Math.abs(b.v);
      if (Math.abs(b.a) > maxA) maxA = Math.abs(b.a);
      if (Math.abs(b.tension || 0) > maxT) maxT = Math.abs(b.tension || 0);
      bodies[b.id] = { v: b.v || 0, a: b.a || 0, T: b.tension || 0 };
    }
    if (m.system.T > maxT) maxT = m.system.T;
    state.samples.push({
      t: state.t,
      v: maxV,
      a: maxA,
      T: maxT,
      K: m.system.K,
      U: m.system.U,
      Wf: Math.abs(m.system.Wf),
      Wimpact: Math.abs(m.system.Wimpact || 0),
      bodies: bodies,
      E: m.system.E
    });
    if (state.samples.length > 20000) state.samples.splice(0, state.samples.length - 20000);
  }

  function maxSpeed() {
    var v = 0;
    for (var i = 0; i < state.bodies.length; i++) v = Math.max(v, Math.abs(state.bodies[i].v || 0));
    return v;
  }

  function allStill() {
    for (var i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      if (Math.abs(b.v || 0) > 0.004 || Math.abs(b.a || 0) > 0.004) return false;
    }
    return true;
  }

  function frameLoop(now) {
    requestAnimationFrame(frameLoop);
    if (!state) return;
    if (!lastFrame) lastFrame = now;
    var dt = Math.min(0.06, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;

    if (state.running) {
      var sim = dt * ui.speed;
      P.advance(state, sim);
      sampleAcc += sim;
      if (sampleAcc >= 0.02) {
        sampleAcc = 0;
        pushSample();
      }
      var vmax = maxSpeed();
      ui.pulleyAngle += (vmax * dt * ui.speed) / 0.16;
      AU.updateMotion({ speed: vmax, pulley: vmax / 0.16 });

      if (allStill()) {
        stillTime += dt;
        if (stillTime > 0.9 && state.t > 0.2) {
          state.running = false;
          AU.stopLoops();
          updatePlayButton();
        }
      } else {
        stillTime = 0;
      }
      if (state.events.length) drainEvents();
    } else {
      AU.updateMotion({ speed: 0, pulley: 0 });
    }

    drawScene();

    if (now - lastLive > 140) {
      lastLive = now;
      renderMeasurements();
      updateHud();
      if (state.running) {
        renderInspectorLive();
        renderSummary();
      }
    }
    if (now - lastChart > 110) {
      lastChart = now;
      if (state.running || state.samples.length) {
        drawMini();
        if (ui.tab === 'charts') drawFullCharts();
      }
      if (state.running) {
        var last = state.samples[state.samples.length - 1];
        if (last) {
          els.chartVnow.textContent = num(last.v, 2) + ' ' + t('unit.ms');
          els.chartAnow.textContent = num(last.a, 2) + ' ' + t('unit.ms2');
          els.chartTnow.textContent = num(last.T, 1) + ' ' + t('unit.N');
          els.chartEnow.textContent = num(last.E, 2) + ' ' + t('unit.J');
        }
      }
    }
  }

  function drainEvents() {
    while (state.events.length) {
      var ev = state.events.shift();
      if (ev.type === 'impact') AU.impact(ev.strength);
      if (ev.type === 'taut' && ev.strength > 0.4) AU.impact(ev.strength * 0.5);
    }
  }

  function drawScene() {
    if (!els.sceneCanvas || !state) return;
    var ctx = els.sceneCanvas.getContext('2d');
    R.draw(ctx, state, {
      aspect: ui.aspect,
      showForces: ui.showForces,
      showVelocity: ui.showVelocity,
      selectedId: ui.selectedId,
      hoverId: ui.hoverId,
      pulleyAngle: ui.pulleyAngle,
      running: state.running
    });
  }

  function updateHud() {
    if (!state) return;
    els.hudTime.textContent = num(state.t, 2) + ' s';
    els.hudG.textContent = nf(P.gravity(state), 2) + ' m/s²';
    var label = '';
    if (ui.presetId) {
      for (var i = 0; i < PR.PRESETS.length; i++) {
        if (PR.PRESETS[i].id === ui.presetId) label = ui.lang === 'ro' ? PR.PRESETS[i].ro : PR.PRESETS[i].en;
      }
    } else {
      label = t('lab.custom');
    }
    els.hudSystem.textContent = label;
    var moving = false;
    for (var j = 0; j < state.bodies.length; j++) if (Math.abs(state.bodies[j].v) > 0.004) moving = true;
    els.hudStatus.textContent = t(state.running ? (moving ? 'lab.running' : 'lab.static') : 'lab.paused');
    els.liveDot.classList.toggle('on', !!state.running);
  }

  /* ---------- măsurători ---------- */
  function renderMeasurements() {
    if (!state) return;
    var m = P.measure(state);
    var aMax = 0, vMax = 0, fMax = 0;
    for (var i = 0; i < state.bodies.length; i++) {
      aMax = Math.max(aMax, Math.abs(state.bodies[i].a || 0));
      vMax = Math.max(vMax, Math.abs(state.bodies[i].v || 0));
      fMax = Math.max(fMax, Math.abs(state.bodies[i].friction || 0));
    }
    var stats = [
      { k: 'measure.a', v: num(aMax, 2), u: 'ms2', accent: true },
      { k: 'measure.v', v: num(vMax, 2), u: 'ms' },
      { k: 'measure.T', v: num(m.system.T, 1), u: 'N' },
      { k: 'measure.f', v: num(fMax, 1), u: 'N' }
    ];
    els.measureGrid.innerHTML = stats.map(function (s) {
      return '<div class="measure-stat' + (s.accent ? ' accent' : '') + '"><span class="k">' + esc(t(s.k)) + '</span>' +
        '<span class="v">' + s.v + '<small>' + t('unit.' + s.u) + '</small></span></div>';
    }).join('');

    var impactLoss = Math.abs(m.system.Wimpact || 0);
    var frictionLoss = Math.abs(m.system.Wf);
    var total = m.system.K + m.system.U + frictionLoss + impactLoss;
    var kPct = total > 1e-6 ? m.system.K / total * 100 : 0;
    var uPct = total > 1e-6 ? m.system.U / total * 100 : 0;
    var wPct = total > 1e-6 ? (frictionLoss + impactLoss) / total * 100 : 0;
    els.barK.style.width = kPct + '%';
    els.barU.style.width = uPct + '%';
    els.barW.style.width = wPct + '%';
    els.energyTotal.textContent = 'E = ' + num(m.system.E, 2) + ' ' + t('unit.J');
    els.valK.textContent = num(m.system.K, 2) + ' J';
    els.valU.textContent = num(m.system.U, 2) + ' J';
    els.valW.textContent = num(frictionLoss + impactLoss, 2) + ' J';

    els.measureRows.innerHTML = state.bodies.map(function (b, idx) {
      return '<div class="measure-body-row">' +
        '<span class="name"><i class="series" style="background:' + R.SERIES[idx % R.SERIES.length] + '"></i>' + esc(b.label) + '</span>' +
        '<span class="vals"><span>v <strong>' + num(b.v, 2) + '</strong></span><span>a <strong>' + num(b.a, 2) + '</strong></span></span>' +
        '<span class="vals"><span>T <strong>' + num(b.tension || 0, 1) + '</strong></span></span></div>';
    }).join('');

    var running = state.running;
    var moving = vMax > 0.004;
    var mode = running ? (moving ? 'running' : 'static') : (state.t > 0 && !moving ? 'static' : 'ready');
    els.measureState.textContent = t(mode === 'running' ? 'measure.running' : mode === 'static' ? 'measure.static' : 'measure.ready');
    els.measureState.className = 'measure-badge' + (mode === 'running' ? ' on' : mode === 'static' ? ' static' : '');
  }

  function renderSummary() {
    if (!els.experimentSummary || !state) return;
    var s = CH.summary(state);
    var items = [
      ['charts.duration', num(s.duration, 2) + ' s'],
      ['charts.maxV', num(s.maxV, 2) + ' ' + t('unit.ms')],
      ['charts.maxA', num(s.maxA, 2) + ' ' + t('unit.ms2')],
      ['charts.maxT', num(s.maxT, 1) + ' ' + t('unit.N')],
      ['charts.distance', num(s.distance, 2) + ' ' + t('unit.m')],
      ['charts.finalE', num(s.finalE, 2) + ' ' + t('unit.J')],
      ['charts.loss', num(s.loss, 2) + ' ' + t('unit.J')],
      ['charts.samplesLabel', String(s.samples)]
    ];
    els.experimentSummary.innerHTML = items.map(function (it) {
      return '<div class="summary-item"><span class="k">' + esc(t(it[0])) + '</span><span class="v">' + esc(it[1]) + '</span></div>';
    }).join('');
    els.sampleCount.textContent = t('charts.samples', { n: s.samples });
  }

  /* ============================================================
     Interacțiuni, inspector, grafice, taburi
     ============================================================ */

  var progressKey = 'mecanica-lab-progress-v1';
  var exerciseAnswers = {};
  var theoryObserver = null;

  function loadProgress() {
    try {
      var raw = localStorage.getItem(progressKey);
      if (!raw) return;
      var data = JSON.parse(raw);
      exerciseDone = data && data.done ? data.done : {};
      exerciseAnswers = data && data.answers ? data.answers : {};
    } catch (e) { /* progresul local este opțional */ }
  }

  function saveProgress() {
    try {
      localStorage.setItem(progressKey, JSON.stringify({ done: exerciseDone, answers: exerciseAnswers }));
    } catch (e) { /* ignorat */ }
  }

  function findSelected() {
    if (!state || !ui.selectedId) return null;
    var kind = ui.selectedKind;
    var list = kind === 'plane' ? state.planes
      : kind === 'pulley' ? state.pulleys
        : kind === 'string' ? state.strings
          : kind === 'body' ? state.bodies : null;
    var item = list ? P.findById(list, ui.selectedId) : null;
    return item ? { kind: kind, item: item } : null;
  }

  function selectElement(kind, id) {
    ui.selectedKind = kind;
    ui.selectedId = id;
    renderInspector();
    drawScene();
  }

  function clearSelection() {
    ui.selectedKind = null;
    ui.selectedId = null;
    renderInspector();
  }

  /* Editarea unei proprietăți readuce sistemul la pozițiile inițiale,
     apoi aplică modificarea și reîncadrează configurația. */
  function configureChange(message, mutator) {
    if (!state) return;
    state.running = false;
    updatePlayButton();
    AU.stopLoops();
    P.reset(state);
    if (typeof mutator === 'function') mutator();
    P.syncPlanes(state);
    P.syncInitial(state);
    resetChartData();
    ui.presetId = null;
    renderPresetButtons();
    updateEmpty();
    renderInspector();
    renderMeasurements();
    updateHud();
    drawCharts(true);
    drawScene();
    storageSet();
    if (message) toast(message, 'ok');
  }

  function modeLabel(mode) {
    var key = 'measure.mode.' + (mode || 'rest');
    var text = t(key);
    return text === key ? (mode || '') : text;
  }

  /* ---------- inspector ---------- */
  function option(value, label, selected) {
    return '<option value="' + esc(value) + '"' + (selected ? ' selected' : '') + '>' + esc(label) + '</option>';
  }

  function materialOptions(selected) {
    var order = ['lemn', 'otel', 'aluminiu', 'cauciuc', 'gheata', 'sticla', 'teflon', 'asfalt', 'ideal'];
    return order.map(function (id) {
      var mt = P.MATERIALS[id];
      return option(id, t('material.' + id), id === selected);
    }).join('');
  }

  function planeOptions(selected, includeNone) {
    var html = includeNone ? option('', t('insp.system'), !selected) : '';
    state.planes.forEach(function (pl) {
      html += option('plane:' + pl.id, pl.label || pl.id, selected === pl.id ? true : false);
    });
    return html;
  }

  function supportOptions(body) {
    var selected = body.planeId ? 'plane:' + body.planeId : body.pulleyId ? 'pulley:' + body.pulleyId : '';
    var html = '';
    state.planes.forEach(function (pl) {
      var value = 'plane:' + pl.id;
      html += option(value, pl.label || pl.id, selected === value);
    });
    state.pulleys.forEach(function (pu) {
      var value = 'pulley:' + pu.id;
      html += option(value, (pu.label || pu.id) + ' · ' + t('insp.pulley'), selected === value);
    });
    return html;
  }

  function stepper(kind, id, field, value, min, max, step, unit) {
    return '<div class="stepper">' +
      '<button type="button" data-step="-' + step + '" aria-label="−">−</button>' +
      '<input type="number" inputmode="decimal" value="' + Number(value).toFixed(2) + '" min="' + min + '" max="' + max + '" step="' + step + '"' +
      ' data-kind="' + kind + '" data-id="' + esc(id) + '" data-field="' + field + '" aria-label="' + esc(unit || field) + '">' +
      '<button type="button" data-step="' + step + '" aria-label="+">+</button>' +
      '</div>';
  }

  function rangeRow(kind, id, field, value, min, max, step, unit, label) {
    return '<div class="slider-row">' +
      '<span class="praxis-range-stepper">' +
        '<button type="button" data-range-step="-1" aria-label="' + esc(label + ' −') + '">−</button>' +
        '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"' +
        ' data-kind="' + kind + '" data-id="' + esc(id) + '" data-field="' + field + '"' +
        (label ? ' aria-label="' + esc(label) + '"' : '') + '>' +
        '<button type="button" data-range-step="1" aria-label="' + esc(label + ' +') + '">+</button>' +
      '</span>' +
      '<span class="insp-value" data-live="' + field + '">' + num(value, 2) + ' ' + esc(unit || '') + '</span>' +
      '</div>';
  }

  function kv(label, html, live) {
    return '<span>' + esc(label) + '</span><strong' + (live ? ' data-live="' + live + '"' : '') + '>' + html + '</strong>';
  }

  function renderInspector() {
    if (!els.inspectorBody || !state) return;
    var found = findSelected();
    var deleteBtn = els.deleteButton;
    if (deleteBtn) deleteBtn.hidden = !found;

    if (!found) {
      els.inspectorName.textContent = t('insp.system');
      var massSum = state.bodies.reduce(function (a, b) { return a + b.mass; }, 0);
      var mode = state.running ? 'running' : 'static';
      var gravityKey = state.settings.gravity || 'earth';
      els.inspectorBody.innerHTML =
        '<p class="insp-empty">' + esc(t('insp.emptyText')) + '</p>' +
        '<div class="insp-section">' +
          '<label class="insp-label" for="inspect-gravity">' + esc(t('lab.gravity')) + '</label>' +
          '<select class="select" id="inspect-gravity" data-kind="system" data-field="gravity">' +
            option('earth', t('gravity.earth') + ' · ' + nf(9.81, 2) + ' m/s²', gravityKey === 'earth') +
            option('moon', t('gravity.moon') + ' · ' + nf(1.62, 2) + ' m/s²', gravityKey === 'moon') +
            option('mars', t('gravity.mars') + ' · ' + nf(3.71, 2) + ' m/s²', gravityKey === 'mars') +
          '</select>' +
        '</div>' +
        '<div class="insp-section"><div class="insp-kv">' +
          kv(t('insp.body'), String(state.bodies.length)) +
          kv(t('insp.plane'), String(state.planes.length)) +
          kv(t('insp.pulley'), String(state.pulleys.length)) +
          kv(t('common.total') + ' m', num(massSum, 2) + ' kg') +
          kv(t('insp.energy'), num(state.bodies.reduce(function (a, b) { return a + (b.E || 0); }, 0), 2) + ' J', 'systemE') +
        '</div></div>' +
        '<div class="insp-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="open-guide">' + esc(t('lab.howTo')) + '</button>' +
        '</div>';
      return;
    }

    var kind = found.kind;
    var item = found.item;
    els.inspectorName.textContent = item.label || t('insp.' + kind);

    if (kind === 'plane') {
      var height = item.lengthM * Math.sin(P.deg2rad(item.angleDeg));
      var pairChip = item.customFriction
        ? '<span class="insp-tag warn">' + esc(t('insp.customFriction')) + '</span>'
        : '<span class="insp-tag">' + esc(t('material.' + item.surface)) + '</span>';
      els.inspectorBody.innerHTML =
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.plane')) + ' ' + pairChip + '</label>' +
          '<input class="input" type="text" value="' + esc(item.label || '') + '" maxlength="24" data-kind="plane" data-id="' + esc(item.id) + '" data-field="label">' +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.angle')) + ' <span class="unit">°</span></label>' +
          rangeRow('plane', item.id, 'angleDeg', item.angleDeg.toFixed(1), 0, 60, 1, '°', t('insp.angle')) +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.length')) + ' <span class="unit">m</span></label>' +
          rangeRow('plane', item.id, 'lengthM', item.lengthM.toFixed(2), 0.8, 3.2, 0.05, 'm', t('insp.length')) +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.surface')) + '</label>' +
          '<select class="select" data-kind="plane" data-id="' + esc(item.id) + '" data-field="surface">' + materialOptions(item.surface) + '</select>' +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="switch-row"><span>' + esc(t('insp.customFriction')) + '</span>' +
            '<input type="checkbox" data-kind="plane" data-id="' + esc(item.id) + '" data-field="customFriction"' + (item.customFriction ? ' checked' : '') + '><span class="switch" aria-hidden="true"></span></label>' +
          (item.customFriction
            ? '<div class="insp-row" style="margin-top:6px">' +
                '<div style="flex:1"><label class="insp-label">' + esc(t('insp.muS')) + '</label>' + stepper('plane', item.id, 'mus', item.mus, 0, 1.5, 0.01, '') + '</div>' +
                '<div style="flex:1"><label class="insp-label">' + esc(t('insp.muK')) + '</label>' + stepper('plane', item.id, 'muk', item.muk, 0, 1.5, 0.01, '') + '</div>' +
              '</div>'
            : '') +
        '</div>' +
        '<div class="insp-section"><div class="insp-kv">' +
          kv(t('insp.height'), num(height, 2) + ' m', 'height') +
          kv(t('insp.position'), num(item.x, 0) + ' px') +
          kv(t('insp.friction'), pairChip) +
        '</div></div>' +
        '<p class="insp-note">' + esc(t('insp.note.plane')) + '</p>' +
        '<hr class="insp-divider">' +
        '<div class="insp-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="duplicate">' + esc(t('insp.duplicate')) + '</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete">' + esc(t('insp.delete')) + '</button>' +
        '</div>';
      return;
    }

    if (kind === 'body') {
      var contact = item.planeId ? P.contactFor(item, P.findById(state.planes, item.planeId)) : null;
      var pairText = '';
      var pairNote = '';
      if (contact) {
        if (contact.ideal) {
          pairText = '<span class="insp-tag ok">' + esc(t('insp.note.ideal')) + '</span>';
        } else {
          pairText = '<span class="insp-tag">' + esc(t('material.' + (item.material || 'lemn'))) + ' · ' + esc(t('material.' + (P.findById(state.planes, item.planeId) || {}).surface || 'lemn')) + '</span>';
          if (contact.estimated) pairNote = '<p class="insp-note">' + esc(t('insp.note.estimated')) + '</p>';
        }
      }
      var lim = bodyPositionLimits(item);
      var touch = item.tension || 0;
      var forcePlane = item.planeId ? P.findById(state.planes, item.planeId) : null;
      var forceAxis = forcePlane ? P.planeGeometry(forcePlane).dir : { x: 0, y: 1 };
      var axisAngle = Math.atan2(forceAxis.y, forceAxis.x) * 180 / Math.PI;
      var forceAngle = item.forceAngleDeg == null ? axisAngle : item.forceAngleDeg;
      els.inspectorBody.innerHTML =
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.body')) + ' ' + pairText + '</label>' +
          '<input class="input" type="text" value="' + esc(item.label || '') + '" maxlength="24" data-kind="body" data-id="' + esc(item.id) + '" data-field="label">' +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.mass')) + ' <span class="unit">kg</span></label>' +
          rangeRow('body', item.id, 'mass', item.mass, 0.1, 20, 0.1, 'kg', t('insp.mass')) +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.material')) + '</label>' +
          '<select class="select" data-kind="body" data-id="' + esc(item.id) + '" data-field="material">' + materialOptions(item.material) + '</select>' +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.position')) + ' <span class="unit">m</span></label>' +
          rangeRow('body', item.id, 's', item.s.toFixed(2), lim.min, lim.max, 0.01, 'm', t('insp.position')) +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.velocity')) + ' <span class="unit">m/s</span></label>' +
          rangeRow('body', item.id, 'v', item.v.toFixed(2), -6, 6, 0.05, 'm/s', t('insp.velocity')) +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.force')) + ' <span class="unit">N</span></label>' +
          rangeRow('body', item.id, 'appliedForce', item.appliedForce || 0, -30, 30, 0.5, 'N', t('insp.force')) +
        '</div>' +
        (item.springK > 0
          ? '<div class="insp-section"><label class="switch-row"><span>' + esc(t('insp.forceThroughSpring')) + '</span>' +
            '<input type="checkbox" data-kind="body" data-id="' + esc(item.id) + '" data-field="forceThroughSpring"' + (item.forceThroughSpring ? ' checked' : '') + '><span class="switch" aria-hidden="true"></span></label>' +
            (item.forceThroughSpring ? '<p class="insp-note">' + esc(t('insp.springForceNote')) + '</p>' : '') + '</div>'
          : '') +
        (item.forceThroughSpring && item.springK > 0 ? '' : '<div class="insp-section">') +
          (item.forceThroughSpring && item.springK > 0 ? '' :
          '<label class="insp-label">' + esc(t('insp.forceDirection')) + ' <span class="unit">°</span></label>' +
          rangeRow('body', item.id, 'forceAngleDeg', forceAngle, 0, 360, 5, '°', t('insp.forceDirection'))) +
        (item.forceThroughSpring && item.springK > 0 ? '' : '</div>') +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.spring')) + ' <span class="unit">N/m</span></label>' +
          rangeRow('body', item.id, 'springK', item.springK || 0, 0, 100, 1, 'N/m', t('insp.spring')) +
          (item.springK > 0
            ? '<div style="margin-top:7px"><label class="insp-label">' + esc(t('insp.springRest')) + ' <span class="unit">m</span></label>' +
              rangeRow('body', item.id, 'springRestS', item.springRestS || 0, P.coordinateLimits(state, item).min, P.coordinateLimits(state, item).max, 0.01, 'm', t('insp.springRest')) + '</div>'
            : '') +
          (item.springK > 0 ? '<p class="insp-note">' + esc(t('insp.springNote')) + '</p>' : '') +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="switch-row"><span>' + esc(t('insp.held')) + '</span>' +
            '<input type="checkbox" data-kind="body" data-id="' + esc(item.id) + '" data-field="held"' + (item.held ? ' checked' : '') + '><span class="switch" aria-hidden="true"></span></label>' +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.connectedBodies')) + '</label>' +
          '<select class="select" data-kind="body" data-id="' + esc(item.id) + '" data-field="support">' + supportOptions(item) + '</select>' +
        '</div>' +
        '<div class="insp-section"><div class="insp-kv">' +
          kv(t('insp.mode'), modeLabel(item.mode), 'mode') +
          kv(t('insp.acceleration'), num(item.a, 2) + ' m/s²', 'a') +
          kv(t('insp.velocityNow'), num(item.v, 2) + ' m/s', 'v') +
          kv(t('insp.normal'), num(item.N, 2) + ' N', 'N') +
          kv(t('insp.frictionNow'), num(item.friction, 2) + ' N', 'f') +
          kv(t('insp.limit'), num(item.frictionMax, 2) + ' N', 'limit') +
          kv(t('insp.tension'), num(touch, 2) + ' N', 'T') +
          kv(t('insp.energy'), num(item.E || 0, 2) + ' J', 'E') +
        '</div>' + pairNote + '</div>' +
        '<p class="insp-note">' + esc(item.planeId ? t('insp.note.body') : t('insp.note.hanging')) +
          (item.mode === 'held' ? ' ' + esc(t('insp.note.held')) : '') +
          (item.mode === 'blocked' ? ' ' + esc(t('insp.note.blocked')) : '') + '</p>' +
        '<hr class="insp-divider">' +
        '<div class="insp-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="duplicate">' + esc(t('insp.duplicate')) + '</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete">' + esc(t('insp.delete')) + '</button>' +
        '</div>';
      return;
    }

    if (kind === 'pulley') {
      var pg = P.pulleyGeometry(state, item);
      var attached = item.planeId ? (P.findById(state.planes, item.planeId) || {}).label : t('insp.fixedFrame');
      els.inspectorBody.innerHTML =
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.pulley')) + '</label>' +
          '<input class="input" type="text" value="' + esc(item.label || '') + '" maxlength="24" data-kind="pulley" data-id="' + esc(item.id) + '" data-field="label">' +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.mounting')) + '</label>' +
          '<select class="select" data-kind="pulley" data-id="' + esc(item.id) + '" data-field="support">' +
            option('ceiling', t('insp.fixedFrame'), !item.planeId) +
            state.planes.map(function (pl) { return option('plane:' + pl.id, pl.label || pl.id, item.planeId === pl.id); }).join('') +
          '</select>' +
        '</div>' +
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.radius')) + ' <span class="unit">px</span></label>' +
          rangeRow('pulley', item.id, 'radiusPx', item.radiusPx, 12, 32, 1, 'px', t('insp.radius')) +
        '</div>' +
        '<div class="insp-section"><div class="insp-kv">' +
          kv('x', num(pg.x, 0) + ' px', 'posX') +
          kv('y', num(pg.y, 0) + ' px', 'posY') +
          kv(t('insp.tension'), num(item.tension || 0, 2) + ' N', 'T') +
          kv(t('insp.mode'), attached || '—') +
        '</div></div>' +
        '<p class="insp-note">' + esc(t('insp.note.pulley')) + '</p>' +
        '<hr class="insp-divider">' +
        '<div class="insp-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="duplicate">' + esc(t('insp.duplicate')) + '</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete">' + esc(t('insp.delete')) + '</button>' +
        '</div>';
      return;
    }

    if (kind === 'string') {
      var A = P.findById(state.bodies, item.bodyA);
      var B = P.findById(state.bodies, item.bodyB);
      var total = A && B ? A.s + B.s : 0;
      var minLength = A && B ? P.coordinateLimits(state, A).min + P.coordinateLimits(state, B).min : 0;
      var maxLength = A && B ? P.coordinateLimits(state, A).max + P.coordinateLimits(state, B).max : Math.max(1, item.L0);
      els.inspectorBody.innerHTML =
        '<div class="insp-section">' +
          '<label class="insp-label">' + esc(t('insp.string')) + ' <span class="insp-tag' + (item.taut ? ' ok' : ' warn') + '">' + esc(item.taut ? t('insp.taut') : t('insp.slack')) + '</span></label>' +
          '<input class="input" type="text" value="' + esc(item.label || '') + '" maxlength="24" data-kind="string" data-id="' + esc(item.id) + '" data-field="label">' +
        '</div>' +
        '<div class="insp-section"><div class="insp-kv">' +
          kv(t('insp.connectedBodies'), esc(A ? A.label : '—') + ' ↔ ' + esc(B ? B.label : '—')) +
          kv(t('insp.tension'), num(item.tension || 0, 2) + ' N', 'T') +
        '</div></div>' +
        '<div class="insp-section">' + rangeRow('string', item.id, 'L0', item.L0, minLength, maxLength, 0.01, 'm', t('insp.l0')) + '</div>' +
        '<div class="insp-section"><div class="insp-kv">' + kv('s₁ + s₂', num(total, 2) + ' m', 'stringTotal') + '</div></div>' +
        '<p class="insp-note">' + esc(t('insp.note.string')) + '</p>' +
        '<hr class="insp-divider">' +
        '<div class="insp-actions">' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete">' + esc(t('insp.deleteString')) + '</button>' +
        '</div>';
    }
  }

  function setLive(name, text) {
    var node = els.inspectorBody.querySelector('[data-live="' + name + '"]');
    if (node) node.textContent = text;
  }

  function renderInspectorLive() {
    if (!state || !els.inspectorBody) return;
    var found = findSelected();
    if (!found) {
      setLive('systemE', num(state.bodies.reduce(function (a, b) { return a + (b.E || 0); }, 0), 2) + ' J');
      return;
    }
    if (found.kind === 'body') {
      var b = found.item;
      setLive('mass', num(b.mass, 2) + ' kg');
      setLive('s', num(b.s, 2) + ' m');
      var massField = els.inspectorBody.querySelector('input[type="number"][data-field="mass"]');
      if (massField && document.activeElement !== massField) massField.value = Number(b.mass).toFixed(2);
      setLive('mode', modeLabel(b.mode));
      setLive('a', num(b.a, 2) + ' m/s²');
      setLive('v', num(b.v, 2) + ' m/s');
      setLive('N', num(b.N, 2) + ' N');
      setLive('f', num(b.friction, 2) + ' N');
      setLive('limit', num(b.frictionMax, 2) + ' N');
      setLive('T', num(b.tension || 0, 2) + ' N');
      setLive('E', num(b.E || 0, 2) + ' J');
    } else if (found.kind === 'plane') {
      setLive('height', num(found.item.lengthM * Math.sin(P.deg2rad(found.item.angleDeg)), 2) + ' m');
    } else if (found.kind === 'pulley') {
      var pg = P.pulleyGeometry(state, found.item);
      setLive('posX', num(pg.x, 0) + ' px');
      setLive('posY', num(pg.y, 0) + ' px');
      setLive('T', num(found.item.tension || 0, 2) + ' N');
    } else if (found.kind === 'string') {
      setLive('T', num(found.item.tension || 0, 2) + ' N');
      var stringA = P.findById(state.bodies, found.item.bodyA);
      var stringB = P.findById(state.bodies, found.item.bodyB);
      setLive('L0', num(found.item.L0, 2) + ' m');
      setLive('stringTotal', num(stringA && stringB ? stringA.s + stringB.s : 0, 2) + ' m');
    }
  }

  function readField(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'number' || el.type === 'range') return Number(el.value);
    return el.value;
  }

  function bodyPositionLimits(body) {
    var ownLimits = P.coordinateLimits(state, body);
    var min = ownLimits.min;
    var max = ownLimits.max;
    state.strings.forEach(function (string) {
      var isA = string.bodyA === body.id;
      if (!isA && string.bodyB !== body.id) return;
      var other = P.findById(state.bodies, isA ? string.bodyB : string.bodyA);
      if (!other) return;
      var otherLimits = P.coordinateLimits(state, other);
      var total = body.s + other.s;
      var taut = Math.abs(total - string.L0) <= 1e-4;
      if (taut) {
        min = Math.max(min, string.L0 - otherLimits.max);
        max = Math.min(max, string.L0 - otherLimits.min);
      } else {
        max = Math.min(max, string.L0 - other.s);
      }
    });
    return { min: min, max: Math.max(min, max) };
  }

  function setInitialBodyPosition(body, value) {
    var ownLimits = P.coordinateLimits(state, body);
    var limits = bodyPositionLimits(body);
    var links = [];
    state.strings.forEach(function (string) {
      var isA = string.bodyA === body.id;
      if (!isA && string.bodyB !== body.id) return;
      var other = P.findById(state.bodies, isA ? string.bodyB : string.bodyA);
      if (!other) return;
      var otherLimits = P.coordinateLimits(state, other);
      links.push({ string: string, other: other, taut: Math.abs(body.s + other.s - string.L0) <= 1e-4, otherLimits: otherLimits });
    });
    var next = clamp(Number(value), limits.min, limits.max);
    links.forEach(function (link) {
      if (!link.taut && next + link.other.s > link.string.L0) {
        next = Math.min(next, link.string.L0 - link.other.s);
      }
    });
    body.s = clamp(next, ownLimits.min, ownLimits.max);
    body.s0 = body.s;
    body.v = 0;
    body.v0 = 0;
    links.forEach(function (link) {
      if (!link.taut) return;
      link.other.s = clamp(link.string.L0 - body.s, link.otherLimits.min, link.otherLimits.max);
      link.other.s0 = link.other.s;
      link.other.v = 0;
      link.other.v0 = 0;
    });
  }

  function applyInspectorField(kind, id, field, value) {
    if (!state) return;
    if (kind === 'system') {
      if (field === 'gravity') state.settings.gravity = value;
      return;
    }
    var list = kind === 'plane' ? state.planes : kind === 'body' ? state.bodies : kind === 'pulley' ? state.pulleys : state.strings;
    var item = P.findById(list, id);
    if (!item) return;

    if (kind === 'plane') {
      if (field === 'label') item.label = String(value).slice(0, 24);
      else if (field === 'angleDeg') item.angleDeg = clamp(Number(value), 0, 60);
      else if (field === 'lengthM') item.lengthM = clamp(Number(value), 0.8, 3.2);
      else if (field === 'surface') item.surface = value;
      else if (field === 'customFriction') item.customFriction = !!value;
      else if (field === 'mus') item.mus = clamp(Number(value), 0, 1.5);
      else if (field === 'muk') item.muk = clamp(Number(value), 0, 1.5);
      else if (field === 'x') item.x = clamp(Number(value), 260, 930);
      P.syncPlaneY(item);
      state.bodies.forEach(function (b) {
        if (b.planeId !== item.id) return;
        var lim = P.coordinateLimits(state, b);
        b.s = clamp(b.s, lim.min, lim.max);
        b.s0 = b.s;
        b.v = 0; b.v0 = 0;
      });
      return;
    }

    if (kind === 'body') {
      if (field === 'label') item.label = String(value).slice(0, 24);
      else if (field === 'mass') item.mass = clamp(Number(value), 0.1, 20);
      else if (field === 'material') item.material = value;
      else if (field === 'held') item.held = !!value;
      else if (field === 'appliedForce') item.appliedForce = clamp(Number(value), -60, 60);
      else if (field === 'forceThroughSpring') item.forceThroughSpring = !!value && item.springK > 0;
      else if (field === 'forceAngleDeg') item.forceAngleDeg = clamp(Number(value), 0, 360);
      else if (field === 'springK') {
        var oldSpringK = item.springK || 0;
        item.springK = clamp(Number(value), 0, 100);
        if (item.springK > 0 && oldSpringK === 0) item.springRestS = Math.max(P.coordinateLimits(state, item).min, item.s - 0.4);
        if (item.springK === 0) item.forceThroughSpring = false;
      }
      else if (field === 'springRestS') item.springRestS = clamp(Number(value), P.coordinateLimits(state, item).min, P.coordinateLimits(state, item).max);
      else if (field === 's') {
        setInitialBodyPosition(item, value);
      } else if (field === 'v') {
        item.v = clamp(Number(value), -12, 12);
        item.v0 = item.v;
      } else if (field === 'support') {
        var parts = String(value).split(':');
        item.planeId = parts[0] === 'plane' ? parts[1] : null;
        item.pulleyId = parts[0] === 'pulley' ? parts[1] : null;
        var lim2 = P.coordinateLimits(state, item);
        item.s = item.planeId ? Math.min(lim2.max, Math.max(lim2.min, item.s)) : Math.min(lim2.max, Math.max(lim2.min, 0.8));
        item.s0 = item.s;
        item.v = 0; item.v0 = 0;
      }
      return;
    }

    if (kind === 'pulley') {
      if (field === 'label') item.label = String(value).slice(0, 24);
      else if (field === 'radiusPx') item.radiusPx = clamp(Number(value), 12, 32);
      else if (field === 'support') {
        if (value === 'ceiling') {
          var pg0 = P.pulleyGeometry(state, item);
          item.planeId = null;
          item.x = pg0.x; item.y = pg0.y;
        } else {
          var bits = String(value).split(':');
          if (bits[0] === 'plane') item.planeId = bits[1];
        }
      }
      return;
    }

    if (kind === 'string') {
      if (field === 'label') item.label = String(value).slice(0, 24);
      else if (field === 'L0') {
        var bodyA = P.findById(state.bodies, item.bodyA);
        var bodyB = P.findById(state.bodies, item.bodyB);
        if (!bodyA || !bodyB) return;
        var limA = P.coordinateLimits(state, bodyA);
        var limB = P.coordinateLimits(state, bodyB);
        var minimum = limA.min + limB.min;
        var maximum = limA.max + limB.max;
        var target = clamp(Number(value), minimum, maximum);
        var current = bodyA.s + bodyB.s;
        if (target < current) {
          var reduceBy = current - target;
          var moveA = Math.min(bodyA.s - limA.min, reduceBy / 2);
          var moveB = Math.min(bodyB.s - limB.min, reduceBy - moveA);
          var remainder = reduceBy - moveA - moveB;
          if (remainder > 0) {
            var extraA = Math.min(bodyA.s - limA.min - moveA, remainder);
            moveA += extraA;
            remainder -= extraA;
            moveB += Math.min(bodyB.s - limB.min - moveB, remainder);
          }
          bodyA.s -= moveA; bodyB.s -= moveB;
          bodyA.s0 = bodyA.s; bodyB.s0 = bodyB.s;
          bodyA.v = 0; bodyB.v = 0; bodyA.v0 = 0; bodyB.v0 = 0;
          target = bodyA.s + bodyB.s;
        }
        item.L0 = target;
      }
    }
  }

  function previewInspector(el) {
    if (!state || !el) return;
    var kind = el.getAttribute('data-kind');
    var id = el.getAttribute('data-id');
    var field = el.getAttribute('data-field');
    if (!kind || !field) return;
    state.running = false;
    updatePlayButton();
    if (state.t > 0) {
      P.reset(state);
      resetChartData();
    }
    applyInspectorField(kind, id, field, readField(el));
    P.evaluate(state);
    renderMeasurements();
    renderInspectorLive();
    updateHud();
    drawScene();
  }

  function commitInspector(el, message) {
    if (!state || !el) return;
    var kind = el.getAttribute('data-kind');
    var id = el.getAttribute('data-id');
    var field = el.getAttribute('data-field');
    if (!kind || !field) return;
    var value = readField(el);
    if (kind === 'system' && field === 'gravity') {
      state.settings.gravity = value;
      P.syncInitial(state);
      resetChartData();
      renderMeasurements();
      updateHud();
      drawScene();
      drawCharts(true);
      var gName = t('gravity.' + value);
      toast(t('toast.gravity', { name: gName, g: nf(P.gravity(state), 2) }), 'ok');
      storageSet();
      return;
    }
    configureChange(message, function () {
      applyInspectorField(kind, id, field, value);
    });
  }

  function nearestPlane(x, y, tolerance) {
    return R.closestPlanePoint(state, x, y, tolerance == null ? 90 : tolerance);
  }

  function addPlane(kind, x, y) {
    if (!state) return;
    if (state.planes.length >= 3) { toast(t('toast.limitPlanes'), 'warn'); return; }
    var horizontal = kind === 'horizontal';
    var id = P.newId(state, 'pl');
    var angle = horizontal ? 0 : 30;
    var lengthM = horizontal ? 2.4 : 2.2;
    var baseY = horizontal ? clamp(y, 300, 470) : P.SCENE.baseY;
    var xx = horizontal ? clamp(x, 280, 930) : clamp(x, 380, 930);
    var last = state.planes.length;
    state.planes.push({
      id: id,
      label: t('scene.label.plane') + ' ' + (last + 1),
      x: xx,
      baseY: baseY,
      y: 0,
      angleDeg: angle,
      lengthM: lengthM,
      surface: 'lemn',
      customFriction: false,
      mus: 0.4,
      muk: 0.2
    });
    P.syncPlaneY(state.planes[state.planes.length - 1]);
    ui.selectedKind = 'plane';
    ui.selectedId = id;
    ui.presetId = null;
    configureChange(t(horizontal ? 'toast.addedPlane' : 'toast.addedPlane'));
  }

  function nearestPulley(x) {
    var best = null, bestD = Infinity;
    state.pulleys.forEach(function (pu) {
      var pg = P.pulleyGeometry(state, pu);
      var d = Math.abs(pg.x - x);
      if (d < bestD) { bestD = d; best = pu; }
    });
    return best;
  }

  function addBodyAt(x, y) {
    if (!state) return;
    if (state.bodies.length >= 8) { toast(t('toast.limitBodies'), 'warn'); return; }
    var hitPlane = nearestPlane(x, y, 95);
    var id = P.newId(state, 'b');
    var b = {
      id: id,
      label: P.labelForBody(state.bodies.length),
      mass: 1,
      material: 'lemn',
      widthM: 0.4,
      heightM: 0.32,
      planeId: null,
      pulleyId: null,
      side: null,
      s: 0.8,
      s0: 0.8,
      v: 0,
      v0: 0,
      appliedForce: 0,
      forceAngleDeg: 90,
      springK: 0,
      springRestS: 0,
      forceThroughSpring: false,
      held: false,
      Wf: 0,
      Wimpact: 0,
      Wapplied: 0
    };
    if (hitPlane) {
      b.planeId = hitPlane.plane.id;
      b.s = clamp(hitPlane.s, 0.24, Math.max(0.25, hitPlane.plane.lengthM - 0.24));
      b.s0 = b.s;
    } else if (state.pulleys.length) {
      var pu = nearestPulley(x);
      b.pulleyId = pu.id;
      b.s = 0.6;
      b.s0 = 0.6;
    } else {
      toast(t('toast.needPlane'), 'warn');
      return;
    }
    b.forceAngleDeg = b.planeId ? 180 - (P.findById(state.planes, b.planeId).angleDeg || 0) : 90;
    state.bodies.push(b);
    ui.selectedKind = 'body';
    ui.selectedId = id;
    ui.presetId = null;
    configureChange(t(b.planeId ? 'toast.addedBody' : 'toast.addedBodyHanging'));
  }

  function addPulleyAt(x, y) {
    if (!state) return;
    if (state.pulleys.length >= 4) { toast(t('toast.limitPulleys'), 'warn'); return; }
    var hitPlane = nearestPlane(x, y, 80);
    var id = P.newId(state, 'pu');
    var pu = {
      id: id,
      label: t('scene.label.pulley') + ' ' + (state.pulleys.length + 1),
      planeId: hitPlane ? hitPlane.plane.id : null,
      x: clamp(x, 80, 920),
      y: clamp(y, 90, 420),
      radiusPx: 18
    };
    state.pulleys.push(pu);
    ui.selectedKind = 'pulley';
    ui.selectedId = id;
    ui.presetId = null;
    configureChange(t('toast.addedPulley'));
  }

  function connected(aId, bId) {
    return state.strings.some(function (s) {
      return (s.bodyA === aId && s.bodyB === bId) || (s.bodyA === bId && s.bodyB === aId);
    });
  }

  function createString(aId, bId) {
    if (!state) return false;
    if (state.strings.length >= 4) { toast(t('toast.limitStrings'), 'warn'); return false; }
    var A = P.findById(state.bodies, aId);
    var B = P.findById(state.bodies, bId);
    if (!A || !B || A === B) { toast(t('toast.needTwoBodies'), 'warn'); return false; }
    if (connected(A.id, B.id)) { toast(t('toast.stringExists'), 'warn'); return false; }
    if (!state.pulleys.length) { toast(t('toast.needPulley'), 'warn'); return false; }

    var pulley = null;
    var selectedPulley = ui.selectedKind === 'pulley' ? P.findById(state.pulleys, ui.selectedId) : null;
    if (selectedPulley) pulley = selectedPulley;
    if (!pulley) {
      var wanted = [A.pulleyId, B.pulleyId].filter(Boolean);
      for (var i = 0; i < wanted.length && !pulley; i++) pulley = P.findById(state.pulleys, wanted[i]);
    }
    if (!pulley) {
      var planeIds = [A.planeId, B.planeId].filter(Boolean);
      for (var j = 0; j < state.pulleys.length && !pulley; j++) {
        if (planeIds.indexOf(state.pulleys[j].planeId) >= 0) pulley = state.pulleys[j];
      }
    }
    if (!pulley) pulley = state.pulleys[0];

    var id = P.newId(state, 's');
    state.strings.push({
      id: id,
      label: t('insp.string') + ' ' + (state.strings.length + 1),
      pulleyId: pulley.id,
      bodyA: A.id,
      bodyB: B.id,
      L0: A.s + B.s
    });
    if (B.pulleyId) B.pulleyId = pulley.id;
    if (A.pulleyId) A.pulleyId = pulley.id;
    ui.selectedKind = 'string';
    ui.selectedId = id;
    ui.presetId = null;
    configureChange(t('toast.connected'));
    ui.pendingBodies = [];
    setTool('select');
    return true;
  }

  function bestPartner(body) {
    var best = null, bestScore = -1;
    state.bodies.forEach(function (c) {
      if (c.id === body.id || connected(body.id, c.id)) return;
      var score = 1;
      if (body.planeId && c.pulleyId) score = 4;
      else if (body.pulleyId && c.planeId) score = 4;
      else if (body.pulleyId && c.pulleyId) score = 2;
      if (score > bestScore) { bestScore = score; best = c; }
    });
    return best;
  }

  function connectTool() {
    if (!state || state.bodies.length < 2) { toast(t('toast.needTwoBodies'), 'warn'); return; }
    if (!state.pulleys.length) { toast(t('toast.needPulley'), 'warn'); return; }
    var first = findSelected();
    var body = first && first.kind === 'body' ? first.item : state.bodies[0];
    var partner = bestPartner(body);
    if (!partner) { toast(t('toast.stringExists'), 'warn'); return; }
    createString(body.id, partner.id);
  }

  function deleteSelection(ask) {
    var found = findSelected();
    if (!found || !state) return;
    var kind = found.kind;
    var id = found.item.id;
    var removeBodies = {};
    var removePulleys = {};

    if (kind === 'plane') {
      state.pulleys.forEach(function (p) { if (p.planeId === id) removePulleys[p.id] = true; });
      state.bodies.forEach(function (b) { if (b.planeId === id) removeBodies[b.id] = true; });
    } else if (kind === 'pulley') {
      removePulleys[id] = true;
      state.bodies.forEach(function (b) { if (b.pulleyId === id) removeBodies[b.id] = true; });
    } else if (kind === 'body') {
      removeBodies[id] = true;
    }

    state.bodies = state.bodies.filter(function (b) { return !removeBodies[b.id]; });
    state.pulleys = state.pulleys.filter(function (p) { return !removePulleys[p.id] && p.id !== (kind === 'pulley' ? id : null); });
    state.planes = state.planes.filter(function (p) { return p.id !== (kind === 'plane' ? id : null); });
    state.strings = state.strings.filter(function (s) {
      if (kind === 'string' && s.id === id) return false;
      if (removeBodies[s.bodyA] || removeBodies[s.bodyB]) return false;
      if (removePulleys[s.pulleyId]) return false;
      return true;
    });
    ui.selectedId = null;
    ui.selectedKind = null;
    ui.pendingBodies = [];
    configureChange(t(kind === 'string' ? 'toast.stringDeleted' : 'toast.deleted'));
  }

  function duplicateSelection() {
    var found = findSelected();
    if (!found || !state) return;
    if (found.kind === 'body') {
      if (state.bodies.length >= 8) { toast(t('toast.limitBodies'), 'warn'); return; }
      var copy = P.clone(found.item);
      copy.id = P.newId(state, 'b');
      copy.label = P.labelForBody(state.bodies.length);
      var lim = P.coordinateLimits(state, copy);
      copy.s = clamp(copy.s + 0.35, lim.min, lim.max);
      copy.s0 = copy.s;
      copy.v = 0; copy.v0 = 0;
      copy.Wf = 0; copy.Wimpact = 0; copy.Wapplied = 0;
      state.bodies.push(copy);
      ui.selectedKind = 'body';
      ui.selectedId = copy.id;
      configureChange(t('toast.addedBody'));
      return;
    }
    if (found.kind === 'plane') {
      if (state.planes.length >= 3) { toast(t('toast.limitPlanes'), 'warn'); return; }
      var pc = P.clone(found.item);
      pc.id = P.newId(state, 'pl');
      pc.label = t('scene.label.plane') + ' ' + (state.planes.length + 1);
      pc.x = clamp(pc.x - 70, 360, 930);
      state.planes.push(pc);
      P.syncPlaneY(pc);
      ui.selectedKind = 'plane';
      ui.selectedId = pc.id;
      configureChange(t('toast.added'));
      return;
    }
    toast(t('toast.limitReached'), 'warn');
  }

  /* ---------- instrumente ---------- */
  function setTool(id) {
    ui.tool = id;
    ui.pendingBodies = [];
    $$('.tool-btn', els.toolList).forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-tool') === id ? 'true' : 'false');
    });
    els.sceneCanvas.classList.toggle('mode-place', id !== 'select');
    var hints = {
      incline: t('scene.hint.place'),
      horizontal: t('scene.hint.place'),
      body: t('scene.hint.place'),
      pulley: t('scene.hint.place'),
      string: t('toast.selectTwoBodies'),
      spring: t('toast.selectBodyForSpring'),
      force: t('toast.selectBodyForForce'),
      erase: t('scene.hint.place'),
      select: t('scene.hint.drag')
    };
    showSceneHint(hints[id] || '');
    if (id === 'string') connectTool();
    if (id !== 'select' && id !== 'string' && id !== 'erase') AU.select();
  }

  /* ---------- legarea evenimentelor ---------- */
  function bindChrome() {
    els.hideHeader = $('#hide-header');
    var headerHidden = false;
    function setHeaderHidden(value) {
      headerHidden = !!value;
      els.topbar.hidden = headerHidden;
      els.revealHeader.hidden = !headerHidden;
      if (headerHidden) els.revealHeader.focus();
    }
    if (els.hideHeader) els.hideHeader.addEventListener('click', function () { setHeaderHidden(true); });
    if (els.revealHeader) els.revealHeader.addEventListener('click', function () {
      if (ui.board) { toggleBoard(false); return; }
      setHeaderHidden(false);
      els.hideHeader.focus();
    });

    function closePopovers() {
      [els.displayPopover, els.langPopover].forEach(function (p) {
        if (!p) return;
        p.hidden = true;
      });
      els.displayButton.setAttribute('aria-expanded', 'false');
      els.langButton.setAttribute('aria-expanded', 'false');
    }
    function togglePopover(popover, button) {
      var open = popover.hidden;
      closePopovers();
      popover.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        var focusable = popover.querySelector('button, input, select');
        if (focusable) focusable.focus();
      }
    }
    els.displayButton.addEventListener('click', function (ev) {
      ev.stopPropagation();
      togglePopover(els.displayPopover, els.displayButton);
    });
    els.langButton.addEventListener('click', function (ev) {
      ev.stopPropagation();
      togglePopover(els.langPopover, els.langButton);
    });
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest('.menu-wrap')) closePopovers();
    });

    $$('.lang-option').forEach(function (btn) {
      btn.addEventListener('click', function () {
        I.setLang(btn.getAttribute('data-lang'));
        closePopovers();
      });
    });

    $$('[data-text-scale]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.textScale = Number(btn.getAttribute('data-text-scale')) || 100;
        applyPreferences();
        storageSet();
        AU.click();
      });
    });

    els.contrastToggle.addEventListener('change', function () {
      ui.contrast = els.contrastToggle.checked;
      applyPreferences();
      storageSet();
    });
    els.motionToggle.addEventListener('change', function () {
      ui.reduceMotion = els.motionToggle.checked;
      applyPreferences();
      storageSet();
    });

    function setForces(value) {
      ui.showForces = !!value;
      els.showForces.checked = ui.showForces;
      els.forcesToggle.checked = ui.showForces;
      if (state) state.settings.showForces = ui.showForces;
      drawScene();
      storageSet();
    }
    function setVelocity(value) {
      ui.showVelocity = !!value;
      els.showVelocity.checked = ui.showVelocity;
      els.velocityToggle.checked = ui.showVelocity;
      if (state) state.settings.showVelocity = ui.showVelocity;
      drawScene();
      storageSet();
    }
    els.showForces.addEventListener('change', function () { setForces(els.showForces.checked); });
    els.forcesToggle.addEventListener('change', function () { setForces(els.forcesToggle.checked); });
    els.showVelocity.addEventListener('change', function () { setVelocity(els.showVelocity.checked); });
    els.velocityToggle.addEventListener('change', function () { setVelocity(els.velocityToggle.checked); });

    els.aspectButton.addEventListener('click', function () {
      ui.aspect = ui.aspect === 'realist' ? 'schematic' : 'realist';
      if (state) state.settings.aspect = ui.aspect;
      applyPreferences();
      drawScene();
      storageSet();
      AU.select();
    });

    els.playButton.addEventListener('click', togglePlay);
    els.stepButton.addEventListener('click', stepOnce);
    els.resetButton.addEventListener('click', resetSimulation);

    els.speedSelect.addEventListener('change', function () {
      ui.speed = Number(els.speedSelect.value) || 1;
      if (state) state.settings.timeScale = ui.speed;
      storageSet();
    });

    els.presetButtons.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-preset]');
      if (!btn) return;
      loadPreset(btn.getAttribute('data-preset'));
      AU.select();
    });

    els.clearButton.addEventListener('click', function () {
      loadPreset('empty', true);
      toast(t('toast.cleared'), 'ok');
      AU.click();
    });

    els.emptyStart.addEventListener('click', function () {
      loadPreset('incline');
      AU.select();
    });

    els.deleteButton.addEventListener('click', function () { deleteSelection(); });

    els.measureDetails.addEventListener('click', openDetails);
    if (els.guideButton) els.guideButton.addEventListener('click', openGuide);
    if (els.heroGuide) els.heroGuide.addEventListener('click', openGuide);
    if (els.sceneGuide) els.sceneGuide.addEventListener('click', openGuide);
    if (els.heroStart) els.heroStart.addEventListener('click', function () {
      switchTab('lab');
      if (!systemHasContent()) loadPreset('incline');
      if (state && !state.running) togglePlay();
      els.sceneCard.scrollIntoView({ behavior: ui.reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });

    els.boardButton.addEventListener('click', function () { toggleBoard(!ui.board); });

    els.soundButton.addEventListener('click', function () {
      var on = AU.toggle();
      updateSoundButton();
      if (on) {
        AU.success();
        toast(t('toast.soundOn'), 'ok');
      } else {
        toast(t('toast.soundOff'), 'ok');
      }
    });

    els.fullscreenButton.addEventListener('click', toggleFullscreen);

    $$('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
    });
    var tablist = $('.tabs');
    if (tablist) {
      tablist.addEventListener('keydown', function (ev) {
        var keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (keys.indexOf(ev.key) < 0) return;
        ev.preventDefault();
        var tabs = $$('.tab', tablist);
        var current = tabs.indexOf(document.activeElement);
        if (current < 0) current = 0;
        var next = ev.key === 'Home' ? 0 : ev.key === 'End' ? tabs.length - 1
          : (current + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        tabs[next].focus();
        switchTab(tabs[next].getAttribute('data-tab'));
      });
    }

    if (els.openCharts) els.openCharts.addEventListener('click', function () { switchTab('charts'); });
    window.addEventListener('hashchange', updateTabFromHash);

    els.miniTabs.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-metric]');
      if (!btn) return;
      ui.chartMetric = btn.getAttribute('data-metric');
      $$('[data-metric]', els.miniTabs).forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      drawMini();
      AU.select();
    });
    els.miniReset.addEventListener('click', function () {
      resetChartData();
      drawCharts(true);
    });

    els.chartWindow.addEventListener('change', function () {
      ui.chartWindow = Number(els.chartWindow.value) || 0;
      drawFullCharts();
    });
    els.exportCsv.addEventListener('click', downloadCsv);
    els.chartsReset.addEventListener('click', function () {
      resetChartData();
      drawCharts(true);
      toast(t('toast.frameReset'), 'ok');
    });

    bindContentEvents();
  }

  function toggleBoard(value) {
    ui.board = !!value;
    document.body.classList.toggle('board-mode', ui.board);
    els.boardButton.setAttribute('aria-pressed', String(ui.board));
    if (ui.board) {
      els.revealHeader.hidden = false;
      showSceneHint(t('lab.howTo'));
      drawScene();
    } else {
      els.topbar.hidden = false;
      els.revealHeader.hidden = true;
      els.topbar.hidden = false;
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen();
      return;
    }
    var card = els.sceneCard;
    if (card.requestFullscreen) card.requestFullscreen();
  }

  function updateSoundButton() {
    if (!els.soundButton) return;
    var on = AU.isEnabled();
    els.soundButton.setAttribute('aria-pressed', String(on));
    els.soundLabel.textContent = t(on ? 'header.soundOn' : 'header.soundOff');
  }

  /* ---------- trusa ---------- */
  function bindToolbox() {
    var guideButton = document.querySelector('.toolbox-guide');
    if (guideButton) guideButton.addEventListener('click', openGuide);
    els.toolList.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-tool]');
      if (!btn) return;
      setTool(btn.getAttribute('data-tool'));
    });
    els.toolList.addEventListener('dragstart', function (ev) {
      var btn = ev.target.closest('[data-tool]');
      if (!btn) return;
      var tool = btn.getAttribute('data-tool');
      if (tool === 'select' || tool === 'erase') { ev.preventDefault(); return; }
      try { ev.dataTransfer.setData('text/plain', tool); } catch (e) { /* ignorat */ }
      ev.dataTransfer.effectAllowed = 'copy';
    });
    els.canvasWrap.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'copy';
    });
    els.canvasWrap.addEventListener('drop', function (ev) {
      ev.preventDefault();
      var tool = '';
      try { tool = ev.dataTransfer.getData('text/plain'); } catch (e) { /* ignorat */ }
      if (!tool) return;
      var pos = canvasPos(ev);
      placeToolAt(tool, pos.x, pos.y);
    });
  }

  /* ---------- canvas ---------- */
  function canvasPos(ev) {
    var rect = els.sceneCanvas.getBoundingClientRect();
    var scaleX = P.SCENE.w / Math.max(1, rect.width);
    var scaleY = P.SCENE.h / Math.max(1, rect.height);
    return {
      x: (ev.clientX - rect.left) * scaleX,
      y: (ev.clientY - rect.top) * scaleY
    };
  }

  function placeToolAt(tool, x, y) {
    if (!state) return;
    if (tool === 'incline') addPlane('incline', x, y);
    else if (tool === 'horizontal') addPlane('horizontal', x, y);
    else if (tool === 'body') addBodyAt(x, y);
    else if (tool === 'pulley') addPulleyAt(x, y);
    else if (tool === 'string') connectTool();
    else if (tool === 'spring') {
      var springHit = R.hitTest(state, x, y, ui);
      var springBody = springHit && springHit.kind === 'body' ? P.findById(state.bodies, springHit.id) : null;
      if (!springBody) { toast(t('toast.selectBodyForSpring'), 'warn'); return; }
      springBody.springK = springBody.springK > 0 ? 0 : 20;
      if (springBody.springK > 0) springBody.springRestS = Math.max(P.coordinateLimits(state, springBody).min, springBody.s - 0.4);
      else springBody.forceThroughSpring = false;
      selectElement('body', springBody.id);
      ui.presetId = null;
      configureChange(t(springBody.springK > 0 ? 'toast.springAdded' : 'toast.springRemoved'));
    }
    else if (tool === 'force') {
      var forceHit = R.hitTest(state, x, y, ui);
      var forceBody = forceHit && forceHit.kind === 'body' ? P.findById(state.bodies, forceHit.id) : null;
      if (!forceBody) { toast(t('toast.selectBodyForForce'), 'warn'); return; }
      var addingForce = !forceBody.appliedForce;
      forceBody.appliedForce = addingForce ? 10 : 0;
      forceBody.forceThroughSpring = addingForce && forceBody.springK > 0;
      selectElement('body', forceBody.id);
      ui.presetId = null;
      configureChange(t(forceBody.appliedForce ? 'toast.forceAdded' : 'toast.forceRemoved'));
    }
    else if (tool === 'erase') {
      var hit = R.hitTest(state, x, y, ui);
      if (hit) {
        selectElement(hit.kind, hit.id);
        deleteSelection();
      }
    }
  }

  function bindCanvas() {
    var pointer = null;

    els.sceneCanvas.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0 || !state) return;
      var pos = canvasPos(ev);
      if (ui.tool !== 'select') {
        if (ui.tool === 'erase') placeToolAt('erase', pos.x, pos.y);
        else if (ui.tool === 'string') {
          var h = R.hitTest(state, pos.x, pos.y, ui);
          if (h && h.kind === 'body') {
            selectElement('body', h.id);
            connectTool();
          } else {
            toast(t('toast.selectTwoBodies'), 'warn');
          }
        } else {
          placeToolAt(ui.tool, pos.x, pos.y);
        }
        return;
      }

      var hit = R.hitTest(state, pos.x, pos.y, ui);
      if (!hit) {
        clearSelection();
        return;
      }
      selectElement(hit.kind, hit.id);
      AU.select();

      if (hit.kind === 'body') {
        pointer = { kind: 'body', id: hit.id, x: pos.x, y: pos.y, moved: false };
        state.running = false;
        updatePlayButton();
        AU.stopLoops();
      } else if (hit.kind === 'plane' && hit.part === 'handle') {
        pointer = { kind: 'plane-angle', id: hit.id, x: pos.x, y: pos.y, moved: false };
        state.running = false;
        updatePlayButton();
      } else if (hit.kind === 'plane') {
        pointer = { kind: 'plane-move', id: hit.id, x: pos.x, y: pos.y, moved: false, originX: 0 };
        var pl = P.findById(state.planes, hit.id);
        if (pl) pointer.originX = pl.x;
        state.running = false;
        updatePlayButton();
      } else if (hit.kind === 'pulley') {
        var pu = P.findById(state.pulleys, hit.id);
        if (pu) {
          var pg = P.pulleyGeometry(state, pu);
          pointer = { kind: 'pulley', id: hit.id, x: pos.x, y: pos.y, moved: false };
          pu.planeId = null;
          pu.x = pg.x;
          pu.y = pg.y;
          state.running = false;
          updatePlayButton();
        }
      } else {
        pointer = null;
      }
      if (pointer) {
        try { els.sceneCanvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignorat */ }
        ev.preventDefault();
      }
    });

    els.sceneCanvas.addEventListener('pointermove', function (ev) {
      if (!state) return;
      var pos = canvasPos(ev);

      if (pointer) {
        if (Math.abs(pos.x - pointer.x) > 2 || Math.abs(pos.y - pointer.y) > 2) pointer.moved = true;
        if (pointer.kind === 'body') {
          var body = P.findById(state.bodies, pointer.id);
          if (body) {
            if (body.planeId) {
              var plane = P.findById(state.planes, body.planeId);
              var g = P.planeGeometry(plane);
              var s = ((pos.x - g.apex.x) * g.dir.x + (pos.y - g.apex.y) * g.dir.y) / P.SCENE.pxPerM;
              setInitialBodyPosition(body, s);
            } else {
              var pg = P.pulleyGeometry(state, P.findById(state.pulleys, body.pulleyId));
              setInitialBodyPosition(body, (pos.y - pg.y - body.heightM * P.SCENE.pxPerM / 2) / P.SCENE.pxPerM);
            }
            P.evaluate(state);
            renderMeasurements();
            renderInspectorLive();
            updateHud();
          }
        } else if (pointer.kind === 'plane-angle') {
          var plane2 = P.findById(state.planes, pointer.id);
          if (plane2) {
            var g2 = P.planeGeometry(plane2);
            var angle = Math.atan2(pos.y - g2.apex.y, -(pos.x - g2.apex.x)) * 180 / Math.PI;
            applyInspectorField('plane', plane2.id, 'angleDeg', clamp(angle, 0, 60));
            P.evaluate(state);
            var live = els.inspectorBody.querySelector('[data-live="angleDeg"]');
            if (live) live.textContent = num(plane2.angleDeg, 1) + ' °';
            setLive('height', num(plane2.lengthM * Math.sin(P.deg2rad(plane2.angleDeg)), 2) + ' m');
            renderMeasurements();
            updateHud();
          }
        } else if (pointer.kind === 'plane-move') {
          var plane3 = P.findById(state.planes, pointer.id);
          if (plane3) {
            var dx = pos.x - pointer.x;
            applyInspectorField('plane', plane3.id, 'x', pointer.originX + dx);
            P.evaluate(state);
          }
        } else if (pointer.kind === 'pulley') {
          var pull = P.findById(state.pulleys, pointer.id);
          if (pull) {
            pull.x = clamp(pos.x, 80, 920);
            pull.y = clamp(pos.y, 90, 420);
            P.evaluate(state);
          }
        }
        return;
      }

      var hover = R.hitTest(state, pos.x, pos.y, ui);
      var hoverId = hover ? hover.id : null;
      if (hoverId !== ui.hoverId) {
        ui.hoverId = hoverId;
      }
      var cursor = 'default';
      if (hover) {
        if (hover.kind === 'body') cursor = 'grab';
        else if (hover.kind === 'plane' && hover.part === 'handle') cursor = 'ew-resize';
        else if (hover.kind === 'plane') cursor = 'move';
        else if (hover.kind === 'pulley') cursor = 'grab';
        else if (hover.kind === 'string') cursor = 'pointer';
      }
      if (ui.tool !== 'select') cursor = ui.tool === 'erase' ? 'not-allowed' : 'crosshair';
      els.sceneCanvas.style.cursor = cursor;
    });

    function finishPointer(ev) {
      if (!pointer) return;
      var move = pointer;
      pointer = null;
      try { els.sceneCanvas.releasePointerCapture(ev.pointerId); } catch (e) { /* ignorat */ }
      if (!move.moved) return;

      if (move.kind === 'body') {
        var body = P.findById(state.bodies, move.id);
        if (!body) return;
        var sFinal = body.s;
        configureChange(t('toast.moved'), function () {
          applyInspectorField('body', move.id, 's', sFinal);
        });
      } else if (move.kind === 'plane-angle') {
        var pl = P.findById(state.planes, move.id);
        if (!pl) return;
        var angle = pl.angleDeg;
        configureChange(null, function () {
          applyInspectorField('plane', move.id, 'angleDeg', angle);
        });
      } else if (move.kind === 'plane-move') {
        var pl2 = P.findById(state.planes, move.id);
        if (!pl2) return;
        var x = pl2.x;
        configureChange(null, function () {
          applyInspectorField('plane', move.id, 'x', x);
        });
      } else if (move.kind === 'pulley') {
        var pu = P.findById(state.pulleys, move.id);
        if (!pu) return;
        var x2 = pu.x, y2 = pu.y;
        configureChange(t('toast.moved'), function () {
          var target = P.findById(state.pulleys, move.id);
          if (!target) return;
          target.planeId = null;
          target.x = x2;
          target.y = y2;
        });
      }
    }
    els.sceneCanvas.addEventListener('pointerup', finishPointer);
    els.sceneCanvas.addEventListener('pointercancel', finishPointer);
    els.sceneCanvas.addEventListener('pointerleave', function () {
      if (!pointer && ui.hoverId) {
        ui.hoverId = null;
      }
    });

    /* plasare cu dublu click pentru utilizatorii fără drag and drop */
    els.sceneCanvas.addEventListener('dblclick', function (ev) {
      if (ui.tool === 'select' || !state) return;
      var pos = canvasPos(ev);
      placeToolAt(ui.tool, pos.x, pos.y);
    });
  }

  function bindInspector() {
    els.inspectorBody.addEventListener('input', function (ev) {
      var el = ev.target;
      if (!el || !el.getAttribute) return;
      if (el.type === 'range') previewInspector(el);
    });
    els.inspectorBody.addEventListener('change', function (ev) {
      var el = ev.target;
      if (!el || !el.getAttribute) return;
      if (el.type === 'range') {
        commitInspector(el, t('toast.moved'));
        return;
      }
      commitInspector(el, null);
    });
    els.inspectorBody.addEventListener('click', function (ev) {
      var rangeStepBtn = ev.target.closest('[data-range-step]');
      if (rangeStepBtn) {
        var range = rangeStepBtn.closest('.praxis-range-stepper')?.querySelector('input[type="range"]');
        if (range) {
          range[Number(rangeStepBtn.getAttribute('data-range-step')) < 0 ? 'stepDown' : 'stepUp']();
          range.dispatchEvent(new Event('input', { bubbles: true }));
          range.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return;
      }
      var stepBtn = ev.target.closest('[data-step]');
      if (stepBtn) {
        var wrap = stepBtn.closest('.stepper');
        var input = wrap ? wrap.querySelector('input') : null;
        if (input) {
          var step = Number(stepBtn.getAttribute('data-step')) || 0;
          var min = Number(input.min);
          var max = Number(input.max);
          var value = Number(input.value) + step;
          if (isFinite(min)) value = Math.max(min, value);
          if (isFinite(max)) value = Math.min(max, value);
          input.value = String(Math.round(value * 1000) / 1000);
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return;
      }
      var action = ev.target.closest('[data-action]');
      if (!action) return;
      var name = action.getAttribute('data-action');
      if (name === 'delete') deleteSelection();
      else if (name === 'duplicate') duplicateSelection();
      else if (name === 'open-guide') openGuide();
    });
  }

  function bindMeasurementDialogs() {
    [els.guideDialog, els.detailsDialog, els.energyDialog].forEach(function (dlg) {
      if (!dlg) return;
      dlg.addEventListener('click', function (ev) {
        if (ev.target === dlg) dlg.close();
      });
      dlg.querySelectorAll('[data-close-dialog]').forEach(function (btn) {
        btn.addEventListener('click', function () { dlg.close(); });
      });
    });
    $$('[data-open-energy-guide]').forEach(function (button) {
      button.addEventListener('click', openEnergyGuide);
    });
  }

  function openEnergyGuide() {
    if (els.energyDialog && !els.energyDialog.open) els.energyDialog.showModal();
  }

  function bindChartControls() {
    var charts = [];
    if (els.chartV) charts.push({ canvas: els.chartV, metric: 'v' });
    if (els.chartA) charts.push({ canvas: els.chartA, metric: 'a' });
    if (els.chartT) charts.push({ canvas: els.chartT, metric: 'T' });
    if (els.chartE) charts.push({ canvas: els.chartE, metric: 'E' });
    charts.forEach(function (c) {
      c.canvas.addEventListener('pointermove', function (ev) {
        var rect = c.canvas.getBoundingClientRect();
        chartHoverX = {
          canvas: c.canvas,
          x: (ev.clientX - rect.left) * (c.canvas.width / Math.max(1, rect.width))
        };
        drawFullCharts();
      });
      c.canvas.addEventListener('pointerleave', function () {
        chartHoverX = null;
        drawFullCharts();
      });
    });
  }

  function bindGuide() {
    els.guideBody.innerHTML = guideHtml();
  }

  function bindKeyboard() {
    document.addEventListener('keydown', function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var tag = (ev.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea' || ev.target.isContentEditable) return;
      if (document.querySelector('dialog[open]') && ev.key !== 'Escape') return;

      if (ev.key === ' ' || ev.code === 'Space') {
        if (ev.target.closest('button')) return;
        ev.preventDefault();
        togglePlay();
      } else if (ev.key === 'ArrowRight' || ev.key === '.') {
        ev.preventDefault();
        stepOnce();
      } else if (ev.key === 'r' || ev.key === 'R') {
        resetSimulation();
      } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        if (ui.selectedId) {
          ev.preventDefault();
          deleteSelection();
        }
      } else if (ev.key === 'Escape') {
        if (document.querySelector('dialog[open]')) return;
        clearSelection();
        var popovers = $$('.popover');
        popovers.forEach(function (p) { p.hidden = true; });
        ui.pendingBodies = [];
      } else if (ev.key === 's' || ev.key === 'S') {
        var on = AU.toggle();
        updateSoundButton();
        if (on) toast(t('toast.soundOn'), 'ok');
      } else if (ev.key === 'v' || ev.key === 'V') {
        ui.aspect = ui.aspect === 'realist' ? 'schematic' : 'realist';
        applyPreferences();
        drawScene();
      } else if (ev.key === 'f' || ev.key === 'F') {
        toggleFullscreen();
      } else if (ev.key === 'b' || ev.key === 'B') {
        toggleBoard(!ui.board);
      }
    });
  }

  function bindContentEvents() {
    if (!els.theoryContent) return;
    els.theoryContent.addEventListener('click', function (ev) {
      var goto = ev.target.closest('[data-goto]');
      if (goto) { switchTab(goto.getAttribute('data-goto')); return; }
      var print = ev.target.closest('[data-action="print"]');
      if (print) { window.print(); return; }
      var link = ev.target.closest('[data-scroll]');
      if (link) {
        ev.preventDefault();
        var target = document.getElementById(link.getAttribute('data-scroll'));
        if (target) target.scrollIntoView({ behavior: ui.reduceMotion ? 'auto' : 'smooth', block: 'start' });
        $$('.toc a', els.theoryContent).forEach(function (a) {
          a.classList.toggle('active', a === link);
        });
      }
    });

    els.exercisesContent.addEventListener('click', function (ev) {
      var action = ev.target.closest('[data-action]');
      if (!action) return;
      var name = action.getAttribute('data-action');
      var id = action.getAttribute('data-id');
      if (name === 'check') checkExercise(id);
      else if (name === 'solution') toggleSolution(id, action);
      else if (name === 'preset') {
        loadPreset(action.getAttribute('data-preset'));
        switchTab('lab');
        toast(t('exercise.presetLoaded'), 'ok');
      } else if (name === 'reset-exercises') {
        exerciseDone = {};
        exerciseAnswers = {};
        exerciseFeedback = {};
        solutionOpen = {};
        saveProgress();
        renderExercises();
      } else if (name === 'goto-lab') {
        switchTab('lab');
      }
    });
    els.exercisesContent.addEventListener('input', function (ev) {
      var input = ev.target.closest('[data-exercise-input]');
      if (!input) return;
      exerciseAnswers[input.getAttribute('data-exercise-input')] = input.value;
      saveProgress();
    });

    els.problemsContent.addEventListener('click', function (ev) {
      var action = ev.target.closest('[data-action]');
      if (!action) return;
      if (action.getAttribute('data-action') === 'preset') {
        loadPreset(action.getAttribute('data-preset'));
        switchTab('lab');
        toast(t('exercise.presetLoaded'), 'ok');
      }
    });

    els.quizContent.addEventListener('click', function (ev) {
      var action = ev.target.closest('[data-action]');
      if (!action) return;
      var name = action.getAttribute('data-action');
      if (name === 'quiz-option') {
        chooseQuiz(Number(action.getAttribute('data-index')));
      } else if (name === 'quiz-next') {
        if (quiz.index < C.quiz.length - 1) {
          quiz.index += 1;
          renderQuiz();
        } else {
          quiz.done = true;
          renderQuiz();
        }
      } else if (name === 'quiz-restart') {
        quiz = { index: 0, answers: [], done: false };
        renderQuiz();
      }
    });
  }

  /* ---------- grafice ---------- */
  function drawMini() {
    if (!els.miniChart || !state) return;
    if (els.miniEnergyLegend) els.miniEnergyLegend.hidden = ui.chartMetric !== 'E';
    CH.draw(els.miniChart, state, {
      metric: ui.chartMetric,
      window: 8,
      mini: true
    });
  }

  function drawFullCharts() {
    if (!state) return;
    var defs = [
      { canvas: els.chartV, metric: 'v' },
      { canvas: els.chartA, metric: 'a' },
      { canvas: els.chartT, metric: 'T' },
      { canvas: els.chartE, metric: 'E' }
    ];
    defs.forEach(function (def) {
      if (!def.canvas) return;
      CH.draw(def.canvas, state, {
        metric: def.metric,
        window: ui.chartWindow,
        hoverX: chartHoverX && chartHoverX.canvas === def.canvas ? chartHoverX.x : null
      });
    });
    var last = state.samples.length ? state.samples[state.samples.length - 1] : null;
    if (!last) {
      [els.chartVnow, els.chartAnow, els.chartTnow, els.chartEnow].forEach(function (n) { if (n) n.textContent = '—'; });
      return;
    }
    if (els.chartVnow) els.chartVnow.textContent = t('charts.currentMaxV', { value: num(last.v, 2), unit: t('unit.ms') });
    if (els.chartAnow) els.chartAnow.textContent = t('charts.currentMaxA', { value: num(last.a, 2), unit: t('unit.ms2') });
    if (els.chartTnow) els.chartTnow.textContent = t('charts.currentMaxT', { value: num(last.T, 1), unit: t('unit.N') });
    if (els.chartEnow) els.chartEnow.textContent = num(last.E, 2) + ' ' + t('unit.J');
  }

  function drawCharts(force) {
    drawMini();
    if (ui.tab === 'charts') drawFullCharts();
  }

  function downloadCsv() {
    if (!state || !state.samples.length) {
      toast(t('toast.noData'), 'warn');
      return;
    }
    var csv = CH.exportCsv(state);
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0');
    a.href = url;
    a.download = 'laborator-mecanica-' + stamp + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    toast(t('toast.exported'), 'ok');
  }

  /* ---------- taburi și conținut ---------- */
  function switchTab(tab, opts) {
    opts = opts || {};
    if (!TAB_HASH[tab]) tab = 'lab';
    ui.tab = tab;
    $$('.tab').forEach(function (btn) {
      var on = btn.getAttribute('data-tab') === tab;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
      btn.setAttribute('tabindex', on ? '0' : '-1');
    });
    $$('.panel').forEach(function (panel) {
      var on = panel.id === 'panel-' + tab;
      panel.classList.toggle('active', on);
      panel.hidden = !on;
    });
    renderTabContent(tab);
    if (!opts.silentHash) {
      var hash = '#' + TAB_HASH[tab];
      if (location.hash !== hash) history.replaceState(null, '', hash);
    }
    if (tab === 'charts') {
      renderSummary();
      requestAnimationFrame(drawFullCharts);
    }
    if (!opts.keepScroll) {
      var shell = $('.tabs-shell');
      if (shell) {
        var y = shell.getBoundingClientRect().top + window.pageYOffset - 10;
        window.scrollTo({ top: y, behavior: ui.reduceMotion ? 'auto' : 'smooth' });
      }
    }
  }

  function updateTabFromHash() {
    var raw = (location.hash || '').replace(/^#/, '');
    var tab = HASH_TAB[raw] || (TAB_HASH[raw] ? raw : null);
    switchTab(tab || 'lab', { silentHash: true, keepScroll: true });
  }

  function renderTabContent(tab) {
    if (tab === 'theory' && !contentBuilt.theory) { renderTheory(); contentBuilt.theory = true; }
    else if (tab === 'exercises' && !contentBuilt.exercises) { renderExercises(); contentBuilt.exercises = true; }
    else if (tab === 'problems' && !contentBuilt.problems) { renderProblems(); contentBuilt.problems = true; }
    else if (tab === 'quiz') { renderQuiz(); contentBuilt.quiz = true; }
  }

  /* ============================================================
     Conținut didactic, dialoguri, integrare
     ============================================================ */

  var solutionOpen = {};
  var exerciseFeedback = {};

  function localized(entry) {
    return entry ? (entry[ui.lang] || entry.ro || entry.en || {}) : {};
  }

  function presetById(id) {
    if (!id) return null;
    for (var i = 0; i < PR.PRESETS.length; i++) {
      if (PR.PRESETS[i].id === id) return PR.PRESETS[i];
    }
    return null;
  }

  function presetLabel(id) {
    var preset = presetById(id);
    if (!preset) return '';
    return ui.lang === 'ro' ? preset.ro : preset.en;
  }

  function contentIntro(titleKey, leadKey, actionsHtml) {
    return '<div class="content-intro"><div><h2>' + esc(t(titleKey)) + '</h2>' +
      '<p>' + esc(t(leadKey)) + '</p></div>' +
      (actionsHtml ? '<div class="intro-actions">' + actionsHtml + '</div>' : '') + '</div>';
  }

  function tableHtml(head, rows) {
    var html = '<table class="formula-table"><thead><tr>';
    head.forEach(function (cell) { html += '<th>' + esc(cell) + '</th>'; });
    html += '</tr></thead><tbody>';
    rows.forEach(function (row) {
      html += '<tr>';
      row.forEach(function (cell) { html += '<td>' + esc(cell) + '</td>'; });
      html += '</tr>';
    });
    return html + '</tbody></table>';
  }

  function theoryBlockHtml(blocks) {
    var html = '';
    var formulas = [];
    var figureLabels = {
      'Descompunerea greutății pe plan înclinat': { ro: 'Descompunerea greutății pe plan înclinat', en: 'Weight components on an inclined plane' },
      'Frecarea statică și cinetică': { ro: 'Frecarea statică și cinetică', en: 'Static and kinetic friction' },
      'Mașina Atwood': { ro: 'Mașina Atwood', en: 'Atwood machine' },
      'Plan înclinat cu scripete și corp suspendat': { ro: 'Plan înclinat cu scripete și corp suspendat', en: 'Inclined plane, pulley and suspended body' },
      'Bilanțul energetic pe plan înclinat': { ro: 'Bilanțul energetic pe plan înclinat', en: 'Energy balance on an inclined plane' },
      'Triunghiul forțelor pe plan înclinat': { ro: 'Triunghiul forțelor pe plan înclinat', en: 'Force triangle on an inclined plane' }
    };
    function flush() {
      if (!formulas.length) return;
      html += '<div class="formula-block">' + formulas.join('') + '</div>';
      formulas = [];
    }
    blocks.forEach(function (block) {
      if (block.type === 'formula') { formulas.push(block.html); return; }
      flush();
      if (block.type === 'p') html += '<p>' + block.html + '</p>';
      else if (block.type === 'h3') html += '<h3>' + block.html + '</h3>';
      else if (block.type === 'h4') html += '<h4>' + block.html + '</h4>';
      else if (block.type === 'note') html += '<div class="theory-note">' + block.html + '</div>';
      else if (block.type === 'ul') {
        html += '<ul>';
        block.items.forEach(function (item) { html += '<li>' + item + '</li>'; });
        html += '</ul>';
      } else if (block.type === 'figure') {
        var svg = block.svg;
        Object.keys(figureLabels).forEach(function (label) {
          var localized = figureLabels[label][ui.lang] || figureLabels[label].ro;
          svg = svg.replace('aria-label="' + label + '"', 'aria-label="' + localized + '"');
        });
        html += '<figure class="theory-figure">' + svg +
          '<figcaption>' + esc(block.caption) + '</figcaption></figure>';
      } else if (block.type === 'table') {
        html += tableHtml(block.head, block.rows);
      } else if (block.type === 'result') {
        html += '<div class="problem-result">' + block.html + '</div>';
      }
    });
    flush();
    return html;
  }

  /* ---------- teorie ---------- */
  function renderTheory() {
    if (!els.theoryContent) return;
    var sections = C.theory[ui.lang] || C.theory.ro;
    var toc = sections.map(function (section, index) {
      return '<a href="#theory-' + esc(section.id) + '" data-scroll="theory-' + esc(section.id) + '">' +
        (index + 1) + '. ' + esc(section.title) + '</a>';
    }).join('');

    var cards = sections.map(function (section, index) {
      return '<article class="theory-card card" id="theory-' + esc(section.id) + '">' +
        '<span class="exercise-tag">' + esc(t('content.section', { n: index + 1 })) + ' · ' +
          esc(t('content.readMinutes', { n: section.minutes })) + '</span>' +
        '<h2>' + esc(section.title) + '</h2>' +
        theoryBlockHtml(section.blocks) +
        '<div class="theory-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-goto="lab">' + esc(t('content.openLab')) + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-goto="exercises">' + esc(t('content.checkUnderstanding')) + '</button>' +
        '</div></article>';
    }).join('');

    var related =
      '<article class="theory-card card">' +
        '<h2>' + esc(t('content.related')) + '</h2>' +
        '<div class="related-grid">' +
          '<button type="button" class="related-link" data-goto="lab"><span>' + esc(t('content.link.incline')) + '</span><span>→</span></button>' +
          '<button type="button" class="related-link" data-goto="lab"><span>' + esc(t('content.link.friction')) + '</span><span>→</span></button>' +
          '<button type="button" class="related-link" data-goto="lab"><span>' + esc(t('content.link.pulley')) + '</span><span>→</span></button>' +
          '<button type="button" class="related-link" data-goto="charts"><span>' + esc(t('content.link.energy')) + '</span><span>→</span></button>' +
          '<a class="related-link" href="https://praxis-physics-lab.vercel.app/?chapter=1#capitol/miscare" target="_blank" rel="noopener"><span>' + esc(t('content.link.chapter')) + '</span><span>↗</span></a>' +
        '</div>' +
        '<div class="theory-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-goto="lab">' + esc(t('content.backToLab')) + '</button>' +
        '</div>' +
      '</article>';

    els.theoryContent.innerHTML =
      contentIntro('content.theoryTitle', 'content.theoryLead',
        '<button type="button" class="btn btn-secondary btn-sm" data-action="print">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z"/></svg>' +
        '<span>' + esc(t('content.print')) + '</span></button>') +
      '<div class="theory-layout">' +
        '<aside class="toc card"><h3>' + esc(t('content.toc')) + '</h3>' + toc + '</aside>' +
        '<div class="theory-sections">' + cards + related + '</div>' +
      '</div>';

    observeTheory();
  }

  function observeTheory() {
    if (typeof IntersectionObserver !== 'function' || !els.theoryContent) return;
    if (theoryObserver) { theoryObserver.disconnect(); theoryObserver = null; }
    var links = $$('.toc a', els.theoryContent);
    if (!links.length) return;
    theoryObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        links.forEach(function (link) {
          link.classList.toggle('active', link.getAttribute('data-scroll') === id);
        });
      });
    }, { rootMargin: '-96px 0px -62% 0px', threshold: 0 });
    $$('.theory-card', els.theoryContent).forEach(function (card) {
      if (card.id && card.id.indexOf('theory-') === 0) theoryObserver.observe(card);
    });
  }

  /* ---------- exerciții ---------- */
  function exerciseItems() {
    return C.exercises[ui.lang] || C.exercises.ro || [];
  }

  function exerciseCard(entry, index) {
    var loc = localized(entry);
    var solved = !!exerciseDone[entry.id];
    var feedback = exerciseFeedback[entry.id];
    var open = !!solutionOpen[entry.id];
    var unit = t('unit.' + entry.unit);
    var tag = presetLabel(entry.preset) || t('exercise.answer');
    var feedbackClass = feedback === 'ok' ? ' ok' : feedback ? ' bad' : '';
    var feedbackText = feedback === 'ok' ? t('exercise.correct')
      : feedback === 'bad' ? t('exercise.close')
        : feedback === 'hint' ? t('exercise.hint') : '';

    return '<article class="exercise-card card' + (solved ? ' solved' : '') + '" id="exercise-' + esc(entry.id) + '">' +
      '<div class="exercise-head">' +
        '<span class="exercise-num" aria-hidden="true">' + (index + 1) + '</span>' +
        '<div><h3 class="exercise-title">' + esc(loc.title) + '</h3>' +
        '<span class="exercise-tag">' + esc(tag) + '</span></div>' +
      '</div>' +
      '<div class="exercise-body"><p>' + loc.statement + '</p>' +
        '<p class="exercise-tag">' + esc(t('exercise.hint')) + ' ' + esc(loc.hint) + '</p></div>' +
      '<div class="exercise-answer">' +
        '<label class="answer-unit" for="answer-' + esc(entry.id) + '">' + esc(t('exercise.answer')) + '</label>' +
        '<input class="answer-input" id="answer-' + esc(entry.id) + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false"' +
          ' data-exercise-input="' + esc(entry.id) + '" value="' + esc(exerciseAnswers[entry.id] || '') + '"' +
          ' aria-label="' + esc(t('exercise.answer') + ' — ' + loc.title) + '">' +
        '<span class="answer-unit">' + esc(unit) + '</span>' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="check" data-id="' + esc(entry.id) + '">' +
          esc(t('exercise.check')) + '</button>' +
        '<span class="answer-feedback' + feedbackClass + '" role="status">' + esc(feedbackText) + '</span>' +
      '</div>' +
      '<div class="exercise-tools">' +
        '<button type="button" class="text-btn" data-action="solution" data-id="' + esc(entry.id) + '">' +
          esc(t(open ? 'exercise.hide' : 'exercise.show')) + '</button>' +
        (entry.preset ? '<button type="button" class="text-btn" data-action="preset" data-preset="' + esc(entry.preset) + '">' +
          esc(t('exercise.tryLab')) + '</button>' : '') +
      '</div>' +
      '<div class="exercise-solution" id="solution-' + esc(entry.id) + '"' + (open ? '' : ' hidden') + '>' +
        '<strong>' + esc(t('exercise.solution')) + '.</strong><br>' + loc.solution +
      '</div>' +
    '</article>';
  }

  function renderExercises() {
    if (!els.exercisesContent) return;
    var items = exerciseItems();
    var done = 0;
    items.forEach(function (entry) { if (exerciseDone[entry.id]) done += 1; });
    var pct = items.length ? Math.round(done / items.length * 100) : 0;

    els.exercisesContent.innerHTML =
      contentIntro('content.exercisesTitle', 'content.exercisesLead',
        '<button type="button" class="btn btn-secondary btn-sm" data-action="reset-exercises">' +
        esc(t('exercise.reset')) + '</button>') +
      '<div class="exercise-intro">' +
        '<span class="progress-pill">' +
          '<span class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
          esc(t('exercise.progress', { done: done, total: items.length })) +
        '</span>' +
        '<span class="exercise-tag">' + esc(t('exercise.hint')) + '</span>' +
      '</div>' +
      '<div class="exercise-list">' + items.map(exerciseCard).join('') + '</div>';
  }

  function parseAnswer(raw) {
    if (raw == null) return null;
    var text = String(raw).replace(/\u00a0/g, ' ').replace(/\s+/g, '').replace(/,/g, '.');
    text = text.replace(/[^0-9.\-+]/g, '');
    if (!text || !/[0-9]/.test(text)) return null;
    var value = Number(text);
    return isFinite(value) ? value : null;
  }

  function checkExercise(id) {
    var items = exerciseItems();
    var entry = null;
    for (var i = 0; i < items.length; i++) if (items[i].id === id) entry = items[i];
    if (!entry) return;
    var raw = exerciseAnswers[id];
    if (raw == null || raw === '') {
      var input = document.getElementById('answer-' + id);
      if (input) raw = input.value;
    }
    var value = parseAnswer(raw);
    if (value == null) {
      exerciseFeedback[id] = 'hint';
      AU.error();
    } else {
      var tolerance = Math.max(Number(entry.tolerance) || 0, Math.abs(Number(entry.answer)) * 0.006);
      var correct = Math.abs(value - Number(entry.answer)) <= tolerance;
      exerciseFeedback[id] = correct ? 'ok' : 'bad';
      if (correct) {
        exerciseDone[id] = true;
        AU.success();
      } else {
        AU.error();
      }
    }
    saveProgress();
    renderExercises();
  }

  function toggleSolution(id, button) {
    solutionOpen[id] = !solutionOpen[id];
    var node = document.getElementById('solution-' + id);
    if (node) node.hidden = !solutionOpen[id];
    if (button) button.textContent = t(solutionOpen[id] ? 'exercise.hide' : 'exercise.show');
    AU.click();
  }

  /* ---------- probleme ---------- */
  function renderProblems() {
    if (!els.problemsContent) return;
    var items = C.problems[ui.lang] || C.problems.ro || [];
    var cards = items.map(function (entry, index) {
      var loc = localized(entry);
      var blocks = (loc.blocks || []).map(function (block) {
        if (block.type === 'formula') return '<div class="formula">' + block.html + '</div>';
        if (block.type === 'result') return '<div class="problem-result">' + block.html + '</div>';
        if (block.type === 'h4') return '<h4>' + block.html + '</h4>';
        if (block.type === 'p') return '<p>' + block.html + '</p>';
        return '';
      }).join('');
      var actions = entry.preset
        ? '<div class="problem-actions"><button type="button" class="btn btn-secondary btn-sm" data-action="preset" data-preset="' +
          esc(entry.preset) + '">' + esc(t('exercise.tryLab')) + '</button></div>'
        : '';
      return '<details class="problem-card card"' + (index === 0 ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="problem-num" aria-hidden="true">' + (index + 1) + '</span>' +
          '<span class="problem-summary-copy"><strong>' + esc(loc.title) + '</strong>' +
          '<span>' + esc(loc.summary) + '</span></span>' +
          '<svg class="problem-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
        '</summary>' +
        '<div class="problem-body">' + blocks + actions + '</div>' +
      '</details>';
    }).join('');

    els.problemsContent.innerHTML =
      contentIntro('content.problemsTitle', 'content.problemsLead', '') +
      '<div class="exercise-list">' + cards + '</div>';
  }

  /* ---------- evaluare ---------- */
  function renderQuiz() {
    if (!els.quizContent) return;
    var total = C.quiz.length;
    var answered = 0;
    quiz.answers.forEach(function (value) { if (value != null) answered += 1; });
    var pct = total ? Math.round(answered / total * 100) : 0;

    if (quiz.done) {
      var score = 0;
      C.quiz.forEach(function (item, index) {
        if (quiz.answers[index] === item.correct) score += 1;
      });
      var ratio = total ? score / total : 0;
      var message = ratio >= 0.8 ? 'quiz.scoreGood' : ratio >= 0.5 ? 'quiz.scoreOk' : 'quiz.scoreLow';
      var review = C.quiz.map(function (item, index) {
        var loc = localized(item);
        var picked = quiz.answers[index];
        var ok = picked === item.correct;
        var chosenText = picked == null ? '—' : loc.options[picked];
        return '<div class="quiz-review-row">' +
          '<span class="' + (ok ? 'ok' : 'no') + '" aria-hidden="true">' + (ok ? '✓' : '✕') + '</span>' +
          '<span><strong>' + (index + 1) + '. ' + esc(loc.question) + '</strong><br>' +
          esc(chosenText) +
          (ok ? '' : ' · ' + esc(t('exercise.answer')) + ': ' + esc(loc.options[item.correct])) +
          '</span></div>';
      }).join('');
      els.quizContent.innerHTML =
        contentIntro('content.quizTitle', 'content.quizLead', '') +
        '<div class="quiz-card card">' +
          '<div class="quiz-score"><span class="big">' + score + ' / ' + total + '</span>' +
          '<p>' + esc(t('quiz.score', { score: score, total: total })) + ' — ' + esc(t(message)) + '</p></div>' +
          '<h3>' + esc(t('quiz.review')) + '</h3>' +
          '<div class="quiz-review">' + review + '</div>' +
          '<div class="quiz-actions" style="justify-content:center">' +
            '<button type="button" class="btn btn-primary" data-action="quiz-restart">' + esc(t('quiz.restart')) + '</button>' +
          '</div>' +
        '</div>';
      return;
    }

    var index = quiz.index;
    var question = C.quiz[index];
    var loc = localized(question);
    var chosen = quiz.answers[index];
    var isAnswered = chosen != null;
    var options = loc.options.map(function (text, optionIndex) {
      var cls = 'quiz-option';
      if (isAnswered) {
        if (optionIndex === question.correct) cls += ' correct';
        else if (optionIndex === chosen) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" data-action="quiz-option" data-index="' + optionIndex + '"' +
        (isAnswered ? ' disabled' : '') + '>' +
        '<span class="letter" aria-hidden="true">' + String.fromCharCode(65 + optionIndex) + '</span>' +
        '<span>' + esc(text) + '</span></button>';
    }).join('');
    var feedback = '';
    if (isAnswered) {
      var right = chosen === question.correct;
      feedback = '<div class="quiz-feedback ' + (right ? 'ok' : 'bad') + '">' +
        '<strong>' + esc(t(right ? 'quiz.correct' : 'quiz.wrong')) + '</strong> ' + esc(loc.explanation) + '</div>';
    }
    var last = index >= total - 1;

    els.quizContent.innerHTML =
      contentIntro('content.quizTitle', 'content.quizLead', '') +
      '<div class="quiz-card card">' +
        '<div class="quiz-top">' +
          '<span class="quiz-count">' + esc(t('quiz.question', { n: index + 1, total: total })) + '</span>' +
          '<div class="quiz-progress" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
          '<span class="quiz-count">' + pct + '%</span>' +
        '</div>' +
        '<p class="quiz-question">' + esc(loc.question) + '</p>' +
        '<div class="quiz-options">' + options + '</div>' +
        feedback +
        '<div class="quiz-actions"><span class="quiz-count">' + esc(t('quiz.score', { score: answered, total: total })) + '</span>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="quiz-next"' + (isAnswered ? '' : ' disabled') + '>' +
          esc(t(last ? 'quiz.finish' : 'quiz.next')) + '</button></div>' +
      '</div>';
  }

  function chooseQuiz(index) {
    var question = C.quiz[quiz.index];
    if (!question || quiz.answers[quiz.index] != null) return;
    quiz.answers[quiz.index] = index;
    if (index === question.correct) AU.success(); else AU.error();
    renderQuiz();
  }

  /* ---------- dialoguri ---------- */
  function showDialog(dialog) {
    if (!dialog) return;
    try {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } catch (e) {
      dialog.setAttribute('open', '');
    }
  }

  function guideHtml() {
    var steps = [
      ['M4 5h16M4 12h10M4 19h16', 'guide.step1.title', 'guide.step1.text'],
      ['M12 3v10m0 0 4-4m-4 4-4-4M4 17v4h16v-4', 'guide.step2.title', 'guide.step2.text'],
      ['m8 5 11 7-11 7V5Z', 'guide.step3.title', 'guide.step3.text'],
      ['m4 12 5 5L20 6', 'guide.step4.title', 'guide.step4.text'],
      ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z', 'guide.step5.title', 'guide.step5.text']
    ];
    var shortcuts = [
      ['Space', 'guide.sc.space'],
      ['→', 'guide.sc.step'],
      ['R', 'guide.sc.reset'],
      ['Del', 'guide.sc.delete'],
      ['Esc', 'guide.sc.escape'],
      ['S', 'guide.sc.sound'],
      ['V', 'guide.sc.aspect']
    ];
    return steps.map(function (step) {
      return '<div class="guide-step">' +
        '<span class="guide-step-icon" aria-hidden="true">' + SVG('<path d="' + step[0] + '"/>') + '</span>' +
        '<div><h3>' + esc(t(step[1])) + '</h3><p>' + esc(t(step[2])) + '</p></div>' +
      '</div>';
    }).join('') +
    '<div class="shortcut-grid">' + shortcuts.map(function (row) {
      return '<div class="shortcut-row"><span>' + esc(t(row[1])) + '</span><kbd>' + esc(row[0]) + '</kbd></div>';
    }).join('') + '</div>';
  }

  function openGuide() {
    if (!els.guideDialog) return;
    els.guideBody.innerHTML = guideHtml();
    showDialog(els.guideDialog);
    AU.click();
  }

  function openDetails() {
    if (!els.detailsBody) return;
    if (!state || !state.bodies.length) {
      els.detailsBody.innerHTML = '<p class="details-note">' + esc(t('insp.emptyTitle')) + ' ' +
        esc(t('insp.emptyText')) + '</p>';
      showDialog(els.detailsDialog);
      return;
    }
    var m = P.measure(state);
    var head = ['details.body', 'details.s', 'details.v', 'details.a', 'details.N', 'details.f',
      'details.T', 'details.K', 'details.U', 'details.E', 'details.Wf', 'details.mode'];
    var html = '<table class="details-table"><thead><tr>' +
      head.map(function (key) { return '<th>' + esc(t(key)) + '</th>'; }).join('') +
      '</tr></thead><tbody>';
    state.bodies.forEach(function (body) {
      var data = m.bodies[body.id] || {};
      html += '<tr>' +
        '<td><strong>' + esc(body.label) + '</strong><br><span class="details-note">' + num(body.mass, 2) + ' kg</span></td>' +
        '<td class="num">' + num(body.s, 2) + ' m</td>' +
        '<td class="num">' + num(body.v, 2) + ' m/s</td>' +
        '<td class="num">' + num(body.a, 2) + ' m/s²</td>' +
        '<td class="num">' + num(data.N, 2) + ' N</td>' +
        '<td class="num">' + num(data.friction, 2) + ' N</td>' +
        '<td class="num">' + num(data.tension, 2) + ' N</td>' +
        '<td class="num">' + num(data.K, 2) + ' J</td>' +
        '<td class="num">' + num(data.U, 2) + ' J</td>' +
        '<td class="num">' + num(data.E, 2) + ' J</td>' +
        '<td class="num">' + num(Math.abs(data.Wf || 0), 2) + ' J</td>' +
        '<td>' + esc(modeLabel(body.mode)) + '</td>' +
      '</tr>';
    });
    html += '</tbody></table>';
    html += '<p class="details-note">' + esc(t('details.note')) + '</p>';
    els.detailsBody.innerHTML = html;
    showDialog(els.detailsDialog);
    AU.click();
  }

  /* ---------- integrare ---------- */
  function appState() {
    if (!state) return null;
    var m = P.measure(state);
    return {
      presetId: ui.presetId,
      running: !!state.running,
      t: state.t,
      lang: ui.lang,
      gravity: state.settings.gravity || 'earth',
      sampleCount: state.samples.length,
      lastSample: state.samples.length ? state.samples[state.samples.length - 1] : null,
      bodies: state.bodies.map(function (body) {
        return {
          id: body.id,
          label: body.label,
          mass: body.mass,
          planeId: body.planeId || null,
          pulleyId: body.pulleyId || null,
          s: body.s,
          v: body.v,
          a: body.a,
          mode: body.mode,
          tension: body.tension || 0
        };
      }),
      system: {
        K: m.system.K,
        U: m.system.U,
        E: m.system.E,
        Wf: m.system.Wf,
        Wimpact: m.system.Wimpact,
        T: m.system.T,
        moving: m.system.moving
      }
    };
  }

  function reply(source, payload) {
    if (!source || typeof source.postMessage !== 'function') return;
    try { source.postMessage(payload, root.location.origin); } catch (e) { /* fereastra părinte poate fi restricționată */ }
  }

  function bindMessages() {
    if (root.parent && root.parent !== root && document.body) {
      document.body.classList.add('embed-mode');
    }
    root.addEventListener('message', function (event) {
      var data = event.data;
      if (!data || typeof data !== 'object') return;
      var type = String(data.type || '');
      if (type.indexOf('mecanica:') !== 0) return;
      var command = type.slice('mecanica:'.length);
      var ok = true;
      if (command === 'load-preset' || command === 'set-preset') {
        if (presetById(data.preset)) loadPreset(data.preset);
        else ok = false;
      } else if (command === 'play') {
        if (state && !state.running) togglePlay();
      } else if (command === 'pause') {
        if (state && state.running) togglePlay();
      } else if (command === 'reset') {
        resetSimulation();
      } else if (command === 'set-language') {
        if (data.lang === 'ro' || data.lang === 'en') I.setLang(data.lang);
        else ok = false;
      } else if (command === 'set-tab') {
        switchTab(data.tab || 'lab');
      } else if (command !== 'get-state') {
        ok = false;
      }
      reply(event.source, { type: 'mecanica:ack', command: command, ok: ok, state: command === 'get-state' ? appState() : undefined });
    });
  }

  var readySent = false;
  function notifyReady() {
    if (readySent) return;
    readySent = true;
    try {
      root.dispatchEvent(new CustomEvent('mecanica:ready', { detail: { version: '1.0.0' } }));
    } catch (e) { /* CustomEvent poate lipsi în medii foarte vechi */ }
  }

  root.MecanicaApp = {
    version: '1.0.0',
    loadPreset: function (id) { if (presetById(id)) loadPreset(id); },
    play: function () { if (state && !state.running) togglePlay(); },
    pause: function () { if (state && state.running) togglePlay(); },
    reset: resetSimulation,
    setLanguage: function (lang) { return I.setLang(lang); },
    setTab: switchTab,
    getState: appState,
    getPresetId: function () { return ui.presetId; }
  };

  loadProgress();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
