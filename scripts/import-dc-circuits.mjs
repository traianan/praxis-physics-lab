import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { labNamespaces } from './lab-registry.mjs';
import { flattenScopedCSS } from './scoped-lesson-css.mjs';
import { withFavicon } from './favicon.mjs';
import { withLinkPresentation } from './link-presentation.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = 'kit-pentru-circuite-de-curent-continuu';
const source = path.join(root, 'sources', id);
const target = path.join(root, 'public', 'simulari', id);
const archive = path.join(root, 'kit-pentru-circuite-de-curent-continuu-dec-5-2026-2-43-19-pm.zip');
const provenancePath = path.join(root, 'docs', `imported-${id}.json`);
const sharedModules = path.resolve(root, '..', 'Fizica-Interactiva', 'node_modules');
const viteCli = path.join(sharedModules, 'vite', 'bin', 'vite.js');
const config = path.resolve(root, '..', 'Fizica-Interactiva', '.praxis-dc-circuits-vite.config.mjs');
const tailwindCli = path.join(sharedModules, 'tailwindcss', 'lib', 'cli.js');
const mainPath = path.join(source, 'src', 'main.tsx');
const cssPath = path.join(source, 'src', 'index.css');
const generatedCss = path.join(source, 'src', 'index.generated.css');
const tailwindConfig = path.join(source, '.praxis-tailwind.config.cjs');

let archiveSha256;
try {
  const archiveBytes = await readFile(archive);
  if (!archiveBytes.length) throw new Error('The original lesson archive is empty.');
  archiveSha256 = createHash('sha256').update(archiveBytes).digest('hex');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  const provenance = JSON.parse(await readFile(provenancePath, 'utf8'));
  if (provenance.id !== id || !/^[a-f0-9]{64}$/.test(provenance.sha256 ?? '')) {
    throw new Error('The source archive is missing and its provenance record is invalid.');
  }
  archiveSha256 = provenance.sha256;
}
if (!(await readFile(path.join(source, 'src', 'App.tsx'))).length) throw new Error('The extracted lesson source is missing.');
const [originalMain, originalCss] = await Promise.all([
  readFile(mainPath, 'utf8'),
  readFile(cssPath, 'utf8'),
]);
const legacyCompatibleCss = originalCss
  .replace('@import "tailwindcss";', '@tailwind base;\n@tailwind components;\n@tailwind utilities;')
  .replace(/@theme\s*\{[\s\S]*?\}/, '');
