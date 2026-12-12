/* Laboratorul de mecanică — motor fizic.
   Model newtonian cu legături unilaterale prin fir ideal și scripete ideal.
   Coordonata fiecărui corp este măsurată în sensul depărtării de scripete:
   pe plan, s este distanța de la vârf în jos pe plan; suspendat, s este căderea.
   Pentru un fir peste un scripete fix: a1 + a2 = 0. */
(function (root) {
  'use strict';

  var SCENE = {
    w: 1000,
    h: 560,
    baseY: 500,
    apexY: 190,
    pxPerM: 140,
    minX: 70,
    maxX: 930
  };

  var GRAVITIES = {
    earth: { id: 'earth', g: 9.81, ro: 'Pământ', en: 'Earth' },
    moon: { id: 'moon', g: 1.62, ro: 'Lună', en: 'Moon' },
    mars: { id: 'mars', g: 3.71, ro: 'Marte', en: 'Mars' }
  };

  var MATERIALS = {
    lemn: { id: 'lemn', ro: 'Lemn', en: 'Wood', color: '#b98552', edge: '#84552d', texture: 'wood' },
    otel: { id: 'otel', ro: 'Oțel', en: 'Steel', color: '#98a3aa', edge: '#5c666d', texture: 'metal' },
    aluminiu: { id: 'aluminiu', ro: 'Aluminiu', en: 'Aluminium', color: '#c5ccd1', edge: '#8a959b', texture: 'metal-light' },
    cauciuc: { id: 'cauciuc', ro: 'Cauciuc', en: 'Rubber', color: '#3d4246', edge: '#232629', texture: 'rubber' },
    gheata: { id: 'gheata', ro: 'Gheață', en: 'Ice', color: '#cfe9f1', edge: '#8fbfcd', texture: 'ice' },
    sticla: { id: 'sticla', ro: 'Sticlă', en: 'Glass', color: '#d8ecef', edge: '#9bbcc1', texture: 'glass' },
    teflon: { id: 'teflon', ro: 'Teflon', en: 'PTFE', color: '#e8e5dc', edge: '#b6b1a4', texture: 'matte' },
    asfalt: { id: 'asfalt', ro: 'Asfalt', en: 'Asphalt', color: '#686d71', edge: '#43474a', texture: 'asphalt' },
    ideal: { id: 'ideal', ro: 'Lubrifiat ideal', en: 'Ideal lubricant', color: '#eef3ee', edge: '#b8c9bd', texture: 'ideal' }
  };

  function pairKey(a, b) { return [a, b].sort().join('|'); }

  /* Coeficienți orientativi pentru suprafețe uscate, la temperatura camerei.
     Sunt valori didactice: frecarea reală depinde de stare, umiditate, finisaj. */
  var PAIRS = {};
  function addPair(a, b, mus, muk) {
    PAIRS[pairKey(a, b)] = { mus: mus, muk: muk, a: a, b: b };
  }
  addPair('lemn', 'lemn', 0.40, 0.20);
  addPair('lemn', 'otel', 0.40, 0.25);
  addPair('lemn', 'asfalt', 0.60, 0.45);
  addPair('lemn', 'cauciuc', 0.70, 0.50);
  addPair('lemn', 'gheata', 0.15, 0.08);
  addPair('otel', 'otel', 0.74, 0.57);
  addPair('otel', 'asfalt', 0.70, 0.55);
  addPair('otel', 'cauciuc', 0.80, 0.60);
  addPair('otel', 'aluminiu', 0.61, 0.47);
  addPair('otel', 'gheata', 0.10, 0.05);
  addPair('otel', 'teflon', 0.04, 0.04);
  addPair('otel', 'sticla', 0.60, 0.40);
  addPair('cauciuc', 'asfalt', 0.90, 0.70);
  addPair('cauciuc', 'gheata', 0.15, 0.10);
  addPair('sticla', 'sticla', 0.90, 0.40);
  addPair('gheata', 'gheata', 0.10, 0.03);

  var DEFAULT_PAIR = { mus: 0.50, muk: 0.35, estimated: true };
  var EPS_V = 0.002;
  var EPS = 1e-9;
  var MAX_SUBSTEP = 1 / 480;

  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
  function deg2rad(d) { return d * Math.PI / 180; }
  function findById(list, id) {
    if (!list || !id) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function find(state, kind, id) {
    if (kind === 'body') return findById(state.bodies, id);
    if (kind === 'plane') return findById(state.planes, id);
    if (kind === 'pulley') return findById(state.pulleys, id);
    if (kind === 'string') return findById(state.strings, id);
    return null;
  }
  function material(id) { return MATERIALS[id] || MATERIALS.lemn; }
  function gravity(state) {
    var key = state && state.settings ? state.settings.gravity : 'earth';
    return (GRAVITIES[key] || GRAVITIES.earth).g;
  }
  var ID_KIND = { pl: 'plane', pu: 'pulley', b: 'body', s: 'string' };
  function newId(state, prefix) {
    state.counter = (state.counter || 1);
    var kind = ID_KIND[prefix] || 'body';
    var id;
    do { id = prefix + state.counter++; } while (find(state, kind, id));
    return id;
  }

  function createState() {
    return {
      version: 1,
      planes: [],
      pulleys: [],
      bodies: [],
      strings: [],
      settings: {
        gravity: 'earth',
        timeScale: 1,
        aspect: 'realist',
        showForces: true,
        showVelocity: true,
        sound: false
      },
      counter: 1,
      t: 0,
      running: false,
      samples: [],
      events: []
    };
  }

  function clone(obj) {
    if (typeof structuredClone === 'function') {
      try { return structuredClone(obj); } catch (e) { /* fall through */ }
    }
    return JSON.parse(JSON.stringify(obj));
  }

  function planeGeometry(plane) {
    var th = deg2rad(plane.angleDeg);
    var lenPx = plane.lengthM * SCENE.pxPerM;
    return {
      th: th,
      lenPx: lenPx,
      apex: { x: plane.x, y: plane.y },
      end: { x: plane.x - Math.cos(th) * lenPx, y: plane.y + Math.sin(th) * lenPx },
      dir: { x: -Math.cos(th), y: Math.sin(th) },
      normal: { x: -Math.sin(th), y: -Math.cos(th) }
    };
  }

  /* Așază vârful planului astfel încât baza lui să rămână pe linia de sprijin. */
  function syncPlaneY(plane) {
    var base = plane.baseY == null ? SCENE.baseY : plane.baseY;
    plane.y = base - plane.lengthM * SCENE.pxPerM * Math.sin(deg2rad(plane.angleDeg));
    return plane.y;
  }

  function syncPlanes(state) {
    for (var i = 0; i < state.planes.length; i++) syncPlaneY(state.planes[i]);
    return state;
  }

  function pulleyGeometry(state, pulley) {
    if (!pulley) return { x: 800, y: 180, r: 18, ceiling: true };
    var r = pulley.radiusPx || 18;
    if (pulley.planeId) {
      var plane = findById(state.planes, pulley.planeId);
      if (plane) {
        var g = planeGeometry(plane);
        return {
          x: g.apex.x + g.normal.x * (r + 8),
          y: g.apex.y + g.normal.y * (r + 8),
          r: r,
          plane: g,
          planeId: plane.id,
          ceiling: false
        };
      }
    }
    return { x: pulley.x || 800, y: pulley.y || 180, r: r, ceiling: true };
  }

  function bodyGeometry(state, body) {
    var w = body.widthM * SCENE.pxPerM;
    var h = body.heightM * SCENE.pxPerM;
    if (body.planeId) {
      var plane = findById(state.planes, body.planeId);
      if (plane) {
        var g = planeGeometry(plane);
        var surface = {
          x: g.apex.x + g.dir.x * body.s * SCENE.pxPerM,
          y: g.apex.y + g.dir.y * body.s * SCENE.pxPerM
        };
        return {
          x: surface.x + g.normal.x * h / 2,
          y: surface.y + g.normal.y * h / 2,
          w: w, h: h,
          rot: Math.PI - g.th,
          type: 'plane',
          surface: surface,
          plane: g,
          planeId: plane.id,
          angle: g.th
        };
      }
    }
    var pulley = findById(state.pulleys, body.pulleyId);
    var pg = pulleyGeometry(state, pulley);
    var side = body.side === 'left' ? -1 : 1;
    return {
      x: pg.x + side * pg.r,
      y: pg.y + body.s * SCENE.pxPerM + h / 2,
      w: w, h: h,
      rot: 0,
      type: 'vertical',
      pulley: pg,
      side: side
    };
  }

  function coordinateLimits(state, body) {
    if (body.planeId) {
      var plane = findById(state.planes, body.planeId);
      if (!plane) return { min: 0, max: 1 };
      var half = body.widthM / 2;
      var max = Math.max(half + 0.001, plane.lengthM - half - 0.001);
      return { min: half, max: max };
    }
    var pg = pulleyGeometry(state, findById(state.pulleys, body.pulleyId));
    var min = (pg.r + 8) / SCENE.pxPerM;
    var max = Math.max(min + 0.001, (SCENE.h - 26 - pg.y) / SCENE.pxPerM - body.heightM - 0.01);
    return { min: min, max: max };
  }

  function contactFor(body, plane) {
    if (!plane) return { mus: 0, muk: 0, label: 'vertical', estimated: false };
    if (plane.customFriction) {
      return {
        mus: Math.max(0, Number(plane.mus) || 0),
        muk: Math.max(0, Number(plane.muk) || 0),
        custom: true,
        label: 'custom'
      };
    }
    var a = body.material || 'lemn';
    var b = plane.surface || 'lemn';
    if (a === 'ideal' || b === 'ideal') return { mus: 0, muk: 0, pair: pairKey(a, b), ideal: true };
    var rec = PAIRS[pairKey(a, b)];
    if (rec) {
      return { mus: rec.mus, muk: rec.muk, pair: pairKey(a, b), a: rec.a, b: rec.b, estimated: false };
    }
    return {
      mus: DEFAULT_PAIR.mus,
      muk: DEFAULT_PAIR.muk,
      pair: pairKey(a, b),
      a: a, b: b,
      estimated: true
    };
  }

  function baseFor(state, body) {
    var g = gravity(state);
    var th = Math.PI / 2;
    var plane = null;
    if (body.planeId) {
      plane = findById(state.planes, body.planeId);
      if (plane) th = deg2rad(plane.angleDeg);
    }
    var N = plane ? body.mass * g * Math.cos(th) : 0;
    var contact = plane ? contactFor(body, plane) : { mus: 0, muk: 0, pair: 'vertical', estimated: false };
    var drive = body.mass * g * Math.sin(th) + (Number(body.appliedForce) || 0);
    return {
      g: g, th: th, plane: plane, N: N, contact: contact, drive: drive,
      pos: SCENE.pxPerM
    };
  }

  function setBodyBase(body, base, mode) {
    body.N = base.N;
    body.muS = base.contact.mus;
    body.muK = base.contact.muk;
    body.mode = mode;
  }

  function evalSingle(state, body) {
    var base = baseFor(state, body);
    setBodyBase(body, base, 'static');
    body.tension = 0;
    body.frictionMax = base.contact.mus * base.N;
    var lim = coordinateLimits(state, body);

    if (body.held) {
      body.a = 0; body.v = 0; body.friction = 0; body.mode = 'held';
      return;
    }

    if (Math.abs(body.v) > EPS_V) {
      var f = -base.contact.muk * base.N * Math.sign(body.v);
      body.friction = f;
      body.a = (base.drive + f) / body.mass;
      body.mode = 'sliding';
      return;
    }

    if (Math.abs(base.drive) <= base.contact.mus * base.N + EPS) {
      body.v = 0;
      body.a = 0;
      body.friction = -base.drive;
      body.mode = (base.N > 0 || base.drive !== 0) ? 'static' : 'rest';
      return;
    }

    var dir = Math.sign(base.drive) || 1;
    body.friction = -base.contact.muk * base.N * dir;
    body.a = (base.drive + body.friction) / body.mass;
    body.mode = 'sliding';

    /* Un corp împins în opritorul de la capăt rămâne pe loc. */
    if ((body.s <= lim.min + 1e-6 && body.a < 0) || (body.s >= lim.max - 1e-6 && body.a > 0)) {
      body.v = 0; body.a = 0; body.mode = 'blocked';
    }
  }

  /* Rezolvă două corpuri legate printr-un fir peste un scripete fix.
     Necunoscute: a (accelerația primului corp) și T. */
  function evalPair(state, string, bodyA, bodyB) {
    var baseA = baseFor(state, bodyA);
    var baseB = baseFor(state, bodyB);
    setBodyBase(bodyA, baseA, 'static');
    setBodyBase(bodyB, baseB, 'static');
    bodyA.tension = 0; bodyB.tension = 0;
    bodyA.frictionMax = baseA.contact.mus * baseA.N;
    bodyB.frictionMax = baseB.contact.mus * baseB.N;
    string.tension = 0;

    if (bodyA.held || bodyB.held) {
      if (bodyA.held) { bodyA.a = 0; bodyA.v = 0; bodyA.friction = 0; bodyA.mode = 'held'; }
      else evalSingle(state, bodyA);
      if (bodyB.held) { bodyB.a = 0; bodyB.v = 0; bodyB.friction = 0; bodyB.mode = 'held'; }
      else evalSingle(state, bodyB);
      string.taut = false;
      return;
    }

    var L = bodyA.s + bodyB.s;
    if (L < string.L0 - 1e-5) {
      string.taut = false;
      evalSingle(state, bodyA);
      evalSingle(state, bodyB);
      return;
    }
    string.taut = true;

    var m1 = bodyA.mass, m2 = bodyB.mass;
    var F1 = baseA.drive, F2 = baseB.drive;
    var R1s = baseA.contact.mus * baseA.N;
    var R2s = baseB.contact.mus * baseB.N;
    var R1k = baseA.contact.muk * baseA.N;
    var R2k = baseB.contact.muk * baseB.N;
    var D = F1 - F2;

    /* Regim static: tensiunea trebuie să fie nenegativă și frecarea statică
       în interiorul limitelor. Intersecția intervalelor de T. */
    if (Math.abs(bodyA.v) <= EPS_V && Math.abs(bodyB.v) <= EPS_V) {
      var lo = Math.max(F1 - R1s, F2 - R2s, 0);
      var hi = Math.min(F1 + R1s, F2 + R2s);
      if (lo <= hi + 1e-8) {
        var T = clamp((lo + hi) / 2, 0, hi);
        var f1 = T - F1;
        var f2 = T - F2;
        bodyA.v = 0; bodyB.v = 0;
        bodyA.a = 0; bodyB.a = 0;
        bodyA.friction = f1; bodyB.friction = f2;
        bodyA.tension = T; bodyB.tension = T;
        string.tension = T;
        bodyA.mode = 'static'; bodyB.mode = 'static';
        return;
      }
    }

    var dir;
    if (Math.abs(bodyA.v) > EPS_V || Math.abs(bodyB.v) > EPS_V) {
      dir = Math.sign(bodyA.v - bodyB.v);
      if (!dir) dir = Math.sign(D);
    } else {
      dir = Math.sign(D);
    }
    if (!dir) dir = 1;

    var a = (D - (R1k + R2k) * dir) / (m1 + m2);
    var fA = -R1k * dir;
    var fB = R2k * dir;
    var tension = F1 + fA - m1 * a;

    if (tension < -1e-7) {
      string.taut = false;
      evalSingle(state, bodyA);
      evalSingle(state, bodyB);
      return;
    }

    tension = Math.max(0, tension);
    bodyA.a = a; bodyB.a = -a;
    bodyA.friction = fA; bodyB.friction = fB;
    bodyA.tension = tension; bodyB.tension = tension;
    string.tension = tension;
    bodyA.mode = 'sliding'; bodyB.mode = 'sliding';
  }

  function computeEnergies(state, body) {
    var g = gravity(state);
    var base = baseFor(state, body);
    var U = 0;
    if (body.planeId) {
      var plane = base.plane;
      var h = Math.max(0, plane.lengthM - body.s) * Math.sin(base.th);
      U = body.mass * g * h;
    } else {
      var lim = coordinateLimits(state, body);
      U = body.mass * g * Math.max(0, lim.max - body.s);
    }
    var K = 0.5 * body.mass * body.v * body.v;
    body.K = K;
    body.U = U;
    body.E = K + U;
    body.height = body.planeId
      ? Math.max(0, base.plane.lengthM - body.s) * Math.sin(base.th)
      : Math.max(0, coordinateLimits(state, body).max - body.s);
    return { K: K, U: U, E: K + U };
  }

  function evaluate(state) {
    var i;
    for (i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      b.a = 0; b.N = 0; b.friction = 0; b.tension = 0; b.mode = 'rest';
      b.muS = 0; b.muK = 0; b.frictionMax = 0;
    }
    for (i = 0; i < state.strings.length; i++) {
      state.strings[i].taut = false;
      state.strings[i].tension = 0;
    }

    var handled = {};
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      var A = findById(state.bodies, s.bodyA);
      var B = findById(state.bodies, s.bodyB);
      if (!A || !B || A === B) continue;
      evalPair(state, s, A, B);
      handled[A.id] = true;
      handled[B.id] = true;
    }
    for (i = 0; i < state.bodies.length; i++) {
      if (!handled[state.bodies[i].id]) evalSingle(state, state.bodies[i]);
    }
    for (i = 0; i < state.bodies.length; i++) computeEnergies(state, state.bodies[i]);
    return state;
  }

  function pushEvent(state, ev) {
    if (!state.events) state.events = [];
    state.events.push(ev);
    if (state.events.length > 40) state.events.splice(0, state.events.length - 40);
  }

  function integrateBody(state, body, h) {
    var v0 = body.v;
    var s0 = body.s;
    var a = body.a || 0;

    /* Oprire exactă în interiorul pasului, când accelerația se opune vitezei. */
    if (v0 !== 0 && a * v0 < 0) {
      var tStop = -v0 / a;
      if (tStop <= h + 1e-12) {
        var dsStop = v0 * tStop + 0.5 * a * tStop * tStop;
        body.s = s0 + dsStop;
        body.v = 0;
        body.ds = dsStop;
        var fr0 = body.friction || 0;
        body.Wf = (body.Wf || 0) + fr0 * dsStop;
        body.Wapplied = (body.Wapplied || 0) + (body.appliedForce || 0) * dsStop;
        return;
      }
    }

    var ds = v0 * h + 0.5 * a * h * h;
    var v1 = v0 + a * h;
    body.s = s0 + ds;
    body.v = v1;

    var lim = coordinateLimits(state, body);
    var hit = 0;
    if (body.s < lim.min) {
      body.s = lim.min;
      if (v1 < 0) { hit = Math.abs(v1); body.v = 0; body.a = 0; }
    } else if (body.s > lim.max) {
      body.s = lim.max;
      if (v1 > 0) { hit = Math.abs(v1); body.v = 0; body.a = 0; }
    }
    if (hit > 0.18) {
      pushEvent(state, { type: 'impact', bodyId: body.id, strength: Math.min(1, hit / 3) });
    }

    var travelled = body.s - s0;
    var fr = body.friction || 0;
    body.Wf = (body.Wf || 0) + fr * travelled;
    body.Wapplied = (body.Wapplied || 0) + (body.appliedForce || 0) * travelled;
    body.ds = travelled;
  }

  function enforceString(state, string) {
    var A = findById(state.bodies, string.bodyA);
    var B = findById(state.bodies, string.bodyB);
    if (!A || !B || A.held || B.held) return;
    var L = A.s + B.s;
    var diff = L - string.L0;
    if (Math.abs(diff) < 1e-7) return;

    /* Corecție de poziție proporțională cu inversul masei. */
    var wA = 1 / A.mass, wB = 1 / B.mass;
    var sum = wA + wB;
    A.s -= diff * (wA / sum);
    B.s -= diff * (wB / sum);
    var rel = A.v + B.v;
    if (Math.abs(rel) > 1e-7) {
      var J = -rel / sum;
      A.v += J * wA;
      B.v += J * wB;
      if (Math.abs(rel) > 0.25) {
        pushEvent(state, { type: 'taut', strength: Math.min(1, Math.abs(rel) / 3) });
      }
    }
    /* Limită după corecție. */
    var limA = coordinateLimits(state, A);
    var limB = coordinateLimits(state, B);
    A.s = clamp(A.s, limA.min, limA.max);
    B.s = clamp(B.s, limB.min, limB.max);
  }

  function substep(state, h) {
    evaluate(state);
    var i;
    for (i = 0; i < state.bodies.length; i++) integrateBody(state, state.bodies[i], h);
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      var A = findById(state.bodies, s.bodyA);
      var B = findById(state.bodies, s.bodyB);
      if (!A || !B) continue;
      if (s.taut || A.s + B.s >= s.L0 - 1e-7) enforceString(state, s);
    }
    state.t += h;
  }

  function advance(state, dt) {
    if (!isFinite(dt) || dt <= 0) return evaluate(state);
    var remaining = Math.min(dt, 0.12);
    var guard = 0;
    while (remaining > 1e-9 && guard++ < 600) {
      var h = Math.min(MAX_SUBSTEP, remaining);
      substep(state, h);
      remaining -= h;
    }
    return evaluate(state);
  }

  function measure(state) {
    evaluate(state);
    var result = {
      bodies: {},
      strings: {},
      system: {
        K: 0, U: 0, E: 0, Wf: 0, Wapplied: 0, P: 0,
        a: 0, T: 0, moving: false, static: true, mode: 'static',
        bodyCount: state.bodies.length, stringCount: state.strings.length
      }
    };
    var i;
    for (i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      var en = computeEnergies(state, b);
      var P = Math.max(0, -(b.friction || 0) * b.v);
      result.bodies[b.id] = {
        a: b.a, v: b.v, s: b.s, N: b.N, friction: b.friction,
        frictionMax: b.frictionMax, tension: b.tension, mode: b.mode,
        K: en.K, U: en.U, E: en.E, Wf: b.Wf || 0, Wapplied: b.Wapplied || 0,
        P: P, held: !!b.held
      };
      result.system.K += en.K;
      result.system.U += en.U;
      result.system.E += en.E;
      result.system.Wf += b.Wf || 0;
      result.system.Wapplied += b.Wapplied || 0;
      result.system.P += P;
      if (Math.abs(b.a) > Math.abs(result.system.a)) result.system.a = b.a;
      if (Math.abs(b.v) > 0.004) result.system.moving = true;
      if (b.mode !== 'static' && b.mode !== 'rest') result.system.static = false;
    }
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      result.strings[s.id] = { T: s.tension || 0, taut: !!s.taut, L0: s.L0 };
      if ((s.tension || 0) > result.system.T) result.system.T = s.tension;
    }
    result.system.mode = result.system.moving ? 'sliding' : (result.system.static ? 'static' : 'sliding');
    state.metrics = result;
    return result;
  }

  function syncInitial(state) {
    var i;
    for (i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      b.s0 = b.s;
      b.v0 = b.v;
      b.Wf = 0;
      b.Wapplied = 0;
    }
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      var A = findById(state.bodies, s.bodyA);
      var B = findById(state.bodies, s.bodyB);
      if (A && B) s.L0 = A.s + B.s;
    }
    state.t = 0;
    state.samples = [];
    state.events = [];
    state.running = false;
    return evaluate(state);
  }

  function reset(state) {
    var i;
    for (i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      b.s = typeof b.s0 === 'number' ? b.s0 : b.s;
      b.v = typeof b.v0 === 'number' ? b.v0 : 0;
      b.Wf = 0;
      b.Wapplied = 0;
      b.a = 0;
    }
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      var A = findById(state.bodies, s.bodyA);
      var B = findById(state.bodies, s.bodyB);
      if (A && B) s.L0 = (typeof A.s0 === 'number' ? A.s0 : A.s) + (typeof B.s0 === 'number' ? B.s0 : B.s);
    }
    state.t = 0;
    state.samples = [];
    state.events = [];
    state.running = false;
    return evaluate(state);
  }

  function totalStringLength(state, string) {
    var A = findById(state.bodies, string.bodyA);
    var B = findById(state.bodies, string.bodyB);
    return A && B ? A.s + B.s : 0;
  }

  function labelForBody(index) {
    var letters = 'ABCDEFGH';
    return letters[index] || ('C' + (index + 1));
  }

  var api = {
    SCENE: SCENE,
    GRAVITIES: GRAVITIES,
    MATERIALS: MATERIALS,
    PAIRS: PAIRS,
    DEFAULT_PAIR: DEFAULT_PAIR,
    createState: createState,
    clone: clone,
    gravity: gravity,
    material: material,
    contactFor: contactFor,
    planeGeometry: planeGeometry,
    syncPlaneY: syncPlaneY,
    syncPlanes: syncPlanes,
    pulleyGeometry: pulleyGeometry,
    bodyGeometry: bodyGeometry,
    coordinateLimits: coordinateLimits,
    baseFor: baseFor,
    evaluate: evaluate,
    advance: advance,
    measure: measure,
    reset: reset,
    syncInitial: syncInitial,
    computeEnergies: computeEnergies,
    totalStringLength: totalStringLength,
    labelForBody: labelForBody,
    find: find,
    findById: findById,
    clamp: clamp,
    deg2rad: deg2rad,
    newId: newId
  };

  root.MecanicaPhysics = api;
})(typeof window !== 'undefined' ? window : globalThis);
