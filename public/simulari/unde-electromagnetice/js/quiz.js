/* ============================================================
   quiz.js — test final cu feedback audio și export rezultate
   ============================================================ */
(function (w) {
  "use strict";
  var Q = [
    {
      q: "Ce se propagă, de fapt, într-o undă electromagnetică?",
      a: [
        "Un curent de electroni care se deplasează prin vid",
        "Câmpul electric și câmpul magnetic variabile, perpendiculare între ele",
        "Particule de lumină cu masă, numite fotoni materiali",
        "Aerul, care vibrează ca într-o undă sonoră"
      ],
      c: 1,
      e: "Unda EM este o perturbare a câmpului electromagnetic: E și B oscilează perpendicular unul pe altul și pe direcția de propagare. Nu se transportă materie și nu este nevoie de un mediu material."
    },
    {
      q: "Care este viteza undelor electromagnetice în vid?",
      a: ["343 m/s", "3·10⁶ m/s", "3·10⁸ m/s", "depinde de frecvență"],
      c: 2,
      e: "În vid, toate undele EM se propagă cu c ≈ 3·10⁸ m/s, indiferent de frecvență. Viteza depinde de mediu (v = c/n), nu de frecvență, în vid."
    },
    {
      q: "Un post de radio emite la 100 MHz. Ce lungime de undă are semnalul în vid?",
      a: ["0,33 m", "3 m", "30 m", "300 m"],
      c: 1,
      e: "λ = c/ν = 3·10⁸ / 10⁸ = 3 m."
    },
    {
      q: "Ce se întâmplă cu frecvența unei unde EM când trece din aer în sticlă?",
      a: [
        "Crește de n ori",
        "Scade de n ori",
        "Rămâne neschimbată; scad viteza și lungimea de undă",
        "Devine zero"
      ],
      c: 2,
      e: "Frecvența este impusă de sursă și rămâne constantă. Se modifică viteza (v = c/n) și, proporțional, lungimea de undă (λ = λ₀/n)."
    },
    {
      q: "Care bandă a spectrului are cea mai mare energie pe foton?",
      a: ["microunde", "infraroșu", "ultraviolet", "raze gamma"],
      c: 3,
      e: "E = hν, iar frecvența crește de la undele radio spre gamma. Razele gamma au deci cea mai mare energie pe foton."
    },
    {
      q: "Un radar primește ecoul după 4 µs. La ce distanță este ținta?",
      a: ["1200 m", "600 m", "300 m", "120 m"],
      c: 1,
      e: "d = c·t/2 = 3·10⁸ · 4·10⁻⁶ / 2 = 600 m. Împărțirea la 2 este necesară: unda parcurge distanța dus și întors."
    },
    {
      q: "Spectrul vizibil se întinde aproximativ între:",
      a: ["380 nm și 700 nm", "10 nm și 100 nm", "1 mm și 1 m", "700 µm și 1 mm"],
      c: 0,
      e: "Ochiul uman percepe radiațiile cu λ între ~380 nm (violet) și ~700 nm (roșu) — o parte foarte mică din spectrul total."
    },
    {
      q: "De ce cuptorul cu microunde încălzește mâncarea?",
      a: [
        "Pentru că undele ionizează moleculele",
        "Pentru că moleculele de apă absorb energia undelor și oscilează mai puternic",
        "Pentru că încălzește aerul din interior, care transferă căldura",
        "Pentru că radiația gamma descompune apa"
      ],
      c: 1,
      e: "Microundele (2,45 GHz) sunt absorbite de moleculele polare de apă, care încep să oscileze și să se ciocnească — energia undei se transformă în energie internă (căldură)."
    },
    {
      q: "Care afirmație despre undele electromagnetice este FALSĂ?",
      a: [
        "Sunt unde transversale",
        "Se pot propaga prin vid",
        "Transportă energie",
        "Au nevoie de un mediu material pentru a se propaga"
      ],
      c: 3,
      e: "Undele EM nu au nevoie de mediu material: câmpurile variabile se generează reciproc. De aceea lumina Soarelui ajunge la noi prin vidul cosmic."
    }
  ];

  var state = { i: 0, score: 0, answers: [], locked: false, done: false };
  var els = {};

  function typeLabel(q) {
    if (/calcul|distanț|lungime de undă are|Ce lungime/.test(q)) return "calcul";
    return "concept";
  }

  function buildDots() {
    els.dots.innerHTML = "";
    for (var i = 0; i < Q.length; i++) {
      var d = document.createElement("i");
      els.dots.appendChild(d);
    }
  }

  function updateDots() {
    var nodes = els.dots.children;
    for (var i = 0; i < Q.length; i++) {
      var n = nodes[i];
      if (!n) continue;
      n.className = "";
      var a = state.answers[i];
      if (a) n.className = a.ok ? "ok" : "bad";
      if (i === state.i && !state.done) n.className += " cur";
    }
  }

  function render() {
    var q = Q[state.i];
    state.locked = false;
    els.progress.textContent = "Întrebarea " + (state.i + 1) + " din " + Q.length;
    els.question.textContent = q.q;
    els.options.innerHTML = "";
    q.a.forEach(function (txt, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-idx", idx);
      b.textContent = String.fromCharCode(65 + idx) + ".  " + txt;
      b.addEventListener("click", function () { answer(idx); });
      els.options.appendChild(b);
    });
    els.feedback.hidden = true;
    els.feedback.className = "quiz-feedback";
    els.next.disabled = true;
    els.next.textContent = state.i === Q.length - 1 ? "Vezi rezultatul →" : "Următoarea întrebare →";
    els.score.textContent = state.score;
    updateDots();
  }

  function answer(idx) {
    if (state.locked) return;
    state.locked = true;
    var q = Q[state.i];
    var ok = idx === q.c;
    var buttons = els.options.querySelectorAll("button");
    buttons.forEach(function (b) {
      b.disabled = true;
      var i = parseInt(b.getAttribute("data-idx"), 10);
      if (i === q.c) b.classList.add("ok");
      if (i === idx && !ok) b.classList.add("bad");
    });
    if (ok) state.score += 1;
    state.answers[state.i] = { chosen: idx, correct: q.c, ok: ok, question: q.q, type: typeLabel(q.q) };

    els.feedback.hidden = false;
    els.feedback.className = "quiz-feedback" + (ok ? "" : " bad");
    els.fbTitle.textContent = ok ? "✔ Corect!" : "✕ Nu chiar.";
    els.fbText.textContent = q.e;
    els.score.textContent = state.score;
    els.next.disabled = false;
    updateDots();

    if (w.PraxSound) w.PraxSound.play(ok ? "correct" : "wrong");
    if (ok && w.PraxConfetti) w.PraxConfetti.burst();
  }

  function next() {
    if (state.i < Q.length - 1) {
      state.i += 1;
      render();
      els.question.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      finish();
    }
  }

  function finish() {
    state.done = true;
    var total = Q.length, pct = Math.round((state.score / total) * 100);
    els.body.hidden = true;
    els.result.hidden = false;
    document.getElementById("resultScore").textContent = state.score + "/" + total;
    document.getElementById("resultPct").textContent = pct + "%";
    var lvl = pct >= 90 ? "Excelent" : pct >= 70 ? "Bine" : pct >= 50 ? "Satisfăcător" : "De reluat";
    document.getElementById("resultLevel").textContent = lvl;
    document.getElementById("resultEmoji").textContent = pct >= 90 ? "🏆" : pct >= 70 ? "🎉" : pct >= 50 ? "👍" : "📚";
    document.getElementById("resultTitle").textContent =
      pct >= 90 ? "Rezultat excelent!" : pct >= 70 ? "Test finalizat!" : pct >= 50 ? "Aproape acolo!" : "Mai exersează";
    document.getElementById("resultText").textContent =
      pct >= 90 ? "Stăpânești foarte bine conceptele, spectrul și calculele lecției. Poți folosi cunoștințele în probleme noi."
        : pct >= 70 ? "Ai o bază solidă. Recitește explicațiile întrebărilor la care ai greșit și revino la calculator."
          : pct >= 50 ? "Cunoștințele de bază sunt acolo. Reia modulele 1–3 și exemplele practice, apoi încearcă din nou."
            : "Reia lecția de la modulul 1, folosește laboratorul interactiv și apoi reia testul — progresul va fi vizibil.";
    if (w.PraxSound) w.PraxSound.play("finish");
    if (w.PraxConfetti) w.PraxConfetti.rain();
    if (w.PraxApp) w.PraxApp.setQuizScore(pct, state.score, total);
  }

  function reset() {
    state = { i: 0, score: 0, answers: [], locked: false, done: false };
    els.body.hidden = false;
    els.result.hidden = true;
    render();
  }

  function exportRows() {
    var rows = [["intrebare", "tip", "raspuns_ales", "raspuns_corect", "corect", "punctaj"]];
    state.answers.forEach(function (a, i) {
      if (!a) return;
      rows.push([a.question, a.type, Q[i].a[a.chosen], Q[i].a[a.correct], a.ok ? "da" : "nu", a.ok ? 1 : 0]);
    });
    return rows;
  }

  function bind() {
    var root = document.getElementById("module-7");
    if (!root) return;
    els.body = document.getElementById("quizBody");
    els.result = document.getElementById("quizResult");
    els.question = document.getElementById("quizQuestion");
    els.options = document.getElementById("quizOptions");
    els.feedback = document.getElementById("quizFeedback");
    els.fbTitle = document.getElementById("quizFbTitle");
    els.fbText = document.getElementById("quizFbText");
    els.next = document.getElementById("quizNext");
    els.score = document.getElementById("quizScore");
    els.progress = document.getElementById("quizProgressLabel");
    els.dots = document.getElementById("quizDots");

    if (!els.question) return;
    buildDots();
    render();

    els.next.addEventListener("click", next);
    document.getElementById("quizRestart").addEventListener("click", reset);
    document.getElementById("quizAgain").addEventListener("click", reset);

    document.getElementById("exportQuizCsv").addEventListener("click", function () {
      var rows = exportRows();
      if (rows.length < 2) { w.PraxApp && w.PraxApp.toast("Finalizează întâi testul."); return; }
      rows.push([]);
      rows.push(["total_corecte", state.score]);
      rows.push(["total_intrebari", Q.length]);
      rows.push(["procent", Math.round((state.score / Q.length) * 100) + "%"]);
      rows.push(["data_export", new Date().toISOString()]);
      w.PraxUtil.download("test-final-unde-em-" + w.PraxUtil.stamp() + ".csv", w.PraxUtil.csv(rows), "text/csv");
      w.PraxApp && w.PraxApp.toast("Rezultatele testului au fost exportate în CSV.");
    });

    document.getElementById("exportQuizJson").addEventListener("click", function () {
      if (!state.answers.filter(Boolean).length) { w.PraxApp && w.PraxApp.toast("Finalizează întâi testul."); return; }
      var data = {
        lecție: "Unde electromagnetice",
        test: "Test final de verificare",
        scor: state.score,
        total: Q.length,
        procent: Math.round((state.score / Q.length) * 100),
        data: new Date().toISOString(),
        răspunsuri: state.answers.map(function (a, i) {
          if (!a) return null;
          return {
            întrebare: a.question,
            tip: a.type,
            ales: Q[i].a[a.chosen],
            corect: Q[i].a[a.correct],
            este_corect: a.ok
          };
        }).filter(Boolean)
      };
      w.PraxUtil.download("test-final-unde-em-" + w.PraxUtil.stamp() + ".json", JSON.stringify(data, null, 2), "application/json");
      w.PraxApp && w.PraxApp.toast("Rezultatele testului au fost exportate în JSON.");
    });
  }

  w.PraxQuiz = { bind: bind, reset: reset, getState: function () { return state; } };
})(window);
