import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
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
const distAssets = path.join(source, 'dist', 'assets');
const viteCli = path.resolve(root, '..', 'Fizica-Interactiva', 'node_modules', 'vite', 'bin', 'vite.js');
const katexPackage = path.resolve(root, '..', 'Fizica-Interactiva', 'node_modules', 'katex');
const katexFontSource = path.join(katexPackage, 'dist', 'fonts');
const sharedFontTarget = path.join(root, 'public', 'vendor', 'katex', 'fonts');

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
const woff2Fonts = (await readdir(katexFontSource)).filter(file => /^KaTeX_.*\.woff2$/i.test(file));
if (!woff2Fonts.length) throw new Error('KaTeX WOFF2 font set is missing');
await mkdir(sharedFontTarget, { recursive: true });
for (const font of woff2Fonts) await cp(path.join(katexFontSource, font), path.join(sharedFontTarget, font));
await cp(path.join(katexPackage, 'LICENSE'), path.join(root, 'public', 'vendor', 'katex', 'LICENSE'));
await cp(distAssets, path.join(target, 'assets'), {
  recursive: true,
  filter: file => !/^KaTeX_.*\.(?:woff2?|ttf)$/i.test(path.basename(file)),
});
const fontMap = new Map(woff2Fonts.map(font => [font.replace(/\.woff2$/i, ''), font]));
for (const file of await readdir(path.join(target, 'assets'))) {
  if (!file.endsWith('.css')) continue;
  let css = await readFile(path.join(target, 'assets', file), 'utf8');
  css = css.replace(/@font-face\s*\{[^}]*\}/g, block => block.replace(/src\s*:[^;}]+;?/, src => {
    const url = src.match(/url\((['"]?)([^)'" ]+)\1\)/i);
    if (!url) return src;
    const hashedName = path.basename(url[2]);
    const originalName = [...fontMap.keys()].sort((a, b) => b.length - a.length).find(name => hashedName.startsWith(`${name}-`));
    if (!originalName) throw new Error(`Unknown KaTeX font asset: ${hashedName}`);
    return `src:url("../../../vendor/katex/fonts/${fontMap.get(originalName)}") format("woff2");`;
  }));
  await writeFile(path.join(target, 'assets', file), css, 'utf8');
}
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
