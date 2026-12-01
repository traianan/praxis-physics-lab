import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { labNamespaces } from './lab-registry.mjs';
import { withFavicon } from './favicon.mjs';
import { withLinkPresentation } from './link-presentation.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const id = 'elemente-de-acustica';
const source = path.join(root, 'sources', id);
const target = path.join(root, 'public/simulari', id);
const modules = path.resolve(root, '../Fizica-Interactiva/node_modules');
const require = createRequire(path.join(modules, 'package.json'));
const postcss = require('postcss');
const tailwind = require('tailwindcss');

await mkdir(target, { recursive: true });
await cp(path.join(source, 'public/assets'), path.join(target, 'assets'), { recursive: true });
await build({
  entryPoints: [path.join(source, 'src/main.tsx')],
  bundle: true,
  minify: true,
  legalComments: 'inline',
  jsx: 'automatic',
  target: 'chrome100',
  define: { 'process.env.NODE_ENV': '"production"' },
  nodePaths: [modules],
  plugins: [{
    name: 'praxis-source-adapter',
    setup(builder) {
      builder.onLoad({ filter: /[/\\]src[/\\]index\.css$/ }, async args => {
        const original = await readFile(args.path, 'utf8');
        return {
          contents: original
            .replace('@import "tailwindcss";', '@tailwind base;\n@tailwind components;\n@tailwind utilities;')
            .replace(/^@custom-variant dark[^;]+;\s*$/m, ''),
          loader: 'css',
        };
      });
      const projectRequire = createRequire(path.join(root, 'package.json'));
      builder.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, args => ({
        path: projectRequire.resolve(args.path),
      }));
    },
  }],
  outfile: path.join(target, 'app.js'),
});
const css = await readFile(path.join(target, 'app.css'), 'utf8');
const compiled = await postcss([tailwind({
  darkMode: ['class', '[data-praxis-theme="dark"]'],
  content: [path.join(source, 'src/**/*.{ts,tsx}'), path.join(source, 'index.html')],
  corePlugins: { preflight: false },
})]).process(css, { from: undefined });
await writeFile(path.join(target, 'app.css'), compiled.css);
await cp(path.join(source, 'integration.css'), path.join(target, 'integration.css'));

const namespaceList = await labNamespaces(id);
const embedded = { ro: {}, en: {} };
for (const language of Object.keys(embedded)) {
  for (const namespace of namespaceList) {
    embedded[language][namespace] = JSON.parse(await readFile(path.join(root, 'public/locales', namespace, language + '.json'), 'utf8'));
  }
}
const styles = ['tokens', 'components', 'lab-layout', 'laboratory', 'compact', 'whiteboard']
  .map(name => '<link rel="stylesheet" href="../../design-system/' + name + '.css">');
const scripts = ['i18n', 'sound', 'lab-header', 'lab-workspace', 'whiteboard', 'scientific-colors', 'canvas-resolution', 'course-localization', 'touch-interaction']
  .map(name => '<script src="../../shared/' + name + '.js"></script>');
const header = [
  ...styles,
  '<link rel="stylesheet" href="../../shared/course.css">',
  '<link rel="stylesheet" href="../../shared/site-navigation.css">',
  '<link rel="stylesheet" href="./app.css">',
  '<link rel="stylesheet" href="./integration.css">',
  ...scripts,
  '<script>PraxisI18n.initEmbedded(' + JSON.stringify({ namespaceList, embedded }).replaceAll('</script', '<\\/script') + ');</script>',
].join('\n');
let html = await readFile(path.join(source, 'index.html'), 'utf8');
html = html.replace('</head>', header + '\n</head>')
  .replace('<body ', '<body data-praxis-course="' + id + '" data-praxis-laboratory="true" ')
  .replace('<div id="root"></div>', '<div id="praxis-original" data-praxis-sound-feedback="off"><div id="root"></div><a hidden data-offline-download href="' + id + '.zip" download>Offline (ZIP)</a></div>')
  .replace('<script type="module" src="/src/main.tsx"></script>', '<script src="../../shared/course.js" data-course="' + id + '" data-title="Elemente de acustică" data-subtitle="Unde sonore, decibeli și aplicații" defer></script>\n<script src="./app.js" defer></script>');
await writeFile(path.join(target, 'index.html'), withFavicon(withLinkPresentation(html)));
console.log('Elemente de acustică: distribuția Web actualizată.');
