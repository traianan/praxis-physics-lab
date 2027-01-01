import {createServer} from '../serve.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PRAXIS_PLAYWRIGHT_MODULE?pathToFileURL(process.env.PRAXIS_PLAYWRIGHT_MODULE).href:'playwright-core');
assert(process.argv.includes('--source'));
const out=process.env.QA_OUT;
const server=createServer().listen(0,'127.0.0.1');
await once(server,'listening');
const b=await chromium.connectOverCDP(process.env.QA_CDP);
const context=await b.newContext({colorScheme:'dark',deviceScaleFactor:1,locale:'ro-RO'});
const p=await context.newPage(),errors=[];
p.on('pageerror',e=>errors.push(e.message));
const session=await context.newCDPSession(p);
await session.send('Emulation.setAutoDarkModeOverride',{enabled:true});
await p.addInitScript(()=>{
 const request=requestAnimationFrame.bind(window),counts={};
 window.requestAnimationFrame=fn=>request(t=>{counts[fn.name]=(counts[fn.name]||0)+1;fn(t)});
 window.counts=counts;
});
try{
 for(const id of ['condensatorul','laboratorul-electromagnetic-faraday']){
  await p.setViewportSize({width:1920,height:1080});
  await p.goto('http://127.0.0.1:'+server.address().port+'/simulari/'+id+'/index.html');
  await p.waitForFunction(()=>window.CapacitorLab||window.PraxisFaraday);
  if(out){
   await mkdir(out,{recursive:true});
   for(const [width,height] of [[1920,1080],[1024,768],[3840,2160]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(900);
    const geometry=await p.evaluate(()=>[devicePixelRatio,document.documentElement.scrollWidth,...[...document.querySelectorAll('canvas')].map(c=>[c.getBoundingClientRect(),getComputedStyle(c).display,c.width,c.height])]);
    await writeFile(out+'/'+id+width+'.json',JSON.stringify(geometry));
    await p.screenshot({path:out+'/'+id+width+'.png'});
   }
  }
  await p.setViewportSize({width:1280,height:900});
  if(id==='condensatorul'){
   const result=await p.evaluate(async()=>{
    const click=tab=>document.querySelector('[data-tab="'+tab+'"]').click();
    const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    for(let i=0;i<12;i++){click('resurse');click('laborator')}
    click('resurse');await wait();
    const state=CapacitorLab.snapshot(),before={...counts};
    await wait();await wait();
    const after=CapacitorLab.snapshot(),idle=['loop','drawRC','animateCapacitor'].map(k=>(counts[k]||0)-(before[k]||0));
    click('laborator');await wait();await wait();
    return {idle,state,after,resumed:CapacitorLab.snapshot()};
   });
   console.log(id,result.idle,result.state.tAnim,result.after.tAnim,result.resumed.tAnim);
   assert.deepEqual(result.state,result.after);
   assert(result.resumed.tAnim>result.after.tAnim);
   if(result.idle.some(Boolean))errors.push('hidden panel renders');
  }else{
   const r=await p.evaluate(async()=>{
    const canvas=document.querySelector('#scene'),gl=canvas.getContext('webgl2');
    const ext=gl.getExtension('WEBGL_lose_context');
    const wait=name=>new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(new Error(name)),5000);
     canvas.addEventListener(name,()=>{clearTimeout(timer);resolve()},{once:true});
    });
    const read=()=>{const a=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return [...a]};
    const snap=()=>{const {state,parameters,t,running,active}=PraxisFaraday.snapshot();return {state,parameters,t,running,active}};
    const state=snap(),pixel=read();
    const lost=wait('webglcontextlost');ext.loseContext();await lost;
    await new Promise(r=>setTimeout(r,150));
    const restored=wait('webglcontextrestored');ext.restoreContext();await restored;
    await new Promise(r=>setTimeout(r,300));
    const image=read(),after=snap();
    dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    const kept=!!PraxisFaraday.snapshot().scene;
    dispatchEvent(new PageTransitionEvent('pagehide'));
    return {state,after,pixel,image,kept,retained:!!PraxisFaraday.snapshot().scene};
   });
   console.log(id,r.pixel,r.image,r.kept,r.retained);
   assert.deepEqual(r.state,r.after);assert(r.kept);
   if(!r.pixel.some(Boolean)||String(r.image)!==String(r.pixel))errors.push('restore');
   if(r.retained)errors.push('retained');
  }
 }
 assert.deepEqual(errors,[]);
}finally{await context.close();await b.close();server.close()}
