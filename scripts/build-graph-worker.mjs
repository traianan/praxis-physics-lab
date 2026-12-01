import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const result = await build({
  entryPoints: [fileURLToPath(new URL('./graph-force-worker.js', import.meta.url))],
  bundle: true, minify: true, write: false, platform: 'browser', target: 'chrome100',
});
const output = new URL('../public/harta/force-worker.bundle.js', import.meta.url);
const bundle = result.outputFiles[0].text;
if (await readFile(output, 'utf8').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return '';
}) !== bundle) await writeFile(output, bundle);
