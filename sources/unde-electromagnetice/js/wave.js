/* ============================================================
   wave.js — animație undă electromagnetică (canvas 2D)
   ============================================================ */
(function (w) {
  "use strict";

  var cv, ctx, dpr = 1, W = 0, H = 0;
  var state = { freq: 3, amp: 1, showE: true, showB: true, paused: false };
  var t = 0, raf = null, last = 0;
  var motion = true;

  function resize() {
    if (!cv || !cv.clientWidth) return;
    var r = { width: cv.clientWidth, height: cv.clientHeight };
    dpr = w.PraxisCanvasResolution?.ratio(r.width, r.height) ?? (w.devicePixelRatio || 1);
    W = Math.max(120, Math.round(r.width));
    H = Math.max(90, Math.round(r.height));
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    // grilă fină
    ctx.strokeStyle = "rgba(16,37,34,.055)";
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 26) {
      ctx.beginPath(); ctx.moveTo(gx + .5, 0); ctx.lineTo(gx + .5, H); ctx.stroke();
    }
    for (var gy = 0; gy <= H; gy += 26) {
      ctx.beginPath(); ctx.moveTo(0, gy + .5); ctx.lineTo(W, gy + .5); ctx.stroke();
    }

    var midY = H * 0.54;
    var ampPx = (H * 0.34) * state.amp;
    var k = (Math.PI * 2) / (W / state.freq); // număr de lungimi de undă vizibile
    var step = 2;

    // axa de propagare
    ctx.strokeStyle = "rgba(16,37,34,.28)";
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(W, midY); ctx.stroke();
    ctx.setLineDash([]);

    // săgeată de propagare
    var ay = midY;
    ctx.strokeStyle = "#DD6B20";
    ctx.fillStyle = "#DD6B20";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(W - 46, ay); ctx.lineTo(W - 12, ay); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 12, ay); ctx.lineTo(W - 21, ay - 4.5); ctx.lineTo(W - 21, ay + 4.5); ctx.closePath(); ctx.fill();
    ctx.font = "600 10px Inter, sans-serif";
    ctx.fillText("c", W - 40, ay - 7);

    // Câmpul B — planul "orizontal", desenat mai jos (perspectivă)
    if (state.showB) {
      var by = midY;
      ctx.strokeStyle = "rgba(49,151,149,.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var x = 0; x <= W; x += step) {
        var yb = by + Math.sin(k * x - t) * ampPx * 0.62;
        if (x === 0) ctx.moveTo(x, yb); else ctx.lineTo(x, yb);
      }
      ctx.stroke();

      // vectori B (subliniere discretă)
      ctx.strokeStyle = "rgba(49,151,149,.4)";
      ctx.lineWidth = 1;
      for (var xb = 0; xb <= W; xb += Math.max(18, W / 26)) {
        var yb2 = by + Math.sin(k * xb - t) * ampPx * 0.62;
        ctx.beginPath(); ctx.moveTo(xb, by); ctx.lineTo(xb, yb2); ctx.stroke();
      }
    }

    // Câmpul E — plan vertical, desenat cu umplere
    if (state.showE) {
      ctx.beginPath();
      ctx.moveTo(0, midY);
      for (var x2 = 0; x2 <= W; x2 += step) {
        var ye = midY - Math.sin(k * x2 - t) * ampPx;
        ctx.lineTo(x2, ye);
      }
      ctx.lineTo(W, midY);
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, midY - ampPx, 0, midY + ampPx);
      grad.addColorStop(0, "rgba(49,130,206,.30)");
      grad.addColorStop(.5, "rgba(49,130,206,.07)");
      grad.addColorStop(1, "rgba(49,130,206,.18)");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = "#2B6CB0";
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      for (var x3 = 0; x3 <= W; x3 += step) {
        var ye3 = midY - Math.sin(k * x3 - t) * ampPx;
        if (x3 === 0) ctx.moveTo(x3, ye3); else ctx.lineTo(x3, ye3);
      }
      ctx.stroke();

      // vectori E
      ctx.strokeStyle = "rgba(43,108,176,.45)";
      ctx.lineWidth = 1;
      for (var xe = 0; xe <= W; xe += Math.max(18, W / 24)) {
        var ye4 = midY - Math.sin(k * xe - t) * ampPx;
        ctx.beginPath(); ctx.moveTo(xe, midY); ctx.lineTo(xe, ye4); ctx.stroke();
      }
    }

    // marcaj lungime de undă pe prima perioadă completă
    var px = (W / state.freq);
    var yMark = H - 16;
    if (px > 40 && px < W) {
      ctx.strokeStyle = "rgba(16,37,34,.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(W * 0.06, yMark); ctx.lineTo(W * 0.06 + px, yMark);
      ctx.moveTo(W * 0.06, yMark - 4); ctx.lineTo(W * 0.06, yMark + 4);
      ctx.moveTo(W * 0.06 + px, yMark - 4); ctx.lineTo(W * 0.06 + px, yMark + 4);
      ctx.stroke();
      ctx.fillStyle = "rgba(16,37,34,.65)";
      ctx.font = "600 10px Inter, sans-serif";
      ctx.fillText("λ", W * 0.06 + px / 2 - 3, yMark - 5);
    }

    // etichete câmpuri
    ctx.font = "700 11px Sora, Inter, sans-serif";
    if (state.showE) { ctx.fillStyle = "#2B6CB0"; ctx.fillText("E", 6, Math.max(14, midY - ampPx - 6)); }
    if (state.showB) { ctx.fillStyle = "#2C8A88"; ctx.fillText("B", 6, Math.min(H - 22, midY + ampPx * 0.62 + 14)); }
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (!last) last = ts;
    var dt = Math.min(60, ts - last) / 1000;
    last = ts;
    if (!document.hidden && cv.clientWidth && !state.paused && motion) {
      t += dt * 2.4;
      draw();
    }
  }

  function stop() {
    if (raf != null) cancelAnimationFrame(raf);
    raf = null;
    last = 0;
  }

  function start() {
    if (!cv || document.hidden || !motion || state.paused) return;
    if (raf == null) { last = 0; raf = requestAnimationFrame(loop); }
  }

  function stopAudio() {
    w.PraxSound.stopTone();
    w.__toneOn = false;
    var button = document.getElementById("playTone");
    if (button) {
      button.textContent = "🔊 Ascultă frecvența (ton audio)";
      button.classList.remove("btn-1");
      button.classList.add("btn-2");
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
    if (document.hidden && w.__toneOn) stopAudio();
  });
  w.addEventListener("pagehide", function () { stop(); stopAudio(); });
  w.addEventListener("pageshow", start);

  function bind() {
    cv = document.getElementById("waveCanvas");
    if (!cv) return;
    ctx = cv.getContext("2d");
    resize();
    w.addEventListener("resize", PraxUtil.debounce(resize, 150));
    start();

    var fr = document.getElementById("waveFreq");
    var am = document.getElementById("waveAmp");
    var outF = document.getElementById("waveFreqOut");
    var outA = document.getElementById("waveAmpOut");
    var readL = document.getElementById("readLambda");
    var readT = document.getElementById("readT");

    function sync() {
      state.freq = parseFloat(fr.value);
      state.amp = parseFloat(am.value) / 100;
      outF.textContent = PraxUtil.num(state.freq, 1);
      outA.textContent = Math.round(state.amp * 100) + "%";
      readL.textContent = "λ₀ / " + PraxUtil.num(state.freq, 1);
      readT.textContent = "T₀ × " + PraxUtil.num(1 / state.freq, 2);
      draw();
      if (w.PraxSound && w.__toneOn) w.PraxSound.setToneFreq(140 + state.freq * 55);
    }
    fr.addEventListener("input", sync);
    am.addEventListener("input", sync);
    ["showE", "showB"].forEach(function (id) {
      var el = document.getElementById(id);
      el.addEventListener("change", function () {
        state[id] = el.checked;
        draw();
      });
    });
    var pause = document.getElementById("showPause");
    pause.addEventListener("change", function () {
      state.paused = pause.checked;
      if (state.paused) stop(); else start();
      var st = document.getElementById("scopeStatus");
      if (st) st.textContent = state.paused ? "❚❚ îngheţat" : "● rulează";
    });

    var toneBtn = document.getElementById("playTone");
    if (toneBtn) {
      toneBtn.addEventListener("click", function () {
        if (!w.PraxSound.isEnabled()) {
          w.PraxApp && w.PraxApp.toast("Sunetul este oprit. Activează-l din butonul „Sunet”.");
          return;
        }
        if (w.__toneOn) {
          stopAudio();
        } else {
          w.PraxSound.startTone(140 + state.freq * 55);
          w.__toneOn = true;
          toneBtn.textContent = "■ Oprește tonul";
          toneBtn.classList.add("btn-1"); toneBtn.classList.remove("btn-2");
        }
      });
    }
    sync();
  }

  w.PraxWave = {
    bind: bind,
    stopAudio: stopAudio,
    setMotion: function (v) { motion = v; if (v) start(); else stop(); },
    redraw: draw,
    resize: resize
  };
})(window);
