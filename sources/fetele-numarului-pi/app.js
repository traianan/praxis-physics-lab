(function () {
  "use strict";

  // ---------- Helpers ----------
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function fmtRo(num, decimals) {
    return num.toFixed(decimals).replace(".", ",");
  }
  function isBoard() {
    return document.body.classList.contains("board") || document.documentElement.dataset.praxisWhiteboard === "true";
  }
  function themeColors() {
    if (isBoard()) {
      return {
        bg: "#0B1F1D",
        grid: "#1E443F",
        ink: "#F1F5F9",
        muted: "#94B8B2",
        emerald: "#2DD4BF",
        emeraldFill: "rgba(45, 212, 191, 0.16)",
        amber: "#FBBF24",
        amberFill: "rgba(251, 191, 36, 0.12)",
        blue: "#38BDF8",
        rose: "#FB7185",
        line: "#2DD4BF"
      };
    }
    return {
      bg: "#F8FAFC",
      grid: "#E2E8F0",
      ink: "#0F172A",
      muted: "#475569",
      emerald: "#134E4A",
      emeraldFill: "rgba(19, 78, 74, 0.12)",
      amber: "#D97706",
      amberFill: "rgba(217, 119, 6, 0.10)",
      blue: "#0284C7",
      rose: "#E11D48",
      line: "#0F3D3E"
    };
  }

  // ---------- Topbar Preferences ----------
  var btnBoard = $("#btn-board");
  var btnText = $("#btn-text");

  btnBoard.addEventListener("click", function () {
    var on = document.body.classList.toggle("board");
    btnBoard.classList.toggle("on", on);
    btnBoard.setAttribute("aria-pressed", String(on));
    drawCurrentScene();
  });

  btnText.addEventListener("click", function () {
    var on = document.body.classList.toggle("text-big");
    btnText.classList.toggle("on", on);
    btnText.setAttribute("aria-pressed", String(on));
  });

  // ---------- Tab Navigation ----------
  var tabs = $$(".tab");
  var panels = $$(".panel");

  function switchTab(tabName) {
    tabs.forEach(function (t) {
      var active = t.dataset.tab === tabName;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
    });
    panels.forEach(function (p) {
      var selected = p.id === "panel-" + tabName;
      p.classList.toggle("active", selected);
      p.hidden = !selected;
    });
    if (tabName === "animatii") {
      resizeCanvas();
      drawCurrentScene();
    }
  }

  tabs.forEach(function (t, index) {
    t.addEventListener("click", function () {
      switchTab(t.dataset.tab);
    });
    t.addEventListener("keydown", function (event) {
      var offset = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -index, End: tabs.length - 1 - index }[event.key];
      if (offset === undefined) return;
      event.preventDefault();
      var target = tabs[(index + offset + tabs.length) % tabs.length];
      switchTab(target.dataset.tab);
      target.focus();
    });
  });

  // ---------- Canvas Setup (HiDPI / Retina) ----------
  var canvas = $("#lab-canvas");
  var ctx = canvas.getContext("2d");
  var canvasW = 760;
  var canvasH = 500;

  function resizeCanvas() {
    var wrap = canvas.parentElement;
    var w = Math.max(1, wrap.clientWidth || 760);
    var h = Math.round(w * 0.65);
    if (h < 340) h = 340;
    if (h > 520) h = 520;
    var dpr = window.devicePixelRatio || 1;
    canvasW = w;
    canvasH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = "100%";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  var canvasObserver = new ResizeObserver(function () {
    if ($("#panel-animatii").classList.contains("active")) {
      resizeCanvas();
      drawCurrentScene();
    }
  });
  canvasObserver.observe(canvas.parentElement);
  var boardObserver = new MutationObserver(function () {
    if ($("#panel-animatii").classList.contains("active")) {
      resizeCanvas();
      drawCurrentScene();
    }
  });
  boardObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-praxis-whiteboard"] });

  window.addEventListener("resize", function () {
    if ($("#panel-animatii").classList.contains("active")) {
      resizeCanvas();
      drawCurrentScene();
    }
  });

  // ---------- Scene State ----------
  var currentScene = "archimedes";
  var captionEl = $("#canvas-caption");

  var sceneBtns = $$(".scene-btn");
  var sceneCtrls = {
    archimedes: $("#ctrl-archimedes"),
    radian: $("#ctrl-radian"),
    pendulum: $("#ctrl-pendulum"),
    buffon: $("#ctrl-buffon"),
    toolkit: $("#ctrl-toolkit")
  };

  function selectScene(name) {
    currentScene = name;
    sceneBtns.forEach(function (b) {
      b.classList.toggle("active", b.dataset.scene === name);
    });
    Object.keys(sceneCtrls).forEach(function (k) {
      sceneCtrls[k].style.display = k === name ? "block" : "none";
    });
    window.dispatchEvent(new CustomEvent("praxis:pi-scene", { detail: { scene: name } }));
    drawCurrentScene();
    if (name === "toolkit") captionEl.textContent = "Metoda lui Arhimede: perimetrul poligonului înscris < π < perimetrul poligonului circumscris.";
  }

  sceneBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      selectScene(b.dataset.scene);
    });
  });

  // ==========================================================
  // SCENA 1: METODA LUI ARHIMEDE
  // ==========================================================
  var archSlider = $("#arch-n");
  var archN = 6;

  function updateArchimedes(val) {
    archN = Math.max(3, Math.min(120, parseInt(val, 10) || 6));
    archSlider.value = archN;
    $("#arch-n-val").textContent = archN;
    var pIn = archN * Math.sin(Math.PI / archN);
    var pOut = archN * Math.tan(Math.PI / archN);
    var avg = (pIn + pOut) / 2;
    $("#arch-in").textContent = fmtRo(pIn, 5);
    $("#arch-out").textContent = fmtRo(pOut, 5);
    $("#arch-avg").textContent = fmtRo(avg, 5);
    $("#arch-err").textContent = fmtRo(pOut - pIn, 5);
    if (currentScene === "archimedes") drawCurrentScene();
  }

  archSlider.addEventListener("input", function () {
    updateArchimedes(archSlider.value);
  });
  $("#arch-dec").addEventListener("click", function () {
    updateArchimedes(archN - 1);
  });
  $("#arch-inc").addEventListener("click", function () {
    updateArchimedes(archN + 1);
  });

  function drawArchimedes() {
    var c = themeColors();
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    var cx = canvasW * 0.5;
    var cy = canvasH * 0.5;
    var maxR = Math.min(canvasW, canvasH) * 0.34;
    var R = archN <= 4 ? maxR * 0.72 : maxR;

    // Circumscribed polygon (radius R / cos(pi/n))
    var rOut = R / Math.cos(Math.PI / archN);
    ctx.beginPath();
    for (var i = 0; i <= archN; i++) {
      var a = (i * 2 * Math.PI) / archN - Math.PI / 2;
      var x = cx + rOut * Math.cos(a);
      var y = cy + rOut * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = c.amberFill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.amber;
    ctx.stroke();

    // Circle
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.blue;
    ctx.stroke();

    // Inscribed polygon (radius R)
    ctx.beginPath();
    for (var j = 0; j <= archN; j++) {
      var a2 = (j * 2 * Math.PI) / archN - Math.PI / 2;
      var x2 = cx + R * Math.cos(a2);
      var y2 = cy + R * Math.sin(a2);
      if (j === 0) ctx.moveTo(x2, y2);
      else ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fillStyle = c.emeraldFill;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = c.emerald;
    ctx.stroke();

    // Center & radius
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + R, cy);
    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.ink;
    ctx.fill();

    // Legend on canvas
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillStyle = c.emerald;
    ctx.fillText("■ Poligon înscris (n = " + archN + ")", 18, 28);
    ctx.fillStyle = c.blue;
    ctx.fillText("● Cerc unitate (d = 2R)", 18, 48);
    ctx.fillStyle = c.amber;
    ctx.fillText("■ Poligon circumscris (n = " + archN + ")", 18, 68);

    var pIn = archN * Math.sin(Math.PI / archN);
    var pOut = archN * Math.tan(Math.PI / archN);
    captionEl.innerHTML =
      "<span>Încadrare Arhimede pentru <b>n = " + archN + "</b>:</span>" +
      "<span class='math'><b>" + fmtRo(pIn, 5) + "</b> &lt; π (3,14159) &lt; <b>" + fmtRo(pOut, 5) + "</b></span>";
  }

  // ==========================================================
  // SCENA 2: RADIANUL ȘI NAȘTEREA SINUSOIDEI
  // ==========================================================
  var radPlaying = true;
  var radAngle = 0;
  var radOmega = 1.2;
  var radSlider = $("#rad-omega");
  var radToggleBtn = $("#rad-toggle");

  radSlider.addEventListener("input", function () {
    radOmega = parseFloat(radSlider.value);
    $("#rad-omega-val").textContent = fmtRo(radOmega, 1) + " rad/s";
  });
  radToggleBtn.addEventListener("click", function () {
    radPlaying = !radPlaying;
    radToggleBtn.textContent = radPlaying ? "Pauză" : "Pornește";
  });
  $("#rad-reset").addEventListener("click", function () {
    radAngle = 0;
    drawCurrentScene();
  });

  function drawRadian() {
    var c = themeColors();
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    var R = Math.min(canvasW * 0.16, canvasH * 0.28);
    var cx = canvasW * 0.24;
    var cy = canvasH * 0.52;
    var waveX0 = cx + R + 42;
    var waveW = canvasW - waveX0 - 24;

    // Axes for sine wave
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(waveX0, cy);
    ctx.lineTo(waveX0 + waveW, cy);
    ctx.moveTo(waveX0, cy - R - 24);
    ctx.lineTo(waveX0, cy + R + 24);
    ctx.stroke();

    // Tick marks at pi and 2pi on wave axis
    ctx.fillStyle = c.muted;
    ctx.font = "12px Georgia, serif";
    var pxPerRad = waveW / (2 * Math.PI);
    [
      { label: "1 rad", val: 1 },
      { label: "π", val: Math.PI },
      { label: "2π", val: 2 * Math.PI }
    ].forEach(function (t) {
      var tx = waveX0 + t.val * pxPerRad;
      ctx.beginPath();
      ctx.moveTo(tx, cy - 5);
      ctx.lineTo(tx, cy + 5);
      ctx.strokeStyle = c.muted;
      ctx.stroke();
      ctx.fillText(t.label, tx - 10, cy + 18);
    });

    // Reference circle
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Highlight 1 radian arc on circle
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, -1, true);
    ctx.strokeStyle = c.amber;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Active swept arc up to radAngle (mod 2pi)
    var aMod = radAngle % (Math.PI * 2);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, -aMod, true);
    ctx.strokeStyle = c.emerald;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Point on circle
    var px = cx + R * Math.cos(aMod);
    var py = cy - R * Math.sin(aMod);

    // Radius line
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = c.emerald;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Sine wave curve up to aMod
    ctx.beginPath();
    var steps = 160;
    for (var i = 0; i <= steps; i++) {
      var tAng = (i / steps) * aMod;
      var wx = waveX0 + tAng * pxPerRad;
      var wy = cy - R * Math.sin(tAng);
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = c.blue;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Projection dashed line from circle point to wave point
    var curWx = waveX0 + aMod * pxPerRad;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(curWx, py);
    ctx.strokeStyle = c.rose;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Points
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.rose;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(curWx, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.blue;
    ctx.fill();

    // Labels
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillStyle = c.amber;
    ctx.fillText("Arc portocaliu = R (1 rad ≈ 57,3°)", 18, 28);
    ctx.fillStyle = c.blue;
    ctx.fillText("Curba sin(ωt) = proiecția pe axa verticală", 18, 48);

    $("#rad-angle-rad").textContent = fmtRo(aMod, 2) + " rad";
    $("#rad-angle-deg").textContent = Math.round((aMod * 180) / Math.PI) + "°";
    $("#rad-sin").textContent = fmtRo(Math.sin(aMod), 3);

    captionEl.innerHTML =
      "<span>Unghi curent: <b>" + fmtRo(aMod, 2) + " rad</b> (" + Math.round((aMod * 180) / Math.PI) + "°)</span>" +
      "<span class='math'>sin(ωt) = <b>" + fmtRo(Math.sin(aMod), 3) + "</b></span>";
  }

  // ==========================================================
  // SCENA 3: PENDULUL VS. CERCUL DE REFERINȚĂ
  // ==========================================================
  var pendPlaying = true;
  var pendTime = 0;
  var pendL = 1.0;
  var pendG = 9.81;
  var pendPlanet = "Pământ";
  var pendLSlider = $("#pend-l");
  var pendToggleBtn = $("#pend-toggle");

  function updatePendulumReadouts() {
    var T = 2 * Math.PI * Math.sqrt(pendL / pendG);
    var w = (2 * Math.PI) / T;
    $("#pend-l-val").textContent = fmtRo(pendL, 2) + " m";
    $("#pend-g-val").textContent = fmtRo(pendG, 2) + " m/s² (" + pendPlanet + ")";
    $("#pend-T").textContent = fmtRo(T, 2) + " s";
    $("#pend-w").textContent = fmtRo(w, 2) + " rad/s";
  }

  pendLSlider.addEventListener("input", function () {
    pendL = parseFloat(pendLSlider.value);
    updatePendulumReadouts();
  });

  $$("#ctrl-pendulum .chip").forEach(function (ch) {
    ch.addEventListener("click", function () {
      $$("#ctrl-pendulum .chip").forEach(function (x) { x.classList.remove("active"); });
      ch.classList.add("active");
      pendG = parseFloat(ch.dataset.g);
      pendPlanet = window.PraxisI18n?.tr(ch.dataset.planet) || ch.dataset.planet;
      updatePendulumReadouts();
    });
  });

  pendToggleBtn.addEventListener("click", function () {
    pendPlaying = !pendPlaying;
    pendToggleBtn.textContent = pendPlaying ? "Pauză" : "Pornește";
  });
  $("#pend-reset").addEventListener("click", function () {
    pendTime = 0;
    drawCurrentScene();
  });

  function drawPendulum() {
    var c = themeColors();
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    var w = Math.sqrt(pendG / pendL);
    var T = (2 * Math.PI) / w;
    var phase = w * pendTime;
    var thetaMax = 0.32; // unghi mic (~18 grade)
    var theta = thetaMax * Math.cos(phase);

    // Left: Pendulum
    var pivotX = canvasW * 0.28;
    var pivotY = 74;
    var lenPx = 110 + (pendL - 0.3) * 85;
    var bobX = pivotX + lenPx * Math.sin(theta);
    var bobY = pivotY + lenPx * Math.cos(theta);

    // Support bar
    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX - 70, pivotY);
    ctx.lineTo(pivotX + 70, pivotY);
    ctx.stroke();

    // Vertical reference dashed
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX, pivotY + lenPx + 24);
    ctx.stroke();
    ctx.setLineDash([]);

    // String
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Bob
    ctx.beginPath();
    ctx.arc(bobX, bobY, 15, 0, Math.PI * 2);
    ctx.fillStyle = c.emerald;
    ctx.fill();
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Right: Reference circle
    var rcX = canvasW * 0.72;
    var rcY = canvasH * 0.56;
    var rcR = Math.min(canvasW * 0.16, 115);

    ctx.beginPath();
    ctx.arc(rcX, rcY, rcR, 0, Math.PI * 2);
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Diameter horizontal (projection axis)
    ctx.beginPath();
    ctx.moveTo(rcX - rcR - 18, rcY);
    ctx.lineTo(rcX + rcR + 18, rcY);
    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    var refPx = rcX + rcR * Math.cos(phase);
    var refPy = rcY - rcR * Math.sin(phase);

    // Radius vector on reference circle
    ctx.beginPath();
    ctx.moveTo(rcX, rcY);
    ctx.lineTo(refPx, refPy);
    ctx.strokeStyle = c.blue;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Vertical projection to horizontal diameter
    ctx.beginPath();
    ctx.moveTo(refPx, refPy);
    ctx.lineTo(refPx, rcY);
    ctx.strokeStyle = c.rose;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(refPx, refPy, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.blue;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(refPx, rcY, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.rose;
    ctx.fill();

    // Titles on canvas
    ctx.font = "600 13.5px 'Segoe UI', sans-serif";
    ctx.fillStyle = c.emerald;
    ctx.fillText("Pendul real (" + pendPlanet + ", l = " + fmtRo(pendL, 2) + " m)", 20, 30);
    ctx.fillStyle = c.blue;
    ctx.fillText("Cerc de referință (perioadă 2π)", canvasW * 0.52, 30);

    captionEl.innerHTML =
      "<span>Perioada: <b>T = " + fmtRo(T, 2) + " s</b> (" + pendPlanet + ")</span>" +
      "<span>Ambele sisteme completează un ciclu în exact <b>2π</b> radiani.</span>";
  }

  // ==========================================================
  // SCENA 4: ACUL LUI BUFFON (MONTE CARLO)
  // ==========================================================
  var bufTotal = 0;
  var bufHits = 0;
  var bufNeedles = []; // keep up to 700 recent needles for fast rendering
  var bufHistory = []; // { n, piEst }

  function addBuffonNeedles(count) {
    var D = 60;
    var L = 48; // L = 0.8 * D
    var boardW = 360;
    var boardH = 380;

    for (var i = 0; i < count; i++) {
      var x = 20 + Math.random() * (boardW - 40);
      var y = 20 + Math.random() * (boardH - 40);
      var angle = Math.random() * Math.PI;
      var dy = (L / 2) * Math.sin(angle);
      var y1 = y - dy;
      var y2 = y + dy;
      var hit = Math.floor(y1 / D) !== Math.floor(y2 / D);
      bufTotal++;
      if (hit) bufHits++;
      if (bufNeedles.length < 750) {
        bufNeedles.push({ x: x, y: y, angle: angle, hit: hit });
      } else {
        bufNeedles[bufTotal % 750] = { x: x, y: y, angle: angle, hit: hit };
      }
      if (bufTotal <= 50 || bufTotal % 10 === 0 || i === count - 1) {
        if (bufHits > 0) {
          bufHistory.push({ n: bufTotal, pi: (1.6 * bufTotal) / bufHits });
          if (bufHistory.length > 220) bufHistory.shift();
        }
      }
    }
    updateBuffonReadouts();
    if (currentScene === "buffon") drawCurrentScene();
  }

  function updateBuffonReadouts() {
    $("#buf-total").textContent = bufTotal;
    $("#buf-hits").textContent = bufHits;
    if (bufHits > 0) {
      var est = (1.6 * bufTotal) / bufHits;
      $("#buf-pi").textContent = fmtRo(est, 5);
      $("#buf-err").textContent = fmtRo(Math.abs(est - Math.PI), 5);
    } else {
      $("#buf-pi").textContent = "—";
      $("#buf-err").textContent = "—";
    }
  }

  $("#buf-10").addEventListener("click", function () { addBuffonNeedles(10); });
  $("#buf-100").addEventListener("click", function () { addBuffonNeedles(100); });
  $("#buf-1000").addEventListener("click", function () { addBuffonNeedles(1000); });
  $("#buf-reset").addEventListener("click", function () {
    bufTotal = 0;
    bufHits = 0;
    bufNeedles = [];
    bufHistory = [];
    updateBuffonReadouts();
    drawCurrentScene();
  });

  function drawBuffon() {
    var c = themeColors();
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Left board
    var bx = 18;
    var by = 44;
    var bw = Math.min(360, canvasW * 0.48);
    var bh = canvasH - 64;
    var D = 60;
    var L = 48;

    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, bh);

    // Parallel lines
    for (var ly = D; ly < bh; ly += D) {
      ctx.beginPath();
      ctx.moveTo(bx, by + ly);
      ctx.lineTo(bx + bw, by + ly);
      ctx.strokeStyle = c.muted;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Needles
    var scaleX = bw / 360;
    var scaleY = bh / 380;
    bufNeedles.forEach(function (nd) {
      var nx = bx + nd.x * scaleX;
      var ny = by + nd.y * scaleY;
      var dx = (L / 2) * Math.cos(nd.angle) * scaleX;
      var dy = (L / 2) * Math.sin(nd.angle) * scaleY;
      ctx.beginPath();
      ctx.moveTo(nx - dx, ny - dy);
      ctx.lineTo(nx + dx, ny + dy);
      ctx.strokeStyle = nd.hit ? c.rose : c.emerald;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    });

    // Right: Convergence chart
    var gx = bx + bw + 34;
    var gy = by + 10;
    var gw = canvasW - gx - 20;
    var gh = bh - 20;

    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(gx, gy, gw, gh);

    // Reference pi line (y range 2.0 to 4.2)
    function yForPi(val) {
      var clamped = Math.max(2.0, Math.min(4.2, val));
      return gy + gh - ((clamped - 2.0) / 2.2) * gh;
    }

    var piY = yForPi(Math.PI);
    ctx.beginPath();
    ctx.moveTo(gx, piY);
    ctx.lineTo(gx + gw, piY);
    ctx.strokeStyle = c.amber;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.fillStyle = c.amber;
    ctx.fillText("π = 3,14159", gx + 6, piY - 6);

    if (bufHistory.length > 1) {
      ctx.beginPath();
      for (var i = 0; i < bufHistory.length; i++) {
        var px = gx + (i / (bufHistory.length - 1)) * gw;
        var py = yForPi(bufHistory[i].pi);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = c.blue;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillStyle = c.ink;
    ctx.fillText("Planșa cu linii paralele (roșu = intersectează)", bx, 28);
    ctx.fillText("Convergența estimării lui π", gx, 28);

    var estText = bufHits > 0 ? fmtRo((1.6 * bufTotal) / bufHits, 5) : "—";
    captionEl.innerHTML =
      "<span>Ace aruncate: <b>" + bufTotal + "</b> · Intersecții: <b>" + bufHits + "</b></span>" +
      "<span class='math'>Estimare π̂ = <b>" + estText + "</b></span>";
  }

  // ---------- Main Animation Loop ----------
  function drawCurrentScene() {
    if (currentScene === "archimedes") drawArchimedes();
    else if (currentScene === "radian") drawRadian();
    else if (currentScene === "pendulum") drawPendulum();
    else if (currentScene === "buffon") drawBuffon();
  }

  var lastTs = null;
  function tick(ts) {
    if (lastTs === null) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if ($("#panel-animatii").classList.contains("active")) {
      if (currentScene === "radian" && radPlaying) {
        radAngle += radOmega * dt;
        drawRadian();
      } else if (currentScene === "pendulum" && pendPlaying) {
        pendTime += dt;
        drawPendulum();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Initial readouts
  updateArchimedes(6);
  updatePendulumReadouts();
  addBuffonNeedles(25);

  // ==========================================================
  // TAB 3: EXEMPLE ÎN FIZICĂ (Pas cu pas)
  // ==========================================================
  $$(".example-card").forEach(function (card) {
    var steps = $$(".ex-step", card);
    var shown = 0;
    var btnNext = $(".ex-next", card);
    var btnAll = $(".ex-all", card);

    function sync() {
      steps.forEach(function (s, idx) {
        s.classList.toggle("visible", idx < shown);
      });
      btnNext.disabled = shown >= steps.length;
      btnAll.textContent = shown >= steps.length ? "Ascunde rezolvarea" : "Arată toată rezolvarea";
    }

    btnNext.addEventListener("click", function () {
      if (shown < steps.length) {
        shown++;
        sync();
      }
    });

    btnAll.addEventListener("click", function () {
      shown = shown >= steps.length ? 0 : steps.length;
      sync();
    });
  });

  // ==========================================================
  // TAB 4: EXERSEAZĂ (8 Întrebări grilă progresive)
  // ==========================================================
  var questions = [
    {
      diff: "Ușor",
      q: "1. Ce reprezintă numărul π în geometria clasică?",
      opts: [
        "Raportul dintre aria cercului și raza sa",
        "Raportul dintre circumferința și diametrul oricărui cerc",
        "Diferența dintre perimetrul pătratului și cel al cercului",
        "Jumătate din lungimea razei unui cerc unitate"
      ],
      ans: 1,
      exp: "Pentru orice cerc, C / d = C / (2R) = π ≈ 3,14159."
    },
    {
      diff: "Ușor",
      q: "2. Câte grade are aproximativ un unghi de 1 radian?",
      opts: ["45°", "57,3°", "90°", "180°"],
      ans: 1,
      exp: "Un cerc complet are 2π rad = 360°, deci 1 rad = 180° / π ≈ 57,3°."
    },
    {
      diff: "Ușor",
      q: "3. În metoda lui Arhimede, cum se situează π față de perimetrele poligoanelor regulate înscrise și circumscrise?",
      opts: [
        "π este mai mic decât ambele rapoarte",
        "π este mai mare decât ambele rapoarte",
        "p_înscris / d < π < p_circumscris / d",
        "p_circumscris / d < π < p_înscris / d"
      ],
      ans: 2,
      exp: "Poligonul înscris este în interiorul cercului (perimetru mai mic), iar cel circumscris îl înconjoară (perimetru mai mare)."
    },
    {
      diff: "Mediu",
      q: "4. De ce apare factorul 2π în formula perioadei pendulului gravitațional T = 2π√(l/g)?",
      opts: [
        "Deoarece firul pendulului are formă circulară",
        "Deoarece oscilația armonică este proiecția unei mișcări circulare uniforme",
        "Deoarece accelerația gravitațională g este proporțională cu π",
        "Pentru a transforma metri în secunde"
      ],
      ans: 1,
      exp: "O oscilație completă corespunde unei rotații complete de 2π radiani pe cercul trigonometric de referință."
    },
    {
      diff: "Mediu",
      q: "5. Dacă dublăm distanța r față de un bec punctiform, cum se modifică intensitatea luminoasă I = P / (4πr²)?",
      opts: [
        "Scade de 2 ori",
        "Scade de 4 ori",
        "Crește de 2 ori",
        "Rămâne constantă"
      ],
      ans: 1,
      exp: "Aceeași putere P se distribuie pe o sferă cu aria 4π(2r)² = 4 · (4πr²), deci de 4 ori mai mare."
    },
    {
      diff: "Mediu",
      q: "6. În legea lui Coulomb F = (1 / 4πε₀) · |q₁q₂| / r², de ce apare termenul 4π?",
      opts: [
        "Reflectă simetria sferică a câmpului electric în spațiul 3D (aria sferei 4πr²)",
        "Este o convenție aleatorie fără sens fizic",
        "Provine din viteza luminii în vid",
        "Depinde de forma geometrică a sarcinilor"
      ],
      ans: 0,
      exp: "Câmpul unei sarcini punctiforme se distribuie izotrop pe suprafața unei sfere de arie 4πr²."
    },
    {
      diff: "Avansat",
      q: "7. În experimentul Acul lui Buffon (cu D ≥ L), dacă aruncăm 1000 de ace de lungime L = D/2 și obținem 318 intersecții, ce estimare obținem pentru π?",
      opts: [
        "π ≈ 2,50",
        "π ≈ 3,14",
        "π ≈ 4,00",
        "π ≈ 1,57"
      ],
      ans: 1,
      exp: "Din P = 2L / (πD) cu L/D = 1/2 avem P = 1/π, deci π ≈ N / k = 1000 / 318 ≈ 3,14."
    },
    {
      diff: "Avansat",
      q: "8. Câte zecimale ale lui π folosește JPL pentru navigația interplanetară?",
      opts: [
        "Doar 3 zecimale",
        "15 zecimale",
        "1000 de zecimale",
        "1 milion de zecimale"
      ],
      ans: 1,
      exp: "Pentru un cerc cu diametrul de 40 de miliarde de mile, rotunjirea la 15 zecimale produce o eroare de aproximativ 0,5 inch pe circumferință. Exemplul atomului de hidrogen la raza universului observabil necesită 37 de zecimale."
    }
  ];

  var quizContainer = $("#quiz-container");
  var quizScoreEl = $("#quiz-score");
  var answeredState = {};

  function renderQuiz() {
    answeredState = {};
    quizScoreEl.textContent = "Scor: 0 / " + questions.length;
    quizContainer.innerHTML = "";

    questions.forEach(function (item, qIdx) {
      var wrap = document.createElement("div");
      wrap.className = "q-item";

      var title = document.createElement("div");
      title.className = "q-title";
      title.innerHTML = "<span class='q-diff'>" + item.diff + "</span><span>" + item.q + "</span>";
      wrap.appendChild(title);

      var optsDiv = document.createElement("div");
      optsDiv.className = "q-opts";

      var fb = document.createElement("div");
      fb.className = "q-feedback";

      item.opts.forEach(function (optText, oIdx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "q-opt";
        btn.textContent = optText;
        btn.addEventListener("click", function () {
          if (answeredState[qIdx] !== undefined) return;
          answeredState[qIdx] = oIdx === item.ans;

          var allOpts = $$(".q-opt", optsDiv);
          allOpts.forEach(function (b, idx) {
            b.disabled = true;
            if (idx === item.ans) b.classList.add("correct");
            else if (idx === oIdx) b.classList.add("wrong");
          });

          fb.classList.add("show", oIdx === item.ans ? "ok" : "err");
          fb.innerHTML = (oIdx === item.ans ? "<strong>Corect!</strong> " : "<strong>Incorect.</strong> ") + item.exp;

          var score = Object.keys(answeredState).filter(function (k) { return answeredState[k]; }).length;
          quizScoreEl.textContent = "Scor: " + score + " / " + questions.length;
        });
        optsDiv.appendChild(btn);
      });

      wrap.appendChild(optsDiv);
      wrap.appendChild(fb);
      quizContainer.appendChild(wrap);
    });
  }

  $("#quiz-reset").addEventListener("click", renderQuiz);
  renderQuiz();
  window.addEventListener("praxis-language-change", function () {
    var activePlanet = document.querySelector("#ctrl-pendulum .chip.active");
    if (activePlanet) pendPlanet = window.PraxisI18n?.tr(activePlanet.dataset.planet) || activePlanet.dataset.planet;
    updatePendulumReadouts();
    drawCurrentScene();
  });

  // ==========================================================
  // TAB 5: HARTA CONCEPTELOR
  // ==========================================================
  var conceptData = {
    pi: {
      title: "Numărul π (Concept central)",
      desc: "Constanta fundamentală care măsoară raportul dintre circumferința și diametrul oricărui cerc. Deși pare pur geometrică, apare oriunde există rotație, periodicitate, simetrie sferică sau distribuții uniforme de unghiuri.",
      formula: "π ≈ 3,141592653589793",
      tab: "teorie",
      scene: null
    },
    geometrie: {
      title: "Geometrie & Metoda lui Arhimede",
      desc: "Încadrarea cercului între poligoane regulate înscrise și circumscrise cu n laturi arată că π este limita unui proces geometric precis.",
      formula: "p_înscris / d < π < p_circumscris / d",
      tab: "animatii",
      scene: "archimedes"
    },
    cinematica: {
      title: "Cinematica Rotației & Radianul",
      desc: "Un radian este unghiul al cărui arc este egal cu raza. Un cerc complet are 2π radiani, legând direct perioada T și frecvența ν de viteza unghiulară ω.",
      formula: "ω = 2π / T = 2πν   ·   a_c = 4π²R / T²",
      tab: "animatii",
      scene: "radian"
    },
    oscilatii: {
      title: "Oscilații și Unde Armonice",
      desc: "Pendulul gravitațional și oscilatorul elastic sunt proiecții ale mișcării circulare uniforme, motiv pentru care perioada lor conține factorul 2π.",
      formula: "T = 2π√(l/g)   ·   T = 2π√(m/k)   ·   k = 2π/λ",
      tab: "animatii",
      scene: "pendulum"
    },
    campuri: {
      title: "Câmpuri Fizice & Simetrie Sferică",
      desc: "O sursă punctiformă radiază izotrop în 3D pe suprafața unei sfere de arie 4πr², explicând legea lui Coulomb și scăderea intensității cu 1/r².",
      formula: "A_sferă = 4πr²   ·   k_e = 1 / (4πε₀)",
      tab: "exemple",
      scene: null
    },
    probabilitati: {
      title: "Probabilități & Metoda Monte Carlo",
      desc: "În experimentul Acul lui Buffon, orientarea aleatorie a acelor pe o podea cu linii paralele introduce pe π într-o problemă pur statistică.",
      formula: "P = 2L / (πD)",
      tab: "animatii",
      scene: "buffon"
    },
    astronomie: {
      title: "Astronomie & Legile lui Kepler",
      desc: "Legea a III-a a lui Kepler leagă perioada orbitală de raza orbitei printr-un factor 4π²/(GM), rezultat direct din dinamica mișcării circulare.",
      formula: "T² = (4π² / GM) · r³",
      tab: "teorie",
      scene: null
    }
  };

  var selectedConcept = "pi";
  var jumpBtn = $("#map-jump-btn");

  function renderConceptFormula(formula, concept) {
    var container = $("#map-detail-formula");
    var translated = window.PraxisI18n ? window.PraxisI18n.tr(formula) : formula;
    var groups = concept === "astronomie" ? [translated] : translated.split(/\s*·\s*/u);
    container.replaceChildren();
    groups.forEach(function (group) {
      var part = document.createElement("span");
      group.split(/(_[\p{L}\p{N}]+)/u).forEach(function (token) {
        if (token.charAt(0) === "_") {
          var subscript = document.createElement("sub");
          subscript.textContent = token.slice(1);
          part.append(subscript);
        } else {
          part.append(document.createTextNode(token));
        }
      });
      container.append(part);
    });
  }

  function selectConcept(key) {
    selectedConcept = key;
    var info = conceptData[key] || conceptData.pi;
    $("#map-detail-title").textContent = info.title;
    $("#map-detail-desc").textContent = info.desc;
    renderConceptFormula(info.formula, key);

    $$("#map-edges line").forEach(function (ln) {
      var active = ln.dataset.node === key;
      ln.setAttribute("stroke", active ? "#134E4A" : "#94A3B8");
      ln.setAttribute("stroke-width", active ? "3.5" : "2.2");
    });

    jumpBtn.textContent = info.scene
      ? "Deschide simularea în Animații"
      : info.tab === "exemple"
        ? "Vezi Exemple în fizică"
        : "Vezi în Teorie";
  }

  window.addEventListener("praxis-language-change", function () {
    selectConcept(selectedConcept);
  });

  $$("#concept-map .concept-node").forEach(function (node) {
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.addEventListener("click", function () {
      selectConcept(node.dataset.node);
    });
    node.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      selectConcept(node.dataset.node);
    });
  });

  jumpBtn.addEventListener("click", function () {
    var info = conceptData[selectedConcept] || conceptData.pi;
    switchTab(info.tab);
    if (info.scene) {
      selectScene(info.scene);
    }
  });
})();
