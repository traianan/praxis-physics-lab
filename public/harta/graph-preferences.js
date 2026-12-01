export const preferenceKey = 'praxis-graph-settings-v1';
export const categories = ['chapter', 'lesson', 'concept', 'quantity', 'law'];
export const ranges = {
  nodeSize: [.6, 2, 1], nodeMin: [3, 10, 4], nodeMax: [12, 32, 21],
  labelSize: [10, 24, 14], edgeWidth: [.6, 3, 1.2], edgeOpacity: [.1, 1, .52],
  repulsion: [20, 500, 140], attraction: [.05, 1, .28], distance: [25, 220, 82],
  centering: [0, .35, .065], collision: [6, 50, 20], damping: [.1, .9, .45],
  intensity: [.1, 1, .72], sidebarWidth: [280, 560, 344],
};
export const choices = {
  theme: ['system', 'light', 'dark'], layout: ['clustered', 'force', 'radial', 'hierarchy'],
  localStyle: ['isolated', 'focus'], depth: [1, 2, 3],
};
export const switches = { grid: false, labels: true, arrows: true, sidebar: true, board: false, boardHeader: false };
export const defaults = {
  ...Object.fromEntries(Object.entries(ranges).map(([key, [, , value]]) => [key, value])),
  ...Object.fromEntries(Object.entries(choices).map(([key, [value]]) => [key, value])),
  ...switches,
  categories,
};
export function normalizePreferences(raw) {
  const values = raw && typeof raw === 'object' ? raw : {};
  const prefs = { ...defaults };
  for (const [key, [low, high]] of Object.entries(ranges)) {
    if (Number.isFinite(values[key])) prefs[key] = Math.min(high, Math.max(low, values[key]));
  }
  for (const [key, allowed] of Object.entries(choices)) {
    if (allowed.includes(values[key])) prefs[key] = values[key];
  }
  for (const key of Object.keys(switches)) {
    if (typeof values[key] === 'boolean') prefs[key] = values[key];
  }
  prefs.nodeMax = Math.max(prefs.nodeMin, prefs.nodeMax);
  prefs.nodeMin = Math.min(prefs.nodeMin, prefs.nodeMax);
  prefs.categories = Array.isArray(values.categories) ? categories.filter(key => values.categories.includes(key)) : [...categories];
  return prefs;
}
export function readPreferences(storage) {
  try { return normalizePreferences(JSON.parse(storage.getItem(preferenceKey))); }
  catch { return normalizePreferences(null); }
}
export function writePreferences(storage, state) {
  try { storage.setItem(preferenceKey, JSON.stringify(normalizePreferences(state))); }
  catch { /* Preferences are optional when browser storage is unavailable. */ }
}
