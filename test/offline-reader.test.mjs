import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {access} from 'node:fs/promises';
import {readManifest} from '../scripts/lab-registry.mjs';
import {readPraxisZip} from '../public/offline/zip.js';

test('the Android reader can unpack each locally prepared release archive',async t=>{
 const release=JSON.parse(await readFile(new URL('../offline-archives.release.json',import.meta.url),'utf8'));
 const first=new URL('../outputs/offline-release/'+release.archives[0].asset,import.meta.url);
 try{await access(first);}catch{t.skip('run npm run release:offline:prepare before local archive validation');return;}
 for(const {metadata,offline} of (await readManifest()).labs.filter(lab=>['archive','faraday'].includes(lab.offline.kind))){
  const asset=release.archives.find(entry=>entry.id===metadata.id);
  assert.equal(asset.sourceFile,offline.file);
  const bytes=await readFile(new URL('../outputs/offline-release/'+asset.asset,import.meta.url));
  let entry;
  for await(const {file,decoded} of readPraxisZip(new Uint8Array(bytes).buffer)){
   if(file==='index.html')entry=new TextDecoder().decode(decoded);
  }
  assert.match(entry||'',/<html\b/i,metadata.id);
 }
});

test('the Android reader rejects unsafe archive paths and truncated input',async t=>{
 const release=JSON.parse(await readFile(new URL('../offline-archives.release.json',import.meta.url),'utf8'));
 const entry=release.archives.find(archive=>archive.id==='legea-lui-hooke');
 const archiveUrl=new URL('../outputs/offline-release/'+entry.asset,import.meta.url);
 try{await access(archiveUrl);}catch{t.skip('run npm run release:offline:prepare before local archive validation');return;}
 const bytes=await readFile(archiveUrl);
 const damaged=new Uint8Array(bytes);
 damaged.set(new TextEncoder().encode('../'),30);
 await assert.rejects(async()=>{for await(const _ of readPraxisZip(damaged.buffer)){}},/Cale ZIP/);
 await assert.rejects(async()=>{for await(const _ of readPraxisZip(new Uint8Array(bytes.subarray(0,20)).buffer)){}},/incomplet/);
});

test('the published offline catalog identifies only the exact distributed archives',async()=>{
 const published=await readFile(new URL('../dist/offline/archives.json',import.meta.url));
 assert.deepEqual(await readFile(new URL('../public/offline/archives.json',import.meta.url)),published);
 const catalog=JSON.parse(published);
 const {labs}=await readManifest();
 const release=JSON.parse(await readFile(new URL('../offline-archives.release.json',import.meta.url),'utf8'));
 assert.deepEqual(catalog.archives.map(x=>x.id),labs.filter(lab=>['archive','faraday'].includes(lab.offline.kind)).map(x=>x.metadata.id));
 for(const item of catalog.archives){
  const released=release.archives.find(archive=>archive.id===item.id);
  assert.equal(item.sha256,released.sha256,item.id);
  assert.equal(item.bytes,released.bytes,item.id);
  assert.equal(item.url,`https://github.com/${release.repository}/releases/download/${release.tag}/${encodeURIComponent(released.asset)}`);
 }
});

test('wave and motion lessons link to their registered offline archives',async()=>{
 const ids=['unde-mecanice','viteza-si-acceleratia','miscarea-curbilinie-plana'];
 for(const {metadata,offline} of (await readManifest()).labs.filter(lab=>ids.includes(lab.metadata.id))){
  const html=await readFile(new URL('../public/'+metadata.href,import.meta.url),'utf8');
  const release=JSON.parse(await readFile(new URL('../offline-archives.release.json',import.meta.url),'utf8'));
  assert.ok(html.includes('data-praxis-offline-links'),metadata.id);
  assert.ok(html.includes('data-asset="'+metadata.id+'.zip"'),metadata.id);
 }
});

test('every archive lesson resolves downloads through its release asset',async()=>{
 const {labs}=await readManifest();
 for(const {metadata,offline} of labs.filter(lab=>['archive','faraday'].includes(lab.offline.kind))){
  const html=await readFile(new URL('../public/'+metadata.href,import.meta.url),'utf8');
  assert.match(html,/<script defer src="\.\.\/\.\.\/shared\/offline-links\.js"[^>]*data-praxis-offline-links/,metadata.id);
  assert.ok(html.includes('data-asset="'+metadata.id+'.zip"'),metadata.id);
  assert.equal(offline.file.endsWith('.zip'),true,metadata.id);
 }
 const app=await readFile(new URL('../public/offline/app.js',import.meta.url),'utf8');
 assert.match(app,/link\(lesson\.title,lesson\.url\)/);
});
