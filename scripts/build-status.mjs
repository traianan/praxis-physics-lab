import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const {chapters,labs}=JSON.parse(await readFile(path.join(root,'labs.manifest.json'),'utf8'));
const offline=labs.reduce((counts,lab)=>{const kind=lab.offline?.kind||'unspecified';counts[kind]=(counts[kind]||0)+1;return counts;},{});
const release=JSON.parse(await readFile(path.join(root,'offline-archives.release.json'),'utf8'));
const text=`# Praxis-Fizica — status rapid\n\nGenerat din labs.manifest.json de comanda status:generate.\n\n- Catalog: ${labs.length} laboratoare în ${chapters.length} capitole.\n- Distribuție offline: ${(offline.archive||0)+(offline.faraday||0)} arhive (${offline.archive||0} obișnuite, ${offline.faraday||0} Faraday) și ${offline['web-only']||0} web-only.\n- Arhive offline: GitHub Release ${release.tag}; ZIP-urile sunt excluse din Git și din dist/.\n- Sursa site-ului: public/; preview direct: npm start.\n- Build complet: npm run build (generare intenționată în sursă, apoi distribuție).\n- Build pur al distribuției: npm run build:dist; preview: npm run preview:dist.\n- Verificări: npm run check; raport axe: npm run audit:a11y.\n- Deciziile și istoricul: PROGRESS.md; reguli de laborator: docs/REGULI_LABORATOARE.md.\n`;
await writeFile(path.join(root,'STATUS.md'),text);
