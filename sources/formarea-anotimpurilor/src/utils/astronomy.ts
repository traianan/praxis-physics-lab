import { AstronomicalSnapshot } from '../types/lesson';

export const AXIAL_TILT_DEG = 23.439291; // 23° 26' 21"
export const AXIAL_TILT_RAD = (AXIAL_TILT_DEG * Math.PI) / 180;
export const ORBIT_ECCENTRICITY = 0.0167086;
export const MEAN_DISTANCE_KM = 149_597_870.7;
export const SOLAR_CONSTANT_1AU = 1361; // W/m^2
export const MEAN_ORBITAL_SPEED_KMS = 29.7847;

// Key astronomical day numbers (non-leap reference year, 365 days)
// Jan 1 = 1, Jan 3 = 3 (Perihelion), Mar 20 = 79 (Vernal Equinox),
// Jun 21 = 172 (Summer Solstice), Jul 4 = 185 (Aphelion),
// Sep 22 = 265 (Autumnal Equinox), Dec 21 = 355 (Winter Solstice)
export const KEY_DATES = [
  { id: 'perihelion', day: 3, label: '3 ianuarie', title: 'Periheliu', short: '3 ian' },
  { id: 'vernal', day: 79, label: '20 martie', title: 'Echinocțiul de primăvară', short: '20 mar' },
  { id: 'summer', day: 172, label: '21 iunie', title: 'Solstițiul de vară', short: '21 iun' },
  { id: 'aphelion', day: 185, label: '4 iulie', title: 'Afeliu', short: '4 iul' },
  { id: 'autumnal', day: 265, label: '22 septembrie', title: 'Echinocțiul de toamnă', short: '22 sep' },
  { id: 'winter', day: 355, label: '21 decembrie', title: 'Solstițiul de iarnă', short: '21 dec' },
] as const;

const MONTHS_RO = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
];

const MONTHS_SHORT_RO = [
  'ian',
  'feb',
  'mar',
  'apr',
  'mai',
  'iun',
  'iul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function dayOfYearToDate(dayOfYear: number): {
  day: number;
  monthIndex: number;
  dateLabel: string;
  shortDate: string;
} {
  let d = Math.round(dayOfYear);
  while (d < 1) d += 365;
  while (d > 365) d -= 365;

  let remaining = d;
  for (let m = 0; m < 12; m++) {
    if (remaining <= MONTH_DAYS[m]) {
      return {
        day: remaining,
        monthIndex: m,
        dateLabel: `${remaining} ${MONTHS_RO[m]}`,
        shortDate: `${remaining} ${MONTHS_SHORT_RO[m]}`,
      };
    }
    remaining -= MONTH_DAYS[m];
  }
  return {
    day: 31,
    monthIndex: 11,
    dateLabel: '31 decembrie',
    shortDate: '31 dec',
  };
}

export function formatDegMin(deg: number, showSign = false): string {
  const sign = deg < 0 ? '−' : showSign && deg > 0 ? '+' : '';
  const abs = Math.abs(deg);
  let d = Math.floor(abs);
  let m = Math.round((abs - d) * 60);
  if (m === 60) {
    d += 1;
    m = 0;
  }
  return `${sign}${d}°${m.toString().padStart(2, '0')}′`;
}

export function formatHoursToHM(hours: number): string {
  if (hours <= 0.001) return '0 h 00 min';
  if (hours >= 23.999) return '24 h 00 min';
  let h = Math.floor(hours);
  let m = Math.round((hours - h) * 60);
  if (m === 60) {
    h += 1;
    m = 0;
  }
  return `${h} h ${m.toString().padStart(2, '0')} min`;
}

