import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const shared = fileURLToPath(new URL('../../Fizica-Interactiva/node_modules/', import.meta.url));
const require = createRequire(path.join(shared, 'vite/package.json'));
const { defineConfig } = require('vite');
const react = require('@vitejs/plugin-react').default;

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: [
      ...['katex', 'd3-geo', 'topojson-client', 'lucide-react'].map(
        name => ({ find: name, replacement: path.join(shared, name) })
      ),
    ],
  },
  build: { target: 'chrome100' },
});
