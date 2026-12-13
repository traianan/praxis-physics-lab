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
        var ropeRadius = Math.max(1, r - 1);
        var attachedBodyHeight = 0;
        var hangingBody = null;
        for (var i = 0; i < state.strings.length; i++) {
          var string = state.strings[i];
          if (string.pulleyId !== pulley.id) continue;
          var bodyA = findById(state.bodies, string.bodyA);
          var bodyB = findById(state.bodies, string.bodyB);
          var attachedBody = bodyA && bodyA.planeId === plane.id ? bodyA : bodyB && bodyB.planeId === plane.id ? bodyB : null;
          hangingBody = attachedBody === bodyA ? bodyB : bodyA;
          if (attachedBody) {
            attachedBodyHeight = (attachedBody.heightM || 0) * SCENE.pxPerM / 2;
            break;
          }
        }
        var offset = attachedBodyHeight - ropeRadius;
        var x = g.apex.x + g.normal.x * offset;
        var y = g.apex.y + g.normal.y * offset;
        if (hangingBody && !hangingBody.planeId) {
          var side = hangingBody.side === 'left' ? -1 : 1;
          var halfWidth = (hangingBody.widthM || 0) * SCENE.pxPerM / 2;
          var uphill = { x: -g.dir.x, y: -g.dir.y };
          var clearance = 3;
          var bodyCenterX = x + side * r;
          var desiredX = side > 0
            ? g.apex.x + halfWidth + clearance
            : g.end.x - halfWidth - clearance;
          var distanceX = side > 0 ? Math.max(0, desiredX - bodyCenterX) : Math.max(0, bodyCenterX - desiredX);
          if (distanceX > 0.01 && uphill.x > 0.1) {
            var alongPlane = distanceX / uphill.x;
            var directionSign = side > 0 ? 1 : -1;
            x += uphill.x * alongPlane * directionSign;
            y += uphill.y * alongPlane * directionSign;
          }
        }
        return {
          x: x,
          y: y,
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
    /* Corpul suspendat se oprește la suprafața solului desenat, nu la marginea canvasului. */
    var max = Math.max(min + 0.001, (SCENE.baseY - pg.y) / SCENE.pxPerM - body.heightM);
    return { min: min, max: max };
  }

  function activeStop(state, body) {
    var lim = coordinateLimits(state, body);
    if (body.s <= lim.min + 1e-7 && body.v <= EPS_V) return -1;
    if (body.s >= lim.max - 1e-7 && body.v >= -EPS_V) return 1;
    return 0;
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
    var axis = body.planeId && plane ? planeGeometry(plane).dir : { x: 0, y: 1 };
    var forceAngle = body.forceAngleDeg == null
      ? Math.atan2(axis.y, axis.x)
      : Number(body.forceAngleDeg) * Math.PI / 180;
    var forceMagnitude = Number(body.appliedForce) || 0;
    var forceX = forceMagnitude * Math.cos(forceAngle);
    var forceY = forceMagnitude * Math.sin(forceAngle);
    var forceThroughSpring = !!body.forceThroughSpring && body.springK > 0;
    var applied = forceThroughSpring ? forceMagnitude : forceX * axis.x + forceY * axis.y;
    var normalApplied = plane && !forceThroughSpring
      ? forceX * planeGeometry(plane).normal.x + forceY * planeGeometry(plane).normal.y
      : 0;
    /* Reacțiunea compensează componenta normală a greutății și a forței
       aplicate. Contactul este unilateral; desprinderea de plan nu este modelată. */
    if (plane) N = Math.max(0, N - normalApplied);
    var spring = body.springK > 0 ? -body.springK * (body.s - (Number(body.springRestS) || 0)) : 0;
    var drive = body.mass * g * Math.sin(th) + applied + spring;
    return {
      g: g, th: th, plane: plane, N: N, contact: contact, drive: drive,
      appliedGeneralized: applied, springGeneralized: spring,
      appliedNormal: normalApplied,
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
      body.stopReaction = Math.abs(base.drive + body.friction);
      body.v = 0; body.a = 0; body.mode = 'blocked';
    }
  }

  function staticTensionRange(force, frictionMax, stop) {
    if (stop < 0) return { min: Math.max(0, force - frictionMax), max: Infinity };
    if (stop > 0) return { min: 0, max: force + frictionMax };
    return { min: Math.max(0, force - frictionMax), max: force + frictionMax };
  }

  function staticPairBody(body, force, frictionMax, tension, stop) {
    body.friction = clamp(tension - force, -frictionMax, frictionMax);
    body.stopReaction = stop < 0
      ? Math.max(0, tension - force - body.friction)
      : stop > 0 ? Math.max(0, force + body.friction - tension) : 0;
    body.v = 0;
    body.a = 0;
    body.tension = tension;
    body.mode = stop ? 'blocked' : 'static';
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
    if (L < string.L0 - 1e-5 || (L <= string.L0 + 1e-7 && bodyA.v + bodyB.v < -EPS_V)) {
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
      var stopA = activeStop(state, bodyA);
      var stopB = activeStop(state, bodyB);
      var rangeA = staticTensionRange(F1, R1s, stopA);
      var rangeB = staticTensionRange(F2, R2s, stopB);
      var lo = Math.max(rangeA.min, rangeB.min, 0);
      var hi = Math.min(rangeA.max, rangeB.max);
      if (lo <= hi + 1e-8) {
        var T = isFinite(hi) ? clamp((lo + hi) / 2, lo, hi) : lo;
        staticPairBody(bodyA, F1, R1s, T, stopA);
        staticPairBody(bodyB, F2, R2s, T, stopB);
        string.tension = T;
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

    /* Dacă accelerația taută împinge un corp într-un opritor, reacțiunea
       poate ține corpul, iar celălalt se mișcă independent cu firul slăbit. */
    var stopA = activeStop(state, bodyA);
    var stopB = activeStop(state, bodyB);
    var blockedA = (stopA < 0 && a < -EPS) || (stopA > 0 && a > EPS);
    var accelB = -a;
    var blockedB = (stopB < 0 && accelB < -EPS) || (stopB > 0 && accelB > EPS);
    if (blockedA || blockedB) {
      string.taut = false;
      string.tension = 0;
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
    var Uspring = body.springK > 0 ? 0.5 * body.springK * Math.pow(body.s - (Number(body.springRestS) || 0), 2) : 0;
    U += Uspring;
    var K = 0.5 * body.mass * body.v * body.v;
    body.K = K;
    body.U = U;
    body.Uspring = Uspring;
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
      b.a = 0; b.N = 0; b.friction = 0; b.tension = 0; b.stopReaction = 0; b.mode = 'rest';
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
    var lim = coordinateLimits(state, body);
    var duration = h;
    var stopsHere = false;

    /* Corpul se oprește exact la inversarea vitezei, dacă aceasta precede impactul. */
    if (v0 !== 0 && a * v0 < 0) {
      var tStop = -v0 / a;
      if (tStop <= h + 1e-12) {
        duration = Math.max(0, tStop);
        stopsHere = true;
      }
    }

    var sEnd = s0 + v0 * duration + 0.5 * a * duration * duration;
    var vEnd = v0 + a * duration;
    var bound = null;
    if (sEnd < lim.min - 1e-10 || (sEnd <= lim.min + 1e-10 && vEnd < 0)) bound = lim.min;
    else if (sEnd > lim.max + 1e-10 || (sEnd >= lim.max - 1e-10 && vEnd > 0)) bound = lim.max;

    if (bound != null) {
      var d = bound - s0;
      var tHit;
      if (Math.abs(a) < 1e-12) {
        tHit = Math.abs(v0) > 1e-12 ? d / v0 : 0;
      } else {
        var disc = v0 * v0 + 2 * a * d;
        var root = Math.sqrt(Math.max(0, disc));
        var r1 = (-v0 + root) / a;
        var r2 = (-v0 - root) / a;
        tHit = [r1, r2].filter(function (time) { return time >= -1e-10 && time <= duration + 1e-10; })
          .sort(function (x, y) { return x - y; })[0];
        if (!isFinite(tHit)) tHit = duration;
      }
      tHit = clamp(tHit, 0, duration);
      var vHit = v0 + a * tHit;
      var dsHit = bound - s0;
      body.s = bound;
      body.v = 0;
      body.a = 0;
      body.ds = dsHit;
      body.Wf = (body.Wf || 0) + (body.friction || 0) * dsHit;
      body.Wapplied = (body.Wapplied || 0) + baseFor(state, body).appliedGeneralized * dsHit;
      body.Wimpact = (body.Wimpact || 0) - 0.5 * body.mass * vHit * vHit;
      if (Math.abs(vHit) > 0.18) {
        pushEvent(state, { type: 'impact', bodyId: body.id, strength: Math.min(1, Math.abs(vHit) / 3) });
      }
      return { hit: true, time: tHit, side: bound === lim.min ? 'min' : 'max' };
    }

    var ds = v0 * duration + 0.5 * a * duration * duration;
    body.s = s0 + ds;
    body.v = stopsHere ? 0 : vEnd;
    if (stopsHere) body.a = 0;
    var travelled = ds;
    var fr = body.friction || 0;
    body.Wf = (body.Wf || 0) + fr * travelled;
    body.Wapplied = (body.Wapplied || 0) + baseFor(state, body).appliedGeneralized * travelled;
    body.ds = travelled;
    return { hit: false, stopped: stopsHere, time: duration };
  }

  function enforceString(state, string) {
    var A = findById(state.bodies, string.bodyA);
    var B = findById(state.bodies, string.bodyB);
    if (!A || !B || A.held || B.held) return;
    var L = A.s + B.s;
    var diff = L - string.L0;
    if (diff < -1e-7) {
      string.taut = false;
      string.tension = 0;
      return;
    }

    /* Firul poate trage, nu poate împinge: corectează numai extensia și
       respectă opritoarele de coordonată în aceeași proiecție. */
    var wA = 1 / A.mass, wB = 1 / B.mass;
    var sum = wA + wB;
    var limA = coordinateLimits(state, A);
    var limB = coordinateLimits(state, B);
    var moveA = Math.min(Math.max(0, A.s - limA.min), diff * wA / sum);
    var moveB = Math.min(Math.max(0, B.s - limB.min), diff - moveA);
    var left = diff - moveA - moveB;
    if (left > 1e-7) {
      moveA = Math.min(Math.max(0, A.s - limA.min), moveA + left);
      left = diff - moveA - moveB;
    }
    if (left > 1e-7) {
      string.taut = false;
      string.tension = 0;
      return;
    }
    if (diff > 0) {
      A.s -= moveA;
      B.s -= moveB;
    }
    var rel = A.v + B.v;
    if (rel > 1e-7) {
      var before = 0.5 * A.mass * A.v * A.v + 0.5 * B.mass * B.v * B.v;
      var stopA = activeStop(state, A);
      var stopB = activeStop(state, B);
      if ((stopA < 0 && B.v > 0) || (stopB < 0 && A.v > 0)) {
        /* La limita minimă, contactul poate echilibra impulsul firului și
           acesta oprește corpul care mărește lungimea până la prindere. */
        A.v = 0;
        B.v = 0;
      } else {
        var J = -rel / sum;
        A.v += J * wA;
        B.v += J * wB;
      }
      var after = 0.5 * A.mass * A.v * A.v + 0.5 * B.mass * B.v * B.v;
      var loss = Math.max(0, before - after);
      A.Wimpact = (A.Wimpact || 0) - loss * (A.mass / (A.mass + B.mass));
      B.Wimpact = (B.Wimpact || 0) - loss * (B.mass / (A.mass + B.mass));
      if (Math.abs(rel) > 0.25) {
        pushEvent(state, { type: 'taut', strength: Math.min(1, Math.abs(rel) / 3) });
      }
    } else if (rel < -1e-7) {
      string.taut = false;
      string.tension = 0;
      return;
    }
    string.taut = true;
  }

  function firstStopImpact(state, h) {
    var first = null;
    for (var i = 0; i < state.bodies.length; i++) {
      var body = state.bodies[i];
      var lim = coordinateLimits(state, body);
      if ((body.s <= lim.min + 1e-9 && body.v < -1e-9) || (body.s >= lim.max - 1e-9 && body.v > 1e-9)) {
        if (!first || first.time > 0) first = { body: body, time: 0 };
        continue;
      }
      var a = body.a || 0, duration = h;
      if (body.v !== 0 && a * body.v < 0) duration = Math.min(duration, -body.v / a);
      var end = body.s + body.v * duration + 0.5 * a * duration * duration;
      var endVelocity = body.v + a * duration;
      var bound = end < lim.min - 1e-10 || (end <= lim.min + 1e-10 && endVelocity < 0)
        ? lim.min
        : end > lim.max + 1e-10 || (end >= lim.max - 1e-10 && endVelocity > 0) ? lim.max : null;
      if (bound == null) continue;
      var d = bound - body.s, time;
      if (Math.abs(a) < 1e-12) time = Math.abs(body.v) > 1e-12 ? d / body.v : duration;
      else {
        var disc = body.v * body.v + 2 * a * d;
        if (disc < 0) continue;
        var root = Math.sqrt(disc);
        var roots = [(-body.v + root) / a, (-body.v - root) / a].filter(function (x) { return x >= -1e-10 && x <= duration + 1e-10; });
        if (!roots.length) continue;
        time = Math.min.apply(Math, roots);
      }
      time = clamp(time, 0, duration);
      if (!first || time < first.time) first = { body: body, time: time };
    }
    return first;
  }

  function firstVelocityTurn(state, h) {
    var first = null;
    for (var i = 0; i < state.bodies.length; i++) {
      var body = state.bodies[i];
      var a = body.a || 0;
      if (body.v === 0 || body.v * a >= 0) continue;
      var time = -body.v / a;
      if (time > 1e-9 && time <= h + 1e-10 && (!first || time < first.time)) first = { time: clamp(time, 0, h), kind: 'turn' };
    }
    return first;
  }

  function firstStringCatch(state, h) {
    var first = null;
    for (var i = 0; i < state.strings.length; i++) {
      var string = state.strings[i];
      var A = findById(state.bodies, string.bodyA);
      var B = findById(state.bodies, string.bodyB);
      if (!A || !B || A.held || B.held || string.taut) continue;
      var gap = string.L0 - A.s - B.s;
      if (gap <= 1e-8) continue;
      var v = A.v + B.v, a = (A.a || 0) + (B.a || 0);
      if (v <= 1e-10 && a <= 1e-10) continue;
      var roots = [];
      if (Math.abs(a) < 1e-12) {
        if (v > 1e-12) roots.push(gap / v);
      } else {
        var disc = v * v + 2 * a * gap;
        if (disc >= 0) {
          var root = Math.sqrt(disc);
          roots.push((-v + root) / a, (-v - root) / a);
        }
      }
      roots = roots.filter(function (time) {
        return time >= -1e-10 && time <= h + 1e-10 && v + a * time > 1e-9;
      });
      if (!roots.length) continue;
      var time = clamp(Math.min.apply(Math, roots), 0, h);
      if (!first || time < first.time) first = { string: string, time: time };
    }
    return first;
  }

  function substep(state, h, depth) {
    depth = depth || 0;
    evaluate(state);
    var impact = depth < 32 ? firstStopImpact(state, h) : null;
    var turn = depth < 32 ? firstVelocityTurn(state, h) : null;
    if (turn && (!impact || turn.time < impact.time)) impact = turn;
    var catchEvent = depth < 32 ? firstStringCatch(state, h) : null;
    if (catchEvent && (!impact || catchEvent.time < impact.time)) {
      var captureTime = catchEvent.time;
      for (var ci = 0; ci < state.bodies.length; ci++) integrateBody(state, state.bodies[ci], captureTime);
      state.t += captureTime;
      catchEvent.string.taut = true;
      enforceString(state, catchEvent.string);
      var afterCatch = h - captureTime;
      if (afterCatch > 1e-9) substep(state, afterCatch, depth + 1);
      else evaluate(state);
      return;
    }
    if (impact) {
      var stepToImpact = impact.time;
      var hitBodies = {};
      for (var pre = 0; pre < state.bodies.length; pre++) {
        var beforeBody = state.bodies[pre];
        hitBodies[beforeBody.id] = integrateBody(state, beforeBody, stepToImpact);
      }
      for (var si = 0; si < state.strings.length; si++) {
        var string = state.strings[si];
        if (impact.kind === 'turn') break;
        if (!string.taut) continue;
        var A = findById(state.bodies, string.bodyA);
        var B = findById(state.bodies, string.bodyB);
        if (!A || !B) continue;
        var hitA = hitBodies[A.id], hitB = hitBodies[B.id];
        if (hitA.hit && hitA.side === 'min' && B.v > 0) {
          B.Wimpact = (B.Wimpact || 0) - 0.5 * B.mass * B.v * B.v;
          B.v = 0;
          B.a = 0;
        } else if (hitB.hit && hitB.side === 'min' && A.v > 0) {
          A.Wimpact = (A.Wimpact || 0) - 0.5 * A.mass * A.v * A.v;
          A.v = 0;
          A.a = 0;
        }
      }
      state.t += stepToImpact;
      var remaining = h - stepToImpact;
      if (remaining > 1e-9) substep(state, remaining, depth + 1);
      else evaluate(state);
      return;
    }
    var i;
    var oldAccelerations = [];
    var hasSpring = false;
    for (i = 0; i < state.bodies.length; i++) {
      oldAccelerations[i] = state.bodies[i].a || 0;
      hasSpring = hasSpring || state.bodies[i].springK > 0;
    }
    for (i = 0; i < state.bodies.length; i++) integrateBody(state, state.bodies[i], h);
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      var A = findById(state.bodies, s.bodyA);
      var B = findById(state.bodies, s.bodyB);
      if (!A || !B) continue;
      if (s.taut || A.s + B.s >= s.L0 - 1e-7) enforceString(state, s);
    }
    state.t += h;
    if (hasSpring) {
      /* Velocity-Verlet correction for elastic motion reduces secular energy drift. */
      evaluate(state);
      for (i = 0; i < state.bodies.length; i++) {
        if (!state.bodies[i].held) state.bodies[i].v += 0.5 * (state.bodies[i].a - oldAccelerations[i]) * h;
      }
      evaluate(state);
    }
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
        K: 0, U: 0, E: 0, Wf: 0, Wimpact: 0, Wapplied: 0, P: 0,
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
        frictionMax: b.frictionMax, tension: b.tension, stopReaction: b.stopReaction || 0, mode: b.mode,
        K: en.K, U: en.U, E: en.E, Wf: b.Wf || 0, Wapplied: b.Wapplied || 0,
        P: P, held: !!b.held
      };
      result.system.K += en.K;
      result.system.U += en.U;
      result.system.E += en.E;
      result.system.Wf += b.Wf || 0;
      result.system.Wimpact += b.Wimpact || 0;
      result.system.Wapplied += b.Wapplied || 0;
      result.system.P += P;
      if (Math.abs(b.a) > Math.abs(result.system.a)) result.system.a = b.a;
      if (Math.abs(b.v) > 0.004) result.system.moving = true;
      if (b.mode !== 'static' && b.mode !== 'rest' && b.mode !== 'blocked') result.system.static = false;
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
      b.Wimpact = 0;
      b.Wapplied = 0;
    }
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      var A = findById(state.bodies, s.bodyA);
      var B = findById(state.bodies, s.bodyB);
      if (A && B && (typeof s.L0 !== 'number' || !isFinite(s.L0))) s.L0 = A.s + B.s;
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
      b.Wimpact = 0;
      b.Wapplied = 0;
      b.a = 0;
    }
    for (i = 0; i < state.strings.length; i++) {
      var s = state.strings[i];
      var A = findById(state.bodies, s.bodyA);
      var B = findById(state.bodies, s.bodyB);
      if (A && B && (typeof s.L0 !== 'number' || !isFinite(s.L0))) {
        s.L0 = (typeof A.s0 === 'number' ? A.s0 : A.s) + (typeof B.s0 === 'number' ? B.s0 : B.s);
      }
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
