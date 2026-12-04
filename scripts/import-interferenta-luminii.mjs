import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { labNamespaces, labMetadata } from './lab-registry.mjs';
import { withFavicon } from './favicon.mjs';
import { withLinkPresentation } from './link-presentation.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const id = 'interferenta-luminii';
const source = path.join(root, 'sources', id);
const target = path.join(root, 'public/simulari', id);
const modules = path.resolve(root, '../Fizica-Interactiva/node_modules');
const moduleRequire = createRequire(path.join(modules, 'package.json'));
const postcss = moduleRequire('postcss');
const tailwind = moduleRequire('tailwindcss');

await mkdir(target, { recursive: true });
await cp(path.join(source, 'assets'), path.join(target, 'assets'), { recursive: true, force: true });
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
      builder.onLoad({ filter: /[/\\]src[/\\]index\.css$/ }, async (args) => ({
        contents: (await readFile(args.path, 'utf8'))
          .replace('@import "tailwindcss";', '@tailwind base;\n@tailwind components;\n@tailwind utilities;')
          .replace(/^@custom-variant dark[^;]+;\s*$/m, ''),
        loader: 'css',
      }));
      const projectRequire = createRequire(path.join(root, 'package.json'));
      builder.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, (args) => ({
        path: projectRequire.resolve(args.path),
      }));
    },
  }],
  outfile: path.join(target, 'app.js'),
});

const generatedCss = await readFile(path.join(target, 'app.css'), 'utf8');
const compiledCss = await postcss([tailwind({
  content: [path.join(source, 'src/**/*.{ts,tsx}'), path.join(source, 'index.source.html')],
  corePlugins: { preflight: false },
})]).process(generatedCss, { from: undefined });
const scopedCss = postcss.parse(compiledCss.css);
scopedCss.walkRules((rule) => {
  let parent = rule.parent;
  while (parent && parent.type !== 'root') {
    if (parent.type === 'atrule' && /keyframes$/i.test(parent.name)) return;
    parent = parent.parent;
  }
  rule.selectors = rule.selectors.map((selector) => {
    if (selector === ':root' || selector === 'html' || selector === 'body') return '#praxis-original';
    if (/^(?::root|html|body)(?=[\s.#:[{>+~])/.test(selector)) {
      return selector.replace(/^(?::root|html|body)/, '#praxis-original');
    }
    return '#praxis-original ' + selector;
  });
});
await writeFile(path.join(target, 'app.css'), scopedCss.toString());
await cp(path.join(source, 'integration.css'), path.join(target, 'integration.css'));

const namespaces = await labNamespaces(id);
const embedded = { ro: {}, en: {} };
for (const language of Object.keys(embedded)) {
  for (const namespace of namespaces) {
    embedded[language][namespace] = JSON.parse(await readFile(path.join(root, 'public/locales', namespace, language + '.json'), 'utf8'));
  }
}
const sharedStyles = ['tokens', 'components', 'lab-layout', 'laboratory', 'compact', 'whiteboard']
  .map((name) => `<link rel="stylesheet" href="../../design-system/${name}.css">`);
const sharedScripts = ['i18n', 'sound', 'lab-header', 'lab-workspace', 'whiteboard', 'scientific-colors', 'canvas-resolution', 'course-localization', 'touch-interaction']
  .map((name) => `<script src="../../shared/${name}.js"></script>`);
const common = [
  ...sharedStyles,
  '<link rel="stylesheet" href="../../shared/course.css">',
  '<link rel="stylesheet" href="../../shared/site-navigation.css">',
  '<link rel="stylesheet" href="./app.css">',
  '<link rel="stylesheet" href="./integration.css">',
  ...sharedScripts,
  '<script>PraxisI18n.initEmbedded(' + JSON.stringify({ namespaceList: namespaces, embedded }).replaceAll('</script', '<\\/script') + ');</script>',
].join('\n');

let html = await readFile(path.join(source, 'index.source.html'), 'utf8');
html = html
  .replace(/<link rel="preconnect" href="https:\/\/fonts\.(?:googleapis|gstatic)\.com"[^>]*>\s*/g, '')
  .replace(/<link\s+[\s\S]*?href="https:\/\/fonts\.googleapis\.com[^"]*"[\s\S]*?>\s*/g, '')
  .replace('</head>', common + '\n</head>')
  .replace('<body ', `<body data-praxis-course="${id}" data-praxis-laboratory="true" `)
  .replace('<div id="root"></div>', '<div id="praxis-original" data-praxis-sound-feedback="off"><h1 class="praxis-sr-only">Interferența luminii</h1><div id="root"></div></div>')
  .replace('<script type="module" src="/src/main.tsx"></script>', `<script src="../../shared/course.js" data-course="${id}" data-title="Interferența luminii" data-subtitle="Interferență, dispozitivul Young și franje localizate" defer></script>\n<script src="./app.js" defer></script>`);
html = html.replace('</body>', '<script>(()=>{const root=document.querySelector("#praxis-original"),title=root?.querySelector(".praxis-sr-only");if(!root||!title)return;const fix=()=>{const main=root.querySelector("main");if(!main)return;main.prepend(title);observer.disconnect()};const observer=new MutationObserver(fix);observer.observe(root,{childList:true,subtree:true});fix()})();</script></body>');
await writeFile(path.join(target, 'index.html'), withFavicon(withLinkPresentation(html)));

const metadata = await labMetadata(id);
console.log(`Lecție integrată: ${metadata.title}; ${id}; active: ${metadata.status}.`);
