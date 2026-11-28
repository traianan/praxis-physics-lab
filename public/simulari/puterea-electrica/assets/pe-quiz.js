/* Lecția „Puterea electrică" — test final interactiv */
(function (global) {
  'use strict';
  const PE = global.PE;
  const { $, $$, icon, sig, parseNum, Sound, esc } = PE;
  const Views = PE.Views = PE.Views || {};

  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
  // amestecă variantele, păstrând evidența răspunsului corect
  // alege aleatoriu PE.QUIZ_SIZE întrebări, echilibrat: cel puțin 3 din fiecare modul,
  // restul la întâmplare; întrebările rămân grupate în ordinea modulelor
  function pick() {
    const size = Math.min(PE.QUIZ_SIZE || PE.QUIZ.length, PE.QUIZ.length);
    const mods = [...new Set(PE.QUIZ.map((q) => q.mod))];
    const per = Math.min(3, Math.floor(size / mods.length));
    let chosen = [];
    mods.forEach((m) => { chosen = chosen.concat(shuffle(PE.QUIZ.filter((q) => q.mod === m)).slice(0, per)); });
    const rest = shuffle(PE.QUIZ.filter((q) => !chosen.includes(q)));
    chosen = chosen.concat(rest.slice(0, size - chosen.length));
    return shuffle(chosen).sort((a, b) => mods.indexOf(a.mod) - mods.indexOf(b.mod));
  }
  function prepare() {
    return pick().map((q) => {
      if (q.type !== 'single') return Object.assign({}, q);
      const order = shuffle(q.opts.map((_, i) => i));
      return Object.assign({}, q, { opts: order.map((i) => q.opts[i]), a: order.indexOf(q.a) });
    });
  }

  Views.quiz = function (host) {
    if (host.dataset.ready) return;
    host.dataset.ready = 1;
    let Q, ans, cur;

    function start(keep) {
      Q = keep ? keep.Q : prepare(); ans = keep ? keep.ans : Q.map(() => null); cur = 0;
      host.innerHTML = `
        <div class="pe-quiz">
          <div class="pe-quiz-top">
            <div><b>Test final</b> · <span data-cnt></span></div>
            <nav class="pe-quiz-dots" aria-label="Întrebări">${Q.map((_, i) => `<button data-dot="${i}" aria-label="Întrebarea ${i + 1}">${i + 1}</button>`).join('')}</nav>
          </div>
          <div data-card></div>
          <div class="pe-quiz-nav">
            <button class="pe-btn" data-nav="-1">${icon('arrowL')}Înapoi</button>
            <button class="pe-btn pe-btn--primary" data-nav="1"><span>Următoarea</span>${icon('arrowR')}</button>
          </div>
        </div>`;
      draw();
    }

    function answered() { return ans.filter((a) => a).length; }

    function draw() {
      const q = Q[cur], a = ans[cur];
      $('[data-cnt]', host).textContent = `${answered()}/${Q.length} răspunsuri`;
      $$('[data-dot]', host).forEach((b, i) => {
        b.className = (i === cur ? 'is-cur ' : '') + (ans[i] ? (ans[i].ok ? 'is-ok' : 'is-bad') : '');
        b.setAttribute('aria-current', i === cur ? 'step' : 'false');
      });
      const mod = PE.MODULES.find((m) => m.id === q.mod);
      const kind = q.type === 'numeric' ? 'Răspuns numeric' : q.type === 'tf' ? 'Adevărat / Fals' : 'Alegere unică';
      let body = '';
      if (q.type === 'numeric') {
        body = `<form data-num style="display:flex;gap:8px;flex-wrap:wrap;align-items:stretch">
          <div class="pe-field-row" style="flex:1;min-width:180px"><input inputmode="decimal" autocomplete="off" aria-label="Răspunsul tău" placeholder="Scrie rezultatul" ${a ? `value="${esc(a.raw)}" disabled` : ''}><span>${q.unit}</span></div>
          <button class="pe-btn pe-btn--primary" ${a ? 'disabled' : ''}>${icon('check')}Verifică</button></form>
          <p class="pe-lead" style="margin-top:6px">Se acceptă o abatere de ±${Math.round(q.tol * 100)}% (rotunjiri).</p>`;
      } else {
        const opts = q.type === 'tf' ? ['Adevărat', 'Fals'] : q.opts;
        const right = q.type === 'tf' ? (q.a ? 0 : 1) : q.a;
        body = `<div class="pe-opts">${opts.map((o, i) => {
          let cls = '';
          if (a) cls = i === right ? 'is-right' : i === a.pick ? 'is-wrong' : '';
          return `<button type="button" class="pe-opt ${cls}" data-pick="${i}" ${a ? 'disabled' : ''}><span class="pe-key">${q.type === 'tf' ? (i ? 'F' : 'A') : 'ABCD'[i]}</span><span>${o}</span></button>`;
        }).join('')}</div>`;
      }
      const fb = a ? `<div class="pe-fb ${a.ok ? 'is-ok' : 'is-bad'}" role="status"><b>${a.ok ? 'Corect!' : 'Greșit.'}</b> ${q.ex}
        ${a.ok ? '' : ` <button class="pe-btn pe-btn--sm" data-goto="${q.mod}" style="margin-top:6px">${icon('book')}Recapitulează: ${mod.tab}</button>`}</div>` : '<div class="pe-fb" role="status" aria-live="polite"></div>';
      $('[data-card]', host).innerHTML = `<div class="pe-qcard">
        <div class="pe-qmeta">Întrebarea ${cur + 1} din ${Q.length} · ${kind} · ${mod.tab}</div>
        <h3>${q.q}</h3>${body}${fb}</div>`;
      $('[data-nav="-1"]', host).disabled = cur === 0;
      const nx = $('[data-nav="1"] span', host);
      nx.textContent = cur === Q.length - 1 ? 'Vezi rezultatul' : 'Următoarea';
      const num = $('[data-num]', host);
      if (num) {
        num.addEventListener('submit', (e) => { e.preventDefault(); checkNum($('input', num).value); });
        if (!a) setTimeout(() => $('input', num).focus({ preventScroll: true }), 50);
      }
    }

    function feedback(ok) {
      ok ? Sound.correct() : Sound.wrong();
      draw();
      if (ok) {
        const c = $('.pe-qcard', host);
        c.classList.add('pe-flash');
      } else $('.pe-qcard', host).style.animation = 'pe-shake .4s';
    }
    function pick(i) {
      const q = Q[cur];
      const right = q.type === 'tf' ? (q.a ? 0 : 1) : q.a;
      ans[cur] = { pick: i, ok: i === right };
      feedback(ans[cur].ok);
    }
    function checkNum(raw) {
      const q = Q[cur], v = parseNum(raw);
      if (!isFinite(v)) {
        const fb = $('.pe-fb', host);
        fb.className = 'pe-fb is-bad'; fb.textContent = 'Scrie un număr (poți folosi virgula zecimală).';
        Sound.wrong(); return;
      }
      ans[cur] = { raw, ok: Math.abs(v - q.a) <= Math.abs(q.a) * q.tol };
      feedback(ans[cur].ok);
    }

    function result() {
      const ok = ans.filter((a) => a && a.ok).length, n = Q.length, p = ok / n;
      const grade = Math.max(1, Math.round((1 + 9 * p) * 100) / 100);
      const app = PE.app;
      const best = app.progress.quizBest;
      if (best == null || ok > best) { app.progress.quizBest = ok; }
      app.markDone('m7');
      try { localStorage.setItem('pe-puterea-electrica-v1', JSON.stringify({ prefs: app.prefs, progress: app.progress })); } catch (e) { /* ignorat */ }
      // recapitulare pe module
      const per = {};
      Q.forEach((q, i) => { per[q.mod] = per[q.mod] || { ok: 0, n: 0 }; per[q.mod].n++; if (ans[i] && ans[i].ok) per[q.mod].ok++; });
      const R = 62, C = 2 * Math.PI * R;
      const color = p >= 0.8 ? 'var(--pe-ok)' : p >= 0.5 ? 'var(--pe-warn)' : 'var(--pe-bad)';
      const msg = p >= 0.9 ? 'Excelent! Stăpânești foarte bine puterea electrică.' : p >= 0.7 ? 'Foarte bine! Mai recapitulează modulele marcate.' : p >= 0.5 ? 'Bine, dar mai e loc de progres. Revezi modulele cu greșeli.' : 'Reia modulele lecției și laboratorul, apoi încearcă din nou.';
      host.innerHTML = `<div class="pe-quiz"><div class="pe-qcard pe-score" style="text-align:center">
        <svg class="pe-score-ring" viewBox="0 0 150 150" role="img" aria-label="Scor ${ok} din ${n}">
          <circle cx="75" cy="75" r="${R}" fill="none" stroke="var(--pe-line)" stroke-width="12"/>
          <circle cx="75" cy="75" r="${R}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" transform="rotate(-90 75 75)"
            stroke-dasharray="${C}" stroke-dashoffset="${C}" data-ring style="transition:stroke-dashoffset 1.2s ease"/>
          <text x="75" y="72" text-anchor="middle" font-size="30" font-weight="600" fill="var(--pe-ink)" font-family="var(--pe-num)">${ok}/${n}</text>
          <text x="75" y="96" text-anchor="middle" font-size="13" fill="var(--pe-muted)">nota ${sig(grade, 3)}</text>
        </svg>
        <h3>${msg}</h3>
        <p class="pe-lead">Cel mai bun scor: ${Math.max(ok, best || 0)}/${n}</p>
        <div class="pe-table-wrap" style="margin:12px 0;text-align:left"><table class="pe-table"><caption class="pe-sr">Rezultate pe module</caption>
          <thead><tr><th>Modul</th><th>Corecte</th><th></th></tr></thead><tbody>
          ${Object.keys(per).sort().map((id) => { const m = PE.MODULES.find((x) => x.id === id), r = per[id]; return `<tr><td>${m.tab}</td><td>${r.ok}/${r.n}</td><td>${r.ok < r.n ? `<button class="pe-btn pe-btn--sm" data-goto="${id}">${icon('book')}Recapitulează</button>` : icon('check')}</td></tr>`; }).join('')}
          </tbody></table></div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          <button class="pe-btn" data-review>${icon('eye')}Revezi răspunsurile</button>
          <button class="pe-btn pe-btn--primary" data-retake>${icon('refresh')}Reia testul</button>
        </div></div></div>`;
      requestAnimationFrame(() => requestAnimationFrame(() => { $('[data-ring]', host).style.strokeDashoffset = C * (1 - p); }));
      Sound.finish();
      app.root.dispatchEvent(new CustomEvent('pe:quiz-complete', { bubbles: true, detail: { score: ok, total: n, percent: Math.round(p * 100), grade } }));
    }

    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.pick != null) return pick(+b.dataset.pick);
      if (b.dataset.dot != null) { cur = +b.dataset.dot; Sound.click(); return draw(); }
      if (b.dataset.retake != null) { Sound.click(); return start(); }
      if (b.dataset.review != null) { Sound.click(); return start({ Q, ans }); }
      if (b.dataset.nav) {
        const d = +b.dataset.nav;
        if (d > 0 && cur === Q.length - 1) {
          const left = Q.length - answered();
          if (left && !confirm(`Mai ai ${left} întrebări fără răspuns. Vezi rezultatul oricum?`)) return;
          return result();
        }
        cur = Math.max(0, Math.min(Q.length - 1, cur + d)); Sound.click(); draw();
      }
    });
    host.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key.toUpperCase();
      const i = { A: 0, B: 1, C: 2, D: 3, F: 1 }[k];
      const btn = i != null && $(`[data-pick="${i}"]`, host);
      if (btn && !btn.disabled) btn.click();
    });
    start();
  };
})(window);
