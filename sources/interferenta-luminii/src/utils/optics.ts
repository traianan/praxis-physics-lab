// Optical physics engine & CSV/JSON export helpers

export interface RGB {
  r: number;
  g: number;
  b: number;
}

/**
 * Converts a visible light wavelength (380 - 750 nm) into an approximate RGB color.
 */
export function wavelengthToRGB(wavelengthNm: number): RGB {
  const w = Math.max(380, Math.min(750, wavelengthNm));
  let r = 0;
  let g = 0;
  let b = 0;

  if (w >= 380 && w < 440) {
    r = -(w - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (w >= 440 && w < 490) {
    r = 0;
    g = (w - 440) / (490 - 440);
    b = 1;
  } else if (w >= 490 && w < 510) {
    r = 0;
    g = 1;
    b = -(w - 510) / (510 - 490);
  } else if (w >= 510 && w < 580) {
    r = (w - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (w >= 580 && w < 645) {
    r = 1;
    g = -(w - 645) / (645 - 580);
    b = 0;
  } else if (w >= 645 && w <= 750) {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1;
  if (w >= 380 && w < 420) {
    factor = 0.3 + (0.7 * (w - 380)) / (420 - 380);
  } else if (w >= 700 && w <= 750) {
    factor = 0.3 + (0.7 * (750 - w)) / (750 - 700);
  }

  const gamma = 0.8;
  const adjust = (c: number) => (c === 0 ? 0 : Math.round(255 * Math.pow(c * factor, gamma)));
  return { r: adjust(r), g: adjust(g), b: adjust(b) };
}

export function wavelengthToCss(wavelengthNm: number, alpha = 1): string {
  const { r, g, b } = wavelengthToRGB(wavelengthNm);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getSpectralBandName(wavelengthNm: number): string {
  if (wavelengthNm < 440) return 'Violet';
  if (wavelengthNm < 490) return 'Albastru';
  if (wavelengthNm < 515) return 'Cyan / Verde-albăstrui';
  if (wavelengthNm < 570) return 'Verde';
  if (wavelengthNm < 595) return 'Galben';
  if (wavelengthNm < 630) return 'Portocaliu';
  return 'Roșu';
}

export interface YoungParams {
  wavelengthNm: number; // λ0 in nm (vacuum)
  slitDistanceMm: number; // a in mm
  screenDistanceM: number; // D in m
  mediumIndex: number; // n
  hasPlate: boolean; // transparent plate in front of S1
  plateThicknessUm: number; // e in μm
  plateIndex: number; // n_plate
  whiteLight: boolean;
}

export interface YoungPointMetrics {
  xMm: number;
  opticalPathDiffNm: number; // δ in nm
  phaseDiffRad: number; // Δφ in radians
  relativeIntensity: number; // I / Imax in [0, 1]
  amplitudeRatio: number; // A / Amax in [0, 1]
  orderK: number; // δ / λ0
  stateLabel: 'Maxim constructiv' | 'Minim distructiv' | 'Intermediar';
}

export function computeFringeSpacingMm(params: YoungParams): number {
  // i = (λ0 / n) * (D / a)
  // λ0 in nm = 1e-6 mm; D in m = 1e3 mm; a in mm
  const lambdaMm = (params.wavelengthNm * 1e-6) / params.mediumIndex;
  const dMm = params.screenDistanceM * 1000;
  return (lambdaMm * dMm) / params.slitDistanceMm;
}

export function computePlateShiftMm(params: YoungParams): number {
  if (!params.hasPlate) return 0;
  // Δ_k = (n_plate - n_medium) * e * D / (n_medium * a)
  // Note: if medium is n, effective optical path added by plate replacing medium is (n_plate - n_medium) * e
  const eMm = params.plateThicknessUm * 1e-3;
  const dMm = params.screenDistanceM * 1000;
  return ((params.plateIndex - params.mediumIndex) * eMm * dMm) /
    (params.mediumIndex * params.slitDistanceMm);
}

export function evaluateYoungAtX(params: YoungParams, xMm: number): YoungPointMetrics {
  const dMm = params.screenDistanceM * 1000;
  // Geometric path difference d = a * x / D (in mm -> convert to nm by * 1e6)
  const geomDiffNm = ((params.slitDistanceMm * xMm) / dMm) * 1e6;
  const plateShiftNm = params.hasPlate
    ? (params.plateIndex - params.mediumIndex) * params.plateThicknessUm * 1000
    : 0;
  const opticalPathDiffNm = params.mediumIndex * geomDiffNm - plateShiftNm;

  const orderK = opticalPathDiffNm / params.wavelengthNm;
  const phaseDiffRad = (2 * Math.PI * opticalPathDiffNm) / params.wavelengthNm;
  const cosVal = Math.cos(phaseDiffRad / 2);
  const relativeIntensity = cosVal * cosVal;
  const amplitudeRatio = Math.abs(cosVal);

  let stateLabel: YoungPointMetrics['stateLabel'] = 'Intermediar';
  if (relativeIntensity >= 0.92) stateLabel = 'Maxim constructiv';
  else if (relativeIntensity <= 0.08) stateLabel = 'Minim distructiv';

  return {
    xMm,
    opticalPathDiffNm,
    phaseDiffRad,
    relativeIntensity,
    amplitudeRatio,
    orderK,
    stateLabel,
  };
}

const WHITE_LIGHT_BANDS = [420, 455, 495, 535, 575, 610, 655];

export function evaluateWhiteLightRGBAtX(params: YoungParams, xMm: number): RGB {
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  const dMm = params.screenDistanceM * 1000;
  const geomDiffNm = ((params.slitDistanceMm * xMm) / dMm) * 1e6;
  const plateShiftNm = params.hasPlate
    ? (params.plateIndex - params.mediumIndex) * params.plateThicknessUm * 1000
    : 0;
  const deltaNm = params.mediumIndex * geomDiffNm - plateShiftNm;

  for (const wl of WHITE_LIGHT_BANDS) {
    const c = Math.cos((Math.PI * deltaNm) / wl);
    const intensity = c * c;
    const rgb = wavelengthToRGB(wl);
    sumR += rgb.r * intensity;
    sumG += rgb.g * intensity;
    sumB += rgb.b * intensity;
  }

  const scale = 2.1 / WHITE_LIGHT_BANDS.length;
  return {
    r: Math.min(255, Math.round(sumR * scale)),
    g: Math.min(255, Math.round(sumG * scale)),
    b: Math.min(255, Math.round(sumB * scale)),
  };
}

export function computeParallelPlateDeltaNm(
  thicknessNm: number,
  plateIndex: number,
  incidenceDeg: number,
  wavelengthNm: number
): { deltaNm: number; refractionDeg: number; intensityRatio: number; state: string } {
  const iRad = (incidenceDeg * Math.PI) / 180;
  const sinR = Math.min(0.9999, Math.sin(iRad) / plateIndex);
  const rRad = Math.asin(sinR);
  const cosR = Math.cos(rRad);
  const deltaNm = 2 * thicknessNm * plateIndex * cosR + wavelengthNm / 2;
  const cosTerm = Math.cos((Math.PI * deltaNm) / wavelengthNm);
  const intensityRatio = cosTerm * cosTerm;
  const state =
    intensityRatio > 0.85
      ? 'Maxim de reflexie (luminos)'
      : intensityRatio < 0.15
        ? 'Minim de reflexie (întunecat)'
        : 'Intensitate intermediară';
  return {
    deltaNm,
    refractionDeg: (rRad * 180) / Math.PI,
    intensityRatio,
    state,
  };
}

export function computeNewtonRingRadiusMm(
  orderK: number,
  isBright: boolean,
  lensRadiusM: number,
  wavelengthNm: number,
  gapIndex: number
): number {
  // δ = n1 * r_k^2 / R + λ0/2
  // Bright: δ = k * λ0 => n1 * r^2 / R = (k - 0.5) * λ0 (for k >= 1)
  // Dark: δ = (2k + 1) * λ0 / 2 => n1 * r^2 / R = k * λ0 (for k >= 0)
  const lambdaM = wavelengthNm * 1e-9;
  const effectiveFactor = isBright ? Math.max(0, orderK - 0.5) : Math.max(0, orderK);
  const rSqM2 = (effectiveFactor * lambdaM * lensRadiusM) / gapIndex;
  return Math.sqrt(Math.max(0, rSqM2)) * 1000;
}

// RFC-4180 compliant CSV export with UTF-8 BOM for Romanian diacritics
function escapeCsvCell(val: string | number | boolean): string {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean>>
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportToJSON(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
