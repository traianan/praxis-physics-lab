import {createServer} from '../serve.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PRAXIS_PLAYWRIGHT_MODULE?pathToFileURL(process.env.PRAXIS_PLAYWRIGHT_MODULE).href:'playwright-core');
assert(process.argv.includes('--source'));
const {labs}=JSON.parse(await readFile(new URL('../../labs.manifest.json',import.meta.url)));
const out=process.env.QA_OUT||'outputs/lifecycle';
await mkdir(out,{recursive:true});
const server=createServer().listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.connectOverCDP(process.env.QA_CDP);
const ctx=await browser.newContext({locale:'ro-RO',deviceScaleFactor:1,colorScheme:'dark',viewport:{width:1920,height:1080}});
await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
await ctx.addInitScript(()=>{
 const frames=new Map(),raf=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window);
 const contexts=new Map(),get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(kind,...args){
  const c=get.call(this,kind,...args);
  if(c)contexts.set(this,kind);
  return c;
 };
 window.requestAnimationFrame=fn=>{
  const id=raf(t=>{frames.delete(id);fn(t)});
  frames.set(id,fn.name||'anonymous');return id;
 };
 window.cancelAnimationFrame=id=>{frames.delete(id);cancel(id)};
 window.auditState=()=>({frames:[...frames.values()],contexts:[...contexts.values()],
  text:document.body.innerText.trim().length,scroll:document.documentElement.scrollWidth,
  controls:[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&!b.disabled).length,
  canvases:[...document.querySelectorAll('canvas')].map(c=>[c.clientWidth,c.clientHeight,c.width,c.height,getComputedStyle(c).display])});
});
const failures=[];
try{
 for(const {metadata:{id,href}} of labs){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(id))continue;
  const p=await ctx.newPage(),result={id,errors:[],http:[],console:[]};
  p.on('pageerror',e=>result.errors.push((e.stack||e.message).slice(0,700)));
  p.on('console',m=>{if(m.type()==='error')result.console.push(m.text().slice(0,200))});
  p.on('response',r=>{if(r.status()>=400)result.http.push([r.status(),new URL(r.url()).pathname])});
  try{
   const cdp=await ctx.newCDPSession(p);
   await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
   const response=await p.goto(new URL(href,origin).href,{timeout:15000,waitUntil:'domcontentloaded'});
   result.status=response.status();
   await p.waitForTimeout(650);
   const privacyChoice=p.locator('[data-privacy-choice="necessary"]');
   if(await privacyChoice.isVisible())await privacyChoice.click();
   result.path=new URL(p.url()).pathname;
   for(const [width,height] of [[390,844],[1024,768],[1920,1080],[3840,2160]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(230);
    result[width]=await p.evaluate(()=>auditState());
    if(process.env.CAPTURE)await p.screenshot({path:out+'/'+id+width+'.png',timeout:6000});
   }
   for(const width of [1100,900,1440,1024,1920])await p.setViewportSize({width,height:900});
   await p.waitForTimeout(250);
   result.hide=await p.evaluate(async()=>{
    let hidden=true;
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise(resolve=>setTimeout(resolve,140));
    const stopped=auditState().frames;
    dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    hidden=false;
    document.dispatchEvent(new Event('visibilitychange'));
    dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    return {stopped,afterShow:auditState().frames};
   });
   await p.waitForTimeout(250);
   result.resume=await p.evaluate(()=>auditState());
   if(id==='functia-gradul-al-doilea'){
    const options=p.locator('.praxis-course-tools .quadratic-settings');
    if(!await options.locator('summary').isVisible())await p.getByText('Preferințe laborator',{exact:true}).first().click({timeout:3000});
    await options.locator('summary').click({timeout:3000});
    const grid=options.locator('#optGrid');
    await grid.uncheck({timeout:3000});
    assert(!await grid.isChecked());
    await options.locator('#btnResetPrefs').click({timeout:3000});
    assert(await grid.isChecked());
    assert(await p.locator('#svgTheory svg').count());
    result.preferences=true;
   }
   if(id==='circuite-de-curent-alternativ'){
    const button=name=>p.getByRole('button',{name,exact:true}).first().click({timeout:3500});
    const angle=()=>p.evaluate(()=>[...document.querySelectorAll('strong')].find(e=>e.parentElement.textContent.includes('ωt ='))?.textContent);
    if(await p.getByText('Sari peste',{exact:true}).isVisible())await button('Sari peste');
    await button('Pauză');
    const before=await angle();
    await button('Pas');
    const after=await angle();
    assert.equal((parseInt(after)-parseInt(before)+360)%360,30);
    await p.getByRole('tab',{name:/Explicații și formule/}).click({timeout:3500});
    await p.waitForTimeout(500);
    await p.getByRole('tab',{name:/^Experiment/}).click({timeout:3500});
    await p.waitForTimeout(500);
    assert.equal(await angle(),after);
    await button('Pornire');
    await p.waitForTimeout(300);
    assert.notEqual(await angle(),after);
    result.step=[before,after];
   }
   if(result.status!==200||!result.resume.text||result.errors.length||result.http.length)failures.push(id);
  }catch(e){result.errors.push(e.message.slice(0,800));failures.push(id)}
  finally{await p.close();await writeFile(out+'/'+id+'.json',JSON.stringify(result,null,2))}
 }
}finally{await ctx.close();await browser.close();server.close()}
assert.deepEqual(failures,[]);
