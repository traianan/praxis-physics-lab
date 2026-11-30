import {readPraxisZip} from './zip.js';
await window.PraxisOfflineI18nReady;
const tr=text=>window.PraxisI18n.tr(text);

const $=id=>document.getElementById(id);
const archive=$('archive');
const status=$('status');
const downloads=$('downloads');
const showDownloads=$('show-downloads');
const cachePrefix='praxis-offline-lesson:';
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',
 css:'text/css; charset=utf-8',json:'application/json',webmanifest:'application/manifest+json',svg:'image/svg+xml',
 png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',ico:'image/x-icon',
 woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',mp3:'audio/mpeg',wav:'audio/wav',txt:'text/plain; charset=utf-8'};
const localUrl=(id,hash,file='index.html')=>new URL('imported/'+id+'/'+hash+'/'+file,location.href).href;
function message(text,state='ready',values){
 status.dataset.state=state;
 status.textContent=values?tr(text,values):tr(text);
}
function link(title,href){
 const a=document.createElement('a');
 a.textContent=title;
 a.href=href;
 return a;
}
async function start(){
 if(!navigator.serviceWorker||!globalThis.DecompressionStream||!globalThis.crypto?.subtle)throw Error(tr('Deschide această pagină în Chrome pe Android.'));
 const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
 await navigator.serviceWorker.ready;
 if(!registration.active)throw Error(tr('Pagina offline nu s-a putut pregăti.'));
 const response=await fetch('./archives.json');
 if(!response.ok)throw Error(tr('Catalogul arhivelor nu este disponibil.'));
 const {archives,previous}=await response.json();
 const lessons=new Map(archives.map(lesson=>[lesson.id,lesson]));
 const known=new Map(Object.entries(previous));
 for(const lesson of archives){
  known.set(lesson.sha256,lesson.id);
  const li=document.createElement('li');
  const download=link(lesson.title,'../'+lesson.path);
  download.download='';
  li.append(download);
  $('available').append(li);
 }
 downloads.hidden=false;
 showDownloads.hidden=false;
 showDownloads.addEventListener('click',event=>{
  event.preventDefault();
  downloads.open=true;
  downloads.querySelector('summary').focus();
 });
 async function showSaved(){
  const entries=new Map();
  for(const name of await caches.keys()){
   if(!name.startsWith(cachePrefix))continue;
   const [id,hash]=name.slice(cachePrefix.length).split(':');
   if(!lessons.has(id))continue;
   const href=localUrl(id,hash);
   if(await caches.match(href,{cacheName:name}))entries.set(id,href);
  }
  $('saved').replaceChildren();
  $('empty').hidden=entries.size>0;
  for(const [id,href] of entries){
   const lesson=lessons.get(id);
   const li=document.createElement('li'),remove=document.createElement('button');
   remove.textContent=tr('Șterge');
   remove.setAttribute('aria-label',tr('Șterge {title}').replace('{title}',lesson.title));
   remove.addEventListener('click',async()=>{
    try{
     for(const key of await caches.keys())if(key.startsWith(cachePrefix+id+':'))await caches.delete(key);
     await showSaved();
     message('Lecția a fost ștearsă din Chrome.');
    }catch{message('Lecția nu a putut fi ștearsă. Încearcă din nou din lista de lecții salvate.','error');}
   });
   li.append(link(lesson.title,href),remove);
   $('saved').append(li);
  }
 }
 archive.addEventListener('change',async()=>{
  const file=archive.files[0];
  if(!file)return;
  archive.disabled=true;
  message('Se verifică arhiva…','pending');
  try{
   if(file.size>20*1024*1024)throw Error('Arhiva depășește 20 MB. Alege un ZIP Praxis de cel mult 20 MB.');
   const buffer=await file.arrayBuffer();
   const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
   const hash=Array.from(digest,byte=>byte.toString(16).padStart(2,'0')).join('');
   const id=known.get(hash);
   // Imported HTML runs as this site. Accept only exact, published Praxis archives.
   if(!id)throw Error('Arhivă Praxis necunoscută. Descarcă ZIP-ul din catalog și alege-l din nou.');
   const cache=await caches.open(cachePrefix+id+':'+hash);
   const index=localUrl(id,hash);
   if(!await cache.match(index)){
    let html;
    for await(const {file,decoded} of readPraxisZip(buffer)){
     const type=types[file.split('.').at(-1).toLowerCase()]||'application/octet-stream';
     const item=new Response(decoded,{headers:{'Content-Type':type}});
     if(file==='index.html')html=item;
     else await cache.put(localUrl(id,hash,file),item);
    }
    await cache.put(index,html);
   }
   await showSaved();
   message('{title} este gata. Deschide lecția din lista „Lecții salvate”.','ready',{title:lessons.get(id).title});
  }catch(error){message(error.name==='QuotaExceededError'? 'Nu este suficient spațiu în Chrome pentru această lecție. Eliberează spațiu și încearcă din nou.':error.message,'error');}
  finally{archive.value='';archive.disabled=false;}
 });
 await showSaved();
 message('Pagina este gata pentru utilizare fără internet.');
 archive.disabled=false;
}
start().catch(error=>message(error.message,'error'));
