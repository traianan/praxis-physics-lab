/* ============================================================
   lab.js — spectru, calculator, simulare propagare, osciloscop,
            export CSV/JSON
   ============================================================ */
(function (w) {
  "use strict";

  var U = w.PraxUtil;
  var C = 2.99792458e8;   // m/s
  var H = 6.62607015e-34; // J·s
  var EV = 1.602176634e-19;

  /* ---------- helper canvas cu DPR ---------- */
  function surface(id) {
    var cv = document.getElementById(id);
    if (!cv) return null;
    var o = { cv: cv, ctx: cv.getContext("2d"), w: 0, h: 0, dpr: 1 };
    o.fit = function () {
      var r = { width: cv.clientWidth, height: cv.clientHeight };
      if (r.width < 4) return false;
      o.dpr = w.PraxisCanvasResolution?.ratio(r.width, r.height) ?? (w.devicePixelRatio || 1);
      o.w = Math.round(r.width);
      o.h = Math.round(r.height);
      cv.width = Math.round(o.w * o.dpr);
      cv.height = Math.round(o.h * o.dpr);
      o.ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
      return true;
    };
    o.fit();
    return o;
  }

  function gridAndAxes(s, pad, xTicks, yTicks, fmtX, fmtY) {
    var ctx = s.ctx, w = s.w, h = s.h;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#F0F2F4";
    ctx.lineWidth = 1;
    xTicks.forEach(function (tk) {
      var x = pad.l + tk.p * (w - pad.l - pad.r);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
    });
    yTicks.forEach(function (tk) {
      var y = h - pad.b - tk.p * (h - pad.t - pad.b);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    });
    // axe
    ctx.strokeStyle = "#D8DCE1";
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, h - pad.b); ctx.lineTo(w - pad.r, h - pad.b);
    ctx.stroke();
    ctx.fillStyle = "#6B7280";
    ctx.font = "10px Inter, sans-serif";
    ctx.textAlign = "center";
    xTicks.forEach(function (tk) {
      var x = pad.l + tk.p * (w - pad.l - pad.r);
      ctx.fillText(tk.label, Math.min(w - 12, Math.max(12, x)), h - pad.b + 14);
    });
    ctx.textAlign = "right";
    yTicks.forEach(function (tk) {
      var y = h - pad.b - tk.p * (h - pad.t - pad.b);
      ctx.fillText(tk.label, pad.l - 6, y + 3);
    });
    ctx.textAlign = "left";
  }

  /* =========================================================
     1. SPECTRU
     ========================================================= */
  var BANDS = [
    {
      id: "radio", name: "Unde radio", lo: 1, hi: Infinity,
      tag: "nevizibil", ion: false,
      apps: "Radiodifuziune AM/FM, televiziune, Wi-Fi, telefonie mobilă, comunicații cu sateliții, RFID.",
      note: "λ de la 1 m la zeci de km. Antenele au dimensiuni comparabile cu λ. Nu ionizează țesuturile."
    },
    {
      id: "microunde", name: "Microunde", lo: 1e-3, hi: 1,
      tag: "nevizibil", ion: false,
      apps: "Radar, cuptor cu microunde (2,45 GHz), rețele 5G, legături satelit, radioastronomie.",
      note: "1 mm – 1 m. Sunt absorbite puternic de apa din alimente, de aceea încălzesc prin frecare moleculară."
    },
    {
      id: "infrarosu", name: "Infraroșu", lo: 7e-7, hi: 1e-3,
      tag: "nevizibil", ion: false,
      apps: "Termoviziune, camere de noapte, telecomenzi, fibră optică, panouri infraroșu, senzori de proximitate.",
      note: "700 nm – 1 mm. Este emis de orice corp cu temperatură peste zero absolut — „căldura radiată”."
    },
    {
      id: "vizibil", name: "Lumină vizibilă", lo: 3.8e-7, hi: 7e-7,
      tag: "vizibil", ion: false,
      apps: "Vedere, fotografie, fotosinteză, iluminat LED, lasere, spectroscopie.",
      note: "380–700 nm — singura bandă pe care ochiul o percepe. Violet ≈ 400 nm, roșu ≈ 700 nm."
    },
    {
      id: "ultraviolet", name: "Ultraviolet", lo: 1e-8, hi: 3.8e-7,
      tag: "ionizant", ion: true,
      apps: "Dezinfectare UV-C, sinteza vitaminei D, bancnote cu marcaje UV, topire polimeri, solarizare.",
      note: "10–380 nm. UV-B și UV-C pot afecta ADN-ul: protecție solară și timp de expunere limitat."
    },
    {
      id: "raze-x", name: "Raze X", lo: 1e-11, hi: 1e-8,
      tag: "ionizant", ion: true,
      apps: "Radiografie și tomografie, cristalografie, control nedistructiv, scanare bagaje.",
      note: "0,01–10 nm. Produse de electroni frânați brusc pe un anod metalic; penetrează țesuturile moi."
    },
    {
      id: "gamma", name: "Raze gamma", lo: 0, hi: 1e-11,
      tag: "ionizant", ion: true,
      apps: "Radioterapie, sterilizare instrumentar, astronomie gamma, detectarea materialelor radioactive.",
      note: "Sub 0,01 nm. Provin din dezintegrări nucleare; cea mai mare energie pe foton — necesită ecranare."
    }
  ];

  /** Banda spectrală pentru o lungime de undă în metri */
  function bandFor(lambda) {
    for (var i = 0; i < BANDS.length; i++) {
      if (lambda >= BANDS[i].lo && lambda < BANDS[i].hi) return BANDS[i];
    }
    // în afara intervalelor: sub 1 pm → gamma, peste 1 m → radio
    return lambda < 1 ? BANDS[BANDS.length - 1] : BANDS[0];
  }

  var specSlider;

  function renderSpectrum() {
    var v = parseFloat(specSlider.value);           // 0..1000
    var logL = -12 + (v / 1000) * 17;               // 1 pm … 100 km
    var lambda = Math.pow(10, logL);
    var band = bandFor(lambda);
    var nu = C / lambda;
    var E = H * nu;
    var T = 1 / nu;

    document.getElementById("spectrumLambda").textContent = U.eng(lambda, "m", 3);

    var nameEl = document.getElementById("bdName");
    var tagEl = document.getElementById("bdTag");
    nameEl.textContent = band.name;
    if (band.id === "vizibil") {
      var nm = lambda * 1e9;
      nameEl.textContent = band.name + " — " + U.visibleName(nm);
      nameEl.style.color = U.wavelengthToRGB(nm);
    } else {
      nameEl.style.color = "";
    }
    tagEl.textContent = band.tag;
    tagEl.className = "tag" + (band.ion ? " ion" : "");

    document.getElementById("bdLambda").textContent = U.eng(lambda, "m", 3);
    document.getElementById("bdNu").textContent = U.eng(nu, "Hz", 3);
    document.getElementById("bdEnergy").textContent =
      U.eng(E, "J", 2) + "  (" + U.num(E / EV, E / EV < 10 ? 2 : 1) + " eV)";
    document.getElementById("bdPeriod").textContent = U.eng(T, "s", 2);
    document.getElementById("bdApps").textContent = band.apps;
    document.getElementById("bdNote").textContent = band.note;

    Array.prototype.forEach.call(document.querySelectorAll("#spectrumBar .band"), function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-band") === band.id);
      b.setAttribute("aria-pressed", b.getAttribute("data-band") === band.id ? "true" : "false");
    });
    currentLambda = lambda;
  }

  var currentLambda = 1;

  function bindSpectrum() {
    specSlider = document.getElementById("spectrumSlider");
    if (!specSlider) return;
    specSlider.addEventListener("input", renderSpectrum);
    Array.prototype.forEach.call(document.querySelectorAll("#spectrumBar .band"), function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-band");
        var b = BANDS.filter(function (x) { return x.id === id; })[0];
        var logCenter = (function () {
          var lo = Math.max(b.lo, 1e-12), hi = Math.min(b.hi, 1e5);
          if (b.id === "radio") { lo = 1; hi = 1e4; }
          if (b.id === "gamma") { lo = 1e-12; hi = 1e-11; }
          return (Math.log10(lo) + Math.log10(hi)) / 2;
        })();
        specSlider.value = Math.round(((logCenter + 12) / 17) * 1000);
        renderSpectrum();
        if (w.PraxSound) w.PraxSound.play("tap");
      });
    });
    renderSpectrum();
  }

  /* =========================================================
     2. CALCULATOR + grafic λ(ν)
     ========================================================= */
  var sLambda = null, calcState = {};

  function computeCalc() {
    var raw = parseFloat(document.getElementById("calcValue").value);
    var unit = document.getElementById("calcUnit").value;
    var n = parseFloat(document.getElementById("calcMedium").value) || 1;
    if (!isFinite(raw) || raw <= 0) raw = 1;

    var toMeters = { m: 1, cm: 1e-2, mm: 1e-3, um: 1e-6, nm: 1e-9 };
    var toHz = { hz: 1, khz: 1e3, mhz: 1e6, ghz: 1e9, thz: 1e12 };
    var lambda0, nu;
    if (toMeters[unit]) { lambda0 = raw * toMeters[unit]; nu = C / lambda0; }
    else { nu = raw * (toHz[unit] || 1); lambda0 = C / nu; }

    var T = 1 / nu;
    var E = H * nu;
    var v = C / n;
    var lambdaM = lambda0 / n;
    var band = bandFor(lambda0);

    document.getElementById("outLambda").textContent = U.eng(lambda0, "m", 3);
    document.getElementById("outNu").textContent = U.eng(nu, "Hz", 3);
    document.getElementById("outT").textContent = U.eng(T, "s", 3);
    document.getElementById("outE").textContent = U.eng(E, "J", 2) + " / " + U.num(E / EV, 2) + " eV";
    document.getElementById("outV").textContent = U.eng(v, "m/s", 3);
    document.getElementById("outLambdaM").textContent = U.eng(lambdaM, "m", 3);
    document.getElementById("outBand").textContent =
      band.name + (band.id === "vizibil" ? " (" + U.visibleName(lambda0 * 1e9) + ")" : "");
    document.getElementById("outOsc").textContent = nu >= 1e6
      ? U.sci(nu, 2) : U.num(nu, 0);

    calcState = { lambda0: lambda0, nu: nu, T: T, E: E, n: n, v: v, band: band.name };
    drawLambdaChart();
  }

  function drawLambdaChart() {
    if (!sLambda) return;
    if (!sLambda.fit()) return;
    var s = sLambda, ctx = s.ctx, w = s.w, h = s.h;
    var pad = { l: 46, r: 12, t: 12, b: 26 };

    // domeniu: ν 10^2 … 10^22 Hz
    var LMIN = 2, LMAX = 22;
    var YMIN = -13, YMAX = 6; // log10(λ/m)
    var X = function (l) { return pad.l + ((l - LMIN) / (LMAX - LMIN)) * (w - pad.l - pad.r); };
    var Y = function (l) { return h - pad.b - ((l - YMIN) / (YMAX - YMIN)) * (h - pad.t - pad.b); };

    var xT = [], yT = [], i;
    for (i = LMIN; i <= LMAX; i += 4) xT.push({ p: (i - LMIN) / (LMAX - LMIN), label: "10" + U.sup(i) });
    for (i = -12; i <= 6; i += 6) yT.push({ p: (i - YMIN) / (YMAX - YMIN), label: "10" + U.sup(i) });
    gridAndAxes(s, pad, xT, yT);

    // banda vizibilă (430–790 THz)
    var vx1 = X(Math.log10(4.3e14)), vx2 = X(Math.log10(7.9e14));
    ctx.fillStyle = "rgba(160,110,200,.14)";
    ctx.fillRect(vx1, pad.t, Math.max(2, vx2 - vx1), h - pad.t - pad.b);
    ctx.fillStyle = "rgba(90,60,130,.8)";
    ctx.font = "9px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("vizibil", (vx1 + vx2) / 2, pad.t + 10);

    // curba λ = c/ν
    ctx.strokeStyle = "#0D3B36";
    ctx.lineWidth = 2;
    ctx.beginPath();
    var first = true;
    for (var lg = LMIN; lg <= LMAX; lg += 0.05) {
      var ln = Math.log10(C) - lg;
      if (ln < YMIN || ln > YMAX) { first = true; continue; }
      var px = X(lg), py = Y(ln);
      if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // punctul curent
    if (calcState.nu) {
      var ln2 = Math.log10(calcState.lambda0);
      if (ln2 >= YMIN && ln2 <= YMAX && Math.log10(calcState.nu) >= LMIN && Math.log10(calcState.nu) <= LMAX) {
        var cx = X(Math.log10(calcState.nu)), cy = Y(ln2);
        ctx.fillStyle = "rgba(221,107,32,.2)";
        ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#DD6B20";
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }

    // etichete axe
    ctx.fillStyle = "#6B7280";
    ctx.font = "10px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("λ (m)", 6, pad.t + 8);
    ctx.textAlign = "right";
    ctx.fillText("ν (Hz)", w - pad.r, h - 6);
  }

  function bindCalc() {
    ["calcValue", "calcUnit", "calcMedium"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", U.debounce(computeCalc, 60));
    });
    sLambda = surface("lambdaChart");
    computeCalc();
    w.addEventListener("resize", U.debounce(function () { drawLambdaChart(); drawSignal(); fitScope(); }, 200));
  }

  /* =========================================================
     3. SIMULARE PROPAGARE + grafic semnal
     ========================================================= */
  var sSignal = null;
  var sim = { d: 3, n: 1, max: 100, sweep: false, sweepDir: 1, samples: [] };

  function distFromSlider(v) {
    // 0..100 → 0.2 … 100 km (log)
    return Math.pow(10, Math.log10(0.2) + (v / 100) * (Math.log10(100) - Math.log10(0.2)));
  }

  function renderSim(record) {
    var dKm = sim.d;
    var v = C / sim.n;
    var t = (dKm * 1000) / v;
    var refKm = 0.5;
    var Irel = Math.pow(refKm / Math.max(dKm, 0.05), 2) * 100;
    var dB = 20 * Math.log10(refKm / Math.max(dKm, 0.05));

    document.getElementById("distOut").textContent = U.num(dKm, dKm < 10 ? 1 : 0) + " km";
    document.getElementById("simV").textContent = U.eng(v, "m/s", 3);
    document.getElementById("simT").textContent = U.eng(t, "s", 3);
    document.getElementById("simI").textContent = U.num(Math.min(Irel, 99999), Irel < 10 ? 1 : 0) + " %";
    document.getElementById("simLoss").textContent = (dB >= 0 ? "+" : "−") + U.num(Math.abs(dB), 1) + " dB";

    if (record) sim.samples.push({ d: +dKm.toFixed(3), t: +t.toExponential(6), I: +Irel.toFixed(4), dB: +dB.toFixed(3), n: sim.n });
    drawSignal();
  }

  function drawSignal() {
    if (!sSignal) return;
    if (!sSignal.fit()) return;
    var s = sSignal, ctx = s.ctx, w = s.w, h = s.h;
    var pad = { l: 42, r: 12, t: 14, b: 26 };
    var lmin = Math.log10(0.2), lmax = Math.log10(100);
    var YMIN = -50, YMAX = 10;
    var X = function (km) { return pad.l + ((Math.log10(km) - lmin) / (lmax - lmin)) * (w - pad.l - pad.r); };
    var Y = function (db) { return h - pad.b - ((Math.max(YMIN, Math.min(YMAX, db)) - YMIN) / (YMAX - YMIN)) * (h - pad.t - pad.b); };

    var xT = [{ p: 0, label: "0,2" }, { p: (Math.log10(1) - lmin) / (lmax - lmin), label: "1" },
              { p: (Math.log10(10) - lmin) / (lmax - lmin), label: "10" },
              { p: 1, label: "100 km" }];
    var yT = [{ p: 0, label: "−50" }, { p: 0.25, label: "−35" }, { p: 0.5, label: "−20" }, { p: 0.75, label: "−5" }, { p: 1, label: "+10 dB" }];
    gridAndAxes(s, pad, xT, yT);

    // arie sub curbă
    ctx.beginPath();
    ctx.moveTo(X(0.2), h - pad.b);
    for (var km = 0.2; km <= 100; km *= 1.06) ctx.lineTo(X(km), Y(20 * Math.log10(0.5 / km)));
    ctx.lineTo(X(100), Y(20 * Math.log10(0.5 / 100)));
    ctx.lineTo(X(100), h - pad.b);
    ctx.closePath();
    var g = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
    g.addColorStop(0, "rgba(49,151,149,.26)");
    g.addColorStop(1, "rgba(49,151,149,.02)");
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = "#2C7A7B";
    ctx.lineWidth = 2;
    ctx.beginPath();
    var first = true;
    for (var k2 = 0.2; k2 <= 100; k2 *= 1.06) {
      var px = X(k2), py = Y(20 * Math.log10(0.5 / k2));
      if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // marker curent
    var cx = X(sim.d), cy = Y(20 * Math.log10(0.5 / Math.max(sim.d, 0.05)));
    ctx.strokeStyle = "rgba(221,107,32,.55)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx, pad.t); ctx.lineTo(cx, h - pad.b); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#DD6B20";
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = "#6B7280";
    ctx.font = "10px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("dB", 6, pad.t + 8);
  }

  function bindSim() {
    var sl = document.getElementById("distSlider");
    var med = document.getElementById("mediumSel");
    if (!sl) return;
    sSignal = surface("signalChart");
    sl.addEventListener("input", function () {
      sim.d = distFromSlider(parseFloat(sl.value));
      renderSim(false);
    });
    med.addEventListener("change", function () {
      sim.n = parseFloat(med.value);
      renderSim(false);
    });
    document.getElementById("sweepBtn").addEventListener("click", function () {
      sim.sweep = !sim.sweep;
      this.textContent = sim.sweep ? "❚❚ Oprește baleiajul" : "▶ Baleiaj automat";
      this.classList.toggle("btn-1", !sim.sweep);
      this.classList.toggle("btn-2", sim.sweep);
      if (w.PraxSound) w.PraxSound.play("tap");
    });
    document.getElementById("exportSimCsv").addEventListener("click", function () {
      var rows = [["distanta_km", "timp_s", "intensitate_rel_%", "nivel_dB", "indice_refracție"]];
      for (var k = 0.2; k <= 100; k *= 1.08) {
        var t = (k * 1000) / (C / sim.n);
        rows.push([k.toFixed(3), t.toExponential(6), (Math.pow(0.5 / k, 2) * 100).toFixed(4), (20 * Math.log10(0.5 / k)).toFixed(3), sim.n]);
      }
      U.download("propagare-unde-" + U.stamp() + ".csv", U.csv(rows), "text/csv");
      w.PraxApp && w.PraxApp.toast("CSV descărcat: curbă de propagare.");
    });
    document.getElementById("exportSimJson").addEventListener("click", function () {
      var data = { lecție: "Unde electromagnetice", tip: "propagare", indice_refracție: sim.n, viteză_m_s: C / sim.n, date: [] };
      for (var k = 0.2; k <= 100; k *= 1.08) {
        data.date.push({ distanta_km: +k.toFixed(3), timp_s: +((k * 1000) / (C / sim.n)).toExponential(6), intensitate_rel: +(Math.pow(0.5 / k, 2) * 100).toFixed(4), nivel_dB: +(20 * Math.log10(0.5 / k)).toFixed(3) });
      }
      U.download("propagare-unde-" + U.stamp() + ".json", JSON.stringify(data, null, 2), "application/json");
      w.PraxApp && w.PraxApp.toast("JSON descărcat: curbă de propagare.");
    });
    // baleiaj
    setInterval(function () {
      if (!sim.sweep || document.hidden || !sl.clientWidth) return;
      var v = parseFloat(sl.value) + sim.sweepDir * 1.2;
      if (v > 100) { v = 100; sim.sweepDir = -1; }
      if (v < 0) { v = 0; sim.sweepDir = 1; }
      sl.value = v;
      sim.d = distFromSlider(v);
      renderSim(false);
    }, 60);
    sim.d = distFromSlider(parseFloat(sl.value));
    renderSim(false);
  }

  /* =========================================================
     4. OSCILOSCOP LIVE + colectare date
     ========================================================= */
  var sScope = null;
  var lab = {
    running: false, freq: 5, amp: 80, rate: 25,
    clock: 0, buf: [], data: [], acc: 0, lastTs: 0, raf: null
  };
  var MAX_SAMPLES = 2000;
  var SCOPE_POINTS = 420;

  function fitScope() { if (sScope) sScope.fit(); }

  function stopFrames() {
    if (lab.raf != null) cancelAnimationFrame(lab.raf);
    lab.raf = null;
    lab.lastTs = 0;
  }

  function scheduleLab() {
    if (lab.raf == null && lab.running && !document.hidden)
      lab.raf = requestAnimationFrame(labTick);
  }

  function labTick(ts) {
    lab.raf = requestAnimationFrame(labTick);
    if (!lab.running || document.hidden || !sScope?.cv.clientWidth) { lab.lastTs = ts; return; }
    if (!lab.lastTs) lab.lastTs = ts;
    var dt = Math.min(0.12, (ts - lab.lastTs) / 1000);
    lab.lastTs = ts;
    lab.clock += dt;

    // bufer pentru osciloscop (frecvență de afișare)
    var stepMs = 16;
    var nPts = Math.max(2, Math.round(dt * 1000 / stepMs));
    for (var i = 0; i < nPts; i++) {
      var tt = lab.clock - dt + (dt * (i + 1)) / nPts;
      var E = (lab.amp / 100) * Math.sin(2 * Math.PI * lab.freq * tt);
      lab.buf.push({ t: tt, e: E, b: E * 0.62 });
    }
    if (lab.buf.length > SCOPE_POINTS) lab.buf.splice(0, lab.buf.length - SCOPE_POINTS);

    // eșantioane pentru tabel / export
    lab.acc += dt;
    var period = 1 / lab.rate;
    while (lab.acc >= period) {
      lab.acc -= period;
      var te = lab.clock - lab.acc;
      var Ee = (lab.amp / 100) * Math.sin(2 * Math.PI * lab.freq * te);
      lab.data.push({ t: +te.toFixed(4), e: +Ee.toFixed(5), b: +(Ee * 0.62).toFixed(5), i: +(Ee * Ee).toFixed(5) });
      if (lab.data.length > MAX_SAMPLES) lab.data.shift();
    }
    updateLabUI();
    drawScope();
  }

  function updateLabUI() {
    document.getElementById("labCount").textContent = U.num(lab.data.length, 0);
    document.getElementById("labTime").textContent = U.num(lab.clock, 1) + " s";
    // λ, ν echivalente: presupunem 1 unitate de timp simulat = 1 ms real
    var Tsim = 1 / lab.freq;
    var nuEq = 1 / (Tsim * 1e-3);
    document.getElementById("labNu").textContent = U.eng(nuEq, "Hz", 2);
    document.getElementById("labLambda").textContent = U.eng(C / nuEq, "m", 2);
    var st = document.getElementById("scopeStatus");
    if (st) st.textContent = lab.running ? "● rulează" : "❚❚ pauză";
    renderLabTable();
  }

  var lastTableUpdate = 0;
  function renderLabTable() {
    var tb = document.querySelector("#labTable tbody");
    if (!tb) return;
    if (!lab.data.length) {
      tb.innerHTML = '<tr><td colspan="5" class="empty-row">Nicio măsurătoare încă. Pornește laboratorul.</td></tr>';
      return;
    }
    var now = Date.now();
    if (now - lastTableUpdate < 250) return;
    lastTableUpdate = now;
    var n = lab.data.length;
    var rows = [];
    for (var i = Math.max(0, n - 6); i < n; i++) {
      var d = lab.data[i];
      rows.push("<tr><td>" + (i + 1) + "</td><td>" + U.num(d.t, 2) + "</td><td>" + U.num(d.e, 3) +
        "</td><td>" + U.num(d.b, 3) + "</td><td>" + U.num(d.i, 4) + "</td></tr>");
    }
    tb.innerHTML = rows.reverse().join("");
  }

  function drawScope() {
    if (!sScope) return;
    if (!sScope.fit()) return;
    var s = sScope, ctx = s.ctx, w = s.w, h = s.h;
    var pad = { l: 34, r: 10, t: 12, b: 22 };
    var midY = pad.t + (h - pad.t - pad.b) / 2;
    var ampPx = (h - pad.t - pad.b) / 2 - 4;

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#F0F2F4";
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= 10; gx++) {
      var x = pad.l + (gx / 10) * (w - pad.l - pad.r);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
    }
    for (var gy = 0; gy <= 4; gy++) {
      var y = pad.t + (gy / 4) * (h - pad.t - pad.b);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    }
    // axa zero
    ctx.strokeStyle = "#D8DCE1";
    ctx.beginPath(); ctx.moveTo(pad.l, midY); ctx.lineTo(w - pad.r, midY); ctx.stroke();
    ctx.fillStyle = "#9AA1AB";
    ctx.font = "9px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("0", pad.l - 4, midY + 3);
    ctx.fillText("+" + lab.amp, pad.l - 4, pad.t + 8);
    ctx.textAlign = "left";
    ctx.fillText("t (s)", w - pad.r - 26, h - 6);

    if (!lab.buf.length) {
      ctx.fillStyle = "#9AA1AB";
      ctx.font = "12px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Apasă „Pornește” pentru a înregistra oscilațiile", w / 2, h / 2 - 6);
      return;
    }

    var t0 = lab.buf[0].t, t1 = lab.buf[lab.buf.length - 1].t;
    var span = Math.max(0.001, t1 - t0);
    var PX = function (t) { return pad.l + ((t - t0) / span) * (w - pad.l - pad.r); };
    var PY = function (v) { return midY - v * ampPx; };

    // E
    ctx.strokeStyle = "#2B6CB0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    lab.buf.forEach(function (p, i) { if (i === 0) ctx.moveTo(PX(p.t), PY(p.e)); else ctx.lineTo(PX(p.t), PY(p.e)); });
    ctx.stroke();
    // B
    ctx.strokeStyle = "#319795";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    lab.buf.forEach(function (p, i) { if (i === 0) ctx.moveTo(PX(p.t), PY(p.b)); else ctx.lineTo(PX(p.t), PY(p.b)); });
    ctx.stroke();

    // valoare instantanee
    var lastP = lab.buf[lab.buf.length - 1];
    ctx.fillStyle = "#2B6CB0";
    ctx.beginPath(); ctx.arc(PX(lastP.t), PY(lastP.e), 3.5, 0, Math.PI * 2); ctx.fill();
  }

  function reportFilename(ext) { return "laborator-unde-" + U.stamp() + "." + ext; }

  function bindLab() {
    sScope = surface("scopeCanvas");
    var fEl = document.getElementById("labFreq");
    var aEl = document.getElementById("labAmp");
    var rEl = document.getElementById("labRate");
    if (fEl) {
      fEl.addEventListener("input", function () {
        lab.freq = parseFloat(fEl.value);
        document.getElementById("labFreqOut").textContent = U.num(lab.freq, 1);
        updateLabUI();
      });
      aEl.addEventListener("input", function () {
        lab.amp = parseFloat(aEl.value);
        document.getElementById("labAmpOut").textContent = lab.amp + "%";
      });
      rEl.addEventListener("input", function () {
        lab.rate = parseFloat(rEl.value);
        document.getElementById("labRateOut").textContent = lab.rate + " /s";
      });
      document.getElementById("labStart").addEventListener("click", function () {
        lab.running = true;
        lab.lastTs = 0;
        scheduleLab();
        if (w.PraxSound) w.PraxSound.play("tap");
        updateLabUI();
      });
      document.getElementById("labStop").addEventListener("click", function () {
        lab.running = false;
        stopFrames();
        updateLabUI();
      });
      document.getElementById("labReset").addEventListener("click", function () {
        lab.running = false;
        stopFrames();
        lab.clock = 0; lab.buf = []; lab.data = []; lab.acc = 0;
        lastTableUpdate = 0;
        updateLabUI();
        drawScope();
      });
      document.getElementById("exportCsv").addEventListener("click", function () {
        if (!lab.data.length) { w.PraxApp && w.PraxApp.toast("Nu există date. Pornește laboratorul mai întâi."); return; }
        var out = [["esantion", "t_s", "E_u.a.", "B_u.a.", "intensitate_E2", "frecventa_relativa", "amplitudine_%" , "rata_esantionare"]];
        lab.data.forEach(function (d, i) {
          out.push([i + 1, d.t, d.e, d.b, d.i, lab.freq, lab.amp, lab.rate]);
        });
        U.download(reportFilename("csv"), U.csv(out), "text/csv");
        w.PraxApp && w.PraxApp.toast("CSV descărcat · " + lab.data.length + " eșantioane.");
      });
      document.getElementById("exportJson").addEventListener("click", function () {
        if (!lab.data.length) { w.PraxApp && w.PraxApp.toast("Nu există date. Pornește laboratorul mai întâi."); return; }
        var meta = {
          lecție: "Unde electromagnetice",
          experiment: "Oscilații E(t) și B(t)",
          frecvență_relativă: lab.freq,
          amplitudine_procent: lab.amp,
          rata_esantionare_hz: lab.rate,
          eșantioane: lab.data.length,
          exportat: new Date().toISOString()
        };
        U.download(reportFilename("json"), JSON.stringify({ meta: meta, date: lab.data }, null, 2), "application/json");
        w.PraxApp && w.PraxApp.toast("JSON descărcat · " + lab.data.length + " eșantioane.");
      });
      document.getElementById("clearData").addEventListener("click", function () {
        lab.data = []; lastTableUpdate = 0; updateLabUI(); drawScope();
        w.PraxApp && w.PraxApp.toast("Datele laboratorului au fost golite.");
      });
      updateLabUI();
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopFrames(); else scheduleLab();
    });
    w.addEventListener("pagehide", stopFrames);
    w.addEventListener("pageshow", scheduleLab);
  }

  w.PraxLab = {
    bind: function () {
      bindSpectrum();
      bindCalc();
      bindSim();
      bindLab();
    },
    redraw: function () {
      renderSpectrum();
      drawLambdaChart();
      drawSignal();
      fitScope();
      drawScope();
    },
    getLambda: function () { return currentLambda; },
    getSim: function () { return sim; },
    getLabData: function () { return lab.data; }
  };
})(window);
