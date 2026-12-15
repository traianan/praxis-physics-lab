export type MainTabId =
  | 'revolutia'
  | 'insolatia'
  | 'durata-zilei'
  | 'probleme'
  | 'test'
  | 'ghid';

export type SidebarSubTabId = 'teorie' | 'consecinte' | 'dovezi';

export type ViewPlaneId = 'oblique3d' | 'topdown' | 'sideview' | 'earthrays';

export interface AstronomicalSnapshot {
  dayOfYear: number; // 1 to 365.2422
  dateLabel: string;
  shortDate: string;
  monthIndex: number; // 0..11
  eclipticLongitudeDeg: number; // 0 = Vernal Equinox (Mar 20)
  solarDeclinationDeg: number; // -23.439 to +23.439
  distanceAU: number; // ~0.9833 to 1.0167
  distanceMillionKm: number; // ~147.1 to 152.1
  orbitalSpeedKmS: number; // ~29.29 to 30.29 km/s
  solarConstantWm2: number; // ~1316 to 1408 W/m2
  seasonNorth: string;
  seasonSouth: string;
  astronomicalEvent: string | null;
  solarAltitudeDeg: number; // at selected latitude
  topOfAtmosphereIrradianceWm2: number; // geometric noon irradiance on horizontal plane, before atmosphere
  beamFootprintRatio: number; // area illuminated by unit beam (1 / sin(h))
  dayLengthHours: number; // 0 to 24
  nightLengthHours: number;
  polarState: 'normal' | 'polar_day' | 'polar_night';
  subsolarLabel: string;
}

export interface LabPreferences {
  soundEnabled: boolean;
  ambientSound: boolean;
  uiSounds: boolean;
  showLabels: boolean;
  showSolarRays: boolean;
  showEquatorAndTropics: boolean;
  showAxialTiltGuide: boolean;
  exaggerateOrbitEccentricity: boolean;
  largeText: boolean;
  whiteboardMode: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface SolvedProblem {
  id: string;
  title: string;
  difficulty: 'Nivel de bază' | 'Nivel mediu' | 'Nivel avansat';
  statement: string;
  given: string[];
  formula: string;
  steps: string[];
  result: string;
  physicalMeaning: string;
}

export interface ExternalResourceLink {
  title: string;
  source: string;
  description: string;
  url: string;
}
