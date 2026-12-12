/* Sunete sintetizate cu Web Audio. Nu se încarcă fișiere externe.
   Sunetul pornește oprit; contextul audio este creat doar după o acțiune a utilizatorului. */
(function (root) {
  'use strict';

  var ctx = null;
  var master = null;
  var noiseBuffer = null;
  var slide = null;
  var whir = null;
  var enabled = false;
  var lastImpact = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.5 : 0;
    master.connect(ctx.destination);

    var len = Math.floor(ctx.sampleRate * 2);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuffer.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = 0.96 * last + 0.04 * white;
      data[i] = last * 3.2;
    }
    return ctx;
  }

  function now() { return ctx ? ctx.currentTime : 0; }

  function ramp(param, value, time) {
    if (!ctx) return;
    var t = now();
    param.cancelScheduledValues(t);
    param.setTargetAtTime(value, t, Math.max(0.01, time || 0.05));
  }

  function tone(freq, dur, type, gain, delay) {
    if (!enabled || !ensure()) return;
    var t0 = now() + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.12), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function click() {
    if (!enabled) return;
    tone(520, 0.055, 'triangle', 0.05);
    tone(780, 0.04, 'sine', 0.025, 0.012);
  }

  function select() {
    if (!enabled) return;
    tone(440, 0.06, 'sine', 0.04);
  }

  function success() {
    if (!enabled) return;
    tone(523.25, 0.12, 'sine', 0.07);
    tone(659.25, 0.12, 'sine', 0.07, 0.09);
    tone(783.99, 0.2, 'sine', 0.075, 0.18);
  }

  function error() {
    if (!enabled) return;
    tone(220, 0.11, 'sawtooth', 0.04);
    tone(180, 0.16, 'sawtooth', 0.035, 0.09);
  }

  function impact(strength) {
    if (!enabled || !ensure()) return;
    var t = now();
    if (t - lastImpact < 0.07) return;
    lastImpact = t;
    var s = Math.max(0.08, Math.min(1, strength || 0.4));
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150 + 90 * s, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09 * s, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.2);

    var src = ctx.createBufferSource();
    var lp = ctx.createBiquadFilter();
    var ng = ctx.createGain();
    src.buffer = noiseBuffer;
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    ng.gain.setValueAtTime(0.07 * s, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    src.connect(lp); lp.connect(ng); ng.connect(master);
    src.start(t); src.stop(t + 0.12);
  }

  function ensureSlide() {
    if (!ensure() || slide) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.8;
    var g = ctx.createGain();
    g.gain.value = 0;
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start();
    slide = { src: src, filter: filter, gain: g };
  }

  function ensureWhir() {
    if (!ensure() || whir) return;
    var osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 90;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;
    var g = ctx.createGain();
    g.gain.value = 0;
    osc.connect(lp); lp.connect(g); g.connect(master);
    osc.start();
    whir = { osc: osc, filter: lp, gain: g };
  }

  /* speed: m/s; pulley: rotații aproximative pe secundă */
  function updateMotion(motion) {
    if (!enabled) return;
    var speed = Math.abs(motion && motion.speed || 0);
    var pulleySpeed = Math.abs(motion && motion.pulley || 0);
    if (speed > 0.02) {
      ensureSlide();
      if (slide) {
        var g = Math.min(0.11, 0.012 + speed * 0.022);
        ramp(slide.gain.gain, g, 0.08);
        ramp(slide.filter.frequency, 520 + Math.min(2400, speed * 260), 0.1);
      }
    } else if (slide) {
      ramp(slide.gain.gain, 0, 0.12);
    }
    if (pulleySpeed > 0.02) {
      ensureWhir();
      if (whir) {
        ramp(whir.gain.gain, Math.min(0.035, 0.006 + pulleySpeed * 0.01), 0.1);
        ramp(whir.osc.frequency, 70 + Math.min(180, pulleySpeed * 60), 0.1);
      }
    } else if (whir) {
      ramp(whir.gain.gain, 0, 0.12);
    }
  }

  function stopLoops() {
    if (!ctx) return;
    if (slide) {
      try { slide.src.stop(); } catch (e) { /* deja oprit */ }
      try { slide.src.disconnect(); } catch (e) { /* ignorat */ }
      slide = null;
    }
    if (whir) {
      try { whir.osc.stop(); } catch (e) { /* deja oprit */ }
      try { whir.osc.disconnect(); } catch (e) { /* ignorat */ }
      whir = null;
    }
  }

  function setEnabled(value) {
    enabled = !!value;
    if (!enabled) {
      stopLoops();
      if (master) ramp(master.gain, 0, 0.04);
      return false;
    }
    if (!ensure()) { enabled = false; return false; }
    if (master) ramp(master.gain, 0.5, 0.04);
    success();
    return true;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function isEnabled() { return enabled; }

  root.MecanicaAudio = {
    click: click,
    select: select,
    success: success,
    error: error,
    impact: impact,
    updateMotion: updateMotion,
    stopLoops: stopLoops,
    setEnabled: setEnabled,
    toggle: toggle,
    isEnabled: isEnabled,
    getContext: function () { return ctx; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
