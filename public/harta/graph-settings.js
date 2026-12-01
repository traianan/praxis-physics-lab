import { choices, defaults, ranges, switches, writePreferences } from './graph-preferences.js';

const controlId = key => 'graph-' + key.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
const display = ['nodeSize','nodeMin','nodeMax','labelSize','edgeWidth','edgeOpacity','grid','labels','arrows'];
const physics = ['repulsion','attraction','distance','centering','collision','damping','intensity'];
const ids = [...display, ...physics, ...Object.keys(choices), 'sidebarWidth', 'boardHeader'];
const params = new Set(physics);

export function applyGraphPreferences(prefs) {
  const root = document.body;
  root.dataset.graphTheme = prefs.theme;
  root.dataset.graphGrid = String(prefs.grid);
  root.dataset.graphLabels = String(prefs.labels);
  root.dataset.graphArrows = String(prefs.arrows);
  root.dataset.graphSidebar = prefs.sidebar ? 'visible' : 'hidden';
  root.dataset.graphHeader = prefs.boardHeader ? 'hidden' : 'visible';
  root.style.setProperty('--graph-sidebar-width', prefs.sidebarWidth + 'px');
  root.style.setProperty('--graph-edge-width', String(prefs.edgeWidth));
  root.style.setProperty('--graph-edge-opacity', String(prefs.edgeOpacity));
  document.querySelector('#graph-sidebar-toggle').setAttribute('aria-expanded', String(prefs.sidebar));
  for (const key of ids) {
    const id = controlId(key), input = document.getElementById(id);
    if (!input) continue;
    if (ranges[key]) {
      input.min = String(ranges[key][0]); input.max = String(ranges[key][1]);
    }
    if (key in switches) input.checked = prefs[key];
    else input.value = String(prefs[key]);
    const output = document.querySelector('output[for="' + id + '"]');
    if (output) output.value = String(prefs[key]);
  }
}
export function bindGraphSettings(prefs, onChange, onSimulation, onResetFilters) {
  for (const key of ids) {
    const input = document.getElementById(controlId(key));
    if (!input) continue;
    input.addEventListener('change', () => {
      prefs[key] = key in switches ? input.checked : ranges[key] || key === 'depth' ? Number(input.value) : input.value;
      applyGraphPreferences(prefs);
      writePreferences(localStorage, prefs);
      onChange(key);
    });
    input.addEventListener('input', () => {
      const output = document.querySelector('output[for="' + input.id + '"]');
      if (output) output.value = input.value;
    });
  }
  document.querySelector('#graph-sidebar-toggle').addEventListener('click', () => {
    prefs.sidebar = !prefs.sidebar;
    applyGraphPreferences(prefs);
    writePreferences(localStorage, prefs);
    onChange('sidebar');
  });
  const reset = (fields, key) => {
    for (const field of fields) prefs[field] = defaults[field];
    applyGraphPreferences(prefs);
    writePreferences(localStorage, prefs);
    onChange(key);
  };
  document.querySelector('#graph-display-reset').addEventListener('click', () => reset(display, 'display'));
  document.querySelector('#graph-physics-reset').addEventListener('click', () => reset(physics, 'physics'));
  document.querySelector('#graph-layout-reset').addEventListener('click', () => { reset(['layout'], 'layout'); onSimulation('reset'); });
  document.querySelector('#graph-reset-all').addEventListener('click', () => {
    onResetFilters();
    reset(Object.keys(defaults).filter(key => key !== 'board'), 'all');
    onSimulation('reset');
  });
  for (const command of ['run','pause','restart','freeze']) {
    document.querySelector('#graph-' + command).addEventListener('click', () => onSimulation(command));
  }
}

export function needsPhysics(key) { return params.has(key) || key === 'physics'; }
