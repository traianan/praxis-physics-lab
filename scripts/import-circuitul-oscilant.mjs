import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flattenScopedCSS } from './scoped-lesson-css.mjs';
import { labNamespaces } from './lab-registry.mjs';
import { withFavicon } from './favicon.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = 'circuitul-oscilant';
const source = path.join(root, 'sources', id);
const target = path.join(root, 'public', 'simulari', id);
const archive = path.join(root, 'circuitul-oscilant-offline.zip');
const read = relative => readFile(path.join(root, relative), 'utf8');

const rawHtml = await read(`sources/${id}/index.html`);
const rawCss = await read(`sources/${id}/lesson.css`);
let script = await read(`sources/${id}/js/lectie.js`);
const sourceHash = createHash('sha256').update(await readFile(archive)).digest('hex');
const translations = JSON.parse(await read(`sources/${id}/translations.json`));

const mainMatch = rawHtml.match(/<main class="lesson">([\s\S]*?)<\/main>/);
if (!mainMatch) throw new Error('Structura originală a lecției s-a schimbat: lipsește main.lesson.');
let lesson = mainMatch[1];
const titleBand = lesson.match(/<div class="title-band">[\s\S]*?<\/div>/)?.[0];
if (!titleBand) throw new Error('Structura originală a lecției s-a schimbat: lipsește title-band.');
lesson = lesson.replace(titleBand, '');
lesson = lesson.replace(/^[ \t]+$/gm, '');
const helpButton = rawHtml.match(/<button[^>]*id="btnHelp"[^>]*>[\s\S]*?<\/button>/)?.[0];
if (!helpButton) throw new Error('Structura originală a lecției s-a schimbat: lipsește butonul de ajutor.');
const helpDialog = rawHtml.match(/<dialog id="helpDialog"[\s\S]*?<\/dialog>/)?.[0];
if (!helpDialog) throw new Error('Structura originală a lecției s-a schimbat: lipsește dialogul de ajutor.');
lesson = lesson.replace('<div class="stage-tools">', `<div class="stage-tools">${helpButton}`);
lesson += `\n${helpDialog}\n`;
lesson = lesson.replace(/id="tabbtn-([a-z-]+)"/g, 'id="tabbtn-$1" data-tab="$1"');

for (const [tab, type] of [['experiment', 'experiment'], ['theory', 'theory'], ['problems', 'problem'], ['verify', 'assessment']]) {
  const start = lesson.indexOf(`id="tab-${tab}"`);
  if (start < 0) throw new Error(`Structura originală a lecției s-a schimbat: lipsește tabul ${tab}.`);
  const next = lesson.indexOf('<section role="tabpanel"', start + 1);
  const end = next < 0 ? lesson.length : next;
  const section = lesson.slice(start, end).replace(/<h2(?![^>]*data-content-type)/g, `<h2 data-content-type="${type}"`);
  lesson = lesson.slice(0, start) + section + lesson.slice(end);
}

const storagePattern = /var M=\{get\(e,t\)\{try\{let a=localStorage\.getItem\("praxis-lc:"\+e\);return a===null\?t:JSON\.parse\(a\)\}catch\{return t\}\},set\(e,t\)\{try\{localStorage\.setItem\("praxis-lc:"\+e,JSON\.stringify\(t\)\)\}catch\{\}\}\}/;
if (!storagePattern.test(script)) throw new Error('Nu am recunoscut stratul de stocare al sursei; nu îl adaptez automat.');
script = script.replace(storagePattern, 'var M={get(e,t){try{let a=sessionStorage.getItem("praxis-lc:"+e);return a===null?t:JSON.parse(a)}catch{return t}},set(e,t){try{sessionStorage.setItem("praxis-lc:"+e,JSON.stringify(t))}catch{}}}');
const canvasPattern = /function J\(e,t,a\)\{let n=Math\.min\(window\.devicePixelRatio\|\|1,2\),i=e\.clientWidth\|\|t,r=a\?i\*a\/t:e\.clientHeight,o=Math\.round\(i\*n\),c=Math\.round\(r\*n\);\(e\.width!==o\|\|e\.height!==c\)&&\(e\.width=o,e\.height=c\);let d=e\.getContext\("2d"\),u=a\?i\/t:1;return d\.setTransform\(n\*u,0,0,n\*u,0,0\),\{ctx:d,w:a\?t:i,h:a\|\|r\}\}/;
if (!canvasPattern.test(script)) throw new Error('Nu am recunoscut inițializarea canvasului în sursa lecției.');
script = script.replace(canvasPattern, 'function J(e,t,a){let i=e.clientWidth||t,r=a?i*a/t:e.clientHeight,n=PraxisCanvasResolution.ratio(i,r),o=Math.round(i*n),c=Math.round(r*n);(e.width!==o||e.height!==c)&&(e.width=o,e.height=c);let d=e.getContext("2d"),u=a?i/t:1;return d.setTransform(n*u,0,0,n*u,0,0),{ctx:d,w:a?t:i,h:a||r}}');

