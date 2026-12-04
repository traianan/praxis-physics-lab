import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readManifest} from './lab-registry.mjs';

const root=new URL('../',import.meta.url),id='fetele-numarului-pi';
const {labs}=await readManifest(),lab=labs.find(entry=>entry.metadata.id===id);
if(!lab||lab.offline.kind!=='archive')throw Error('Pi lesson must be registered as an offline archive.');
const bytes=await readFile(new URL('public/simulari/'+id+'/'+lab.offline.file,root));
const file=new URL('offline-archives.release.json',root),release=JSON.parse(await readFile(file,'utf8'));
const next={id,title:lab.metadata.title,sourceFile:lab.offline.file,asset:id+'.zip',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
const entries=release.archives.filter(entry=>entry.id!==id);
const position=labs.filter(entry=>['archive','faraday'].includes(entry.offline.kind)).findIndex(entry=>entry.metadata.id===id);
entries.splice(position,0,next);
release.archives=entries;
await writeFile(file,JSON.stringify(release,null,2)+'\n');
console.log('Updated the π archive release metadata ('+next.bytes+' bytes, SHA-256 '+next.sha256+').');
