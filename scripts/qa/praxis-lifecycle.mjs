import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PRAXIS_PLAYWRIGHT_MODULE?pathToFileURL(process.env.PRAXIS_PLAYWRIGHT_MODULE).href:'playwright-core');
import {createServer} from '../serve.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {once} from 'node:events';

assert(process.argv.includes('--source'));
const out=process.env.QA_OUT;
const server=createServer().listen(0,'127.0.0.1');
await once(server,'listening');
const browser=await chromium.connectOverCDP(process.env.QA_CDP);
const context=await browser.newContext({colorScheme:'dark',deviceScaleFactor:1,locale:'ro-RO'});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const session=await context.newCDPSession(page);
await session.send('Emulation.setAutoDarkModeOverride',{enabled:true});
await page.addInitScript(()=>{
 const pending=new Map(),request=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>{
  const id=request(t=>{pending.delete(id);fn(t)});
  pending.set(id,fn.name);return id;
 };
 window.cancelAnimationFrame=id=>{pending.delete(id);cancel(id)};
 window.pendingFrames=()=>[...pending.values()];
});
try{
 for(const lab of ['unde-electromagnetice','generator-electric']){
  await page.setViewportSize({width:1920,height:1080});
  await page.goto('http://127.0.0.1:'+server.address().port+'/simulari/'+lab+'/index.html');
  await page.waitForFunction(()=>window.PraxisGenerator||window.PraxWave);
  if(out){
   await mkdir(out,{recursive:true});
   for(const [width,height] of [[1920,1080],[1024,768],[3840,2160]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(900);
    const geometry=await page.evaluate(()=>[devicePixelRatio,document.documentElement.scrollWidth,...[...document.querySelectorAll('canvas')].map(c=>[c.getBoundingClientRect(),getComputedStyle(c).display,c.width,c.height])]);
    await writeFile(out+'/'+lab+width+'.json',JSON.stringify(geometry));
    await page.screenshot({path:out+'/'+lab+width+'.png'});
   }
  }
  for(let i=0;i<16;i++)await page.setViewportSize({width:i%2?1280:1024,height:768});
  if(lab==='unde-electromagnetice'){
   const status=await page.evaluate(()=>{
    const click=id=>document.getElementById(id).click();
    for(let i=0;i<20;i++){click('labStart');click('labStop')}
    click('showPause');PraxWave.setMotion(false);
    const paused=pendingFrames();
    click('showPause');PraxWave.setMotion(true);PraxWave.setMotion(true);
    click('labStart');click('labStart');
    const active=pendingFrames();click('labReset');
    return [paused,active,pendingFrames()];
   });
   console.log('wave',status);
   if(status[0].includes('labTick')||status[0].includes('loop')||status[2].includes('labTick'))errors.push('idle RAF');
   for(const fn of ['loop','labTick'])assert.equal(status[1].filter(n=>n===fn).length,1);
  }else{
   const state=await page.evaluate(async()=>{
    const click=id=>document.getElementById(id).click();
    click('open-circuit');
    const before=PraxisGenerator.snapshot();
    for(let i=0;i<12;i++){click('play');click('play')}
    click('step');
    const paused=PraxisGenerator.snapshot();
    const canvas=document.querySelector('#generator-scene canvas');
    const gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');
    const wait=name=>new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(new Error(name+' timed out')),5000);
     canvas.addEventListener(name,()=>{clearTimeout(timer);resolve()},{once:true});
    });
    const lost=wait('webglcontextlost');ext.loseContext();await lost;
    await new Promise(r=>setTimeout(r,150));
    const restored=wait('webglcontextrestored');ext.restoreContext();await restored;
    await new Promise(r=>setTimeout(r,250));
    const pixel=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const after=PraxisGenerator.snapshot();
    dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    const kept=canvas.isConnected;
    dispatchEvent(new PageTransitionEvent('pagehide'));
    return {before,paused,after,kept,pixel:[...pixel],attached:canvas.isConnected,timeline:!!window.__timelines['generator-assembly'],frames:pendingFrames()};
   });
   console.log('generator',state.pixel,state.attached,state.timeline,state.frames);
   assert.equal(state.before.parameters.open,true);
   assert.deepEqual(state.before.parameters,state.after.parameters);
   assert.equal(state.paused.state.t,.005);
   assert.deepEqual(state.paused,state.after);
   assert(state.kept&&!state.frames.includes('tick'));
   if(!state.pixel.some(x=>x))errors.push('blank after restore');
   if(state.attached||state.timeline)errors.push('scene retained');
  }
 }
 assert.deepEqual(errors,[]);
}finally{await context.close();await browser.close();server.close()}
