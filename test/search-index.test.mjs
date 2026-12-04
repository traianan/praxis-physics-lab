import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {findSimulations} from '../public/catalog.js';

test('lesson search index covers the registry and finds terms from lesson content',async()=>{
 const [manifest,indexText]=await Promise.all([
  readFile(new URL('../labs.manifest.json',import.meta.url),'utf8'),
  readFile(new URL('../public/search-index.json',import.meta.url),'utf8'),
 ]);
 const ids=JSON.parse(manifest).labs.map(lab=>lab.metadata.id);
 const index=JSON.parse(indexText);
 assert.deepEqual(Object.keys(index).sort(),ids.sort());
 assert.ok(Buffer.byteLength(indexText)<500000,'the lazy index should stay compact');
 const refraction=findSimulations('','refracție',index).map(lab=>lab.id);
 assert.ok(refraction.includes('reflexia-refractia')&&refraction.includes('unde-electromagnetice'));
 const resonance=findSimulations('','rezonanță',index).map(lab=>lab.id);
 assert.ok(resonance.includes('coarde-tuburi-sonore')&&resonance.includes('figuri-chladni'));
 assert.deepEqual(findSimulations('miscare','refracție',index),[],'chapter filters still apply to content matches');
});

test('the library loads the content index only when a query is present',async()=>{
 const app=await readFile(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(app,/if\(query\.trim\(\)&&!contentIndex&&!contentIndexPromise\)\{contentIndexPromise=fetch\('\.\/search-index\.json'\)/);
});
