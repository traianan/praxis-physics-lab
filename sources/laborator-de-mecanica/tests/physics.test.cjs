/* Verificări analitice pentru motorul fizic și preseturi.
   Rulează cu: node --test tests/physics.test.cjs
   Fișierele din js/ sunt scripturi clasice care se atașează pe globalThis. */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/physics.js');
require('../js/presets.js');

const P = globalThis.MecanicaPhysics;
const PR = globalThis.MecanicaPresets;

function close(actual, expected, tolerance, label) {
  const delta = Math.abs(actual - expected);
  assert.ok(delta <= tolerance,
    `${label}: așteptat ${expected}, obținut ${actual} (diferență ${delta})`);
}

function body(state, id) {
  const found = P.findById(state.bodies, id);
  assert.ok(found, `corpul ${id} există`);
  return found;
}

function run(state, seconds, step) {
  const h = step || 0.01;
  const steps = Math.round(seconds / h);
  for (let i = 0; i < steps; i += 1) P.advance(state, h);
  return P.measure(state);
}

test('plan ideal 30°: accelerația g·sinθ și energia mecanică se conservă', () => {
  const state = PR.get('ideal');
  let m = P.measure(state);
  const a = body(state, 'b1');
  close(a.a, 9.81 * Math.sin(Math.PI / 6), 1e-9, 'accelerație');
  close(a.N, 2 * 9.81 * Math.cos(Math.PI / 6), 1e-9, 'reacțiune normală');
  close(a.friction, 0, 1e-12, 'frecare');

  const E0 = m.system.E;
  const s0 = a.s;
  m = run(state, 0.5);
  close(a.v, a.a * 0.5, 1e-9, 'viteză după 0,5 s');
  close(a.s - s0, 0.5 * a.a * 0.25, 1e-9, 'distanță după 0,5 s');
  close(m.system.E, E0, 1e-9, 'energia totală');
  close(m.system.Wf, 0, 1e-12, 'lucrul frecării');
});

test('plan cu frecare lemn–lemn la 30°: a = 3,206 m/s² și bilanț energetic', () => {
  const state = PR.get('incline');
  let m = P.measure(state);
  const a = body(state, 'b1');
  close(a.a, 3.2059, 5e-4, 'accelerație');
  close(Math.abs(a.friction), 0.2 * a.N, 1e-9, 'frecare cinetică μk·N');

  const E0 = m.system.E;
  m = run(state, 0.3);
  close(a.v, a.a * 0.3, 1e-9, 'viteză după 0,3 s');
  close(E0 - m.system.E, -m.system.Wf, 1e-9, 'energie pierdută = lucru frecare');
});

test('scripete Atwood: a = 1,962 m/s², T = 23,544 N, fir inextensibil', () => {
  const state = PR.get('atwood');
  const m = P.measure(state);
  const A = body(state, 'b1');
  const B = body(state, 'b2');
  close(A.a, 1.962, 1e-9, 'accelerația corpului A');
  close(B.a, -1.962, 1e-9, 'accelerația corpului B');
  close(A.tension, 23.544, 1e-9, 'tensiunea în fir');
  close(m.system.T, 23.544, 1e-9, 'tensiunea sistemului');

  run(state, 0.5);
  close(A.v, 0.981, 1e-9, 'viteza lui A');
  close(B.v, -0.981, 1e-9, 'viteza lui B');
  close(A.s + B.s, state.strings[0].L0, 1e-7, 'lungimea firului');
});

test('plan înclinat cu scripete: a ≈ 1,603 m/s², T ≈ 16,414 N', () => {
  const state = PR.get('incline-pulley');
  const m = P.measure(state);
  const A = body(state, 'b1');
  const B = body(state, 'b2');
  close(A.a, -1.6029, 5e-4, 'accelerația pe plan');
  close(B.a, 1.6029, 5e-4, 'accelerația corpului suspendat');
  close(A.tension, 16.4141, 5e-4, 'tensiunea');
  close(m.system.T, 16.4141, 5e-4, 'tensiunea sistemului');
});

