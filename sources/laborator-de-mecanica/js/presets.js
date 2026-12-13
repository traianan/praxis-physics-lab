/* Sistemele model ale laboratorului. Fiecare preset construiește o stare nouă,
   cu poziții inițiale și lungimi de fir consecvente. */
(function (root) {
  'use strict';
  var P = root.MecanicaPhysics;

  function emptyState() {
    var s = P.createState();
    s.counter = 100;
    return s;
  }

  function plane(state, opts) {
    var p = {
      id: opts.id,
      label: opts.label || 'Plan',
      x: opts.x,
      baseY: opts.baseY == null ? P.SCENE.baseY : opts.baseY,
      y: 0,
      angleDeg: opts.angleDeg || 0,
      lengthM: opts.lengthM || 2.2,
      surface: opts.surface || 'lemn',
      customFriction: false,
      mus: 0.4,
      muk: 0.2
    };
    P.syncPlaneY(p);
    state.planes.push(p);
    return p;
  }

  function pulley(state, opts) {
    var p = {
      id: opts.id,
      label: opts.label || 'Scripete',
      planeId: opts.planeId || null,
      x: opts.x || null,
      y: opts.y || null,
      radiusPx: opts.radiusPx || 18
    };
    state.pulleys.push(p);
    return p;
  }

  function body(state, opts) {
    var b = {
      id: opts.id,
      label: opts.label || 'Corp',
      mass: opts.mass,
      material: opts.material || 'lemn',
      widthM: opts.widthM || 0.40,
      heightM: opts.heightM || 0.32,
      planeId: opts.planeId || null,
      pulleyId: opts.pulleyId || null,
      side: opts.side || null,
      s: opts.s,
      s0: opts.s,
      v: opts.v0 || 0,
      v0: opts.v0 || 0,
      appliedForce: opts.appliedForce || 0,
      forceAngleDeg: opts.forceAngleDeg == null ? (opts.planeId ? 150 : 90) : opts.forceAngleDeg,
      springK: opts.springK || 0,
      springRestS: opts.springRestS == null ? opts.s : opts.springRestS,
      forceThroughSpring: !!opts.forceThroughSpring,
      held: !!opts.held,
      Wf: 0,
      Wapplied: 0
    };
    state.bodies.push(b);
    return b;
  }

  function string(state, opts) {
    var A = P.findById(state.bodies, opts.bodyA);
    var B = P.findById(state.bodies, opts.bodyB);
    var s = {
      id: opts.id,
      label: opts.label || 'Fir',
      pulleyId: opts.pulleyId,
      bodyA: opts.bodyA,
      bodyB: opts.bodyB,
      L0: (A ? A.s : 0) + (B ? B.s : 0)
    };
    state.strings.push(s);
    return s;
  }

  function finish(state, settings) {
    state.counter = 200;
    state.settings = Object.assign(state.settings, settings || {});
    state.t = 0;
    state.running = false;
    state.samples = [];
    state.events = [];
    P.syncPlanes(state);
    P.syncInitial(state);
    return state;
  }

  function incline(ideal) {
    var s = emptyState();
    plane(s, { id: 'pl1', label: 'Plan 1', x: 760, angleDeg: 30, lengthM: 2.2, surface: ideal ? 'ideal' : 'lemn' });
    body(s, { id: 'b1', label: 'A', mass: 2, material: 'lemn', planeId: 'pl1', s: 0.55 });
    return finish(s, { gravity: 'earth' });
  }

  function inclinePulley(planeMass, hangingMass) {
    var s = emptyState();
    plane(s, { id: 'pl1', label: 'Plan 1', x: 760, angleDeg: 30, lengthM: 2.4, surface: 'lemn' });
    pulley(s, { id: 'pu1', label: 'Scripete 1', planeId: 'pl1' });
    body(s, { id: 'b1', label: 'A', mass: planeMass || 2, material: 'lemn', planeId: 'pl1', s: 1.6 });
    body(s, { id: 'b2', label: 'B', mass: hangingMass || 2, material: 'otel', pulleyId: 'pu1', side: 'right', s: 0.30 });
    string(s, { id: 's1', label: 'Fir 1', pulleyId: 'pu1', bodyA: 'b1', bodyB: 'b2' });
    return finish(s);
  }

  function tablePulley(customFriction) {
    var s = emptyState();
    var pl = plane(s, { id: 'pl1', label: 'Masă', x: 760, baseY: 360, angleDeg: 0, lengthM: 2.4, surface: 'lemn' });
    if (customFriction) { pl.customFriction = true; pl.mus = 0.35; pl.muk = 0.30; }
    pulley(s, { id: 'pu1', label: 'Scripete 1', planeId: 'pl1' });
    body(s, { id: 'b1', label: 'A', mass: 1.2, material: 'lemn', planeId: 'pl1', s: 1.0 });
    body(s, { id: 'b2', label: 'B', mass: 0.8, material: 'otel', pulleyId: 'pu1', side: 'right', s: 0.70 });
    string(s, { id: 's1', label: 'Fir 1', pulleyId: 'pu1', bodyA: 'b1', bodyB: 'b2' });
    return finish(s);
  }

  function atwood() {
    var s = emptyState();
    pulley(s, { id: 'pu1', label: 'Scripete 1', x: 520, y: 155 });
    body(s, { id: 'b1', label: 'A', mass: 3, material: 'otel', pulleyId: 'pu1', side: 'left', s: 0.70, widthM: 0.38, heightM: 0.30 });
    body(s, { id: 'b2', label: 'B', mass: 2, material: 'lemn', pulleyId: 'pu1', side: 'right', s: 1.50, widthM: 0.38, heightM: 0.30 });
    string(s, { id: 's1', label: 'Fir 1', pulleyId: 'pu1', bodyA: 'b1', bodyB: 'b2' });
    return finish(s);
  }

  function staticHold() {
    var s = emptyState();
    plane(s, { id: 'pl1', label: 'Plan 1', x: 760, angleDeg: 30, lengthM: 2.4, surface: 'lemn' });
    pulley(s, { id: 'pu1', label: 'Scripete 1', planeId: 'pl1' });
    body(s, { id: 'b1', label: 'A', mass: 2, material: 'lemn', planeId: 'pl1', s: 1.0 });
    body(s, { id: 'b2', label: 'B', mass: 1.5, material: 'otel', pulleyId: 'pu1', side: 'right', s: 0.80 });
    string(s, { id: 's1', label: 'Fir 1', pulleyId: 'pu1', bodyA: 'b1', bodyB: 'b2' });
    return finish(s);
  }

  function uphill() {
    var s = emptyState();
    plane(s, { id: 'pl1', label: 'Plan 1', x: 760, angleDeg: 20, lengthM: 2.4, surface: 'lemn' });
    body(s, { id: 'b1', label: 'A', mass: 1.5, material: 'lemn', planeId: 'pl1', s: 1.9, v0: -4 });
    return finish(s);
  }

  function empty() {
    var s = emptyState();
    return finish(s);
  }

  var PRESETS = [
    { id: 'incline', ro: 'Plan înclinat', en: 'Inclined plane', hintRo: 'Corp pe plan cu frecare', hintEn: 'Block on a rough incline', build: function () { return incline(false); } },
    { id: 'ideal', ro: 'Plan ideal', en: 'Ideal plane', hintRo: 'Fără frecare', hintEn: 'Frictionless', build: function () { return incline(true); } },
    { id: 'incline-pulley', ro: 'Plan + scripete', en: 'Incline + pulley', hintRo: 'Două corpuri, un fir', hintEn: 'Two bodies, one string', build: inclinePulley },
    { id: 'incline-pulley-3kg', ro: 'Plan + scripete · 3 kg', en: 'Incline + pulley · 3 kg', hintRo: '2 kg pe plan, 3 kg suspendat', hintEn: '2 kg on plane, 3 kg hanging', build: function () { return inclinePulley(2, 3); } },
    { id: 'table-pulley', ro: 'Masă + scripete', en: 'Table + pulley', hintRo: 'Plan orizontal', hintEn: 'Horizontal plane', build: tablePulley },
    { id: 'table-pulley-friction-03', ro: 'Masă + scripete · μk 0,30', en: 'Table + pulley · μk 0.30', hintRo: 'Frecare personalizată μk = 0,30', hintEn: 'Custom friction μk = 0.30', build: function () { return tablePulley(true); } },
    { id: 'atwood', ro: 'Scripete Atwood', en: 'Atwood machine', hintRo: 'Două corpuri suspendate', hintEn: 'Two hanging bodies', build: atwood },
    { id: 'static-hold', ro: 'Frecare statică', en: 'Static friction', hintRo: 'Sistemul rămâne în repaus', hintEn: 'The system stays at rest', build: staticHold },
    { id: 'uphill', ro: 'Urcare pe plan', en: 'Up the incline', hintRo: 'Viteză inițială spre vârf', hintEn: 'Initial velocity uphill', build: uphill },
    { id: 'empty', ro: 'Tablă goală', en: 'Empty board', hintRo: 'Construiește liber', hintEn: 'Build freely', build: empty }
  ];

  function get(id) {
    var p = null;
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) { p = PRESETS[i]; break; }
    if (!p) p = PRESETS[0];
    return p.build();
  }

  root.MecanicaPresets = { PRESETS: PRESETS, get: get };
})(typeof window !== 'undefined' ? window : globalThis);
