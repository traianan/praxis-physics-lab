import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { labNamespaces } from './lab-registry.mjs';
import { withFavicon } from './favicon.mjs';
import { withLinkPresentation } from './link-presentation.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = 'circuite-de-curent-alternativ';
const source = path.join(root, 'sources', id);
const target = path.join(root, 'public', 'simulari', id);
const archive = path.join(root, 'circuite-de-curent-alternativ-nov-29-2026-4-18-49-pm.zip');
const viteCli = [
  path.resolve(root, '..', 'Fizica-Interactiva', 'node_modules', 'vite', 'bin', 'vite.js'),
  path.resolve(root, '..', '..', 'Fizica-Interactiva', 'node_modules', 'vite', 'bin', 'vite.js'),
].find(candidate => existsSync(candidate) && existsSync(path.join(path.dirname(candidate), '..', 'package.json')));
const kitSource = path.join(root, 'sources', 'ac-circuit-designer-kit');
const kitViteCli = path.join(kitSource, 'node_modules', 'vite', 'bin', 'vite.js');

if (!viteCli) throw new Error('Vite CLI for the parent lesson was not found in the repository workspace.');
if (!existsSync(kitViteCli)) throw new Error(`Vite CLI for the canonical AC kit was not found: ${kitViteCli}`);