await writeFile(cssPath, originalCss, 'utf8');
await writeFile(tailwindConfig, `
module.exports = {
  content: [${JSON.stringify(path.join(source, 'index.html'))}, ${JSON.stringify(path.join(source, 'src/**/*.{js,ts,jsx,tsx}'))}],
  theme: { extend: { fontFamily: { sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'ui-monospace', 'monospace'] } } },
  plugins: [],
};
`, 'utf8');
try {
  await writeFile(path.join(source, 'src', 'index.tailwind-input.css'), legacyCompatibleCss, 'utf8');
  const styles = spawnSync(process.execPath, [tailwindCli, '-i', path.join(source, 'src', 'index.tailwind-input.css'), '-o', generatedCss, '-c', tailwindConfig], {
    cwd: path.dirname(config),
    stdio: 'inherit',
  });
  if (styles.error) throw styles.error;
  if (styles.status !== 0) throw new Error(`Tailwind build failed with exit code ${styles.status ?? 'unknown'}.`);
  const modifiedMain = originalMain.replace("import './index.css';", "import './index.generated.css';");
  if (modifiedMain === originalMain) throw new Error('Could not redirect the source stylesheet for the temporary build.');
  await writeFile(mainPath, modifiedMain, 'utf8');
  await writeFile(config, `
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';
const shared = ${JSON.stringify(sharedModules)};
const project = ${JSON.stringify(source)};
export default defineConfig({
  root: project,
  base: './',
  plugins: [react()],
  resolve: { alias: [
    // The CommonJS client.js shim is mis-bundled by this isolated Vite build:
    // it exports createRoot from react-dom, but Rollup drops that property.
    // The package entry itself exposes the same React 18 createRoot API.
    { find: 'react-dom/client', replacement: path.join(shared, 'react-dom', 'index.js') },
    { find: 'react', replacement: path.join(shared, 'react') },
    { find: 'lucide-react', replacement: path.join(shared, 'lucide-react') },
  ] },
});
`, 'utf8');
  const build = spawnSync(process.execPath, [viteCli, 'build', '--config', config], {
    cwd: path.dirname(config),
    stdio: 'inherit',
    env: { ...process.env, DISABLE_HMR: 'true' },
  });
  if (build.error) throw build.error;
  if (build.status !== 0) throw new Error(`Vite build failed with exit code ${build.status ?? 'unknown'}.`);
} finally {
  await rm(config, { force: true });
  await rm(tailwindConfig, { force: true });
  await rm(path.join(source, 'src', 'index.tailwind-input.css'), { force: true });
  await rm(generatedCss, { force: true });
  await writeFile(mainPath, originalMain, 'utf8');
  await writeFile(cssPath, originalCss, 'utf8');
}

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(path.join(source, 'dist'), target, { recursive: true });
const localeNamespaces = await labNamespaces(id);
const customNamespace = `courses/${id}/ui`;
const english = JSON.parse(await readFile(path.join(root, 'scripts', 'adaptations', `${id}-en.json`), 'utf8'));
const messages = { ro: Object.fromEntries(Object.keys(english).map(key => [key, key])), en: english };
for (const language of ['ro', 'en']) {
  const namespace = customNamespace;
  const locale = { locale: language, namespace, messages: messages[language] };
  const localePath = path.join(root, 'public', 'locales', namespace, `${language}.json`);
  await mkdir(path.dirname(localePath), { recursive: true });
  await writeFile(localePath, JSON.stringify(locale, null, 2) + '\n', 'utf8');
}

const embedded = { ro: {}, en: {} };
for (const language of ['ro', 'en']) {
  for (const namespace of localeNamespaces) {
    embedded[language][namespace] = JSON.parse(await readFile(path.join(root, 'public', 'locales', namespace, `${language}.json`), 'utf8'));
  }
}
const sharedCss = [
  'design-system/tokens.css', 'design-system/components.css', 'design-system/lab-layout.css',
  'design-system/laboratory.css', 'design-system/compact.css', 'design-system/whiteboard.css',
  'shared/course.css', 'shared/site-navigation.css',
].map(file => `<link rel="stylesheet" href="../../${file}">`).join('\n');
const sharedJs = [
  'shared/i18n.js', 'shared/sound.js', 'shared/lab-header.js', 'shared/site-navigation.js',
  'shared/lab-workspace.js', 'shared/whiteboard.js', 'shared/scientific-colors.js',
  'shared/course-localization.js', 'shared/touch-interaction.js',
].map(file => `<script src="../../${file}"></script>`).join('\n');

