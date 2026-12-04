import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const publicDir=path.join(root,'public');
const base='https://praxis-physics-lab.vercel.app';
const manifest=JSON.parse(await readFile(path.join(root,'labs.manifest.json'),'utf8'));
const routes=['/','/lectii/','/harta/','/offline/','/despre/','/contact/','/confidentialitate/','/termeni/',...manifest.labs.map(({metadata})=>`/simulari/${metadata.id}/index.html`)];
await mkdir(publicDir,{recursive:true});
await writeFile(path.join(publicDir,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
await writeFile(path.join(publicDir,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(route=>`  <url><loc>${base}${route}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(path.join(publicDir,'manifest.webmanifest'),JSON.stringify({name:'Praxis Science Lab · Fizică',short_name:'Praxis Fizică',lang:'ro',start_url:'/',scope:'/',display:'standalone',background_color:'#f5f7f4',theme_color:'#216e61',icons:[{src:'/assets/favicon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]},null,2)+'\n');
await writeFile(path.join(publicDir,'404.html'),'<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#216e61"><title>Pagina nu există · Praxis Science Lab</title><link rel="icon" href="/assets/favicon.svg"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f7f4;color:#17231d;font:18px/1.6 system-ui,sans-serif}.card{max-width:38rem;padding:2rem}h1{font-size:clamp(2rem,7vw,4rem);line-height:1.05}a{color:#17685f}</style></head><body><main class="card"><p>Praxis Science Lab · Fizică</p><h1>Pagina nu există</h1><p>Adresa poate fi greșită sau lecția a fost mutată.</p><p><a href="/">Înapoi la bibliotecă</a></p><hr><h2 lang="en">Page not found</h2><p lang="en">The address may be wrong or the lesson may have moved.</p><p><a href="/" lang="en">Return to the library</a></p></main></body></html>');
console.log(`Generated SEO and web app metadata for ${manifest.labs.length} laboratories.`);
