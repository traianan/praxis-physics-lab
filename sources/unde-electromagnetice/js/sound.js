/* ============================================================
   sound.js — feedback audio sintetizat (WebAudio), fără fișiere
   ============================================================ */
(function (w) {
  "use strict";

  var ctx = null;
  var enabled = true;
  var volume = 0.7;
  var toneNodes = null;

  function ac() {
    if (!ctx) {
      var C = w.AudioContext || w.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") { ctx.resume(); }
    return ctx;
  }

  function tone(freq, start, dur, type, gainPeak) {
    var c = ac();
    if (!c) return;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, c.currentTime + start);
    var t0 = c.currentTime + start;
    var peak = Math.max(0.0001, (gainPeak == null ? 0.22 : gainPeak) * volume);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function play(name) {
    if (!enabled || document.hidden || volume <= 0) return;
    switch (name) {
      case "click":
        tone(660, 0, 0.05, "triangle", 0.1);
        break;
      case "tap":
        tone(420, 0, 0.045, "sine", 0.09);
        break;
      case "nav":
        tone(300, 0, 0.06, "sine", 0.1);
        tone(450, 0.055, 0.08, "sine", 0.08);
        break;
      case "correct":
        // arpegiu ascendent, vesel
        tone(587.33, 0, 0.12, "sine", 0.2);
        tone(739.99, 0.09, 0.12, "sine", 0.19);
        tone(880.0, 0.18, 0.16, "sine", 0.18);
        tone(1174.66, 0.27, 0.2, "triangle", 0.13);
        break;
      case "wrong":
        // două note descendente, blânde
        tone(233.08, 0, 0.16, "sine", 0.17);
        tone(174.61, 0.13, 0.24, "sine", 0.15);
        break;
      case "complete":
        tone(523.25, 0, 0.12, "sine", 0.18);
        tone(659.25, 0.1, 0.12, "sine", 0.18);
        tone(783.99, 0.2, 0.22, "sine", 0.18);
        break;
      case "finish":
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          tone(f, i * 0.1, 0.3, "sine", 0.16);
        });
        break;
      case "errorSoft":
        tone(311.13, 0, 0.14, "sine", 0.12);
        break;
    }
  }

  /** Ton continuu pentru demonstrația de frecvență */
  function startTone(freq) {
    if (!enabled || document.hidden) return;
    var c = ac();
    if (!c) return;
    stopTone();
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.16 * volume), c.currentTime + 0.05);
    osc.connect(g).connect(c.destination);
    osc.start();
    toneNodes = { osc: osc, gain: g };
  }

  function setToneFreq(freq) {
    if (toneNodes && ctx) toneNodes.osc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.03);
  }

  function stopTone() {
    if (!toneNodes || !ctx) { toneNodes = null; return; }
    var n = toneNodes;
    toneNodes = null;
    try {
      n.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
      n.osc.stop(ctx.currentTime + 0.15);
    } catch (e) { /* deja oprit */ }
  }

  w.PraxSound = {
    play: play,
    startTone: startTone,
    setToneFreq: setToneFreq,
    stopTone: stopTone,
    setEnabled: function (v) { enabled = !!v; if (!enabled) stopTone(); },
    isEnabled: function () { return enabled; },
    setVolume: function (v) { volume = Math.max(0, Math.min(1, v)); },
    unlock: function () { ac(); }
  };
})(window);