const build = spawnSync(process.execPath, [viteCli, 'build', '--config', path.join(root, 'scripts', 'adaptations', 'ac-circuits', 'vite.config.mjs')], {
  cwd: source,
  stdio: 'inherit',
  env: process.env,
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

const kitBuild = spawnSync(process.execPath, [kitViteCli, 'build', '--base=./'], {
  cwd: kitSource,
  stdio: 'inherit',
  env: process.env,
});
if (kitBuild.error) throw kitBuild.error;
if (kitBuild.status !== 0) process.exit(kitBuild.status ?? 1);

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(path.join(kitSource, 'dist'), path.join(target, 'kit'), { recursive: true });
const kitIndex = path.join(target, 'kit', 'index.html');
await writeFile(kitIndex, withFavicon(withLinkPresentation(await readFile(kitIndex, 'utf8'))), 'utf8');
await cp(path.join(source, 'dist', 'assets'), path.join(target, 'assets'), { recursive: true });
let html = await readFile(path.join(source, 'dist', 'index.html'), 'utf8');
const namespaces = await labNamespaces(id);
const embedded = { ro: {}, en: {} };
for (const language of ['ro', 'en']) {
  for (const namespace of namespaces) {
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

html = html
  .replace(/<link[^>]+href="https:\/\/fonts\.googleapis\.com[^\"]*"[^>]*>/g, '')
  .replace(/<link[^>]+href="https:\/\/fonts\.gstatic\.com[^\"]*"[^>]*>/g, '')
  .replace(/<link[^>]+rel="preconnect"[^>]*>/g, '')
  .replace('</head>', `${sharedCss}\n<link rel="stylesheet" href="./integration.css">\n${sharedJs}\n<script>window.PraxisI18n.initEmbedded(${JSON.stringify({ namespaceList: namespaces, embedded }).replaceAll('</script', '<\\/script')});</script>\n</head>`)
  .replace('<body ', `<body data-praxis-course="${id}" data-praxis-laboratory="true" `)
  .replace('<div id="root">', '<div id="praxis-original"><div id="root">')
  .replace('</body>', `<a hidden data-offline-download href="${id}.zip" download>Offline (ZIP)</a></div><script type="module">await new Promise(resolve=>{if(document.querySelector('#root [role="tablist"]'))return resolve();const observer=new MutationObserver(()=>{if(document.querySelector('#root [role="tablist"]')){observer.disconnect();resolve();}});observer.observe(document.getElementById('root'),{childList:true,subtree:true});setTimeout(()=>{observer.disconnect();resolve();},5000);});const script=document.createElement('script');script.src='../../shared/course.js';script.dataset.course='${id}';script.dataset.title='Circuite de curent alternativ';script.dataset.hideCourseTools='true';script.dataset.subtitle='Rezistor, bobină, condensator, impedanță, rezonanță și putere în curent alternativ — teorie, simulări, probleme și test';document.body.append(script);</script></body>`);
const release = JSON.parse(await readFile(path.join(root, 'offline-archives.release.json'), 'utf8'));
const offlineAsset = release.archives.find(entry => entry.id === id);
if (!offlineAsset || offlineAsset.sourceFile !== `${id}.zip`) throw new Error(`Offline release manifest mismatch for ${id}`);
const offlineLink = `<script defer src="../../shared/offline-links.js" data-praxis-offline-links data-asset="${offlineAsset.asset}" data-repository="${release.repository}" data-release="${release.tag}"></script>`;
html = html.replace('</body>', `${offlineLink}</body>`);
html = withFavicon(withLinkPresentation(html));
html = html.replace(/[ \t]+$/gm, '');
await writeFile(path.join(target, 'index.html'), html, 'utf8');
await writeFile(path.join(target, 'integration.css'), `
html,body{min-width:0;min-height:100%;margin:0}
#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"],#praxis-original [role=region][aria-label^="Lesson section selector"]{display:flex;flex-direction:column;align-items:flex-start}
#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"] [role=tablist],#praxis-original [role=region][aria-label^="Lesson section selector"] [role=tablist]{flex:1 1 900px}
#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"] [role=tablist]>[role=tab],#praxis-original [role=region][aria-label^="Lesson section selector"] [role=tablist]>[role=tab]{flex-basis:132px}
#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"]>button,#praxis-original [role=region][aria-label^="Lesson section selector"]>button{align-self:flex-start}
@media (min-width:1024px){#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"],#praxis-original [role=region][aria-label^="Lesson section selector"]{flex-direction:row;align-items:center;justify-content:space-between}#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"]>button,#praxis-original [role=region][aria-label^="Lesson section selector"]>button{align-self:auto}}
#praxis-original,#praxis-original #root{width:100%;max-width:none;min-width:0;margin:0 auto}
#praxis-original{color:var(--praxis-color-ink);font-family:var(--praxis-font-ui,system-ui,sans-serif)}
#praxis-original button,#praxis-original select,#praxis-original input{font-family:inherit;touch-action:manipulation}
#praxis-original button{min-height:44px}
#praxis-original input[type=range]{min-height:44px;touch-action:pan-x}
#praxis-original input[type=range]::-webkit-slider-thumb{width:24px;height:24px}
#praxis-original input[type=range]::-moz-range-thumb{width:24px;height:24px}
#praxis-original [role=tablist]{max-width:100%;overflow-x:auto;overscroll-behavior-inline:contain;scrollbar-width:thin;touch-action:pan-x}
#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"],#praxis-original [role=region][aria-label^="Lesson section selector"]{box-sizing:border-box;width:calc(100% - 48px);max-width:calc(var(--praxis-lesson-max-width,1500px) - 48px);min-width:0;margin-inline:auto}
#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"] [role=tablist],#praxis-original [role=region][aria-label^="Lesson section selector"] [role=tablist]{box-sizing:border-box;display:flex;flex:1 1 900px;flex-wrap:wrap;min-width:0;width:auto;max-width:100%;overflow:visible}
#praxis-original [role=region][aria-label^="Selectorul secțiunilor lecției"] [role=tablist]>[role=tab],#praxis-original [role=region][aria-label^="Lesson section selector"] [role=tablist]>[role=tab]{box-sizing:border-box;flex:1 1 190px;min-width:0;max-width:100%;white-space:normal}
#praxis-original [role=tab]{min-height:48px}
#praxis-original [role=tab][aria-selected="true"],#praxis-original button[aria-pressed="true"],#praxis-original .praxis-subview-button[aria-pressed="true"],#praxis-original .praxis-chapter-button[aria-current="step"]{background-color:var(--praxis-color-primary,#115E4B)!important;border-color:var(--praxis-color-primary,#115E4B)!important;color:#fff!important;box-shadow:0 1px 3px rgba(17,94,75,.22)!important}
#praxis-original [class~="text-xs"],#praxis-original [class~="text-[13px]"]{font-size:.875rem;line-height:1.25}
#praxis-original [class~="text-[10px]"],#praxis-original [class~="text-[11px]"]{font-size:.8125rem;line-height:1.25}
#praxis-original main{max-width:1680px;padding-inline:clamp(12px,2vw,32px)}
@media(max-width:700px){#praxis-original main{padding-inline:12px}#praxis-original [role=tablist]{width:100%;flex-wrap:nowrap}#praxis-original [role=tab]{flex:0 0 auto;padding-inline:12px}}
@media(min-width:701px){html[data-praxis-whiteboard=true] #praxis-original{max-width:none}}
html[data-praxis-whiteboard=true] #praxis-original{background:#fff}
html[data-praxis-whiteboard=true] #praxis-original main{padding-block:8px}

body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-intro{box-sizing:border-box;width:calc(100% - 48px);max-width:calc(var(--praxis-lesson-max-width,1500px) - 48px);margin-inline:auto;justify-content:center;text-align:center}
body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-intro>div{display:flex;flex-direction:column;align-items:center;gap:0;width:100%;margin-inline:auto}
body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-intro h1,body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-intro p{width:100%;text-align:center}
body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-nav{box-sizing:border-box;width:calc(100% - 48px);max-width:calc(var(--praxis-lesson-max-width,1500px) - 48px);min-width:0;margin-inline:auto}
body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-nav>.tabs{box-sizing:border-box;display:flex;flex:1 1 0;flex-wrap:wrap;min-width:0;max-width:100%}
body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-nav>.tabs>.tab{box-sizing:border-box;flex:1 1 145px;min-width:0;max-width:100%}
body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-lab-nav,body[data-praxis-course="circuite-de-curent-alternativ"] .praxis-course-tools{display:none!important}
`);

let archiveSha256 = null;
let archiveStatus = 'available';
try {
  archiveSha256 = createHash('sha256').update(await readFile(archive)).digest('hex');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  archiveStatus = 'source archive missing from current checkout; no new archive hash was computed';
  console.warn(`Arhiva-sursă lipsește din checkout: ${path.basename(archive)}; hashul nu a fost recalculat.`);
}
await writeFile(path.join(root, 'docs', `imported-${id}.json`), JSON.stringify({
  id,
  archive: path.basename(archive),
  sha256: archiveSha256,
  archiveStatus,
  source: `sources/${id}`,
  activities: ['experiment', 'theory-7-chapters', 'equivalent-calculators', 'solved-exercises', 'quiz-10-questions', 'references', 'ac-circuit-designer-kit'],
  preservedContent: 'All source files, theory chapters, circuit simulations, oscilloscope/phaser/frequency/spectrum tools, exercises, quiz questions, sources and assets are retained. Long question/problem content is navigated in focused selections.',
}, null, 2) + '\n');
console.log('Integrată lecția despre circuitele de curent alternativ.');