const chromeStart = script.indexOf('function Ca(){');
const shortcutsStart = script.indexOf('function Ta()', chromeStart);
if (chromeStart < 0 || shortcutsStart < 0) throw new Error('Nu am recunoscut inițializarea barei native a sursei.');
const praxisChrome = `function Ca(){let e=l("#prefContrast"),t=l("#praxis-original"),a=M.get("display",{scale:0,contrast:!1});e.checked=!!a.contrast,t.classList.toggle("contrast",e.checked),e.addEventListener("change",()=>{a={...a,contrast:e.checked},M.set("display",a),t.classList.toggle("contrast",e.checked)});let n=l("#helpDialog");l("#btnHelp").addEventListener("click",()=>{n.showModal(),b.click()}),l("#btnHelpClose").addEventListener("click",()=>n.close()),n.addEventListener("click",i=>{i.target===n&&n.close()})}`;
script = script.slice(0, chromeStart) + praxisChrome + script.slice(shortcutsStart);
if (script.includes('localStorage.getItem("praxis-lc:"') || script.includes('localStorage.setItem("praxis-lc:"')) throw new Error('Stocarea persistentă a lecției nu a fost eliminată.');

const styles = [
  'design-system/tokens.css', 'design-system/components.css', 'design-system/lab-layout.css',
  'design-system/laboratory.css', 'design-system/compact.css', 'design-system/whiteboard.css',
  'shared/course.css', 'shared/site-navigation.css',
].map(file => `<link rel="stylesheet" href="../../${file}">`).join('\n');
const scripts = [
  'i18n.js', 'sound.js', 'lab-header.js', 'lab-workspace.js', 'whiteboard.js',
  'canvas-resolution.js', 'canvas-typography.js', 'scientific-colors.js', 'course-localization.js', 'touch-interaction.js',
].map(file => `<script src="../../shared/${file}"></script>`).join('\n');
const localeDirectory = path.join(root, 'public', 'locales', 'courses', id, 'ui');
await mkdir(localeDirectory, { recursive: true });
for (const language of ['ro', 'en']) {
  const messages = language === 'en' ? translations : Object.fromEntries(Object.keys(translations).map(key => [key, key]));
  await writeFile(path.join(localeDirectory, `${language}.json`), JSON.stringify({ locale: language, namespace: `courses/${id}/ui`, messages }, null, 2) + '\n', 'utf8');
}
if (process.argv.includes('--locales-only')) {
  console.log('Generate: dicționarele RO/EN pentru Circuitul oscilant.');
  process.exit(0);
}
const namespaces = await labNamespaces(id);
const embedded = { ro: {}, en: {} };
for (const language of ['ro', 'en']) {
  for (const namespace of namespaces) {
    const file = `public/locales/${namespace}/${language}.json`;
    embedded[language][namespace] = JSON.parse(await read(file));
  }
}

