import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../');
const source = path.join(root, 'sources', 'circuite-de-curent-alternativ');
const sharedModules = [
  path.resolve(root, '..', 'Fizica-Interactiva', 'node_modules'),
  path.resolve(root, '..', '..', 'Fizica-Interactiva', 'node_modules'),
].find(candidate => existsSync(path.join(candidate, 'vite', 'package.json')));
if (!sharedModules) throw new Error('Shared Vite dependencies for the AC lesson were not found in the repository workspace.');
const projectModules = existsSync(path.join(root, 'node_modules', 'react', 'package.json'))
  ? path.join(root, 'node_modules')
  : sharedModules;
const require = createRequire(path.join(sharedModules, 'package.json'));
const { defineConfig } = require('vite');
const react = require('@vitejs/plugin-react').default;
const tailwindcss = require('tailwindcss');
const autoprefixer = require('autoprefixer');

export default defineConfig({
  root: source,
  base: './',
  plugins: [
    {
      name: 'praxis-ac-circuits-shell-adapter',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/components/Header.tsx')) return null;
        return code.replace(
          /\s*\{\/\* Top Praxis Utility Bar \*\/\}[\s\S]*?(?=\s*\{\/\* Main Navigation Tabs \+ Preferences Button \*\/\})/,
          '\n'
        ).replace(/\n\s*<\/div>(?=\n\s*\{\/\* Modals for Display \/ Library \/ Guide \*\/\})/, '');
      },
    },
    react(),
  ],
  css: {
    postcss: {
      plugins: [tailwindcss({ content: [path.join(source, 'index.html'), path.join(source, 'src/**/*.{ts,tsx}')], darkMode: 'class' }), autoprefixer()],
    },
  },
  resolve: {
    alias: [
      { find: /^react(?=\/|$)/, replacement: path.join(projectModules, 'react') },
      { find: /^react-dom(?=\/|$)/, replacement: path.join(projectModules, 'react-dom') },
      { find: /^motion\/react$/, replacement: path.join(sharedModules, 'motion', 'dist', 'es', 'react.mjs') },
      { find: /^lucide-react$/, replacement: path.join(sharedModules, 'lucide-react', 'dist', 'esm', 'lucide-react.js') },
    ],
  },
  build: { target: 'chrome100', outDir: path.join(source, 'dist'), emptyOutDir: true },
});
