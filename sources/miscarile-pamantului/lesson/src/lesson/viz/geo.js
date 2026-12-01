import { feature, mesh } from 'topojson-client';
import world from './countries-110m.json';
import { geoCircle, geoGraticule10 } from 'd3-geo';

export const land = feature(world, world.objects.land);
export const borders = mesh(world, world.objects.countries, (a, b) => a !== b);
export const romania = feature(world, world.objects.countries).features.find((f) => f.id === '642');
export const graticule = geoGraticule10();
export const sphere = { type: 'Sphere' };

// Straturi de noapte: punctul antisolar ± crepuscul (civil, nautic, astronomic)
export function nightLayers(sub) {
  const anti = [sub.lon > 0 ? sub.lon - 180 : sub.lon + 180, -sub.lat];
  return [90, 84, 78, 72].map((r) => geoCircle().center(anti).radius(r).precision(2)());
}

export const CITIES = [
  { name: 'București', lon: 26.10, lat: 44.43 },
  { name: 'Londra', lon: -0.13, lat: 51.51 },
  { name: 'New York', lon: -74.0, lat: 40.71 },
  { name: 'Tokyo', lon: 139.69, lat: 35.69 },
  { name: 'Sydney', lon: 151.21, lat: -33.87 },
  { name: 'Rio de Janeiro', lon: -43.2, lat: -22.91 },
  { name: 'Reykjavík', lon: -21.94, lat: 64.15 },
  { name: 'Quito', lon: -78.47, lat: -0.18 },
];
