import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readManifest} from './lab-registry.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const release=JSON.parse(await readFile(path.join(root,'offline-archives.release.json'),'utf8'));
const {labs}=await readManifest();
let updated=0;
for(const {metadata,offline} of labs.filter(({offline})=>['archive','faraday'].includes(offline.kind))){
 const asset=release.archives.find(entry=>entry.id===metadata.id);
 if(!asset||asset.sourceFile!==offline.file)throw new Error('Offline release manifest mismatch for '+metadata.id);
 const file=path.join(root,'public/simulari',metadata.id,'index.html');
 let html=await readFile(file,'utf8');
 const tag=`<script defer src="../../shared/offline-links.js" data-praxis-offline-links data-asset="${asset.asset}" data-repository="${release.repository}" data-release="${release.tag}"></script>`;
 const existing=/<script\b[^>]*data-praxis-offline-links[^>]*><\/script>/i;
 if(existing.test(html))html=html.replace(existing,tag);
 else if(/<\/body>/i.test(html))html=html.replace(/<\/body>/i,tag+'</body>');
 else throw new Error('Cannot add release download links to '+metadata.id+': missing </body>');
 await writeFile(file,html);
 updated++;
}
console.log(`Updated release download links in ${updated} laboratory pages.`);
