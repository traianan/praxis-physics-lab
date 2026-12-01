/* ============================================================
   app.js — shell: taburi, module, progres, preferințe, tur, confetti
   ============================================================ */
(function (w) {
  "use strict";
  var U = w.PraxUtil;
  var S = w.PraxSound;

  var STORE_KEY = "praxis.unde-em.progress.v1";
  var PREFS_KEY = "praxis.unde-em.prefs.v1";
  var MODULES = 7;

  var app = { completed: {}, quiz: null, tab: "lab", module: 1, prefs: {} };

  /* ---------------- persistare ---------------- */
  function loadProgress() {
    try {
      var raw = sessionStorage.getItem(STORE_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && typeof d === "object") {
        app.completed = d.completed || {};
        app.quiz = d.quiz || null;
        app.module = d.module || 1;
      }
    } catch (e) { /* stocare indisponibilă: continuăm fără persistare */ }
  }

  function saveProgress() {
    if (app.prefs.persist === false) return;
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({
        completed: app.completed, quiz: app.quiz, module: app.module, at: Date.now()
      }));
    } catch (e) { /* quota / mod privat */ }
  }

  function loadPrefs() {
    try {
      var raw = sessionStorage.getItem(PREFS_KEY);
      if (raw) app.prefs = JSON.parse(raw) || {};
    } catch (e) { app.prefs = {}; }
  }
  function savePrefs() {
    try { sessionStorage.setItem(PREFS_KEY, JSON.stringify(app.prefs)); } catch (e) {}
  }

  /* ---------------- toast ---------------- */
  var toastTimer;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }

  /* ---------------- confetti ---------------- */
  var Confetti = (function () {
    var cv, ctx, parts = [], raf = null, dpr = 1;

    function ensure() {
      if (cv) return true;
      cv = document.createElement("canvas");
      cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:150";
      cv.setAttribute("aria-hidden", "true");
      document.body.appendChild(cv);
      ctx = cv.getContext("2d");
      resize();
      w.addEventListener("resize", function () { resize(); });
      return true;
    }
    function resize() {
      if (!cv) return;
      dpr = Math.min(w.devicePixelRatio || 1, 2);
      cv.width = Math.round(w.innerWidth * dpr);
      cv.height = Math.round(w.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function loop() {
      raf = requestAnimationFrame(loop);
      if (!parts.length) {
        ctx.clearRect(0, 0, w.innerWidth, w.innerHeight);
        cancelAnimationFrame(raf); raf = null;
        return;
      }
      ctx.clearRect(0, 0, w.innerWidth, w.innerHeight);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.vy += 0.16;
        p.x += p.vx; p.y += p.vy;
        p.rot += p.vr;
        p.life -= 1;
        if (p.life <= 0 || p.y > w.innerHeight + 40) { parts.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
    }
    function launch(n, originY, spread) {
      if (!ensure()) return;
      if (app.prefs.motion === false) return;
      var colors = ["#508D83", "#319795", "#DD6B20", "#A7D0C8", "#2B6CB0", "#E8B84B"];
      for (var i = 0; i < n; i++) {
        parts.push({
          x: w.innerWidth / 2 + (Math.random() - 0.5) * 120,
          y: originY,
          vx: (Math.random() - 0.5) * spread,
          vy: -Math.random() * 9 - 3,
          s: 5 + Math.random() * 7,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          color: colors[(Math.random() * colors.length) | 0],
          life: 90 + Math.random() * 50
        });
      }
      if (!raf) raf = requestAnimationFrame(loop);
    }
    return {
      burst: function () { launch(18, w.innerHeight * 0.45, 9); },
      rain: function () {
        if (!ensure()) return;
        launch(70, -20, 14);
      }
    };
  })();
  w.PraxConfetti = Confetti;

  /* ---------------- taburi ---------------- */
  function setTab(name) {
    app.tab = name;
    ["lab", "guide", "glossary"].forEach(function (t) {
      var btn = document.getElementById("tab-" + t);
      var panel = document.getElementById("panel-" + t);
      if (!btn || !panel) return;
      var on = t === name;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
      panel.hidden = !on;
    });
    if (name === "guide" || name === "glossary") {
      w.PraxWave?.stopAudio();
      if (w.PraxLab) w.PraxLab.redraw();
    } else if (w.PraxLab) {
      // redimensionare după ce panoul devine vizibil
      setTimeout(function () { w.PraxLab.redraw(); w.PraxWave && w.PraxWave.resize(); }, 30);
    }
  }

  /* ---------------- module ---------------- */
  function setModule(n) {
    n = U.clamp(n, 1, MODULES);
    if (n !== 1) w.PraxWave?.stopAudio();
    app.module = n;
    for (var i = 1; i <= MODULES; i++) {
      var sec = document.getElementById("module-" + i);
      if (sec) sec.hidden = i !== n;
      var pill = document.querySelector('.step-pill[data-module="' + i + '"]');
      if (pill) {
        pill.classList.toggle("is-active", i === n);
        pill.setAttribute("aria-selected", i === n ? "true" : "false");
        pill.classList.toggle("is-done", !!app.completed[i] && i !== n);
      }
    }
    renderProgress();
    saveProgress();
    if (w.PraxLab) setTimeout(function () { w.PraxLab.redraw(); w.PraxWave && w.PraxWave.resize(); }, 30);
    var shell = document.querySelector(".lab-shell");
    if (shell && w.scrollY > 260) {
      shell.scrollIntoView({ behavior: app.prefs.motion === false ? "auto" : "smooth", block: "start" });
    }
  }

  function moduleComplete(n) {
    app.completed[n] = true;
    saveProgress();
    renderProgress();
    S.play("complete");
    var pill = document.querySelector('.step-pill[data-module="' + n + '"]');
    if (pill) pill.classList.add("is-done");
    toast("Modulul " + n + " a fost finalizat ✓");
  }

  function renderProgress() {
    var done = 0;
    for (var i = 1; i <= MODULES; i++) if (app.completed[i]) done++;
    var pct = Math.round((done / MODULES) * 100);
    var bar = document.getElementById("progressBar");
    var track = document.getElementById("progressTrack");
    if (bar) bar.style.width = pct + "%";
    if (track) {
      track.setAttribute("aria-valuenow", String(done));
      track.setAttribute("aria-valuetext", done + " din " + MODULES + " module finalizate");
    }
    var c = document.getElementById("progressCount");
    if (c) c.textContent = done + "/" + MODULES + " module";
    var p = document.getElementById("progressPct");
    if (p) p.textContent = pct + "%";
    var sm = document.getElementById("statModules");
    if (sm) sm.textContent = done + "/" + MODULES;
  }

  /* ---------------- quick checks ---------------- */
  function bindQuickChecks() {
    Array.prototype.forEach.call(document.querySelectorAll(".quickcheck"), function (qc) {
      var correct = qc.getAttribute("data-correct");
      var explain = qc.getAttribute("data-explain");
      var fb = qc.querySelector(".qc-feedback");
      qc.querySelectorAll(".qc-options button").forEach(function (b) {
        b.addEventListener("click", function () {
          if (qc.getAttribute("data-answered")) return;
          qc.setAttribute("data-answered", "1");
          var opt = b.getAttribute("data-opt");
          var ok = opt === correct;
          qc.querySelectorAll(".qc-options button").forEach(function (x) {
            x.disabled = true;
            if (x.getAttribute("data-opt") === correct) x.classList.add("ok");
          });
          if (!ok) b.classList.add("bad");
          fb.hidden = false;
          fb.textContent = (ok ? "✔ Corect. " : "✕ Nu chiar. ") + explain;
          S.play(ok ? "correct" : "wrong");
          if (ok) Confetti.burst();
        });
      });
    });
  }

  /* ---------------- soluții / exerciții ---------------- */
  function bindReveals() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-reveal]"), function (btn) {
      btn.addEventListener("click", function () {
        var el = document.getElementById(btn.getAttribute("data-reveal"));
        if (!el) return;
        var open = !el.hidden;
        el.hidden = open;
        btn.textContent = open ? "Arată rezolvarea" : "Ascunde rezolvarea";
      });
    });
  }

  function bindPractice() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-check]"), function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-check");
        var input = document.getElementById(id);
        var fb = document.getElementById(id + "fb");
        var ans = parseFloat(btn.getAttribute("data-answer"));
        var tol = parseFloat(btn.getAttribute("data-tol")) || 0.02;
        var unit = btn.getAttribute("data-unit") || "";
        var v = parseFloat((input.value || "").replace(",", "."));
        if (!fb) return;
        fb.hidden = false;
        if (!isFinite(v)) {
          fb.className = "prac-feedback bad";
          fb.textContent = "Introdu o valoare numerică pentru a verifica.";
          return;
        }
        var lo = ans * (1 - tol), hi = ans * (1 + tol);
        if (v >= lo && v <= hi) {
          fb.className = "prac-feedback ok";
          fb.textContent = "✔ Corect! Rezultatul este " + U.num(ans, 2) + " " + unit + ".";
          S.play("correct");
          Confetti.burst();
        } else {
          fb.className = "prac-feedback bad";
          fb.textContent = "✕ Verifică: folosește relația c = λ·ν și atenție la unități. Rezultatul corect este "
            + U.num(ans, 2) + " " + unit + ".";
          S.play("wrong");
        }
      });
    });
  }

  /* ---------------- sinonime / dicționar ---------------- */
  function normalize(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ăâ]/g, "a").replace(/î/g, "i").replace(/ș/g, "s").replace(/ț/g, "t");
  }
  function bindGlossary() {
    var input = document.getElementById("glossarySearch");
    if (!input) return;
    var empty = document.getElementById("glossaryEmpty");
    input.addEventListener("input", U.debounce(function () {
      var q = normalize(input.value.trim());
      var shown = 0;
      Array.prototype.forEach.call(document.querySelectorAll("#glossaryList .term"), function (t) {
        var hay = normalize(t.getAttribute("data-term") + " " + t.textContent);
        var hit = !q || hay.indexOf(q) !== -1;
        t.hidden = !hit;
        if (hit) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
    }, 90));
  }

  /* ---------------- preferințe / sunet ---------------- */
  function applyPrefs() {
    var p = app.prefs;
    document.documentElement.setAttribute("data-textsize", String(p.textsize || 1));
    document.documentElement.setAttribute("data-contrast", p.contrast || "normal");
    document.documentElement.setAttribute("data-motion", p.motion === false ? "off" : "on");

    var on = w.PraxisSound ? w.PraxisSound.enabled : p.sound !== false;
    S.setEnabled(on);
    S.setVolume(p.volume == null ? 0.7 : p.volume);
    if (w.PraxWave) w.PraxWave.setMotion(p.motion !== false);

    var soundLabel = document.getElementById("soundLabel");
    var soundBtn = document.getElementById("soundBtn");
    if (soundLabel) soundLabel.textContent = on ? "Sunet activ" : "Sunet oprit";
    if (soundBtn) soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    var s2 = document.getElementById("soundBtn2");
    if (s2) { s2.textContent = on ? "Sunet activ" : "Sunet oprit"; s2.setAttribute("aria-pressed", on ? "true" : "false"); }

    var pf = document.getElementById("prefSound");
    if (pf) pf.checked = on;
    var pv = document.getElementById("prefVolume");
    if (pv) {
      pv.value = Math.round((p.volume == null ? 0.7 : p.volume) * 100);
      var pvo = document.getElementById("prefVolumeOut");
      if (pvo) pvo.textContent = pv.value + "%";
    }
    var pm = document.getElementById("prefMotion");
    if (pm) pm.checked = p.motion !== false;
    var pp = document.getElementById("prefPersist");
    if (pp) pp.checked = p.persist !== false;

    Array.prototype.forEach.call(document.querySelectorAll("[data-textsize]"), function (b) {
      b.classList.toggle("is-active", String(p.textsize || 1) === b.getAttribute("data-textsize"));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-contrast]"), function (b) {
      b.classList.toggle("is-active", (p.contrast || "normal") === b.getAttribute("data-contrast"));
    });
  }

  function toggleSound() {
    app.prefs.sound = app.prefs.sound === false ? true : false;
    savePrefs();
    applyPrefs();
    if (app.prefs.sound) S.play("correct");
    toast(app.prefs.sound ? "Sunet activat" : "Sunet oprit");
  }

  function bindPrefs() {
    ["prefsBtn", "prefsBtn2", "prefsBtn3"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", function () {
        document.getElementById("prefsModal").hidden = false;
        S.play("tap");
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
      b.addEventListener("click", function () {
        var m = document.getElementById(b.getAttribute("data-close"));
        if (m) m.hidden = true;
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".modal"), function (m) {
      m.addEventListener("click", function (e) { if (e.target === m) m.hidden = true; });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        Array.prototype.forEach.call(document.querySelectorAll(".modal"), function (m) { m.hidden = true; });
        var pop = document.getElementById("displayPop");
        if (pop) pop.hidden = true;
        document.getElementById("tourCard").hidden = true;
      }
    });

    ["soundBtn", "soundBtn2"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", toggleSound);
    });

    var pf = document.getElementById("prefSound");
    if (pf) pf.addEventListener("change", function () {
      w.PraxisSound?.setEnabled(pf.checked, { userGesture: true });
      app.prefs.sound = pf.checked; savePrefs(); applyPrefs();
    });
    var pv = document.getElementById("prefVolume");
    if (pv) pv.addEventListener("input", function () {
      app.prefs.volume = parseFloat(pv.value) / 100;
      document.getElementById("prefVolumeOut").textContent = pv.value + "%";
      S.setVolume(app.prefs.volume); savePrefs();
    });
    var pm = document.getElementById("prefMotion");
    if (pm) pm.addEventListener("change", function () {
      app.prefs.motion = pm.checked; savePrefs(); applyPrefs();
    });
    var pp = document.getElementById("prefPersist");
    if (pp) pp.addEventListener("change", function () {
      app.prefs.persist = pp.checked; savePrefs();
      if (pp.checked) saveProgress();
      toast(pp.checked ? "Progresul este salvat în această filă." : "Salvarea progresului în această filă este oprită.");
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-textsize]"), function (b) {
      b.addEventListener("click", function () {
        app.prefs.textsize = parseInt(b.getAttribute("data-textsize"), 10);
        savePrefs(); applyPrefs();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-contrast]"), function (b) {
      b.addEventListener("click", function () {
        app.prefs.contrast = b.getAttribute("data-contrast");
        savePrefs(); applyPrefs();
        if (w.PraxLab) w.PraxLab.redraw();
      });
    });

    var displayBtn = document.getElementById("displayBtn");
    var displayPop = document.getElementById("displayPop");
    if (displayBtn) displayBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      displayPop.hidden = !displayPop.hidden;
      displayBtn.setAttribute("aria-expanded", displayPop.hidden ? "false" : "true");
    });
    document.addEventListener("click", function (e) {
      if (!displayPop || displayPop.hidden) return;
      if (displayPop.contains(e.target) || e.target === displayBtn) return;
      displayPop.hidden = true;
      displayBtn.setAttribute("aria-expanded", "false");
    });

    var hh = document.getElementById("hideHeaderBtn");
    if (hh) hh.addEventListener("click", function () {
      var collapsed = document.body.classList.toggle("header-hidden");
      document.getElementById("hideHeaderLabel").textContent = collapsed ? "Arată antetul" : "Ascunde antetul";
      hh.setAttribute("aria-expanded", collapsed ? "true" : "false");
      setTimeout(function () { if (w.PraxLab) w.PraxLab.redraw(); }, 80);
    });

    var board = document.getElementById("boardBtn");
    if (board) board.addEventListener("click", function () {
      var on = document.body.classList.toggle("board-mode");
      board.setAttribute("aria-pressed", on ? "true" : "false");
      toast(on ? "Mod tablă: elementele de navigație se ascund la tipărire." : "Mod tablă oprit");
    });

    var printBtn = document.getElementById("printBtn");
    if (printBtn) printBtn.addEventListener("click", function () { w.print(); });

    var about = document.getElementById("aboutBtn");
    if (about) about.addEventListener("click", function () {
      document.getElementById("aboutModal").hidden = false;
    });
  }

  /* ---------------- sub-ecranele ghidului ---------------- */
  function bindGuideScreens() {
    Array.prototype.forEach.call(document.querySelectorAll(".pill-btn[data-screen]"), function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-screen");
        Array.prototype.forEach.call(document.querySelectorAll(".pill-btn[data-screen]"), function (x) {
          x.classList.toggle("is-active", x === b);
        });
        ["formule", "spectru", "reguli"].forEach(function (s) {
          var el = document.getElementById("screen-" + s);
          if (el) el.hidden = s !== id;
        });
        S.play("tap");
      });
    });
  }

  /* ---------------- tur ghidat ---------------- */
  var tourSteps = [
    "Alege un modul din bara de pași: 1 concepte, 2 spectru, 3 calculator, 4 propagare, 5 exemple, 6 laborator live, 7 test final.",
    "În fiecare modul ai diagrame interactive, întrebări rapide cu feedback audio și o bară de progres salvată local.",
    "Modulul 6 înregistrează oscilațiile în timp real — poți exporta datele în CSV sau JSON din butoanele de sub tabel.",
    "Modulul 7 este testul final: 9 întrebări, explicații după fiecare răspuns și export al rezultatelor."
  ];
  var tourIdx = 0;

  function showTourStep(i) {
    tourIdx = i;
    var card = document.getElementById("tourCard");
    card.hidden = false;
    document.getElementById("tourStep").textContent = "Pasul " + (i + 1) + " din " + tourSteps.length;
    document.getElementById("tourText").textContent = tourSteps[i];
    document.getElementById("tourNext").textContent = i === tourSteps.length - 1 ? "Am înțeles" : "Înainte →";
    if (i === 0) { setTab("lab"); setModule(7); }
    if (i === 2) setModule(6);
  }

  function bindTour() {
    ["tourBtn", "tourBtn2"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", function () { showTourStep(0); });
    });
    document.getElementById("tourNext").addEventListener("click", function () {
      if (tourIdx >= tourSteps.length - 1) { document.getElementById("tourCard").hidden = true; return; }
      showTourStep(tourIdx + 1);
    });
    document.getElementById("tourSkip").addEventListener("click", function () {
      document.getElementById("tourCard").hidden = true;
    });
  }

  /* ---------------- binding general ---------------- */
  function bindShell() {
    Array.prototype.forEach.call(document.querySelectorAll(".tab-group [data-tab]"), function (b) {
      b.addEventListener("click", function () { setTab(b.getAttribute("data-tab")); S.play("nav"); });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-goto-tab]"), function (b) {
      b.addEventListener("click", function () {
        setTab(b.getAttribute("data-goto-tab"));
        document.querySelector(".lab-shell").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".step-pill"), function (b) {
      b.addEventListener("click", function () {
        setTab("lab");
        setModule(parseInt(b.getAttribute("data-module"), 10));
        S.play("nav");
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-next]"), function (b) {
      b.addEventListener("click", function () {
        var cur = parseInt(b.getAttribute("data-next"), 10) - 1;
        app.completed[cur] = true; saveProgress(); renderProgress();
        setTab("lab");
        setModule(parseInt(b.getAttribute("data-next"), 10));
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-prev]"), function (b) {
      b.addEventListener("click", function () {
        setTab("lab");
        setModule(parseInt(b.getAttribute("data-prev"), 10));
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-complete]"), function (b) {
      b.addEventListener("click", function () { moduleComplete(parseInt(b.getAttribute("data-complete"), 10)); });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-toast]"), function (b) {
      b.addEventListener("click", function () { toast(b.getAttribute("data-toast")); });
    });

    // navigare cu tastatura între taburile principale
    document.addEventListener("keydown", function (e) {
      if (e.target.matches("input, select, textarea")) return;
      if (e.key === "ArrowRight" && e.altKey) setModule(app.module + 1);
      if (e.key === "ArrowLeft" && e.altKey) setModule(app.module - 1);
    });

    // deblocare audio la prima interacțiune (politica browserelor)
    var unlock = function () {
      S.unlock();
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
    };
    document.addEventListener("pointerdown", unlock, { once: true });
    document.addEventListener("keydown", unlock, { once: true });
  }

  /* ---------------- deep link (#modul-3, #ghid, #dictionar) ---------------- */
  function readRoute() {
    var h = (w.location.hash || "").replace("#", "").toLowerCase();
    var q = (w.location.search || "").toLowerCase();
    var mm = h.match(/^modul-([1-7])$/) || q.match(/[?&](?:modul|module)=([1-7])/);
    if (mm) { setTab("lab"); setModule(parseInt(mm[1], 10)); return; }
    if (h === "tab-ghid" || h === "ghid") { setTab("guide"); return; }
    if (h === "tab-dictionar" || h === "dictionar") { setTab("glossary"); return; }
  }

  /* ---------------- init ---------------- */
  function init() {
    loadPrefs();
    loadProgress();
    applyPrefs();
    bindShell();
    bindQuickChecks();
    bindReveals();
    bindPractice();
    bindGlossary();
    bindPrefs();
    w.addEventListener("praxis-sound-change", function () {
      applyPrefs();
      if (!w.PraxisSound.enabled) w.PraxWave?.stopAudio();
    });
    bindTour();
    bindGuideScreens();

    if (w.PraxWave) w.PraxWave.bind();
    if (w.PraxLab) w.PraxLab.bind();
    if (w.PraxQuiz) w.PraxQuiz.bind();

    setTab("lab");
    setModule(parseInt(app.module, 10) || 1);
    renderProgress();
    readRoute();
    w.addEventListener("hashchange", readRoute);

    w.addEventListener("resize", U.debounce(function () {
      if (w.PraxLab) w.PraxLab.redraw();
      if (w.PraxWave) w.PraxWave.resize();
    }, 180));

  }

  w.PraxApp = {
    toast: toast,
    setModule: setModule,
    setTab: setTab,
    readRoute: readRoute,
    getProgress: function () { return app; },
    setQuizScore: function (pct, score, total) {
      app.quiz = { pct: pct, score: score, total: total, at: Date.now() };
      if (pct >= 50) app.completed[7] = true;
      saveProgress();
      renderProgress();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