let html = await readFile(path.join(target, 'index.html'), 'utf8');
const cssLink = html.match(/<link[^>]+href="([^"]+\.css)"[^>]*>/);
if (!cssLink) throw new Error('Vite output is missing its compiled stylesheet.');
const builtCssPath = path.join(target, cssLink[1].replace(/^\.\//, ''));
const css = await readFile(builtCssPath, 'utf8');
await writeFile(path.join(target, 'style.css'), `${(await flattenScopedCSS(css)).trimEnd()}\n`, 'utf8');
html = html
  .replace(/<link[^>]+href="https:\/\/fonts\.googleapis\.com[^\"]*"[^>]*>/g, '')
  .replace(/<link[^>]+href="https:\/\/fonts\.gstatic\.com[^\"]*"[^>]*>/g, '')
  .replace(/<link[^>]+rel="preconnect"[^>]*>/g, '')
  .replace(cssLink[0], '<link rel="stylesheet" href="./style.css">')
  .replace('</head>', `${sharedCss}\n${sharedJs}\n<script>window.PraxisI18n.initEmbedded(${JSON.stringify({ namespaceList: localeNamespaces, embedded }).replaceAll('</script', '<\\/script')});</script>\n<link rel="stylesheet" href="./integration.css">\n</head>`)
  .replace(/<body([^>]*)>/, `<body$1 data-praxis-course="${id}" data-praxis-laboratory="true" data-praxis-preferences-target="#praxis-original [data-praxis-course-toolbar]"><div id="praxis-original">`)
  .replace('</body>', `</div><script src="../../shared/course.js" data-course="${id}" data-title="Kit pentru circuite de curent continuu" data-subtitle="Construiește circuite, verifică legile lui Ohm și Kirchhoff, urmărește măsurători și grafice" data-hide-course-tools="true" data-chapter="electricitate-magnetism-circuite" data-chapter-title="Electricitate, magnetism și circuite" data-chapter-title-en="Electricity, magnetism and circuits"></script></body>`);
html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>Kit pentru circuite de curent continuu · Praxis</title>');
html = withFavicon(withLinkPresentation(html));
await writeFile(path.join(target, 'index.html'), html.replace(/[ \t]+$/gm, ''), 'utf8');

await writeFile(path.join(target, 'integration.css'), `
html,body{min-width:0;min-height:100%;margin:0}
#praxis-original{width:100%;max-width:none;min-width:0;margin-inline:auto;color:var(--praxis-color-ink);font-family:var(--praxis-font-ui,system-ui,sans-serif)}
#praxis-original *{box-sizing:border-box}
#praxis-original nav[aria-label="Navigare lecție"]{display:none}
#praxis-original [data-praxis-course-hero] h1{color:#fff!important}
body[data-praxis-course="kit-pentru-circuite-de-curent-continuu"] .praxis-lab-intro{display:none}
#praxis-original button,#praxis-original select,#praxis-original input{font-family:inherit;touch-action:manipulation}
#praxis-original button{min-width:44px;min-height:44px}
#praxis-original input[type=range]{min-height:44px;touch-action:pan-x}
#praxis-original input[type=range]::-webkit-slider-thumb{width:24px;height:24px}
#praxis-original input[type=range]::-moz-range-thumb{width:24px;height:24px}
#praxis-original [role=tablist]{max-width:100%;overflow-x:auto;overscroll-behavior-inline:contain;scrollbar-width:thin;touch-action:pan-x}
#praxis-original [role=tab]{min-height:48px}
#praxis-original main{max-width:1680px;padding-inline:clamp(12px,2vw,32px)}
#praxis-original :is(button,input,select,a,[tabindex]):focus-visible{outline:3px solid var(--praxis-color-focus,#b46b12);outline-offset:3px}
html[data-praxis-whiteboard=true] #praxis-original{max-width:none;background:#fff}
html[data-praxis-whiteboard=true] #praxis-original main{padding-block:8px}
html[data-course-touch=true] #praxis-original :is(button,[role=tab]){min-height:52px}
@media(max-width:700px){#praxis-original main{padding-inline:12px}#praxis-original [role=tablist]{width:100%;flex-wrap:nowrap}#praxis-original [role=tab]{flex:0 0 auto;padding-inline:12px}}
`);

await writeFile(provenancePath, JSON.stringify({
  id,
  archive: path.basename(archive),
  sha256: archiveSha256,
  source: `sources/${id}`,
  activities: ['laborator', 'teorie-ohm-kirchhoff', 'grafice-timp-real', 'misiuni-practice', 'probleme-rezolvate', 'evaluare'],
  preservedContent: 'All files and lesson activities from the original archive are retained, including the circuit solver, presets, theory, interactive checks, missions, numeric exercises, worked problems, evaluation, and original asset.',
}, null, 2) + '\n');
console.log('Integrated the direct-current circuit kit into Praxis.');
