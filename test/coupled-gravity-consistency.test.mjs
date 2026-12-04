import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('coupled-oscillator readouts use the same gravity value as its physical model',async()=>{
 const source=await readFile(new URL('../public/shared/coupled.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/\b9\.81\b/);
 assert.match(source,/p\.L1\/M\.G/);
 assert.match(source,/p\.L2\/M\.G/);
 assert.match(source,/Math\.sqrt\(M\.G\/p\.L1\+2\*p\.k/);
});
