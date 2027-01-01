module.exports=async(b,d,fs)=>{
function init(){
let m=window.M={lcp:null,cls:0,tbt:0,events:[],frames:[],heap:[],shader:[],lost:0},ctx=new Map,draw=0,paint=0,bytes=0,tex=0
for(let type of ['largest-contentful-paint','layout-shift','longtask','event'])new PerformanceObserver(l=>{for(let e of l.getEntries()){if(type=='event')m.events.push(e.duration);if(type=='longtask')m.tbt+=Math.max(0,e.duration-50);if(type=='layout-shift'&&!e.hadRecentInput)m.cls+=e.value;if(type.startsWith('largest'))m.lcp=e.startTime}}).observe({type,buffered:true,durationThreshold:16})
let h=HTMLCanvasElement.prototype,g=h.getContext
h.getContext=function(...a){let c=g.apply(this,a);if(c&&!ctx.has(this)){ctx.set(this,a[0]);this.addEventListener('webglcontextlost',()=>m.lost++);if(c.getExtension){let ext=c.getExtension('WEBGL_debug_renderer_info');m.gpu=ext&&c.getParameter(ext.UNMASKED_RENDERER_WEBGL)}}return c}
for(let proto of [CanvasRenderingContext2D.prototype,WebGL2RenderingContext.prototype,WebGLRenderingContext.prototype])for(let k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','stroke','fill','fillRect','drawImage','fillText','compileShader','bufferData','texImage2D','texStorage2D']){
let f=proto[k];if(!f)continue;proto[k]=function(...a){let t=performance.now(),r=f.apply(this,a);if(k=='compileShader')m.shader.push(performance.now()-t);else if(k=='bufferData')bytes+=a[1]?.byteLength||Number(a[1])||0;else if(k.startsWith('tex'))tex+=4*(a.length==6?a[5]?.width*a[5]?.height:a[3]*a[4])||0;else{draw++;paint+=performance.now()-t;if(!m.first&&this.canvas.isConnected)m.first=performance.now()}return r}}
let raf=requestAnimationFrame,cb=0
window.requestAnimationFrame=f=>raf(t=>{let s=performance.now();try{f(t)}finally{cb+=performance.now()-s}})
raf(function sample(t){m.frames.push([t,draw,paint,cb]);draw=paint=cb=0;raf(sample)})
setInterval(()=>m.heap.push(performance.memory.usedJSHeapSize),100)
window.read=()=>({...m,bytes,tex,contexts:[...ctx].map(([c,k])=>[k,c.width,c.height,c.isConnected]),dpr:devicePixelRatio,dom:document.querySelectorAll('*').length,scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],bg:getComputedStyle(document.body).backgroundColor,rects:[...document.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect().toJSON()),ttfb:performance.getEntriesByType('navigation')[0].responseStart,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,resources:performance.getEntriesByType('resource').map(e=>[e.name,e.transferSize])})
}
for(let [width,height] of [[1920,1080],[1024,768],[3840,2160]])for(let id of ['generator-electric','unde-electromagnetice'])for(let i=0;i<(width==3840?1:5);i++){
let c=await b.newContext({viewport:{width,height},colorScheme:'dark',deviceScaleFactor:1,locale:'ro-RO'}),p=await c.newPage(),s=await c.newCDPSession(p)
await s.send('Emulation.setAutoDarkModeOverride',{enabled:true})
await p.addInitScript(init)
for(let mode of (width==3840?['cold']:['cold','warm'])){
let name=[width,id,i,mode].join('-')
await p.goto('http://127.0.0.1:4298/simulari/'+id+'/index.html')
await p.waitForTimeout(900)
if(!i&&mode=='cold')await p.screenshot({path:d+width+'-'+id+'.png'})
if(await p.locator('[data-privacy-choice="necessary"]').isVisible())await p.locator('[data-privacy-choice="necessary"]').click()
if(id=='generator-electric')await p.locator('#play').click({timeout:4000})
let start=await p.evaluate(()=>performance.now())
await p.waitForTimeout(2400)
let r=await p.evaluate(()=>read());r.start=start;r.nodes=(await s.send('Memory.getDOMCounters')).nodes;r.used=(await s.send('Runtime.getHeapUsage')).usedSize
fs.writeFileSync(d+name+'.json',JSON.stringify(r));console.log(name,r.frames.length,r.contexts.length,r.gpu?.slice(0,40))
}await c.close()
}}
