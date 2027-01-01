const fs=require('fs'),d=__dirname+'/',M=1048576
let q=(a,p=.5)=>a.filter(Number.isFinite).sort((a,b)=>a-b)[Math.ceil(a.filter(Number.isFinite).length*p)-1],groups={},deps={}
for(let file of fs.readdirSync(d).filter(n=>n.endsWith('.json')&&!n.startsWith('3840'))){
let r=require(d+file),key=file.replace(/-\d-(cold|warm).json/,'-$1'),a=r.frames.filter(x=>x[0]>r.start),dt=a.slice(1).map((x,i)=>x[0]-a[i][0]).filter(x=>x>0),fps=dt.map(t=>1000/t)
for(let [u] of r.resources)if(/\.m?js(\?|$)/.test(u))(deps[key]??=new Set).add(u)
let pixels=r.contexts.reduce((s,[k,w,h])=>s+w*h,0)
;(groups[key]??=[]).push({ttfb:r.ttfb,fcp:r.fcp,lcp:r.lcp,TBTproxy:r.tbt,CLSsum:r.cls,firstDraw:r.first,nextRAF:r.frames.find(x=>x[0]>r.first)?.[0],fps:q(fps),p1:q(fps,.01),p5:q(fps,.05),ms:q(dt),rafCPU:q(a.map(x=>x[3])),paintAPI:q(a.map(x=>x[2])),drawMixed:q(a.map(x=>x[1])),shaderCPU:r.shader.reduce((s,x)=>s+x,0),shaders:r.shader.length,used:r.used/M,peakSample:Math.max(...r.heap,r.used)/M,nodes:r.nodes,elements:r.dom,gl:r.contexts.filter(x=>x[0].includes('webgl')).length,c2d:r.contexts.filter(x=>x[0]=='2d').length,rgbaMiB:pixels*4/M,bufferUpload:r.bytes/M,texProxy:r.tex/M,lost:r.lost,transferKiB:r.resources.reduce((s,x)=>s+x[1],0)/1024,dpr:r.dpr})
}
let rows=Object.keys(groups).sort().map(k=>[k,groups[k].length,...Object.keys(groups[k][0]).map(f=>{let v=groups[k].map(x=>x[f]);return v.every(Number.isFinite)?+q(v).toFixed(4):'NA'})])
fs.writeFileSync(d+'baseline.csv',[['scenario','n',...Object.keys(Object.values(groups)[0][0])],...rows].map(a=>a.join(',')).join('\n'))
fs.writeFileSync(d+'loaded.csv','scenario,url\n'+Object.entries(deps).flatMap(([k,a])=>[...a].map(u=>k+','+u)).join('\n'))
console.log(rows.map(r=>r.slice(0,13).join(' ')).join('\n'))
