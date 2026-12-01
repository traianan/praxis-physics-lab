// Constante și funcții pentru lecția „Luna: faze și maree”.
// Valori: NASA Moon/Earth/Sun Fact Sheets, IERS, Lunar Laser Ranging (Williams & Boggs).
import { DEG, MOON, ORBIT, EARTH, clamp } from './astro.js';

export { MOON };

export const LUNA = {
  M: 7.342e22, // kg
  GM: 4.9028e12, // m³/s²
  e: 0.0549, // excentricitatea medie a orbitei
  recession: 3.8, // cm/an (măsurat prin laser din 1969)
  massRatio: 81.3, // M_Pământ / M_Lună
};
export const M_EARTH = 5.9722e24; // kg
export const GM_SUN = 1.32712440018e20; // m³/s²
export const R_EARTH = EARTH.Rmean; // km

// Accelerația mareică maximă (pe axa care unește centrele): a = 2GMR/d³
export const tidalAcc = (GM, dKm, RKm = R_EARTH) => (2 * GM * RKm * 1000) / (dKm * 1000) ** 3;
export const A_TIDE_MOON = tidalAcc(LUNA.GM, MOON.mean); // ≈ 1,10·10⁻⁶ m/s²
export const A_TIDE_SUN = tidalAcc(GM_SUN, ORBIT.a); // ≈ 0,505·10⁻⁶ m/s²
export const SUN_MOON_RATIO = A_TIDE_SUN / A_TIDE_MOON; // ≈ 0,46

// Ziua lunară (intervalul dintre două treceri ale Lunii la meridian) și perioada mareei semidiurne
export const LUNAR_DAY_H = 24 / (1 - 1 / MOON.synodic); // ≈ 24,84 h
export const TIDE_PERIOD_H = LUNAR_DAY_H / 2; // ≈ 12,42 h

// Mareea de echilibru (Newton): h = K·(3cos²z − 1)/2, K = (M_L/M_P)(R/d)³R ≈ 0,36 m
export const K_TIDE = (LUNA.M / M_EARTH) * (R_EARTH / MOON.mean) ** 3 * R_EARTH * 1000;
export const P2 = (cosz) => (3 * cosz * cosz - 1) / 2;

// cos z pentru un loc de latitudine φ, astru cu declinația δ și unghiul orar H (grade)
export const cosZenith = (lat, dec, H) =>
  Math.sin(lat * DEG) * Math.sin(dec * DEG) + Math.cos(lat * DEG) * Math.cos(dec * DEG) * Math.cos(H * DEG);

// Elongația E (0 = Lună nouă, 180 = Lună plină) → fracția iluminată
export const illum = (E) => (1 - Math.cos(E * DEG)) / 2;
export const ageFromE = (E) => (((E % 360) + 360) % 360) / 360 * MOON.synodic;

export const PHASES = [
  { E: 0, name: 'Lună nouă', short: 'Nouă' },
  { E: 45, name: 'Semilună în creștere', short: 'Crai nou' },
  { E: 90, name: 'Primul pătrar', short: 'Primul pătrar' },
  { E: 135, name: 'Lună gibboasă în creștere', short: 'Gibboasă' },
  { E: 180, name: 'Lună plină', short: 'Plină' },
  { E: 225, name: 'Lună gibboasă în descreștere', short: 'Gibboasă' },
  { E: 270, name: 'Ultimul pătrar', short: 'Ultimul pătrar' },
  { E: 315, name: 'Semilună în descreștere', short: 'Semilună' },
];

export function phaseName(E) {
  const e = ((E % 360) + 360) % 360;
  const near = (x) => Math.abs(((e - x + 540) % 360) - 180) < 6.1; // ±0,5 zile în jurul fazelor principale
  if (near(0)) return PHASES[0].name;
  if (near(90)) return PHASES[2].name;
  if (near(180)) return PHASES[4].name;
  if (near(270)) return PHASES[6].name;
  if (e < 90) return PHASES[1].name;
  if (e < 180) return PHASES[3].name;
  if (e < 270) return PHASES[5].name;
  return PHASES[7].name;
}

// Amplitudinea relativă a mareei (Lună = 1) când Soarele și Luna sunt la elongația E
export const springNeap = (E, s = SUN_MOON_RATIO) => Math.sqrt(1 + s * s + 2 * s * Math.cos(2 * E * DEG));

// Diametrul aparent al Lunii (minute de arc) la distanța d (km, de la centrul Pământului)
export const moonDiam = (d) => ((2 * MOON.R) / d) * 3437.75;

// Librația optică simplificată (grade) după t zile: longitudine (excentricitate) și latitudine (înclinarea axei)
export function libration(t) {
  const M = (2 * Math.PI * t) / MOON.anomalistic;
  const F = (2 * Math.PI * t) / MOON.draconic;
  return {
    lon: 2 * LUNA.e * Math.sin(M) / DEG * 1.0, // ≈ ±6,3° (cu termenii de ordin superior ajunge la ±7,9°)
    lat: 6.68 * Math.sin(F),
    dist: MOON.mean * (1 - LUNA.e * Math.cos(M)),
  };
}

export { clamp };
