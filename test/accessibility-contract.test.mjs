import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');

test('brand accessible name starts with the visible brand text',async()=>{
 const html=await read('public/index.html');
 assert.match(html,/class="brand"[^>]*aria-label="praxis SCIENCE LAB — Acasă"/);
 assert.match(html,/class="brand-name">praxis<small>SCIENCE LAB<\/small>/);
});

test('interference lesson retains an accessible heading when its duplicate banner is hidden',async()=>{
 const [html,css]=await Promise.all([read('public/simulari/interferenta-luminii/index.html'),read('public/simulari/interferenta-luminii/integration.css')]);
 assert.match(html,/<h1 class="praxis-sr-only">Interferența luminii<\/h1>/);
 assert.match(css,/\.praxis-sr-only\s*\{/);
});