export function computeAstronomy(dayOfYear: number, latitudeDeg: number): AstronomicalSnapshot {
  const normalizedDay = ((dayOfYear - 1) % 365 + 365) % 365 + 1;
  const { monthIndex, dateLabel, shortDate } = dayOfYearToDate(normalizedDay);

  // Mean anomaly from Perihelion (approx Day 3 = Jan 3)
  const M_rad = ((2 * Math.PI) / 365.2422) * (normalizedDay - 3);
  const e = ORBIT_ECCENTRICITY;

  // Equation of center (first 2 terms of Keplerian expansion)
  const equationOfCenter =
    (2 * e - (e * e * e) / 4) * Math.sin(M_rad) +
    (5 / 4) * e * e * Math.sin(2 * M_rad);

  const trueAnomalyRad = M_rad + equationOfCenter;

  // Perihelion ecliptic longitude of Earth ~ 102.94° -> Solar longitude at perihelion ~ 282.94°
  // Calibrated so Day 79 (March 20) corresponds precisely to solar ecliptic longitude λ = 0°
  const perihelionSolarLonDeg = 283.3;
  let eclipticLongitudeDeg =
    (perihelionSolarLonDeg + (trueAnomalyRad * 180) / Math.PI) % 360;
  if (eclipticLongitudeDeg < 0) eclipticLongitudeDeg += 360;

  // Fine calibration around vernal equinox (day 79 -> λ = 0°)
  const lambdaRad = (eclipticLongitudeDeg * Math.PI) / 180;

  // Solar declination δ = arcsin(sin(ε) * sin(λ))
  const sinDecl = Math.sin(AXIAL_TILT_RAD) * Math.sin(lambdaRad);
  const declRad = Math.asin(Math.max(-1, Math.min(1, sinDecl)));
  const solarDeclinationDeg = (declRad * 180) / Math.PI;

  // Earth-Sun distance in AU
  const distanceAU = (1 - e * e) / (1 + e * Math.cos(trueAnomalyRad));
  const distanceMillionKm = (distanceAU * MEAN_DISTANCE_KM) / 1_000_000;

  // Vis-viva equation for orbital speed: v = v_mean * sqrt(2/r - 1)
  const orbitalSpeedKmS = MEAN_ORBITAL_SPEED_KMS * Math.sqrt(2 / distanceAU - 1);

  // Top-of-atmosphere solar constant scaled by 1/r^2
  const solarConstantWm2 = SOLAR_CONSTANT_1AU / (distanceAU * distanceAU);

  // Season determination based on astronomical ecliptic longitude λ
  let seasonNorth = 'Primăvară';
  let seasonSouth = 'Toamnă';
  if (eclipticLongitudeDeg >= 0 && eclipticLongitudeDeg < 90) {
    seasonNorth = 'Primăvară';
    seasonSouth = 'Toamnă';
  } else if (eclipticLongitudeDeg >= 90 && eclipticLongitudeDeg < 180) {
    seasonNorth = 'Vară';
    seasonSouth = 'Iarnă';
  } else if (eclipticLongitudeDeg >= 180 && eclipticLongitudeDeg < 270) {
    seasonNorth = 'Toamnă';
    seasonSouth = 'Primăvară';
  } else {
    seasonNorth = 'Iarnă';
    seasonSouth = 'Vară';
  }

  // Check proximity to key astronomical events (within +/- 1.5 days)
  let astronomicalEvent: string | null = null;
  if (Math.abs(normalizedDay - 3) <= 1.2) astronomicalEvent = 'Periheliu (distanță minimă)';
  else if (Math.abs(normalizedDay - 79) <= 1.2) astronomicalEvent = 'Echinocțiul de primăvară';
  else if (Math.abs(normalizedDay - 172) <= 1.2) astronomicalEvent = 'Solstițiul de vară';
  else if (Math.abs(normalizedDay - 185) <= 1.2) astronomicalEvent = 'Afeliu (distanță maximă)';
  else if (Math.abs(normalizedDay - 265) <= 1.2) astronomicalEvent = 'Echinocțiul de toamnă';
  else if (Math.abs(normalizedDay - 355) <= 1.2) astronomicalEvent = 'Solstițiul de iarnă';

  // Solar noon altitude at selected latitude
  const rawAltitude = 90 - Math.abs(latitudeDeg - solarDeclinationDeg);
  const solarAltitudeDeg = Math.max(0, rawAltitude);
  const altRad = (solarAltitudeDeg * Math.PI) / 180;

  // Geometric irradiance on a horizontal plane at the top of the atmosphere.
  // It excludes atmospheric attenuation, clouds, and terrain shading.
  const topOfAtmosphereIrradianceWm2 = solarAltitudeDeg > 0 ? solarConstantWm2 * Math.sin(altRad) : 0;
  const beamFootprintRatio = solarAltitudeDeg > 2 ? 1 / Math.sin(altRad) : 30;

  // Day length calculation
  const latRad = (latitudeDeg * Math.PI) / 180;
  const cosH0 = -Math.tan(latRad) * Math.tan(declRad);

  let dayLengthHours = 12;
  let polarState: 'normal' | 'polar_day' | 'polar_night' = 'normal';

  if (cosH0 <= -1) {
    dayLengthHours = 24;
    polarState = 'polar_day';
  } else if (cosH0 >= 1) {
    dayLengthHours = 0;
    polarState = 'polar_night';
  } else {
    const H0 = Math.acos(cosH0);
    dayLengthHours = (24 / Math.PI) * H0;
  }

  let subsolarLabel = 'Emisfera Nordică';
  if (Math.abs(solarDeclinationDeg) < 0.8) {
    subsolarLabel = 'Deasupra Ecuatorului (0°)';
  } else if (solarDeclinationDeg > 22.8) {
    subsolarLabel = 'Tropicul Racului (23°26′ N)';
  } else if (solarDeclinationDeg < -22.8) {
    subsolarLabel = 'Tropicul Capricornului (23°26′ S)';
  } else if (solarDeclinationDeg > 0) {
    subsolarLabel = `${formatDegMin(solarDeclinationDeg)} lat. N`;
  } else {
    subsolarLabel = `${formatDegMin(Math.abs(solarDeclinationDeg))} lat. S`;
  }

  return {
    dayOfYear: normalizedDay,
    dateLabel,
    shortDate,
    monthIndex,
    eclipticLongitudeDeg,
    solarDeclinationDeg,
    distanceAU,
    distanceMillionKm,
    orbitalSpeedKmS,
    solarConstantWm2,
    seasonNorth,
    seasonSouth,
    astronomicalEvent,
    solarAltitudeDeg,
    topOfAtmosphereIrradianceWm2,
    beamFootprintRatio,
    dayLengthHours,
    nightLengthHours: 24 - dayLengthHours,
    polarState,
    subsolarLabel,
  };
}