let css = rawCss
  .replace(/:root\b/g, ':scope')
  .replace(/(?<![\w-])html(?=[\s.#:[{,])/g, ':scope')
  .replace(/(?<![\w-])body(?=[\s.#:[{,])/g, ':scope')
  .replace(/:scope\s*\{\s*font-size:\s*calc\(16px\s*\*\s*var\(--scale\)\);\s*\}/, ':scope{font-size:inherit}')
  .replace(/#praxis-original\.board/g, 'html[data-praxis-whiteboard="true"] #praxis-original');
css = await flattenScopedCSS(`@scope (#praxis-original) {\n${css}\n}`);
css += '\n#praxis-original button,#praxis-original select,#praxis-original input:not([type="checkbox"]){min-height:44px}#praxis-original input[type="range"]{touch-action:pan-x}#praxis-original [role="tablist"]{max-width:100%;overflow-x:auto;overscroll-behavior-inline:contain;touch-action:pan-x}#praxis-original [role="tab"]{min-height:48px}.praxis-lab-nav .tabs{display:flex;flex-wrap:nowrap;gap:4px;width:max-content;max-width:100%;overflow-x:auto;overscroll-behavior-inline:contain;touch-action:pan-x}.praxis-lab-nav .tab{display:inline-flex;align-items:center;justify-content:center;gap:8px;flex:0 0 auto;min-height:44px;min-width:44px;padding:8px 12px}.praxis-lab-nav .tab svg.i{display:block;width:1em;height:1em;flex:0 0 1em;overflow:visible}\n';

let html = withFavicon(`<!doctype html>
<html lang="ro">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Circuit LC și RLC, transferul energiei între condensator și bobină, amortizare și formula lui Thomson.">
  <title>Circuitul oscilant — Praxis</title>
  ${styles}
  <link rel="stylesheet" href="./vendor/fonts/noto-sans.css">
  <link rel="stylesheet" href="./vendor/katex/katex.min.css">
  <link rel="stylesheet" href="./integration.css">
  ${scripts}
  <script>PraxisI18n.initEmbedded(${JSON.stringify({ namespaceList: namespaces, embedded }).replaceAll('</script', '<\\/script')});</script>
  <script src="./vendor/katex/katex.min.js" defer></script>
  <script src="./vendor/katex/contrib-auto-render.min.js" defer></script>
</head>
<body data-praxis-course="${id}" data-praxis-laboratory="true">
  <main id="praxis-original" class="praxis-circuitul-oscilant">${lesson}</main>
  <a hidden data-offline-download href="${id}.zip" download>Descarcă lecția offline (ZIP)</a>
  <script src="./js/lectie.js" defer></script>
  <script src="../../shared/course.js" data-course="${id}" data-title="Circuitul oscilant" data-subtitle="Cum „se leagănă” energia între condensator și bobină" defer></script>
  <script>window.PraxisCourseLocalization.start(document.querySelector('#praxis-original'));</script>
</body>
</html>`);

const safeParent = path.join(root, 'public', 'simulari');
if (path.dirname(target) !== safeParent) throw new Error('Calea de publicare nu este în public/simulari.');
await rm(target, { recursive: true, force: true });
await mkdir(path.join(target, 'vendor', 'fonts'), { recursive: true });
await cp(path.join(source, 'vendor', 'fonts'), path.join(target, 'vendor', 'fonts'), { recursive: true });
await cp(path.join(source, 'vendor', 'katex'), path.join(target, 'vendor', 'katex'), { recursive: true });
await mkdir(path.join(target, 'js'), { recursive: true });
await writeFile(path.join(target, 'js', 'lectie.js'), script, 'utf8');
await writeFile(path.join(target, 'integration.css'), css, 'utf8');
await writeFile(path.join(target, 'index.html'), html, 'utf8');

await mkdir(path.join(root, 'docs'), { recursive: true });
await writeFile(path.join(root, 'docs', `imported-${id}.json`), JSON.stringify({
  id,
  archive: path.basename(archive),
  sha256: sourceHash,
  source: `sources/${id}`,
  preservedContent: 'Experimentul, toate activitățile, teoria, formulele, cele 7 probleme, testul, jurnalul, sursele, fonturile și KaTeX sunt păstrate. Progresul lecției este limitat la sesiunea filei pentru a respecta politica de confidențialitate Praxis.',
  adaptations: ['Shell, navigare, limbă, sunet, Mod tablă și export offline Praxis', 'CSS scoped, eșantionare Canvas comună și resurse matematice locale', 'Starea problemelor, testului și preferințelor lecției folosește sessionStorage', 'Corectată semnul curentului pentru convenția i = dq/dt'],
}, null, 2) + '\n', 'utf8');

console.log('Integrată lecția Circuitul oscilant.');
