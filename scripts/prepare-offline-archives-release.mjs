import {createHash} from 'node:crypto';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readManifest} from './lab-registry.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.join(root,'outputs','offline-release');
await mkdir(output,{recursive:true});
const {labs}=await readManifest();
const archives=[];
for(const {metadata,offline} of labs.filter(({offline})=>['archive','faraday'].includes(offline.kind))){
 const source=path.join(root,'public','simulari',metadata.id,offline.file);
 const bytes=await readFile(source);
 const asset=`${metadata.id}.zip`;
 await copyFile(source,path.join(output,asset));
 archives.push({id:metadata.id,title:metadata.title,sourcePath:`public/simulari/${metadata.id}/${offline.file}`,asset,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
const manifest={repository:'traianan/praxis-physics-lab',tag:'offline-archives-v1',archives};
await writeFile(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const sourceManifest={repository:manifest.repository,tag:manifest.tag,archives:archives.map(({id,title,sourcePath,asset,bytes,sha256})=>({id,title,sourceFile:path.basename(sourcePath),asset,bytes,sha256}))};
await writeFile(path.join(root,'offline-archives.release.json'),JSON.stringify(sourceManifest,null,2)+'\n');
console.log(`Prepared ${archives.length} offline archives (${archives.reduce((sum,item)=>sum+item.bytes,0)} bytes) in outputs/offline-release/.`);
