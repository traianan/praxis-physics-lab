// Constante și funcții astronomice folosite în lecție.
// Valori: IERS / IAU 2015 / NASA Earth Fact Sheet / WGS-84.

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const EARTH = {
  Req: 6378.137, // km, raza ecuatorială (WGS-84)
  Rpol: 6356.752, // km, raza polară
  Rmean: 6371.0,
  flattening: 1 / 298.257,
  siderealDay: 86164.0905, // s = 23 h 56 min 4,09 s
  solarDay: 86400,
  omega: 7.2921159e-5, // rad/s
  tilt: 23.4393, // grade (oblicitatea ecliptică, epoca J2000)
  gEq: 9.7803, // m/s²
  gPole: 9.8322,
};

export const ORBIT = {
  a: 149597870.7, // km, 1 UA
  e: 0.0167086,
  periKm: 147.098e6,
  apheKm: 152.098e6,
  Tsid: 365.256363, // zile (an sideral)
  Ttrop: 365.24219, // zile (an tropic)
  Tanom: 365.259636, // zile (an anomalistic)
  GMsun: 1.32712440018e11, // km³/s²
  periDoy: 2.7, // periheliul ≈ 3 ianuarie
  lonPeri: 102.94, // longitudinea periheliului Pământului (grade)
};

export const MOON = {
  R: 1737.4,
  perigee: 356500,
  apogee: 406700,
  mean: 384400,
  incl: 5.145,
  synodic: 29.530589,
  sidereal: 27.321661,
  draconic: 27.212221,
  anomalistic: 27.554550,
};

export const SUN = { R: 696000 };

export const vEquator = (2 * Math.PI * EARTH.Req * 1000) / EARTH.siderealDay; // ≈ 465,1 m/s

export function solveKepler(M, e) {
  let E = M;
  for (let i = 0; i < 10; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

// Poziția Pământului pe orbită pentru o zi a anului (0 = 1 ian, 00:00)
export function orbitState(doy, e = ORBIT.e) {
  const M = (2 * Math.PI * (doy - ORBIT.periDoy)) / ORBIT.Tanom;
  const E = solveKepler(M, e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = ORBIT.a * (1 - e * Math.cos(E));
  const v = Math.sqrt(ORBIT.GMsun * (2 / r - 1 / ORBIT.a));
  const lambdaSun = norm360(nu * RAD + ORBIT.lonPeri + 180); // longitudinea ecliptică a Soarelui
  const decl = Math.asin(Math.sin(EARTH.tilt * DEG) * Math.sin(lambdaSun * DEG)) * RAD;
  return { M, E, nu, r, v, lambdaSun, decl, helioLon: norm360(lambdaSun + 180) };
}

// Ziua anului în care Soarele atinge longitudinea dată (căutare numerică)
export function doyForSunLon(lon) {
  let best = 0, bestErr = 1e9;
  for (let d = 0; d < 366; d += 0.05) {
    const err = Math.abs(angDiff(orbitState(d).lambdaSun, lon));
    if (err < bestErr) { bestErr = err; best = d; }
  }
  return best;
}

export const norm360 = (x) => ((x % 360) + 360) % 360;
export const angDiff = (a, b) => ((a - b + 540) % 360) - 180;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;

export const declination = (doy) => orbitState(doy).decl;

// Durata zilei (ore), fără refracție atmosferică
export function dayLength(latDeg, declDeg) {
  const x = -Math.tan(latDeg * DEG) * Math.tan(declDeg * DEG);
  if (x <= -1) return 24;
  if (x >= 1) return 0;
  return (2 * Math.acos(x) * RAD) / 15;
}

export const noonAltitude = (latDeg, declDeg) => 90 - Math.abs(latDeg - declDeg);

// Punctul subsolar (fără ecuația timpului)
export function subsolar(doy, utcHours) {
  return { lon: norm180(-15 * (utcHours - 12)), lat: declination(doy) };
}
export const norm180 = (x) => ((((x + 180) % 360) + 360) % 360) - 180;

const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
const MONTHS_LONG = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function fmtDate(doy, long = false) {
  let d = Math.floor(norm(doy, 365));
  let m = 0;
  while (d >= MDAYS[m]) { d -= MDAYS[m]; m++; }
  if (globalThis.PraxisI18n?.language === 'en') {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, m, d + 1)));
  }
  return `${d + 1} ${(long ? MONTHS_LONG : MONTHS)[m]}`;
}
const norm = (x, n) => ((x % n) + n) % n;

export function dateToDoy(month, day) {
  let s = 0;
  for (let i = 0; i < month - 1; i++) s += MDAYS[i];
  return s + day - 1;
}

export function fmtHM(hours) {
  const h = norm(hours, 24);
  let hh = Math.floor(h);
  let mm = Math.round((h - hh) * 60);
  if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function fmtDuration(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m === 60 ? `${h + 1} h 00 min` : `${h} h ${String(m).padStart(2, '0')} min`;
}

// Număr în format românesc
export function nf(x, digits = 2) {
  return x.toLocaleString(globalThis.PraxisI18n?.locale || 'ro-RO', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// Aria de suprapunere a două discuri (raze r1, r2, distanța d între centre)
export function overlapArea(r1, r2, d) {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  const c = 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  return a + b - c;
}

export const SEASON_POINTS = [
  { lon: 0, name: 'Echinocțiul de primăvară', short: 'Echinocțiu (martie)' },
  { lon: 90, name: 'Solstițiul de vară', short: 'Solstițiu (iunie)' },
  { lon: 180, name: 'Echinocțiul de toamnă', short: 'Echinocțiu (sept.)' },
  { lon: 270, name: 'Solstițiul de iarnă', short: 'Solstițiu (dec.)' },
];

export function seasonNH(lambdaSun) {
  if (lambdaSun < 90) return 'primăvară';
  if (lambdaSun < 180) return 'vară';
  if (lambdaSun < 270) return 'toamnă';
  return 'iarnă';
}