test('masă orizontală cu scripete: a = 2,747 m/s², T = 5,651 N', () => {
  const state = PR.get('table-pulley');
  const A = body(state, 'b1');
  const B = body(state, 'b2');
  close(A.a, -2.7468, 5e-4, 'accelerația pe masă');
  close(B.a, 2.7468, 5e-4, 'accelerația corpului suspendat');
  close(A.tension, 5.6506, 5e-4, 'tensiunea');

  const m0 = P.measure(state);
  const m1 = run(state, 0.4);
  const expected = (0.8 * 9.81 - 0.2 * 1.2 * 9.81) / (1.2 + 0.8);
  close(Math.abs(m1.system.a), expected, 1e-3, 'accelerația sistemului');
  assert.ok(m1.system.K > m0.system.K, 'energia cinetică crește');
});

test('frecare statică: sistemul rămâne în repaus, T = 14,715 N', () => {
  const state = PR.get('static-hold');
  const m = P.measure(state);
  const A = body(state, 'b1');
  const B = body(state, 'b2');
  close(m.system.T, 14.715, 1e-9, 'tensiunea');
  close(A.a, 0, 1e-12, 'accelerația pe plan');
  close(B.a, 0, 1e-12, 'accelerația corpului suspendat');
  close(Math.abs(A.friction), 4.905, 1e-9, 'frecare statică pe plan');
  assert.equal(A.mode, 'static');
  assert.equal(B.mode, 'static');

  const sA = A.s;
  const sB = B.s;
  run(state, 1);
  close(A.s, sA, 1e-12, 'poziția pe plan neschimbată');
  close(B.s, sB, 1e-12, 'poziția suspendată neschimbată');
  close(A.v, 0, 1e-12, 'viteza rămâne zero');
});

test('urcare pe plan: se oprește după ≈ 1,539 m și rămâne în repaus', () => {
  const state = PR.get('uphill');
  const A = body(state, 'b1');
  const s0 = A.s;
  let min = A.s;
  for (let i = 0; i < 40; i += 1) {
    P.advance(state, 0.05);
    if (A.s < min) min = A.s;
  }
  close(s0 - min, 1.5388, 2e-3, 'distanța de oprire');
  close(A.v, 0, 1e-9, 'viteza după oprire');
  close(A.a, 0, 1e-9, 'accelerația după oprire');
  const sStop = A.s;
  run(state, 1);
  close(A.s, sStop, 1e-12, 'rămâne pe loc după oprire');
});

test('gravitația Lunii și a planetei Marte se aplică corect', () => {
  const moon = PR.get('ideal');
  moon.settings.gravity = 'moon';
  P.syncInitial(moon);
  close(body(moon, 'b1').a, 1.62 * 0.5, 1e-9, 'accelerația pe Lună');

  const mars = PR.get('ideal');
  mars.settings.gravity = 'mars';
  P.syncInitial(mars);
  close(body(mars, 'b1').a, 3.71 * 0.5, 1e-9, 'accelerația pe Marte');
});

test('oprirea la capătul planului și reluarea din repaus sunt stabile', () => {
  const state = PR.get('ideal');
  const A = body(state, 'b1');
  const lim = P.coordinateLimits(state, A);
  run(state, 3);
  close(A.s, lim.max, 1e-9, 'corpul se oprește la capăt');
  close(A.v, 0, 1e-12, 'viteza la capăt');
  close(A.a, 0, 1e-12, 'accelerația la capăt');

  P.reset(state);
  close(state.t, 0, 1e-12, 'timpul revine la zero');
  close(A.s, A.s0, 1e-12, 'poziția revine la cea inițială');
  const m = P.measure(state);
  assert.equal(m.system.moving, false);
});
