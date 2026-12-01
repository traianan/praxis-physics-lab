import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { labNamespaces } from './lab-registry.mjs';
import { withFavicon } from './favicon.mjs';
import { withLinkPresentation } from './link-presentation.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = process.argv[2];
if (!['miscarile-pamantului', 'luna-faze-maree'].includes(id)) throw new Error('Invalid astronomy lesson');
const { labs } = JSON.parse(await readFile(path.join(root, 'labs.manifest.json'), 'utf8'));
const { title, subtitle } = labs.find(lab => lab.metadata.id === id).metadata;
const source = path.join(root, 'sources', id, 'lesson');
const target = path.join(root, 'public', 'simulari', id);
const viteCli = path.resolve(root, '..', 'Fizica-Interactiva', 'node_modules', 'vite', 'bin', 'vite.js');

const build = spawnSync(process.execPath, [viteCli, 'build', '--config', path.join(root, 'scripts', 'astronomy.vite.config.mjs')], {
  cwd: source,
  stdio: 'inherit',
  env: process.env,
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(path.join(source, 'dist', 'img'), path.join(target, 'img'), { recursive: true });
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
  .replace('</head>', `${sharedCss}\n${sharedJs}\n<script>window.PraxisI18n.initEmbedded(${JSON.stringify({ namespaceList: namespaces, embedded }).replaceAll('</script', '<\\/script')});</script>\n</head>`)
  .replace(/<body\b/, `<body data-praxis-course="${id}" data-praxis-laboratory="true"`)
  .replace('<div id="root">', '<div id="praxis-original" data-praxis-sound-feedback="off"><div id="root">')
  .replace('</body>', `<a hidden data-offline-download href="${id}.zip" download>Offline (ZIP)</a></div><script type="module">await new Promise(resolve=>{if(document.querySelector('#root [role="tablist"]'))return resolve();const observer=new MutationObserver(()=>{if(document.querySelector('#root [role="tablist"]')){observer.disconnect();resolve();}});observer.observe(document.getElementById('root'),{childList:true,subtree:true});setTimeout(()=>{observer.disconnect();resolve();},5000);});const script=document.createElement('script');script.src='../../shared/course.js';script.dataset.course='${id}';script.dataset.title=${JSON.stringify(title)};script.dataset.subtitle=${JSON.stringify(subtitle)};document.body.append(script);</script></body>`);
html = withFavicon(withLinkPresentation(html));
html = html.replace(/[ \t]+$/gm, '');
await writeFile(path.join(target, 'index.html'), html, 'utf8');
