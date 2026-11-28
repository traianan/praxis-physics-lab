/* Lecția „Puterea electrică" — calculator, exemple practice, ghid, dicționar */
(function (global) {
  'use strict';
  const PE = global.PE;
  const { $, $$, h, icon, fmt, sig, pct, parseNum, Sound, esc } = PE;
  const Views = PE.Views = PE.Views || {};

  /* ---------------- Calculator de puteri ---------------- */
  const MODES = [
    { id: 'cons', label: 'Consumator (U, I, R, P)', ico: 'bulb' },
    { id: 'src', label: 'Sursă reală (E, r, R)', ico: 'battery' },
    { id: 'grp', label: 'Grupare n surse', ico: 'circuit' },
    { id: 'nom', label: 'Valori nominale', ico: 'zap' },
  ];
  const FIELDS = {
    cons: [
      ['U', 'Tensiune U', 'V', ''], ['I', 'Intensitate I', 'A', ''], ['R', 'Rezistență R', 'Ω', '46'], ['P', 'Putere P', 'W', '1150'],
      ['t', 'Timp de funcționare', 'h', '2'], ['pret', 'Preț energie', 'lei/kWh', '1,30'],
    ],
    src: [['E', 'T.e.m. E', 'V', '12'], ['r', 'Rezistență internă r', 'Ω', '0,5'], ['R', 'Rezistență de sarcină R', 'Ω', '5,5']],
    grp: [['n', 'Număr de surse identice n', 'buc.', '4'], ['E', 'T.e.m. a unei surse E', 'V', '1,5'], ['r', 'Rez. internă a unei surse r', 'Ω', '0,5'], ['R', 'Rezistență de sarcină R', 'Ω', '2']],
    nom: [['Pn', 'Putere nominală Pₙ', 'W', '100'], ['Un', 'Tensiune nominală Uₙ', 'V', '230'], ['U', 'Tensiune reală U', 'V', '207']],
  };
  const HINT = {
    cons: 'Completează <b>oricare două</b> dintre U, I, R, P (lasă celelalte goale). Timpul și prețul sunt opționale, pentru energie și cost.',
    src: 'Calculează toate mărimile unui circuit simplu cu sursă reală: rezistența internă este inclusă în sursă.',
    grp: 'Compară gruparea serie cu gruparea paralel pentru n surse identice care alimentează același rezistor.',
    nom: 'Din valorile nominale ale unui aparat (inscripția de pe el) aflăm rezistența și puterea la altă tensiune (R constantă).',
  };
  const F = (t) => `<div class="pe-formula">${t}</div>`;
  const n3 = (v) => sig(v, 3);

  function compute(mode, v) {
    const R = [], S = [];
    const need = (...ks) => ks.every((k) => isFinite(v[k]));
    if (mode === 'cons') {
      const known = ['U', 'I', 'R', 'P'].filter((k) => isFinite(v[k]));
      if (known.length < 2) return { err: 'Completează cel puțin două dintre mărimile U, I, R, P.' };
      if (known.length > 2) return { err: 'Completează exact două mărimi; lasă celelalte două goale, ca să fie calculate.' };
      if (known.some((k) => v[k] <= 0)) return { err: 'Valorile trebuie să fie pozitive.' };
      let { U, I, R: Rr, P } = v;
      const k = known.join('');
      if (k === 'UI') { P = U * I; Rr = U / I; S.push('P = U·I' + F(`P = ${n3(U)} · ${n3(I)} = ${n3(P)} W`), 'R = U/I' + F(`R = ${n3(U)} / ${n3(I)} = ${n3(Rr)} Ω`)); }
      if (k === 'UR') { I = U / Rr; P = (U * U) / Rr; S.push('Legea lui Ohm: I = U/R' + F(`I = ${n3(U)} / ${n3(Rr)} = ${n3(I)} A`), 'P = U²/R' + F(`P = ${n3(U)}² / ${n3(Rr)} = ${n3(P)} W`)); }
      if (k === 'UP') { I = P / U; Rr = (U * U) / P; S.push('I = P/U' + F(`I = ${n3(P)} / ${n3(U)} = ${n3(I)} A`), 'R = U²/P' + F(`R = ${n3(U)}² / ${n3(P)} = ${n3(Rr)} Ω`)); }
      if (k === 'IR') { U = I * Rr; P = I * I * Rr; S.push('U = R·I' + F(`U = ${n3(Rr)} · ${n3(I)} = ${n3(U)} V`), 'P = R·I²' + F(`P = ${n3(Rr)} · ${n3(I)}² = ${n3(P)} W`)); }
      if (k === 'IP') { U = P / I; Rr = P / (I * I); S.push('U = P/I' + F(`U = ${n3(P)} / ${n3(I)} = ${n3(U)} V`), 'R = P/I²' + F(`R = ${n3(P)} / ${n3(I)}² = ${n3(Rr)} Ω`)); }
      if (k === 'RP') { U = Math.sqrt(P * Rr); I = Math.sqrt(P / Rr); S.push('U = √(P·R)' + F(`U = √(${n3(P)} · ${n3(Rr)}) = ${n3(U)} V`), 'I = √(P/R)' + F(`I = √(${n3(P)} / ${n3(Rr)}) = ${n3(I)} A`)); }
      R.push(['Tensiune U', fmt(U, 'V')], ['Intensitate I', fmt(I, 'A')], ['Rezistență R', fmt(Rr, 'Ω')], ['Putere P', fmt(P, 'W'), 1]);
      if (isFinite(v.t) && v.t > 0) {
        const W = (P / 1000) * v.t;
        R.push(['Energie W', sig(W, 3) + ' kWh'], ['Energie (J)', (P * v.t * 3600).toExponential(2).replace('.', ',').replace(/e\+?(-?\d+)/, '·10<sup>$1</sup>') + ' J']);
        S.push('Energia consumată: W = P·t' + F(`W = ${n3(P / 1000)} kW · ${n3(v.t)} h = ${sig(W, 3)} kWh`));
        if (isFinite(v.pret) && v.pret >= 0) {
          R.push(['Cost', sig(W * v.pret, 3) + ' lei', 1]);
          S.push('Costul: W · preț' + F(`${sig(W, 3)} kWh · ${n3(v.pret)} lei/kWh = ${sig(W * v.pret, 3)} lei`));
        }
      }
      return { R, S };
    }
    if (mode === 'src') {
      if (!need('E', 'r', 'R')) return { err: 'Completează E, r și R.' };
      if (v.E <= 0 || v.r < 0 || v.R < 0 || v.r + v.R === 0) return { err: 'E > 0, r ≥ 0, R ≥ 0 și r + R > 0.' };
      const I = v.E / (v.R + v.r), U = I * v.R, Pu = U * I, Pi = v.r * I * I, Pt = v.E * I;
      const Pm = v.r > 0 ? (v.E * v.E) / (4 * v.r) : Infinity;
      R.push(['Curent I', fmt(I, 'A')], ['Tensiune la borne U', fmt(U, 'V')], ['Putere utilă Pᵤ', fmt(Pu, 'W'), 1], ['Pierderi Pᵢₙₜ', fmt(Pi, 'W')],
        ['Putere totală Pₜ', fmt(Pt, 'W')], ['Randament η', pct(Pu / Pt)], ['Curent scurtcircuit', v.r > 0 ? fmt(v.E / v.r, 'A') : '∞'], ['P max (R = r)', fmt(Pm, 'W')]);
      S.push('Legea lui Ohm pentru întregul circuit' + F(`I = E/(R + r) = ${n3(v.E)} / (${n3(v.R)} + ${n3(v.r)}) = ${n3(I)} A`),
        'Tensiunea la borne' + F(`U = R·I = E − r·I = ${n3(U)} V`),
        'Bilanțul puterilor' + F(`E·I = R·I² + r·I² ⇒ ${n3(Pt)} W = ${n3(Pu)} W + ${n3(Pi)} W`),
        'Randamentul' + F(`η = R/(R + r) = ${pct(Pu / Pt)}`));
      if (v.r > 0) S.push(Math.abs(v.R - v.r) / v.r < 0.02 ? 'R = r: sursa transferă puterea maximă, cu randament 50%.' : `Puterea maximă s-ar obține pentru R = r = ${n3(v.r)} Ω: Pₘₐₓ = E²/(4r) = ${n3(Pm)} W.`);
      return { R, S, cfg: { mode: 'serie', sources: [{ E: v.E, r: Math.max(0.01, v.r), rev: false }], R: Math.max(0.1, v.R), closed: true } };
    }
    if (mode === 'grp') {
      if (!need('n', 'E', 'r', 'R')) return { err: 'Completează n, E, r și R.' };
      const n = Math.round(v.n);
      if (n < 1 || n > 50 || v.E <= 0 || v.r <= 0 || v.R <= 0) return { err: 'n între 1 și 50; E, r, R pozitive.' };
      const s = { E: n * v.E, r: n * v.r }, p = { E: v.E, r: v.r / n };
      const calc = (g) => { const I = g.E / (v.R + g.r); return { I, P: v.R * I * I, eta: v.R / (v.R + g.r) }; };
      const cs = calc(s), cp = calc(p);
      R.push(['Serie: Eₛ / rₛ', `${n3(s.E)} V / ${n3(s.r)} Ω`], ['Serie: I', fmt(cs.I, 'A')], ['Serie: Pᵤ', fmt(cs.P, 'W'), cs.P >= cp.P], ['Serie: η', pct(cs.eta)],
        ['Paralel: Eₚ / rₚ', `${n3(p.E)} V / ${n3(p.r)} Ω`], ['Paralel: I', fmt(cp.I, 'A')], ['Paralel: Pᵤ', fmt(cp.P, 'W'), cp.P > cs.P], ['Paralel: η', pct(cp.eta)]);
      S.push('Serie: t.e.m.-urile și rezistențele interne se adună' + F(`Eₛ = n·E = ${n3(s.E)} V,  rₛ = n·r = ${n3(s.r)} Ω`) + F(`I = nE/(R + nr) = ${n3(cs.I)} A ⇒ Pᵤ = R·I² = ${n3(cs.P)} W`),
        'Paralel (surse identice): t.e.m. rămâne E, rezistența internă se împarte la n' + F(`Eₚ = ${n3(p.E)} V,  rₚ = r/n = ${n3(p.r)} Ω`) + F(`I = E/(R + r/n) = ${n3(cp.I)} A ⇒ Pᵤ = ${n3(cp.P)} W`),
        `Concluzie: ${Math.abs(cs.P - cp.P) < 1e-9 ? 'ambele grupări dau aceeași putere (R = r).' : cs.P > cp.P ? 'gruparea <b>serie</b> dă mai multă putere, pentru că R &gt; r (consumator „mare").' : 'gruparea <b>paralel</b> dă mai multă putere, pentru că R &lt; r (consumator „mic").'}`);
      const cfg = n <= 4 ? { mode: cs.P >= cp.P ? 'serie' : 'paralel', sources: Array.from({ length: n }, () => ({ E: Math.min(24, v.E), r: Math.min(20, v.r), rev: false })), R: Math.min(250, Math.max(0.1, v.R)), closed: true } : null;
      return { R, S, cfg };
    }
    if (mode === 'nom') {
      if (!need('Pn', 'Un')) return { err: 'Completează Pₙ și Uₙ.' };
      if (v.Pn <= 0 || v.Un <= 0) return { err: 'Valorile trebuie să fie pozitive.' };
      const Rr = (v.Un * v.Un) / v.Pn, In = v.Pn / v.Un;
      R.push(['Rezistență R', fmt(Rr, 'Ω')], ['Curent nominal Iₙ', fmt(In, 'A')]);
      S.push('Rezistența din valorile nominale' + F(`R = Uₙ²/Pₙ = ${n3(v.Un)}² / ${n3(v.Pn)} = ${n3(Rr)} Ω`), 'Curentul nominal' + F(`Iₙ = Pₙ/Uₙ = ${n3(In)} A`));
      if (isFinite(v.U) && v.U > 0) {
        const P = (v.U * v.U) / Rr;
        R.push(['Putere la U', fmt(P, 'W'), 1], ['Curent la U', fmt(v.U / Rr, 'A')], ['Variație putere', (P >= v.Pn ? '+' : '') + sig((P / v.Pn - 1) * 100, 3) + '%']);
        S.push('Puterea la tensiunea reală (R constantă)' + F(`P = U²/R = Pₙ·(U/Uₙ)² = ${n3(v.Pn)} · (${n3(v.U)}/${n3(v.Un)})² = ${n3(P)} W`));
      }
      return { R, S };
    }
  }

  Views.calc = function (host) {
    if (host.dataset.ready) return;
    host.dataset.ready = 1;
    let mode = 'cons';
    host.innerHTML = `
      <div class="pe-calc">
        <div class="pe-panel">
          <div class="pe-panel-head"><div><h3>${icon('calc')}Calculator de puteri</h3><p data-hint></p></div></div>
          <div class="pe-calc-modes" role="group" aria-label="Tipul calculului">${MODES.map((m) => `<button class="pe-btn pe-btn--sm" data-cm="${m.id}">${icon(m.ico)}${m.label}</button>`).join('')}</div>
          <form data-form novalidate></form>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="pe-btn" data-clear type="button">${icon('refresh')}Golește</button>
            <button class="pe-btn pe-btn--primary" data-tolab type="button" hidden>${icon('flask')}Trimite în laborator</button>
          </div>
        </div>
        <div class="pe-panel" aria-live="polite">
          <div class="pe-panel-head"><div><h3>${icon('check')}Rezultate</h3><p>Se actualizează pe măsură ce scrii. Poți folosi virgula zecimală.</p></div></div>
          <div class="pe-results" data-res></div>
          <div class="pe-h3">Rezolvare pas cu pas</div>
          <ol class="pe-steps" data-steps></ol>
        </div>
      </div>`;
    const form = $('[data-form]', host);
    let last = null;
    function setMode(m) {
      mode = m;
      $$('[data-cm]', host).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cm === m)));
      $('[data-hint]', host).innerHTML = HINT[m];
      form.innerHTML = FIELDS[m].map(([k, lab, unit, def]) => `
        <div class="pe-field"><label for="pe-f-${k}">${lab}</label>
          <div class="pe-field-row"><input id="pe-f-${k}" name="${k}" inputmode="decimal" autocomplete="off" value="${def}" placeholder="—"><span>${unit}</span></div></div>`).join('') + '<div class="pe-err" data-err role="alert"></div>';
      run();
    }
    function run() {
      const v = {};
      $$('input', form).forEach((i) => (v[i.name] = parseNum(i.value)));
      const out = compute(mode, v);
      last = out;
      $('[data-err]', form).textContent = out.err || '';
      $('[data-res]', host).innerHTML = out.err ? '<p class="pe-lead">Completează datele pentru a vedea rezultatele.</p>' : out.R.map(([l, val, key]) => `<div class="pe-res ${key ? 'is-key' : ''}"><span>${l}</span><b>${val}</b></div>`).join('');
      $('[data-steps]', host).innerHTML = out.err ? '' : out.S.map((s) => `<li>${s}</li>`).join('');
      $('[data-tolab]', host).hidden = !out.cfg;
    }
    let t;
    form.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 120); });
    form.addEventListener('submit', (e) => e.preventDefault());
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.cm) { Sound.click(); setMode(b.dataset.cm); }
      if (b.dataset.clear != null) { Sound.click(); $$('input', form).forEach((i) => (i.value = '')); run(); $('input', form).focus(); }
      if (b.dataset.tolab != null && last && last.cfg) { Sound.click(); PE.app.markDone('m5'); PE.app.loadPreset(last.cfg); }
    });
    setMode('cons');
    // primul calcul complet bifează modulul
    form.addEventListener('change', () => { if (last && !last.err) PE.app.markDone('m5'); });
  };

  /* ---------------- Exemple practice ---------------- */
  Views.examples = function (host) {
    if (host.dataset.ready) return;
    host.dataset.ready = 1;
    const seen = new Set();
    host.innerHTML = `
      <div class="pe-panel" style="margin-bottom:12px"><div class="pe-panel-head"><div>
        <h3>${icon('bulb')}Puterea electrică în viața de zi cu zi</h3>
        <p>Încearcă mai întâi să rezolvi singur fiecare problemă, apoi dezvăluie pașii unul câte unul. Exemplele marcate se pot deschide direct în laborator.</p>
      </div></div></div>
      <div class="pe-cards">${PE.EXAMPLES.map((x, i) => `
        <article class="pe-card" data-ex="${i}">
          <h4><span class="pe-ico">${icon(x.icon)}</span>${x.title}</h4>
          <p>${x.text}</p>
          <p><b>Cerință:</b> ${x.ask}</p>
          <ol class="pe-steps" aria-live="polite"></ol>
          <div class="pe-card-foot">
            <button class="pe-btn pe-btn--sm" data-step>${icon('arrowR')}Pasul următor (0/${x.steps.length})</button>
            ${x.preset ? `<button class="pe-btn pe-btn--sm pe-btn--primary" data-try>${icon('flask')}Încearcă în laborator</button>` : ''}
          </div>
        </article>`).join('')}</div>`;
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const card = b.closest('[data-ex]'), i = +card.dataset.ex, x = PE.EXAMPLES[i];
      if (b.dataset.step != null) {
        const ol = $('ol', card), k = ol.children.length;
        if (k >= x.steps.length) { ol.innerHTML = ''; b.innerHTML = `${icon('arrowR')}Pasul următor (0/${x.steps.length})`; Sound.click(); return; }
        const li = h(`<li style="animation:pe-rise .3s ease both">${x.steps[k]}</li>`);
        ol.appendChild(li);
        const done = k + 1 === x.steps.length;
        b.innerHTML = done ? `${icon('refresh')}Ascunde rezolvarea` : `${icon('arrowR')}Pasul următor (${k + 1}/${x.steps.length})`;
        if (done) { Sound.correct(); seen.add(i); if (seen.size >= 3) PE.app.markDone('m6'); } else Sound.tick();
      }
      if (b.dataset.try != null) { Sound.click(); seen.add(i); PE.app.loadPreset(x.preset); }
    });
  };

  /* ---------------- Ghid și formule ---------------- */
  const FORMULAS = [
    ['Puterea electrică', 'P = W/t = U·I', 'unitate: watt, 1 W = 1 J/s = 1 V·A'],
    ['Puterea pe un rezistor', 'P = R·I² = U²/R', 'din legea lui Ohm, U = R·I'],
    ['Energia electrică', 'W = P·t = U·I·t', '1 kWh = 3,6·10⁶ J'],
    ['Legea lui Ohm (circuit întreg)', 'I = E/(R + r)', 'r este inclusă în sursă'],
    ['Tensiunea la borne', 'U = E − r·I', 'în gol (I = 0): U = E'],
    ['Bilanțul puterilor', 'E·I = R·I² + r·I²', 'Pₜ = Pᵤ + Pᵢₙₜ'],
    ['Randamentul', 'η = Pᵤ/Pₜ = U/E = R/(R + r)', '0 ≤ η < 1'],
    ['Transfer maxim de putere', 'R = r ⇒ Pₘₐₓ = E²/(4r)', 'randament 50%'],
    ['Curent de scurtcircuit', 'Iₛ꜀ = E/r', 'R = 0, Pᵤ = 0'],
    ['n surse identice în serie', 'Eₛ = n·E, rₛ = n·r', 'avantajos când R ≫ r'],
    ['n surse identice în paralel', 'Eₚ = E, rₚ = r/n', 'avantajos când R ≪ r'],
    ['Surse diferite în paralel (Millman)', 'Eₑ = Σ(Eₖ/rₖ) / Σ(1/rₖ),  1/rₑ = Σ 1/rₖ', 'curent de ramură Iₖ = (Eₖ − U)/rₖ'],
  ];
  Views.guide = function (host) {
    if (host.dataset.ready) return;
    host.dataset.ready = 1;
    const table = (title, start, end) => `<div class="pe-panel pe-guide-formulas"><h4>${title}</h4><div class="pe-table-wrap pe-guide-table-wrap"><table class="pe-table"><caption class="pe-sr">${title}</caption>
      <thead><tr><th>Mărime / lege</th><th>Formula</th><th>Observații</th></tr></thead>
      <tbody>${FORMULAS.slice(start, end).map(([a, b, c]) => `<tr><td>${a}</td><td style="font-family:var(--pe-num);white-space:normal"><b>${b}</b></td><td>${c}</td></tr>`).join('')}</tbody></table></div></div>`;
    const figure = (title, svg, caption, symbol) => `<figure class="pe-card pe-guide-figure"><h4><span class="pe-ico">${icon(symbol)}</span>${title}</h4>${svg}<figcaption class="pe-lead">${caption}</figcaption></figure>`;
    host.innerHTML = `
      <div class="pe-panel pe-guide-header"><div class="pe-panel-head"><div>
        <h3>${icon('book')}Ghid și formule</h3><p>Relațiile și schemele sunt împărțite pe trei ecrane pentru recapitulare.</p></div>
        <button class="pe-btn" data-print>${icon('file')}Tipărește</button></div>
        <nav class="pe-guide-nav" role="tablist" aria-label="Ecranele ghidului">
          <button class="pe-btn is-active" type="button" role="tab" aria-selected="true" data-guide-page="power">Putere și energie</button>
          <button class="pe-btn" type="button" role="tab" aria-selected="false" data-guide-page="circuit">Circuit și randament</button>
          <button class="pe-btn" type="button" role="tab" aria-selected="false" data-guide-page="sources">Grupări de surse</button>
        </nav>
      </div>
      <section class="pe-guide-page" data-guide-screen="power" role="tabpanel">
        <div class="pe-guide-layout">${table('Putere și energie electrică', 0, 3)}${figure('Fluxul puterii într-un circuit', PE.DIAGRAMS.flow, 'Sursa produce E·I; o parte ajunge la consumator (U·I), restul se transformă în căldură în interiorul sursei (r·I²).', 'zap')}</div>
      </section>
      <section class="pe-guide-page" data-guide-screen="circuit" role="tabpanel" hidden>
        <div class="pe-guide-layout">${table('Circuitul real și transferul de putere', 3, 9)}${figure('Curba puterii utile', PE.DIAGRAMS.curve, 'Pᵤ(R) crește, atinge maximul E²/4r la R = r, apoi scade. Randamentul crește continuu cu R.', 'chart')}</div>
      </section>
      <section class="pe-guide-page" data-guide-screen="sources" role="tabpanel" hidden>
        <div class="pe-guide-layout">${table('Gruparea surselor', 9, 12)}${figure('Surse în serie și paralel', PE.DIAGRAMS.groups, 'Seria mărește t.e.m., paralelul micșorează rezistența internă. Rezistența internă rămâne în interiorul fiecărei surse.', 'battery')}</div>
        <div class="pe-panel pe-guide-links"><h4>${icon('link')}Resurse suplimentare</h4><div class="pe-links">${PE.LINKS.map((l) => `<a class="pe-btn pe-btn--sm" href="${l.url}" target="_blank" rel="noopener noreferrer">${icon('link')}${esc(l.label)}</a>`).join('')}</div></div>
      </section>`;
    host.addEventListener('click', (event) => {
      const button = event.target.closest('[data-guide-page]');
      if (!button) return;
      const page = button.dataset.guidePage;
      host.querySelectorAll('[data-guide-page]').forEach((tab) => {
        const active = tab === button;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });
      host.querySelectorAll('[data-guide-screen]').forEach((screen) => { screen.hidden = screen.dataset.guideScreen !== page; });
      Sound.click();
    });
    $('[data-print]', host).addEventListener('click', () => { Sound.click(); global.print(); });
  };

  /* ---------------- Dicționar ---------------- */
  Views.glossary = function (host) {
    if (host.dataset.ready) return;
    host.dataset.ready = 1;
    host.innerHTML = `
      <div class="pe-panel">
        <div class="pe-panel-head"><div><h3>${icon('library')}Dicționar de termeni</h3><p>${PE.GLOSSARY.length} termeni ai lecției. Caută după nume, simbol sau definiție.</p></div></div>
        <label class="pe-search">${icon('search')}<span class="pe-sr">Caută în dicționar</span><input type="search" placeholder="ex.: randament, r, kWh…"></label>
        <div class="pe-gloss" data-list></div>
        <p class="pe-lead" data-empty hidden>Niciun termen găsit.</p>
      </div>`;
    const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const list = $('[data-list]', host);
    function draw(q) {
      const nq = norm(q.trim());
      const items = PE.GLOSSARY.filter((g) => !nq || norm(g.join(' ')).includes(nq));
      list.innerHTML = items.map(([t, s, d]) => `<dl><dt>${t} <span style="font-family:var(--pe-num);color:var(--pe-muted);font-weight:400">(${s})</span></dt><dd>${d}</dd></dl>`).join('');
      $('[data-empty]', host).hidden = items.length > 0;
    }
    $('input', host).addEventListener('input', (e) => draw(e.target.value));
    draw('');
  };
})(window);
