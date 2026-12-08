const SHELL_CACHE='praxis-library-shell-v2';
const VISITED_CACHE='praxis-library-visited-v1';
const MAX_VISITED_ENTRIES=500;
const SHELL=[
 '/',
 '/index.html',
 '/styles.css',
 '/library.css',
 '/board.css',
 '/app.js',
 '/catalog.js',
 '/manifest.webmanifest',
 '/assets/favicon.svg',
 '/design-system/tokens.css',
 '/design-system/components.css',
 '/shared/sound.js',
 '/shared/content-types.bundle.js',
 '/shared/site-navigation.js',
 '/shared/site-navigation.css',
 '/shared/site-info.css',
 '/shared/privacy.js',
 '/shared/i18n.js',
 '/locales/common/ro.json',
 '/locales/common/en.json'
];

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(SHELL_CACHE);
 await cache.addAll(SHELL.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('praxis-library-')&&![SHELL_CACHE,VISITED_CACHE].includes(name))await caches.delete(name);
 await self.clients.claim();
})()));

async function saveVisited(request,response){
 if(!response?.ok||response.type!=='basic'||response.status===206)return;
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/')||/\.zip$/i.test(url.pathname)||url.pathname.includes('/releases/download/'))return;
 const length=Number(response.headers.get('content-length'));
 if(Number.isFinite(length)&&length>5*1024*1024)return;
 const cache=await caches.open(VISITED_CACHE);
 await cache.put(request,response.clone());
 const keys=await cache.keys();
 if(keys.length>MAX_VISITED_ENTRIES)for(const old of keys.slice(0,keys.length-MAX_VISITED_ENTRIES))await cache.delete(old);
}

async function saveShell(request,response){
 if(!response?.ok||response.type!=='basic'||response.status===206)return;
 const length=Number(response.headers.get('content-length'));
 if(Number.isFinite(length)&&length>5*1024*1024)return;
 const cache=await caches.open(SHELL_CACHE);
 await cache.put(request,response.clone());
}

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.headers.has('range'))return;
 const url=new URL(request.url);
 const scope=new URL(self.registration.scope);
 if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 if(url.pathname.startsWith('/api/')||/\.zip$/i.test(url.pathname)||url.pathname.includes('/releases/download/'))return;
 const shellUrl=SHELL.some(path=>new URL(path,scope).href===url.href);
 event.respondWith((async()=>{
  const shellCache=shellUrl?await caches.open(SHELL_CACHE):null;
  const cached=shellCache?await shellCache.match(request,{ignoreSearch:false}):await caches.match(request,{ignoreSearch:false});
  if(cached){
   void fetch(request).then(response=>shellUrl?saveShell(request,response):saveVisited(request,response)).catch(()=>{});
   return cached;
  }
  try{
   const response=await fetch(request);
   if(shellUrl)await saveShell(request,response);else await saveVisited(request,response);
   return response;
  }catch(error){
   const fallback=shellUrl?await shellCache.match(request,{ignoreSearch:true}):await caches.match(request,{ignoreSearch:true});
   if(fallback)return fallback;
   throw error;
  }
 })());
});
