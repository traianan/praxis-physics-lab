import test from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';

test('library offline worker precaches the catalog and caches recently visited same-origin pages',async()=>{
 const worker=await readFile(new URL('../public/sw.js',import.meta.url),'utf8');
 const registration=await readFile(new URL('../public/shared/register-offline-worker.js',import.meta.url),'utf8');
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 for(const path of ['/','/index.html','/styles.css','/library.css','/board.css','/app.js','/catalog.js','/manifest.webmanifest','/assets/favicon.svg','/design-system/tokens.css','/design-system/components.css','/shared/sound.js','/shared/content-types.bundle.js','/shared/site-navigation.js','/shared/site-navigation.css','/shared/site-info.css','/shared/privacy.js','/shared/i18n.js','/locales/common/ro.json','/locales/common/en.json']){
  const file=path==='/'?new URL('../public/index.html',import.meta.url):new URL('../public'+path,import.meta.url);
  await access(file);
  assert.ok(worker.includes(`'${path}'`),path);
 }
 assert.match(html,/shared\/register-offline-worker\.js/);
 assert.match(registration,/navigator\.serviceWorker\.register/);
 assert.match(worker,/praxis-library-visited-v1/);
 assert.match(worker,/MAX_VISITED_ENTRIES=500/);
 assert.match(worker,/url\.origin!==scope\.origin/);
 assert.match(worker,/url\.pathname\.startsWith\('\/api\/'\)/);
 assert.match(worker,/\.zip\$/i);
});
