import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

const root=new URL('../public/',import.meta.url);
const text=path=>readFile(new URL(path,root),'utf8');

test('generated discovery files point to every catalog lesson',async()=>{
 const [manifest,sitemap,robots,appManifest,notFound,home]=await Promise.all([
  readFile(new URL('../labs.manifest.json',import.meta.url),'utf8'),text('sitemap.xml'),text('robots.txt'),text('manifest.webmanifest'),text('404.html'),text('index.html'),
 ]);
 const ids=JSON.parse(manifest).labs.map(lab=>lab.metadata.id);
 const urls=[...sitemap.matchAll(/<loc>[^<]+\/simulari\/([^/]+)\/index\.html<\/loc>/g)].map(([,id])=>id);
 assert.deepEqual(urls.sort(),ids.slice().sort());
 assert.match(robots,/Sitemap: https:\/\/praxis-physics-lab\.vercel\.app\/sitemap\.xml/);
 assert.equal(JSON.parse(appManifest).start_url,'/');
 assert.match(home,/rel="manifest" href="\.\/manifest\.webmanifest"/);
 assert.match(notFound,/<h1>Pagina nu există<\/h1>/);
});
