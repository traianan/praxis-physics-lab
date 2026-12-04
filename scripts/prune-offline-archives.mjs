import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstat,readFile,unlink} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readManifest} from './lab-registry.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const release=JSON.parse(await readFile(path.join(root,'offline-archives.release.json'),'utf8'));
if(release.repository!=='traianan/praxis-physics-lab'||release.tag!=='offline-archives-v1')throw new Error('Unexpected offline release target');
const remote=JSON.parse(execFileSync('gh',['release','view',release.tag,'--repo',release.repository,'--json','assets,tagName,isDraft'],{cwd:root,encoding:'utf8'}));
if(remote.tagName!==release.tag||remote.isDraft)throw new Error('Offline release is not published');
const releaseManifest=await readFile(path.join(root,'outputs/offline-release/manifest.json'));
const expectedRemote=[...release.archives.map(({asset,bytes,sha256})=>({name:asset,size:bytes,digest:'sha256:'+sha256})),{name:'manifest.json',size:releaseManifest.length,digest:'sha256:'+createHash('sha256').update(releaseManifest).digest('hex')}];
if(remote.assets.length!==expectedRemote.length)throw new Error('Published release asset count differs from the local manifest');
for(const expected of expectedRemote){
 const actual=remote.assets.find(asset=>asset.name===expected.name);
 if(!actual||actual.size!==expected.size||actual.digest!==expected.digest)throw new Error('Published release asset mismatch: '+expected.name);
}
const {labs}=await readManifest();
const eligible=labs.filter(({offline})=>['archive','faraday'].includes(offline.kind));
if(eligible.length!==release.archives.length)throw new Error('Offline release manifest does not match the catalog');
const checked=[];
for(const {metadata,offline} of eligible){
 const asset=release.archives.find(entry=>entry.id===metadata.id);
 if(!asset||asset.sourceFile!==offline.file)throw new Error('Manifest mapping mismatch: '+metadata.id);
 const file=path.resolve(root,'public','simulari',metadata.id,offline.file);
 if(!file.startsWith(path.resolve(root,'public','simulari')+path.sep))throw new Error('Archive path escapes public/simulari');
 const info=await lstat(file);
 if(!info.isFile()||info.isSymbolicLink())throw new Error('Expected regular archive file: '+file);
 const bytes=await readFile(file);
 if(bytes.length!==asset.bytes||createHash('sha256').update(bytes).digest('hex')!==asset.sha256)throw new Error('Local archive differs from published asset: '+metadata.id);
 const copy=await readFile(path.join(root,'outputs','offline-release',asset.asset));
 if(!bytes.equals(copy))throw new Error('Prepared asset differs from public archive: '+metadata.id);
 checked.push(file);
}
for(const file of checked)await unlink(file);
console.log(`Removed ${checked.length} local ZIPs after verifying the published release and every SHA-256 hash.`);
