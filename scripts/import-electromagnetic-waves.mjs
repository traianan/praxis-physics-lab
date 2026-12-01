import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { labNamespaces } from './lab-registry.mjs';
import { withFavicon } from './favicon.mjs';
import { withLinkPresentation } from './link-presentation.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const id = 'unde-electromagnetice';
const source = path.join(root, 'sources', id);
const target = path.join(root, 'public/simulari', id);
const require = createRequire(path.resolve(root, '../Fizica-Interactiva/package.json'));
const postcss = require('postcss');
const namespaceList = await labNamespaces(id);
const embedded = { ro: {}, en: {} };
for (const language of Object.keys(embedded)) {
  for (const ns of namespaceList) {
    embedded[language][ns] = JSON.parse(await readFile(path.join(root, 'public/locales', ns, language + '.json'), 'utf8'));
  }
}

await mkdir(target, { recursive: true });
for (const name of ['js', 'css']) await cp(path.join(source, name), path.join(target, name), { recursive: true });

const css = postcss.parse(await readFile(path.join(source, 'css/style.css'), 'utf8'));
css.walkRules(rule => {
  if (rule.parent.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
  rule.selectors = rule.selectors.map(selector => {
    if (selector === ':root' || selector === 'body') return '#em-lesson';
    if (selector === 'html') return '#em-lesson';
    if (selector.startsWith('html[')) {
      return selector.replace(/^(html(?:\[[^\]]+\])+)(.*)$/, '$1 #em-lesson$2');
    }
    if (selector.startsWith('body.')) return selector.replace(/^(body(?:\.[\w-]+)+)(.*)$/, '$1 #em-lesson$2');
    return '#em-lesson ' + selector;
  });
});
await writeFile(path.join(target, 'css/style.css'), css.toString());
await cp(path.join(source, 'integration.css'), path.join(target, 'integration.css'));

const styles = ['tokens', 'components', 'lab-layout', 'laboratory', 'compact', 'whiteboard']
  .map(name => '<link rel="stylesheet" href="../../design-system/' + name + '.css">');
const scripts = ['i18n', 'sound', 'lab-header', 'lab-workspace', 'whiteboard', 'scientific-colors', 'canvas-resolution', 'course-localization', 'touch-interaction']
  .map(name => '<script src="../../shared/' + name + '.js"></script>');
const common = [
  ...styles,
  '<link rel="stylesheet" href="../../shared/course.css">',
  '<link rel="stylesheet" href="../../shared/site-navigation.css">',
  ...scripts,
  '<script>PraxisI18n.initEmbedded(' + JSON.stringify({ namespaceList, embedded }).replaceAll('</script', '<\\/script') + ');</script>',
].join('\n');

let html = await readFile(path.join(source, 'index.html'), 'utf8');
html = html
  .replace(/<link[^>]+(?:fonts\.gstatic|fonts\.googleapis)[^>]*>\r?\n/g, '')
  .replace('<link rel="stylesheet" href="css/style.css" />', common + '\n<link rel="stylesheet" href="./css/style.css">\n<link rel="stylesheet" href="./integration.css">')
  .replace(/<body>[\s\S]*?<main id="main">/, '<body data-praxis-course="' + id + '" data-praxis-laboratory="true">\n<div id="praxis-original" data-praxis-sound-feedback="off">\n<div id="em-lesson" data-workspace-layout="native">\n<main id="main">')
  .replace(/<section class="lesson-banner"[\s\S]*?<\/section>/, '')
  .replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, '<div class="em-lesson-links"><button class="btn btn-2" id="aboutBtn" type="button">Despre lecție</button><a class="btn btn-2" data-offline-download href="unde-electromagnetice.zip" download>Offline (ZIP)</a></div>')
  .replace(/<button[^>]+id="soundBtn2"[^>]*>[\s\S]*?<\/button>/, '')
  .replace('<script src="js/util.js">', '</div>\n</div>\n<script src="js/util.js">')
  .replace('</body>', '<script src="../../shared/course.js" data-course="' + id + '" data-title="Unde electromagnetice" data-subtitle="Câmp electromagnetic, spectru, propagare și aplicații"></script>\n</body>');
await writeFile(path.join(target, 'index.html'), withFavicon(withLinkPresentation(html)).replace(/[ \t]+$/gm, ''));
console.log('Unde electromagnetice: distribuția Web actualizată.');
