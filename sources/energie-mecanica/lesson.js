/* ============================================================
   Energia mecanică — Simulări interactive, animații și sunete
   Praxis Science Lab · standalone, zero dependencies
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const lesson = $('#lesson');
  if (!lesson) return;

  const g = 10; // m/s^2
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Number formatting (Romanian comma) ---------- */
  const f = (n, d = 1) => {
    if (!Number.isFinite(n)) n = 0;
    if (Math.abs(n) < Math.pow(10, -d) / 2) n = 0;
    return n.toFixed(d).replace('.', ',');
  };
  const signed = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + f(Math.abs(n), d);

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    const el = $('#lmToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2100);
  }

  /* ============================================================
     SOUND — Web Audio API synthesizer (no external files)
     ============================================================ */
  let audioCtx = null;
  let soundOn = true;

  function ensureAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, dur = 0.08, type = 'sine', vol = 0.04, slideTo = null, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const sfx = {
    nav() { tone(520, 0.055, 'triangle', 0.025, 620); },
    tick() { tone(840, 0.028, 'sine', 0.015); },
    launch() { tone(320, 0.14, 'triangle', 0.035, 640); },
    bounce() { tone(190, 0.14, 'sine', 0.055, 85); },
    spring() { tone(280, 0.18, 'triangle', 0.03, 420); },
    good() {
      tone(659.25, 0.1, 'sine', 0.035);
      tone(880, 0.1, 'sine', 0.03, null, 0.09);
      tone(1174.66, 0.16, 'sine', 0.026, null, 0.18);
    },
    bad() {
      tone(290, 0.15, 'sawtooth', 0.02, 180);
      tone(210, 0.18, 'sine', 0.025, 150, 0.05);
    },
    finish() {
      tone(523.25, 0.14, 'triangle', 0.035);
      tone(659.25, 0.14, 'triangle', 0.03, null, 0.1);
      tone(783.99, 0.24, 'triangle', 0.03, null, 0.2);
    }
  };

  /* ---------- Top bar tools ---------- */
  $('#soundBtn')?.addEventListener('click', () => {
    soundOn = !soundOn;
    $('#soundBtn').setAttribute('aria-pressed', String(soundOn));
    $('#soundLbl').textContent = soundOn ? 'Sunet activ' : 'Sunet oprit';
    if (soundOn) sfx.nav();
    toast(soundOn ? 'Sunet activat' : 'Sunet oprit');
  });

  $('#toggleHeroBtn')?.addEventListener('click', () => {
    const collapsed = lesson.classList.toggle('hero-collapsed');
    $('#toggleHeroBtn').setAttribute('aria-pressed', String(collapsed));
    $('#toggleHeroLbl').textContent = collapsed ? 'Arată antetul' : 'Ascunde antetul';
    sfx.nav();
  });

  const scales = [1, 1.12, 1.25];
  let scaleIdx = 0;
  $('#textScaleBtn')?.addEventListener('click', () => {
    scaleIdx = (scaleIdx + 1) % scales.length;
    document.documentElement.style.setProperty('--font-scale', String(scales[scaleIdx]));
    $('#textScaleLbl').textContent = `Text ${Math.round(scales[scaleIdx] * 100)}%`;
    sfx.tick();
  });

  $('#boardBtn')?.addEventListener('click', () => {
    const on = document.body.classList.toggle('board-mode');
    $('#boardBtn').setAttribute('aria-pressed', String(on));
    sfx.nav();
    toast(on ? 'Mod tablă activat' : 'Mod normal activat');
  });

  const guideDlg = $('#guideDialog');
  $('#guideBtn')?.addEventListener('click', () => {
    sfx.nav();
    guideDlg?.showModal();
  });
  $('#closeGuideBtn')?.addEventListener('click', () => {
    sfx.tick();
    guideDlg?.close();
  });

  /* ---------- Range fill & +/- step buttons ---------- */
  function fillRange(input) {
    if (!input) return;
    const min = parseFloat(input.min || '0');
    const max = parseFloat(input.max || '100');
    const val = parseFloat(input.value || '0');
    const p = max === min ? 0 : ((val - min) / (max - min)) * 100;
    input.style.setProperty('--p', `${p.toFixed(2)}%`);
  }

  $$('input[type="range"]').forEach(r => {
    fillRange(r);
    r.addEventListener('input', () => fillRange(r));
  });

  $$('[data-step-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = $('#' + btn.dataset.stepTarget);
      if (!target) return;
      const step = parseFloat(btn.dataset.step || '1');
      const min = parseFloat(target.min || '0');
      const max = parseFloat(target.max || '100');
      const next = clamp(parseFloat(target.value) + step, min, max);
      target.value = String(Number(next.toFixed(4)));
      fillRange(target);
      target.dispatchEvent(new Event('input', { bubbles: true }));
      sfx.tick();
    });
  });

  /* ============================================================
     NAVIGATION (Tabs, Subtabs, Deep Links)
     ============================================================ */
  function selectTab(name) {
    $$('#mainTabs .lm-tab').forEach(t => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', String(on));
    });
    $$('.lm-panel').forEach(p => {
      p.classList.toggle('is-on', p.id === 'panel-' + name);
    });
  }

  function selectSub(sub) {
    const bar = $('.lm-subbar[data-group="teorie"]');
    if (!bar) return;
    $$('.lm-subtabs button', bar).forEach(b => {
      b.setAttribute('aria-selected', String(b.dataset.sub === sub));
    });
    $$('#panel-teorie .lm-sub').forEach(s => {
      s.classList.toggle('is-on', s.dataset.subp === sub);
    });
  }

  $$('#mainTabs .lm-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      selectTab(tab.dataset.tab);
      sfx.nav();
    });
  });

  $$('.lm-subtabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      selectSub(btn.dataset.sub);
      sfx.nav();
    });
  });

  $$('[data-goto]').forEach(el => {
    el.addEventListener('click', e => {
      if (el.tagName === 'A') e.preventDefault();
      selectTab(el.dataset.goto);
      if (el.dataset.gotoSub) selectSub(el.dataset.gotoSub);
      sfx.nav();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  $$('[data-goto-sub]').forEach(el => {
    if (el.dataset.goto) return;
    el.addEventListener('click', () => {
      selectTab('teorie');
      selectSub(el.dataset.gotoSub);
      sfx.nav();
    });
  });

  /* ============================================================
     SIM 1: ENERGIA CINETICĂ (ec)
     ============================================================ */
  const ecM = $('#ecM');
  const ecV = $('#ecV');
  let ecPos = 80;
  let ecAnimating = false;
  let ecRaf = null;
  let ecLastTs = 0;

  function renderEc() {
    const m = parseFloat(ecM.value);
    const v = parseFloat(ecV.value);
    const Ec = 0.5 * m * v * v;
    const maxEc = 0.5 * 20 * 20 * 20; // 4000 J

    $('#ecMv').textContent = `${f(m, 1)} kg`;
    $('#ecVv').textContent = `${f(v, 1)} m/s`;
    $('#ecMassTxt').textContent = `${m} kg`;
    $('#ecVecLbl').textContent = `v = ${v} m/s`;

    const vecLen = 18 + v * 4.5;
    $('#ecVec').setAttribute('x2', String(76 + vecLen));
    $('#ecVecLbl').setAttribute('x', String(76 + vecLen * 0.55));
    $('#ecBarSvg').setAttribute('width', String(clamp((Ec / maxEc) * 160, v > 0 ? 6 : 0, 160)));

    $('#ecOut').innerHTML = `${f(Ec, 1)} <small>J</small>`;
    $('#ecFormula').innerHTML = `E<sub>c</sub> = ½ · ${m} · ${v}² = ${f(Ec, 1)} J`;
    const badge = $('#ecBadge');
    if (v === 0) {
      badge.textContent = 'repaus';
      badge.className = 'lm-badge warn';
    } else {
      badge.textContent = 'în mișcare';
      badge.className = 'lm-badge';
    }
    $('#ecCart').setAttribute('transform', `translate(${ecPos.toFixed(1)}, 0)`);
  }

  function stepEc(ts) {
    if (!ecAnimating) return;
    if (!ecLastTs) ecLastTs = ts;
    const dt = Math.min(0.05, (ts - ecLastTs) / 1000);
    ecLastTs = ts;
    const v = parseFloat(ecV.value);
    ecPos += v * 14 * dt;
    if (ecPos > 440) ecPos = 40;
    $('#ecCart').setAttribute('transform', `translate(${ecPos.toFixed(1)}, 0)`);
    ecRaf = requestAnimationFrame(stepEc);
  }

  ecM?.addEventListener('input', renderEc);
  ecV?.addEventListener('input', renderEc);

  $('#ecPlayBtn')?.addEventListener('click', () => {
    ecAnimating = !ecAnimating;
    $('#ecPlayBtn').textContent = ecAnimating ? 'Pauză' : 'Pornește animația';
    if (ecAnimating) {
      ecLastTs = 0;
      sfx.launch();
      ecRaf = requestAnimationFrame(stepEc);
    } else {
      cancelAnimationFrame(ecRaf);
      sfx.tick();
    }
  });

  $('#ecDoubleVBtn')?.addEventListener('click', () => {
    const next = clamp(parseFloat(ecV.value) * 2 || 4, 0, 20);
    ecV.value = String(next);
    fillRange(ecV);
    renderEc();
    sfx.launch();
    toast('Viteza dublată → energia cinetică crește de 4 ori!');
  });

  $('#ecResetBtn')?.addEventListener('click', () => {
    ecAnimating = false;
    cancelAnimationFrame(ecRaf);
    $('#ecPlayBtn').textContent = 'Pornește animația';
    ecPos = 80;
    ecM.value = '4';
    ecV.value = '5';
    fillRange(ecM);
    fillRange(ecV);
    renderEc();
    sfx.tick();
  });

  /* ============================================================
     SIM 2: ENERGIA POTENȚIALĂ GRAVITAȚIONALĂ (epg)
     ============================================================ */
  const epgM = $('#epgM');
  const epgH = $('#epgH');
  let epgRefOffset = 0; // 0 = Sol, 2 = Masa, -2 = Subsol

  function renderEpg() {
    const m = parseFloat(epgM.value);
    const h = parseFloat(epgH.value) - epgRefOffset;
    const Epg = m * g * h;

    $('#epgMv').textContent = `${f(m, 1)} kg`;
    $('#epgHv').textContent = `${signed(h, 1)} m`;
    $('#epgMassTxt').textContent = `${m} kg`;

    // Visual y coordinate: h_abs from -3..8 maps to y 205..60
    const hAbs = parseFloat(epgH.value);
    const boxY = clamp(165 - hAbs * 14, 48, 200);
    const refY = clamp(165 - epgRefOffset * 14 + 40, 60, 235);

    $('#epgBox').setAttribute('transform', `translate(184, ${boxY.toFixed(1)})`);
    $('#epgCable').setAttribute('y2', String(boxY));
    $('#epgRefLine').setAttribute('y1', String(refY));
    $('#epgRefLine').setAttribute('y2', String(refY));
    $('#epgRefLbl').setAttribute('y', String(refY - 6));

    $('#epgHLine').setAttribute('y1', String(boxY + 20));
    $('#epgHLine').setAttribute('y2', String(refY));
    $('#epgHTxt').setAttribute('y', String((boxY + 20 + refY) / 2 + 4));
    $('#epgHTxt').textContent = `h = ${signed(h, 1)} m`;

    $('#epgSvgVal').textContent = `${signed(Epg, 1)} J`;
    $('#epgOut').innerHTML = `${signed(Epg, 1)} <small>J</small>`;
    $('#epgFormula').innerHTML = `E<sub>pg</sub> = ${m} · 10 · (${signed(h, 1)}) = ${signed(Epg, 1)} J`;

    const badge = $('#epgBadge');
    if (h > 0) {
      badge.textContent = 'deasupra nivelului 0';
      badge.className = 'lm-badge';
    } else if (h < 0) {
      badge.textContent = 'sub nivelul 0 (negativă)';
      badge.className = 'lm-badge neg';
    } else {
      badge.textContent = 'pe nivelul de referință';
      badge.className = 'lm-badge warn';
    }
  }

  epgM?.addEventListener('input', renderEpg);
  epgH?.addEventListener('input', renderEpg);

  $$('[data-epg-ref]').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-epg-ref]').forEach(b => b.classList.remove('is-on'));
      btn.classList.add('is-on');
      const mode = btn.dataset.epgRef;
      epgRefOffset = mode === 'masa' ? 2 : mode === 'subsol' ? -2 : 0;
      renderEpg();
      sfx.nav();
    });
  });

  /* ============================================================
     SIM 3: ENERGIA POTENȚIALĂ ELASTICĂ (epe)
     ============================================================ */
  const epeK = $('#epeK');
  const epeX = $('#epeX');
  let epeOsc = false;
  let epeRaf = null;
  let epePhase = 0;
  let epeLastTs = 0;
  const epeMass = 1; // kg, fixed in this visual oscillator

  function buildSpringPath(xStart, xEnd, yMid, coils = 10, amp = 14) {
    const len = xEnd - xStart;
    let d = `M ${xStart} ${yMid} L ${xStart + 10} ${yMid}`;
    const usable = Math.max(20, len - 20);
    const step = usable / coils;
    for (let i = 0; i < coils; i++) {
      const x1 = xStart + 10 + step * (i + 0.25);
      const x2 = xStart + 10 + step * (i + 0.75);
      const y1 = yMid - amp;
      const y2 = yMid + amp;
      d += ` L ${x1.toFixed(1)} ${y1} L ${x2.toFixed(1)} ${y2}`;
    }
    d += ` L ${xEnd - 10} ${yMid} L ${xEnd} ${yMid}`;
    return d;
  }

  function buildParabola() {
    let d = '';
    for (let i = -20; i <= 20; i++) {
      const xNorm = i / 20; // -1..1
      const px = 455 + xNorm * 58;
      const py = 176 - xNorm * xNorm * 105;
      d += (i === -20 ? 'M ' : ' L ') + `${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    $('#epeParabola').setAttribute('d', d);
  }

  function renderEpe() {
    const k = parseFloat(epeK.value);
    const x = parseFloat(epeX.value);
    const Epe = 0.5 * k * x * x;

    $('#epeKv').textContent = `${k} N/m`;
    $('#epeXv').textContent = `${signed(x, 2)} m`;

    const blockX = 195 + x * 210; // x in [-0.4..0.4] -> [111..279]
    $('#epeBlock').setAttribute('x', blockX.toFixed(1));
    $('#epeXTxt').setAttribute('x', (blockX + 23).toFixed(1));
    $('#epeSpringPath').setAttribute('d', buildSpringPath(36, blockX, 163));

    const xNorm = x / 0.4;
    const dotX = 455 + xNorm * 58;
    const dotY = 176 - xNorm * xNorm * 105;
    $('#epeDot').setAttribute('cx', dotX.toFixed(1));
    $('#epeDot').setAttribute('cy', dotY.toFixed(1));

    $('#epeOut').innerHTML = `${f(Epe, 2)} <small>J</small>`;
    $('#epeFormula').innerHTML = `E<sub>pe</sub> = ½ · ${k} · (${f(x, 2)})² = ${f(Epe, 2)} J`;

    const badge = $('#epeBadge');
    if (Math.abs(x) < 0.005) {
      badge.textContent = 'echilibru';
      badge.className = 'lm-badge warn';
    } else if (x > 0) {
      badge.textContent = 'resort alungit';
      badge.className = 'lm-badge';
    } else {
      badge.textContent = 'resort comprimat';
      badge.className = 'lm-badge neg';
    }
  }

  function stepEpe(ts) {
    if (!epeOsc) return;
    if (!epeLastTs) epeLastTs = ts;
    const dt = Math.min(0.05, (ts - epeLastTs) / 1000);
    epeLastTs = ts;
    epePhase += Math.sqrt(parseFloat(epeK.value) / epeMass) * dt;
    const amp = 0.34;
    const x = amp * Math.cos(epePhase);
    epeX.value = x.toFixed(2);
    fillRange(epeX);
    renderEpe();
    epeRaf = requestAnimationFrame(stepEpe);
  }

  epeK?.addEventListener('input', renderEpe);
  epeX?.addEventListener('input', () => {
    if (epeOsc) {
      epeOsc = false;
      cancelAnimationFrame(epeRaf);
    }
    renderEpe();
  });

  $('#epeOscBtn')?.addEventListener('click', () => {
    epeOsc = true;
    epePhase = 0;
    epeLastTs = 0;
    sfx.spring();
    cancelAnimationFrame(epeRaf);
    epeRaf = requestAnimationFrame(stepEpe);
  });

  $('#epeStopBtn')?.addEventListener('click', () => {
    epeOsc = false;
    cancelAnimationFrame(epeRaf);
    sfx.tick();
  });

  /* ============================================================
     SIM 4: TEOREMA VARIAȚIEI ENERGIEI CINETICE (tvec)
     ============================================================ */
  const tvVi = $('#tvVi');
  const tvF = $('#tvF');
  const tvFf = $('#tvFf');
  let tvAnimating = false;
  let tvRaf = null;

  function renderTv(progress = 0) {
    const m = 2;
    const d = 10;
    const vi = parseFloat(tvVi.value);
    const F = parseFloat(tvF.value);
    const Ff = parseFloat(tvFf.value);
    const netF = F - Ff;
    const acceleration = netF / m;
    const Eci = 0.5 * m * vi * vi;
    const stopDistance = acceleration < 0 ? (vi * vi) / (-2 * acceleration) : Infinity;
    const distance = acceleration === 0 && vi === 0 ? 0 : Math.min(d, stopDistance);
    const vf = Math.sqrt(Math.max(0, vi * vi + 2 * acceleration * distance));
    const duration = distance <= 0 ? 0
      : Math.abs(acceleration) < 1e-9 ? distance / vi
      : (vf - vi) / acceleration;
    const elapsed = duration * clamp(progress, 0, 1);
    const travelled = Math.min(distance, Math.max(0, vi * elapsed + 0.5 * acceleration * elapsed * elapsed));
    const speed = Math.max(0, vi + acceleration * elapsed);
    const Ec = 0.5 * m * speed * speed;
    const Ltot = netF * travelled;

    $('#tvViv').textContent = `${f(vi, 1)} m/s`;
    $('#tvFv').textContent = `${F} N`;
    $('#tvFfv').textContent = `${Ff} N`;

    const bx = 52 + (travelled / d) * 316;
    $('#tvBlock').setAttribute('transform', `translate(${bx.toFixed(1)}, 0)`);
    $('#tvDistLine').setAttribute('x2', String(76 + (travelled / d) * 320));
    $('#tvDistTxt').setAttribute('x', String(76 + (travelled / d) * 160));
    $('#tvDistTxt').textContent = `d = ${f(travelled, 1)} m`;

    $('#tvFVec').style.display = F > 0 ? '' : 'none';
    $('#tvFLbl').style.display = F > 0 ? '' : 'none';
    $('#tvFVec').setAttribute('x2', String(56 + F * 2.2));
    $('#tvFLbl').setAttribute('x', String(56 + F * 1.1));

    $('#tvFfVec').style.display = Ff > 0 ? '' : 'none';
    $('#tvFfLbl').style.display = Ff > 0 ? '' : 'none';
    const frictionArrowLength = Ff > 0 ? Math.max(18, Ff * 2.2) : 0;
    $('#tvFfVec').setAttribute('x2', String(-frictionArrowLength));
    $('#tvFfLbl').setAttribute('x', String(-frictionArrowLength / 2));

    $('#tvVelTxt').textContent = `vᵢ = ${f(vi, 1)} m/s → v = ${f(speed, 1)} m/s`;
    $('#tvOut').innerHTML = `${signed(Ec - Eci, 1)} <small>J</small>`;
    $('#tvFormula').innerHTML = `E<sub>ci</sub> = ${f(Eci, 1)} J → E<sub>c</sub> = ${f(Ec, 1)} J · L<sub>total</sub> = ${signed(Ltot, 1)} J`;

    const badge = $('#tvBadge');
    if (netF > 0) {
      badge.textContent = 'viteza crește';
      badge.className = 'lm-badge';
    } else if (netF < 0 && vi === 0) {
      badge.textContent = 'rămâne în repaus';
      badge.className = 'lm-badge warn';
    } else if (netF < 0) {
      badge.textContent = travelled >= distance - 1e-6 && distance < d ? 'se oprește înainte de 10 m' : travelled >= distance - 1e-6 && vf === 0 ? 'se oprește' : 'viteza scade';
      badge.className = 'lm-badge neg';
    } else {
      badge.textContent = vi > 0 ? 'viteză constantă' : 'rămâne în repaus';
      badge.className = 'lm-badge warn';
    }
  }

  [tvVi, tvF, tvFf].forEach(el => el?.addEventListener('input', () => renderTv(0)));

  $('#tvPlayBtn')?.addEventListener('click', () => {
    if (tvAnimating) return;
    tvAnimating = true;
    sfx.launch();
    let p = 0;
    const start = performance.now();
    const step = now => {
      p = clamp((now - start) / 1400, 0, 1);
      renderTv(p);
      if (p < 1) {
        tvRaf = requestAnimationFrame(step);
      } else {
        tvAnimating = false;
        sfx.bounce();
      }
    };
    tvRaf = requestAnimationFrame(step);
  });

  $('#tvBrakePreset')?.addEventListener('click', () => {
    tvF.value = '0';
    tvFf.value = '12';
    tvVi.value = '10';
    [tvF, tvFf, tvVi].forEach(fillRange);
    renderTv(0);
    sfx.nav();
  });

  /* ============================================================
     SIM 5: ENERGIA MECANICĂ ȘI CONSERVAREA (cons)
     ============================================================ */
  const consH0 = $('#consH0');
  const consM = $('#consM');
  let consFalling = false;
  let consRaf = null;
  let consH = 10;
  let consVel = 0;
  let consLast = 0;

  function renderCons() {
    const h0 = parseFloat(consH0.value);
    const m = parseFloat(consM.value);
    const Em = m * g * h0;
    const Epg = m * g * consH;
    const Ec = Math.max(0, Em - Epg);
    const v = Math.sqrt((2 * Ec) / m);

    $('#consH0v').textContent = `${f(h0, 1)} m`;
    $('#consMv').textContent = `${f(m, 1)} kg`;

    const ballY = 210 - (consH / h0) * 162;
    $('#consBall').setAttribute('cy', ballY.toFixed(1));

    const maxH = 118;
    const ecH = Em > 0 ? (Ec / Em) * maxH : 0;
    const epH = Em > 0 ? (Epg / Em) * maxH : 0;
    $('#consBarEc').setAttribute('y', String(182 - ecH));
    $('#consBarEc').setAttribute('height', String(ecH));
    $('#consBarEp').setAttribute('y', String(182 - epH));
    $('#consBarEp').setAttribute('height', String(epH));
    $('#consBarEm').setAttribute('y', String(182 - maxH));
    $('#consBarEm').setAttribute('height', String(maxH));

    $('#consOut').innerHTML = `${f(Em, 1)} <small>J</small>`;
    $('#consSub').textContent = `h = ${f(consH, 1)} m · v = ${f(v, 1)} m/s`;
  }

  function stepCons(ts) {
    if (!consFalling) return;
    if (!consLast) consLast = ts;
    const dt = Math.min(0.04, (ts - consLast) / 1000);
    consLast = ts;
    const h0 = parseFloat(consH0.value);

    const impactSpeed = Math.sqrt(Math.max(0, consVel * consVel + 2 * g * consH));
    const impactTime = (impactSpeed - consVel) / g;
    if (dt < impactTime) {
      consH -= consVel * dt + 0.5 * g * dt * dt;
      consVel += g * dt;
    } else {
      const bounceTime = dt - impactTime;
      consH = impactSpeed * bounceTime - 0.5 * g * bounceTime * bounceTime;
      consVel = -impactSpeed + g * bounceTime;
      if (impactTime <= dt && consH < 0.001) sfx.bounce();
    }
    if (consH > h0) {
      consH = h0;
      consVel = 0;
    }
    renderCons();
    consRaf = requestAnimationFrame(stepCons);
  }

  consH0?.addEventListener('input', () => {
    consFalling = false;
    cancelAnimationFrame(consRaf);
    consH = parseFloat(consH0.value);
    consVel = 0;
    renderCons();
  });
  consM?.addEventListener('input', renderCons);

  $('#consPlayBtn')?.addEventListener('click', () => {
    consFalling = !consFalling;
    $('#consPlayBtn').textContent = consFalling ? 'Pauză' : 'Eliberează bila';
    if (consFalling) {
      if (consH <= 0.05) {
        consH = parseFloat(consH0.value);
        consVel = 0;
      }
      consLast = 0;
      sfx.launch();
      consRaf = requestAnimationFrame(stepCons);
    } else {
      cancelAnimationFrame(consRaf);
      sfx.tick();
    }
  });

  $('#consResetBtn')?.addEventListener('click', () => {
    consFalling = false;
    cancelAnimationFrame(consRaf);
    $('#consPlayBtn').textContent = 'Eliberează bila';
    consH = parseFloat(consH0.value);
    consVel = 0;
    renderCons();
    sfx.tick();
  });

  /* ============================================================
     TAB 2: LABORATOR COMPLET (Pistă parabolică + frecare)
     ============================================================ */
  const labM = $('#labM');
  const labH0 = $('#labH0');
  const labV0 = $('#labV0');
  const labMu = $('#labMu');

  // Parabolic track: h(x) = 8 * ((x - 310) / 240)^2  (in meters, max 8m at x=70 and x=550)
  const labTrackHeight = x => 8 * Math.pow((x - 310) / 240, 2);
  const labXForH = (h, side = -1) => 310 + side * 240 * Math.sqrt(clamp(h / 8, 0, 1));
  const labYForH = h => 250 - h * 24;
  const labSlope = x => (x - 310) / 120; // dh/dX, where X is horizontal distance in metres
  const labArcFactor = x => Math.sqrt(1 + labSlope(x) ** 2);
  const labRadius = x => (1 + labSlope(x) ** 2) ** 1.5 / 0.25; // h(X) = X²/8

  function drawLabTrack() {
    let d = '';
    for (let x = 70; x <= 550; x += 8) {
      const y = labYForH(labTrackHeight(x));
      d += (x === 70 ? 'M ' : ' L ') + `${x} ${y.toFixed(1)}`;
    }
    $('#labTrack').setAttribute('d', d);
  }

  let labRunning = false;
  let labRaf = null;
  let labLast = 0;
  let labX = 120;
  let labSpeed = 0; // signed tangential speed; positive is toward the right
  let labEterm = 0;
  let labEmInit = 0;

  function resetLab() {
    labRunning = false;
    cancelAnimationFrame(labRaf);
    const m = parseFloat(labM.value);
    const h0 = parseFloat(labH0.value);
    const v0 = parseFloat(labV0.value);
    labX = labXForH(h0, -1);
    labSpeed = v0;
    labEterm = 0;
    labEmInit = m * g * h0 + 0.5 * m * v0 * v0;
    renderLab();
  }

  function renderLab() {
    const m = parseFloat(labM.value);
    const h0 = parseFloat(labH0.value);
    const v0 = parseFloat(labV0.value);
    const mu = parseFloat(labMu.value);

    $('#labMv').textContent = `${f(m, 1)} kg`;
    $('#labH0v').textContent = `${f(h0, 1)} m`;
    $('#labV0v').textContent = `${f(v0, 1)} m/s`;
    $('#labMuv').textContent = f(mu, 2);

    const h = labTrackHeight(labX);
    const Em = Math.max(0, labEmInit - labEterm);
    const Epg = m * g * h;
    const Ec = Math.max(0, Em - Epg);
    const v = Math.abs(labSpeed);

    $('#labBall').setAttribute('cx', labX.toFixed(1));
    $('#labBall').setAttribute('cy', labYForH(h).toFixed(1));

    const yH0 = labYForH(h0);
    $('#labH0Line').setAttribute('y1', yH0.toFixed(1));
    $('#labH0Line').setAttribute('y2', yH0.toFixed(1));
    $('#labH0Txt').setAttribute('y', (yH0 - 6).toFixed(1));

    const denom = Math.max(1, labEmInit);
    $('#labEcVal').textContent = `${f(Ec, 1)} J`;
    $('#labEpVal').textContent = `${f(Epg, 1)} J`;
    $('#labEtVal').textContent = `${f(labEterm, 1)} J`;
    $('#labEmVal').textContent = `${f(Em, 1)} J`;

    $('#labEcBar').style.width = `${(Ec / denom) * 100}%`;
    $('#labEpBar').style.width = `${(Epg / denom) * 100}%`;
    $('#labEtBar').style.width = `${(labEterm / denom) * 100}%`;
    $('#labEmBar').style.width = `${(Em / denom) * 100}%`;

    $('#labStateV').innerHTML = `${f(v, 1)} <small>m/s</small>`;
    $('#labStateH').textContent = `h = ${f(h, 2)} m`;
    $('#labModeNote').textContent = mu === 0 ? 'Alunecare ideală · fără frecare' : `Alunecare cu frecare · μ = ${f(mu, 2)}`;

    const cBadge = $('#labConservBadge');
    if (mu === 0) {
      cBadge.textContent = 'E_m conservată';
      cBadge.className = 'lm-badge';
    } else {
      cBadge.textContent = 'E_m scade (frecare)';
      cBadge.className = 'lm-badge neg';
    }
  }

  function stepLab(ts) {
    if (!labRunning) return;
    if (!labLast) labLast = ts;
    const dt = Math.min(0.035, (ts - labLast) / 1000);
    labLast = ts;

    const m = parseFloat(labM.value);
    const mu = parseFloat(labMu.value);
    const count = Math.max(1, Math.ceil(dt / (1 / 240)));
    const substep = dt / count;
    let stopped = false;
    for (let i = 0; i < count; i++) {
      const slope = labSlope(labX);
      const arc = Math.sqrt(1 + slope * slope);
      const sinTheta = slope / arc;
      const cosTheta = 1 / arc;
      const gravityAcceleration = -g * sinTheta;
      const oldSpeed = labSpeed;
      const direction = Math.abs(oldSpeed) < 1e-6
        ? Math.sign(gravityAcceleration)
        : Math.sign(oldSpeed);

      // Static friction holds the body only when |tan(theta)| <= mu.
      if (Math.abs(oldSpeed) < 1e-6 && (direction === 0 || Math.abs(slope) <= mu)) {
        labSpeed = 0;
        stopped = true;
        break;
      }

      const normalAcceleration = g * cosTheta + oldSpeed * oldSpeed / labRadius(labX);
      const acceleration = gravityAcceleration - mu * normalAcceleration * direction;
      let stepTime = substep;
      if (oldSpeed !== 0 && oldSpeed * (oldSpeed + acceleration * stepTime) < 0) {
        stepTime = -oldSpeed / acceleration;
      }
      const nextSpeed = oldSpeed + acceleration * stepTime;
      const distance = oldSpeed * stepTime + 0.5 * acceleration * stepTime * stepTime;
      const nextX = labX + distance * 30 / arc;
      const midX = (labX + nextX) / 2;
      const midArc = labArcFactor(midX);
      const midSpeed = (oldSpeed + nextSpeed) / 2;
      const normalForce = m * (g / midArc + midSpeed * midSpeed / labRadius(midX));
      labEterm = Math.min(labEmInit, labEterm + mu * normalForce * Math.abs(distance));

      if (nextX < 70 || nextX > 550) {
        labX = clamp(nextX, 70, 550);
        labSpeed = -nextSpeed; // rigid, perfectly elastic end stop
      } else {
        labX = nextX;
        labSpeed = Math.abs(nextSpeed) < 1e-6 ? 0 : nextSpeed;
      }
      if (stepTime < substep && stepTime > 0) {
        const remaining = substep - stepTime;
        const newSlope = labSlope(labX);
        const newArc = Math.sqrt(1 + newSlope * newSlope);
        const newGravityAcceleration = -g * newSlope / newArc;
        if (Math.abs(newSpeed) < 1e-6 && (Math.abs(newSlope) <= mu || newGravityAcceleration === 0)) {
          labSpeed = 0;
          stopped = true;
          break;
        }
        const newDirection = Math.sign(newGravityAcceleration);
        const newNormalAcceleration = g / newArc;
        const reverseAcceleration = newGravityAcceleration - mu * newNormalAcceleration * newDirection;
        const reverseDistance = 0.5 * reverseAcceleration * remaining * remaining;
        const reverseX = labX + reverseDistance * 30 / newArc;
        const reverseMidX = (labX + reverseX) / 2;
        const reverseMidArc = labArcFactor(reverseMidX);
        const reverseMidSpeed = 0.5 * reverseAcceleration * remaining;
        const reverseNormalForce = m * (g / reverseMidArc + reverseMidSpeed * reverseMidSpeed / labRadius(reverseMidX));
        labEterm = Math.min(labEmInit, labEterm + mu * reverseNormalForce * Math.abs(reverseDistance));
        labX = clamp(reverseX, 70, 550);
        labSpeed = reverseAcceleration * remaining;
      }
    }

    if (stopped) {
      const Ec = 0.5 * m * labSpeed * labSpeed;
      const Em = m * g * labTrackHeight(labX) + Ec;
      if (Em <= 0.08 || (Math.abs(labSpeed) < 1e-4 && Math.abs(labSlope(labX)) <= mu)) {
        labRunning = false;
        renderLab();
        toast('Bila s-a oprit pe pistă.');
        return;
      }
    }

    renderLab();
    labRaf = requestAnimationFrame(stepLab);
  }

  [labM, labH0, labV0, labMu].forEach(el => el?.addEventListener('input', resetLab));

  $('#labPlayBtn')?.addEventListener('click', () => {
    labRunning = !labRunning;
    if (labRunning) {
      labLast = 0;
      sfx.launch();
      labRaf = requestAnimationFrame(stepLab);
    } else {
      cancelAnimationFrame(labRaf);
      sfx.tick();
    }
  });

  $('#labResetBtn')?.addEventListener('click', () => {
    resetLab();
    sfx.tick();
  });

  $$('[data-lab-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-lab-preset]').forEach(b => b.classList.remove('is-on'));
      btn.classList.add('is-on');
      const p = btn.dataset.labPreset;
      if (p === 'ideal') {
        labH0.value = '5'; labV0.value = '0'; labMu.value = '0';
      } else if (p === 'frecare') {
        labH0.value = '6'; labV0.value = '0'; labMu.value = '0.15';
      } else if (p === 'lansare') {
        labH0.value = '3'; labV0.value = '6'; labMu.value = '0';
      }
      [labH0, labV0, labMu].forEach(fillRange);
      resetLab();
      sfx.nav();
    });
  });

  /* ============================================================
     TAB 4: PROBLEME REZOLVATE
     ============================================================ */
  $$('[data-toggle-prob]').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = $('#' + btn.dataset.toggleProb);
      if (!box) return;
      const open = box.classList.toggle('is-open');
      btn.textContent = open ? 'Ascunde rezolvarea' : 'Arată rezolvarea';
      sfx.nav();
    });
  });

  /* ============================================================
     TAB 5: EVALUARE (8 întrebări)
     ============================================================ */
  const quizData = [
    {
      q: 'Dacă viteza unui corp se triplează (masa rămâne constantă), energia sa cinetică:',
      opts: ['crește de 3 ori', 'crește de 6 ori', 'crește de 9 ori', 'rămâne neschimbată'],
      ans: 2,
      exp: 'Ec = ½·m·v². Dacă v → 3v, atunci Ec → 3² = 9 ori mai mare.'
    },
    {
      q: 'Un corp de 2 kg este ridicat la 5 m față de sol (g = 10 m/s²). Care este energia sa potențială gravitațională?',
      opts: ['10 J', '50 J', '100 J', '250 J'],
      ans: 2,
      exp: 'Epg = m·g·h = 2 · 10 · 5 = 100 J.'
    },
    {
      q: 'Energia potențială elastică a unui resort comprimat cu x = 0,2 m (k = 100 N/m) este:',
      opts: ['2 J', '4 J', '10 J', '20 J'],
      ans: 0,
      exp: 'Epe = ½·k·x² = ½ · 100 · (0,2)² = 50 · 0,04 = 2 J.'
    },
    {
      q: 'Conform teoremei variației energiei cinetice, ΔEc este egală cu:',
      opts: ['lucrul forței de greutate', 'lucrul mecanic total al tuturor forțelor', 'energia mecanică inițială', 'puterea medie'],
      ans: 1,
      exp: 'ΔEc = Ecf − Eci = L_total (suma algebrică a lucrurilor tuturor forțelor).'
    },
    {
      q: 'Când este valabilă legea conservării energiei mecanice (Em1 = Em2)?',
      opts: ['Numai în vid', 'Când acționează doar forțe conservative (fără frecare)', 'Doar în mișcarea rectilinie uniformă', 'Întotdeauna, chiar și cu frecare mare'],
      ans: 1,
      exp: 'Forțele conservative (greutatea, forța elastică) conservă Em. Forțele neconservative (frecarea) modifică Em.'
    },
    {
      q: 'Un corp alunecă fără frecare pe un tobogan curb de la h = 5 m. Ce viteză are la bază (g = 10 m/s²)?',
      opts: ['5 m/s', '10 m/s', '25 m/s', '50 m/s'],
      ans: 1,
      exp: 'm·g·h = ½·m·v² ⇒ v = √(2·g·h) = √(2·10·5) = √100 = 10 m/s.'
    },
    {
      q: 'Poate fi energia potențială gravitațională negativă?',
      opts: ['Nu, energia este mereu pozitivă', 'Da, dacă corpul se află sub nivelul de referință h = 0', 'Da, doar dacă masa este negativă', 'Numai în timpul căderii libere'],
      ans: 1,
      exp: 'Epg = m·g·h depinde de nivelul de referință ales; sub nivelul 0, h < 0 ⇒ Epg < 0.'
    },
    {
      q: 'Un corp pornește cu Em1 = 120 J și ajunge jos cu Em2 = 90 J din cauza frecării. Cât este lucrul forței de frecare?',
      opts: ['+30 J', '−30 J', '+210 J', '0 J'],
      ans: 1,
      exp: 'ΔEm = L_frecare = Em2 − Em1 = 90 − 120 = −30 J.'
    }
  ];

  let qIdx = 0;
  let qScore = 0;
  let qAnswered = false;

  function renderQuiz() {
    const item = quizData[qIdx];
    qAnswered = false;
    $('#qCounter').textContent = `Întrebarea ${qIdx + 1} din ${quizData.length}`;
    $('#qScoreTxt').textContent = `Scor: ${qScore} / ${qIdx}`;
    $('#qProgressFill').style.width = `${((qIdx + 1) / quizData.length) * 100}%`;
    $('#qPrompt').textContent = item.q;
    $('#qFeedback').className = 'lm-q-feedback';
    $('#qFeedback').textContent = '';
    $('#qNextBtn').disabled = true;
    $('#qNextBtn').textContent = qIdx === quizData.length - 1 ? 'Vezi rezultatul final →' : 'Următoarea întrebare →';

    const optsBox = $('#qOptions');
    optsBox.innerHTML = '';
    item.opts.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lm-q-opt';
      btn.textContent = `${String.fromCharCode(65 + i)}. ${opt}`;
      btn.addEventListener('click', () => {
        if (qAnswered) return;
        qAnswered = true;
        const ok = i === item.ans;
        if (ok) qScore++;
        $$('.lm-q-opt', optsBox).forEach((b, bi) => {
          b.disabled = true;
          if (bi === item.ans) b.classList.add('is-good');
          else if (bi === i && !ok) b.classList.add('is-bad');
        });
        const fb = $('#qFeedback');
        fb.className = `lm-q-feedback is-on ${ok ? 'good' : 'bad'}`;
        fb.textContent = (ok ? 'Corect! ' : 'Incorect. ') + item.exp;
        $('#qScoreTxt').textContent = `Scor: ${qScore} / ${qIdx + 1}`;
        $('#qNextBtn').disabled = false;
        ok ? sfx.good() : sfx.bad();
      });
      optsBox.appendChild(btn);
    });
  }

  $('#qNextBtn')?.addEventListener('click', () => {
    if (qIdx < quizData.length - 1) {
      qIdx++;
      renderQuiz();
      sfx.nav();
    } else {
      sfx.finish();
      $('#qPrompt').textContent = `Evaluare finalizată! Ai obținut ${qScore} din ${quizData.length} puncte (${Math.round((qScore / quizData.length) * 100)}%).`;
      $('#qOptions').innerHTML = '';
      $('#qFeedback').className = 'lm-q-feedback is-on good';
      $('#qFeedback').textContent = qScore >= 7
        ? 'Excelent! Stăpânești foarte bine energia mecanică și legile de conservare.'
        : 'Poți relua simulările din Teorie și Laborator pentru a fixa noțiunile.';
      $('#qNextBtn').disabled = true;
    }
  });

  $('#qRestartBtn')?.addEventListener('click', () => {
    qIdx = 0;
    qScore = 0;
    renderQuiz();
    sfx.nav();
  });

  /* ============================================================
     INIT ALL SIMULATIONS
     ============================================================ */
  buildParabola();
  drawLabTrack();
  renderEc();
  renderEpg();
  renderEpe();
  renderTv(0);
  renderCons();
  resetLab();
  renderQuiz();
})();
