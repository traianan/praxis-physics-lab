import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {flattenScopedCSS} from './scoped-lesson-css.mjs';
import {withFavicon} from './favicon.mjs';
import {labNamespaces} from './lab-registry.mjs';

const root=new URL('../',import.meta.url),id='transformatorul';
const read=path=>readFile(new URL(path,root),'utf8');
const write=async(path,value)=>{const url=new URL(path,root);await mkdir(new URL('./',url),{recursive:true});await writeFile(url,value,'utf8');};
const metadata={title:'Transformatorul',subtitle:'Raportul spirelor, inducția și transferul de energie',description:'Lecție interactivă cu explicații compacte, simulator cu osciloscop, aplicații reale și evaluare.',alt:'Transformator cu miez magnetic, bobină primară și bobină secundară conectată la o sarcină',tags:['Transformator','Inducție electromagnetică','Touch','Mod tablă']};
const english={title:'The transformer',subtitle:'Turns ratio, induction and energy transfer',description:'An interactive lesson with concise explanations, an oscilloscope simulator, real-world applications and a quiz.',alt:'A transformer with a magnetic core, primary winding and secondary winding connected to a load',tags:['Transformer','Electromagnetic induction','Touch','Board mode']};
const translations=JSON.parse(await read('scripts/transformatorul-translations.json'));

for(const lang of ['ro','en']){
 const path='public/locales/chapters/electricitate-magnetism-circuite/'+lang+'.json';
 const chapter=JSON.parse(await read(path));
 chapter.messages['Transformatorul']=lang==='ro'?metadata.title:english.title;
 chapter.simulations??={};chapter.simulations[id]={title:lang==='ro'?metadata.title:english.title,subtitle:lang==='ro'?metadata.subtitle:english.subtitle,description:lang==='ro'?metadata.description:english.description,alt:lang==='ro'?metadata.alt:english.alt,tags:lang==='ro'?metadata.tags:english.tags,keywords:'transformer turns ratio induction voltage current alternating magnetic flux efficiency'};
 await write(path,JSON.stringify(chapter,null,2)+'\n');
 const messages=lang==='en'?translations:Object.fromEntries(Object.keys(translations).map(key=>[key,key]));
 await write('public/locales/labs/'+id+'/ui/'+lang+'.json',JSON.stringify({locale:lang,namespace:'labs/'+id+'/ui',messages},null,2)+'\n');
}
const namespaces=await labNamespaces(id),embedded={ro:{},en:{}};
for(const lang of ['ro','en'])for(const ns of namespaces){try{embedded[lang][ns]=JSON.parse(await read('public/locales/'+ns+'/'+lang+'.json'));}catch{embedded[lang][ns]={locale:lang,namespace:ns,messages:{}};}}

const original=(await read('aplicatie-transformator/index.html')).replace(/\r\n/g,'\n');
let html=original
 .replace(/<header class="topbar">[\s\S]*?<\/header>/,'')
 .replace(/<nav class="breadcrumb"[\s\S]*?<\/nav>/,'')
 .replace(/<section class="hero"[\s\S]*?<\/section>/,'')
 .replace(/<footer class="footer">[\s\S]*?<\/footer>/,'')
 .replace(/<link rel="stylesheet" href="styles\.css">/,'')
 .replace('<main id="continut">','<main id="praxis-original" tabindex="-1">')
 .replace('<section class="panel is-active" id="panel-teorie"','<section class="panel is-active" id="panel-teorie"')
 .replace('<script src="app.js"></script>','<script src="./app.js"></script>');
if(html===original||!html.includes('id="praxis-original"')||!html.includes('id="panel-experiment"'))throw Error('Unexpected Transformatorul source structure.');
html=html.replace(/<body>/,`<body data-praxis-course="${id}" data-praxis-laboratory="true">`);
const transformerSvg=`<svg id="transformerSvg" viewBox="0 0 680 360" role="img" aria-labelledby="transformer-title transformer-desc"><title id="transformer-title">Transformator cu miez feromagnetic</title><desc id="transformer-desc">O sursă de curent alternativ alimentează bobina primară. Fluxul magnetic variabil din miez induce tensiune în bobina secundară, conectată la o sarcină.</desc>
<defs><marker id="fluxArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="#b17b26"/></marker></defs>
<g class="wire" fill="none" stroke="#17685f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M82 168H228V128H265"/><path d="M82 212H228V250H265"/><path d="M455 128H500V168H598"/><path d="M455 250H500V212H598"/></g>
<path class="core" d="M285 54h150a22 22 0 0 1 22 22v208a22 22 0 0 1-22 22H285a22 22 0 0 1-22-22V76a22 22 0 0 1 22-22Zm38 42v168h74V96Z" fill="#17685f" fill-rule="evenodd" stroke="#114f49" stroke-width="2"/>
<path d="M285 64h150a12 12 0 0 1 12 12v208a12 12 0 0 1-12 12H285a12 12 0 0 1-12-12V76a12 12 0 0 1 12-12Zm38 42v148h74V106Z" fill="none" fill-rule="evenodd" stroke="#b6d0c8" stroke-opacity=".6" stroke-width="1.5"/>
<path id="fluxPath" class="flux flux-alternate flux-forward" d="M300 75h120a13 13 0 0 1 13 13v184a13 13 0 0 1-13 13H300a13 13 0 0 1-13-13V88a13 13 0 0 1 13-13Z" fill="none" stroke="#b17b26" stroke-width="3" stroke-dasharray="8 9" stroke-linecap="round" marker-end="url(#fluxArrow)"/><path class="flux flux-alternate flux-reverse" d="M420 285H300a13 13 0 0 1-13-13V88a13 13 0 0 1 13-13h120a13 13 0 0 1 13 13v184a13 13 0 0 1-13 13Z" fill="none" stroke="#b17b26" stroke-width="3" stroke-dasharray="8 9" stroke-linecap="round" marker-end="url(#fluxArrow)"/>
<g id="primaryCoil" aria-hidden="true"></g><g id="secondaryCoil" aria-hidden="true"></g>
<g class="source"><circle cx="58" cy="190" r="24" fill="#fff" stroke="#17685f" stroke-width="3"/><path d="M45 190c3-10 7-10 10 0s7 10 10 0" fill="none" stroke="#b17b26" stroke-width="2.5"/><circle class="source-pulse" cx="58" cy="190" r="29" fill="none" stroke="#b17b26" stroke-width="2"/><text x="58" y="137" text-anchor="middle" class="svg-label svg-label--strong" id="svgU1">U₁ = 24 V</text><text x="58" y="238" text-anchor="middle" class="svg-label">sursă CA</text></g>
<g class="load"><circle id="lampGlow" cx="622" cy="190" r="32" fill="#e8b85c" opacity="0"/><circle cx="622" cy="190" r="24" fill="#fff" stroke="#17685f" stroke-width="3"/><path d="m608 176 28 28m0-28-28 28" stroke="#17685f" stroke-width="2.5" stroke-linecap="round"/><text x="622" y="137" text-anchor="middle" class="svg-label svg-label--strong" id="svgU2">U₂ = 12 V</text><text x="622" y="238" text-anchor="middle" class="svg-label">sarcină R</text></g>
</svg>`;
html=html.replace(/<svg id="transformerSvg"[\s\S]*?<\/svg>/,transformerSvg);
const challengeStart=html.indexOf('<div class="card challenges">'),challengeEnd=html.indexOf('\n          </div>\n\n          <aside class="lab-aside">',challengeStart);
if(challengeStart<0||challengeEnd<0)throw Error('Could not isolate the laboratory challenge card.');
let challenge=html.slice(challengeStart,challengeEnd).replace('<div class="card challenges">','<details class="card challenges">').replace('<div class="card__head-row">','<summary class="card__head-row">').replace('<span class="badge" id="challengeCount">0 / 3</span>\n              </div>','<span class="badge" id="challengeCount">0 / 3</span>\n              </summary>');
const challengeClose=challenge.lastIndexOf('</div>');if(challengeClose<0)throw Error('Could not close the laboratory challenge card.');
challenge=challenge.slice(0,challengeClose)+'</details>'+challenge.slice(challengeClose+6);
html=html.slice(0,challengeStart)+challenge+html.slice(challengeEnd);

function foldForMobile(markup,tag,marker,label){
 const start=markup.indexOf(marker);if(start<0)throw Error('Could not find mobile-fold target: '+marker);
 const openEnd=markup.indexOf('>',start)+1;let depth=1,end=-1;
 const tokens=new RegExp(`<${tag}\\b[^>]*>|<\\/${tag}>`,'g');
 for(const match of markup.slice(openEnd).matchAll(tokens)){
  if(match[0].startsWith('</'))depth--;else if(!match[0].endsWith('/>'))depth++;
  if(depth===0){end=openEnd+match.index+match[0].length;break;}
 }
 if(end<0)throw Error('Could not close mobile-fold target: '+marker);
 return markup.slice(0,start)+`<details class="mobile-fold" open><summary>${label}</summary>`+markup.slice(start,end)+'</details>'+markup.slice(end);
}
html=foldForMobile(html,'div','<div class="card lab-controls">','Parametri transformatorului · deschide comenzile');
html=foldForMobile(html,'aside','<aside class="lab-aside">','Măsurători și bilanț · deschide');
html=foldForMobile(html,'div','<div class="scope">','Osciloscop · deschide formele de undă');
html=foldForMobile(html,'div','<div class="card energy-chain">','Lanțul energiei · deschide pașii');
html=foldForMobile(html,'aside','<aside class="eval-aside">','Scor și fișă de formule · deschide');
html=html.replace('<script src="./app.js"></script>','<script>const mobileLesson=matchMedia("(max-width: 800px)");const foldState=()=>document.querySelectorAll(".mobile-fold").forEach(item=>{item.open=!mobileLesson.matches});foldState();mobileLesson.addEventListener("change",foldState);document.querySelectorAll(".mobile-fold").forEach(item=>item.addEventListener("toggle",()=>{if(item.open)requestAnimationFrame(()=>dispatchEvent(new Event("resize")))}));const mobileApps=matchMedia("(max-width: 800px)");const setApps=()=>{const category=mobileApps.matches?"energie":"toate";document.querySelectorAll(".filter").forEach(button=>button.classList.toggle("is-active",button.dataset.filter===category));let count=0;document.querySelectorAll(".app-card").forEach(card=>{card.hidden=category!=="toate"&&card.dataset.cat!==category;if(!card.hidden)count++});const countNode=document.querySelector("#appsCount");if(countNode)countNode.textContent=count+" domenii"};setApps();mobileApps.addEventListener("change",setApps);</script><script src="./app.js"></script>');

const styles=['tokens.css','components.css','lab-layout.css','laboratory.css','compact.css','whiteboard.css'];
const sharedScripts=['i18n.js','sound.js','lab-header.js','canvas-typography.js','scientific-colors.js','course-localization.js','touch-interaction.js','whiteboard.js'];
const head=[...styles.map(name=>`<link rel="stylesheet" href="../../design-system/${name}">`),'<link rel="stylesheet" href="./style.css">','<link rel="stylesheet" href="../../shared/course.css">','<script src="../../shared/i18n.js"></script>',`<script>PraxisI18n.initEmbedded(${JSON.stringify({namespaceList:namespaces,embedded}).replaceAll('</script','<\\/script')});</script>`,...sharedScripts.filter(name=>name!=='i18n.js').map(name=>`<script src="../../shared/${name}"></script>`)].join('');
html=html.replace('</head>',head+'</head>');
html=html.replace('</body>',`<script src="../../shared/course.js" data-course="${id}" data-chapter="electricitate-magnetism-circuite" data-chapter-title="Electricitate, magnetism și circuite" data-chapter-title-en="Electricity, magnetism and circuits" data-title="Transformatorul" data-subtitle="Raportul spirelor, inducția și transferul de energie" data-subtitle-en="Turns ratio, induction and energy transfer"></script></body>`);

let css=await read('aplicatie-transformator/styles.css');
css=css.replace(/:root\b|\bhtml\b|\bbody\b/g,'#praxis-original').replace(/#praxis-original\.reading-mode/g,'#praxis-original.reading-mode');
css=await flattenScopedCSS(`@scope (#praxis-original) {\n${css}\n}`);
css=css.replaceAll(':where(#praxis-original) #praxis-original','#praxis-original');
css+=`\n/* Praxis integration: one concise active lesson view, shared navigation and touch controls. */
body[data-praxis-course=transformatorul]{--praxis-lesson-max-width:1440px}
html,body{margin:0;min-height:100%;background:var(--praxis-color-canvas,#f7f5ee)}
body[data-praxis-laboratory] .svg-sprite{position:absolute;width:0;height:0;overflow:hidden}
.praxis-lab-nav{width:100%;max-width:1440px;min-height:0;margin-inline:auto;padding:8px clamp(.5rem,1.8vw,1.5rem);gap:8px}
.praxis-lab-nav .tabs{display:flex!important;flex:1 1 auto;flex-wrap:wrap;gap:6px;max-width:100%;min-width:0;width:auto}
.praxis-lab-nav .tab{display:inline-flex!important;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:48px;padding:10px 16px;font:600 1rem var(--praxis-font-ui,Segoe UI,Arial,sans-serif);line-height:1.2}
.praxis-lab-nav .tab .icon{display:block;width:18px!important;height:18px!important;flex:0 0 18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.praxis-lab-nav .praxis-course-nav-select{display:none!important}
@media(max-width:560px){.praxis-lab-nav{flex-wrap:nowrap!important}.praxis-lab-nav .tabs,#praxis-original .praxis-lab-nav .tabs{display:flex!important;flex:1 1 0;flex-wrap:nowrap!important;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;width:auto}.praxis-lab-nav .tab{flex:0 0 auto;padding:9px 8px;font-size:.92rem}}
#praxis-original{width:100%;max-width:1440px;margin:0 auto;padding:0;color:var(--praxis-color-ink);font-family:var(--praxis-font-ui,Segoe UI,Arial,sans-serif)}
#praxis-original .page-shell{width:100%;max-width:none;margin:0 auto;padding:0 clamp(.5rem,1.8vw,1.5rem)}
#praxis-original .topbar,#praxis-original .breadcrumb,#praxis-original .hero,#praxis-original .footer{display:none!important}
nav.praxis-lab-nav .praxis-course-nav-select{display:none!important}
#praxis-original .tabs-bar{display:none!important}
#praxis-original .tabs{gap:.35rem}
#praxis-original .tab{min-height:48px;padding:.65rem .95rem;font-size:1rem}
#praxis-original .tabs-bar__link{display:none}
#praxis-original .panel{margin-top:.65rem;animation:none}
#praxis-original .panel-title{font-size:clamp(1.25rem,1.8vw,1.7rem)}
#praxis-original .panel-subtitle{max-width:62rem;font-size:1rem;line-height:1.45}
#praxis-original .panel-head,#praxis-original .lab-head{margin-bottom:.65rem}
#praxis-original .lesson-grid{display:block}
#praxis-original .lesson-aside{position:static;display:block;margin-bottom:.6rem}
#praxis-original .toc{padding:.45rem .55rem}
#praxis-original .toc .card__eyebrow,#praxis-original .keycard,#praxis-original .progress-card{display:none}
#praxis-original .toc ol{display:flex;grid-template-columns:none;gap:.35rem;overflow-x:auto;overscroll-behavior-inline:contain;scrollbar-width:thin;list-style:none;padding:.1rem}
#praxis-original .toc li{flex:0 0 auto}
#praxis-original .toc__link{min-height:48px;display:flex;align-items:center;padding:.5rem .75rem;white-space:nowrap;font-size:.95rem}
#praxis-original .lesson-body{display:grid;min-width:0}
#praxis-original .lesson-section{display:none;min-width:0;padding:clamp(1rem,1.8vw,1.6rem)}
#praxis-original .lesson-section.is-current{display:block}
#praxis-original .section-head{margin-bottom:.65rem}
#praxis-original .lesson-section .lead{margin-bottom:.75rem}
#praxis-original .lesson-section h2{font-size:clamp(1.35rem,2vw,1.8rem)}
#praxis-original .lesson-section h3{font-size:1.1rem}
#praxis-original .lesson-section p,#praxis-original .lesson-section li{line-height:1.5}
#praxis-original .lab-layout{grid-template-columns:minmax(250px,.78fr) minmax(0,1.55fr) minmax(250px,.82fr);gap:.65rem;align-items:start}
#praxis-original .lab-controls,#praxis-original .lab-stage,#praxis-original .inspector,#praxis-original .challenges{padding:clamp(.65rem,1vw,.95rem)}
#praxis-original .lab-controls{display:grid;grid-template-columns:1fr;gap:.15rem;align-content:start}
#praxis-original .lab-controls .card__head-row{margin-bottom:.35rem}
#praxis-original .control{padding:.38rem 0}
#praxis-original .control__row{font-size:.92rem}
#praxis-original .range{min-height:38px}
#praxis-original .lab-controls__actions{display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin-top:.35rem}
#praxis-original .btn{min-height:48px;touch-action:manipulation}
#praxis-original .lab-main{gap:.55rem}
#praxis-original .lab-stage__head{align-items:center}
#praxis-original .schematic{padding:.25rem .4rem}
#praxis-original #transformerSvg{display:block;width:100%;height:auto;max-height:clamp(210px,30vh,330px)}
#praxis-original .schematic__hint{margin:.2rem 0;font-size:.85rem}
#praxis-original .scope{margin-top:.5rem;padding:.65rem}
#praxis-original #scopeCanvas{height:clamp(120px,17vh,180px)}
#praxis-original .challenges{display:block}
#praxis-original .flux{opacity:.6;animation:none}
#praxis-original .flux-reverse{opacity:.16}
#praxis-original #transformerSvg.is-live .flux-forward{animation:fluxForward 2.8s steps(1,end) infinite}
#praxis-original #transformerSvg.is-live .flux-reverse{animation:fluxReverse 2.8s steps(1,end) infinite}
#praxis-original #transformerSvg.is-live .source-pulse{opacity:.75}
#praxis-original .live-dot{animation:none}
#praxis-original .lab-aside{display:block;min-width:0}
#praxis-original .readout--hero{margin-top:.45rem;padding:.5rem}
#praxis-original .readout-grid{margin-top:.45rem}
#praxis-original .efficiency,#praxis-original .balance{margin-top:.55rem;padding-top:.45rem}
#praxis-original .lab-toolbar{padding:.45rem .6rem;margin-bottom:.6rem}
#praxis-original .pill-row{display:flex;flex-wrap:wrap;gap:.3rem}
#praxis-original .pill{min-height:44px;padding:.45rem .65rem;touch-action:manipulation}
#praxis-original .chain{gap:.5rem}
#praxis-original .app-grid{gap:.55rem}
#praxis-original .app-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
#praxis-original .app-card{min-height:0;padding:.65rem;gap:.55rem;align-items:flex-start}
#praxis-original .app-card__icon{width:34px;height:34px;flex:0 0 34px}
#praxis-original .app-card h3{font-size:.92rem;line-height:1.25}
#praxis-original .app-card h3{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
#praxis-original .app-card__body>p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.35}
#praxis-original .app-card .link-btn{min-height:40px;padding:.4rem .55rem;font-size:.84rem;line-height:1.2}
#praxis-original .energy-chain{padding:.7rem .8rem}
#praxis-original .energy-chain>.card__head-row{margin-bottom:.35rem}
#praxis-original .chain{gap:.25rem;padding:.25rem 0}
#praxis-original .chain__step{min-height:48px}
#praxis-original .chain__info{padding:.5rem .65rem}
#praxis-original .chain__info p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.35}
#praxis-original .chain__why{margin-top:.4rem;padding:.5rem .65rem}
#praxis-original .fun-fact{padding:.75rem .9rem}
#praxis-original .eval-grid{grid-template-columns:minmax(0,1fr) minmax(240px,.55fr);gap:.65rem}
#praxis-original .quiz{padding:clamp(.9rem,1.5vw,1.3rem)}
#praxis-original .option{min-height:50px}
#praxis-original :is(button,a,summary,input,select){touch-action:manipulation}
#praxis-original :focus-visible{outline:3px solid var(--praxis-color-focus,#137c70);outline-offset:3px}
@media(max-width:1250px){#praxis-original .lab-layout{grid-template-columns:minmax(250px,.72fr) minmax(0,1.4fr)}#praxis-original .lab-aside{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:.6rem}#praxis-original .lab-aside>.card:last-child{grid-column:1/-1}}
@media(max-width:1250px){#praxis-original .app-card__body>p{-webkit-line-clamp:1}}
@media(min-width:801px) and (max-height:800px){#praxis-original .apps-head{margin:.35rem 0 .4rem}#praxis-original .energy-chain{padding:.55rem .65rem}#praxis-original .fun-fact{padding:.6rem .75rem}}
@media(max-width:800px){#praxis-original .lab-layout{grid-template-columns:minmax(0,1fr)}#praxis-original .lab-aside{display:block}#praxis-original .lab-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:.7rem}#praxis-original .lab-controls>.card__head-row,#praxis-original .lab-controls>.control--switch,#praxis-original .lab-controls>.lab-fixed,#praxis-original .lab-controls>.lab-controls__actions,#praxis-original .lab-controls>.lab-note{grid-column:1/-1}#praxis-original .eval-grid{grid-template-columns:1fr}#praxis-original .eval-aside{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem}}
@media(max-width:800px){#praxis-original .app-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:800px){.mobile-fold>summary{display:flex;align-items:center;min-height:50px;padding:.7rem .85rem;color:var(--praxis-color-ink);font-weight:650;line-height:1.25;cursor:pointer;touch-action:manipulation}.mobile-fold>summary:focus-visible{outline:3px solid var(--praxis-color-focus,#137c70);outline-offset:3px}.mobile-fold[open]>summary{margin-bottom:.4rem;border-bottom:1px solid var(--praxis-color-line,#d9ddd2)}#praxis-original .lab-controls{grid-template-columns:repeat(2,minmax(0,1fr));gap:.1rem .55rem}#praxis-original .lab-toolbar .pill-row{flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-inline:contain;scrollbar-width:thin}#praxis-original .lab-toolbar .pill{flex:0 0 auto}#praxis-original .app-card{padding:.5rem;gap:.35rem}#praxis-original .app-card h3{-webkit-line-clamp:2}#praxis-original .app-card__body>p{-webkit-line-clamp:1;font-size:.78rem}#praxis-original .app-card .link-btn{min-height:44px;padding:.3rem;font-size:.76rem}#praxis-original .panel-head__stat{display:flex;align-items:baseline;gap:.45rem}#praxis-original .panel-head__stat strong,#praxis-original .panel-head__stat span{font-size:.82rem}}
@media(min-width:801px){.mobile-fold>summary{display:none}}
@media(max-width:560px){#praxis-original .page-shell{padding:0 .45rem}#praxis-original .tabs-bar{position:static}#praxis-original .tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#praxis-original .tab{justify-content:center;padding:.55rem .35rem;font-size:.95rem}#praxis-original .toc__link{min-height:48px;font-size:.85rem}#praxis-original .lesson-section{padding:.85rem}#praxis-original .lab-controls{grid-template-columns:1fr}#praxis-original .lab-controls>*{grid-column:1/-1}#praxis-original .lab-stage__head{align-items:flex-start}#praxis-original .scope__head{display:grid;grid-template-columns:1fr auto}#praxis-original .scope__legend{grid-column:1/-1}#praxis-original .eval-aside{grid-template-columns:1fr}}
@media(max-width:560px){.praxis-lab-nav{padding-inline:8px}#praxis-original{padding-inline:8px}#praxis-original .page-shell{padding:0}}
@media(min-width:2200px){html{font-size:clamp(16px,.42vw,18px)!important}#praxis-original .panel-title{font-size:clamp(1.45rem,1.15vw,1.8rem)}#praxis-original .panel-subtitle{font-size:1rem}#praxis-original .tab{font-size:1rem}#praxis-original .lab-stage__head h2{font-size:1.35rem}#praxis-original #transformerSvg{max-height:min(40vh,520px)}#praxis-original #scopeCanvas{height:clamp(180px,22vh,340px)}}
@keyframes fluxForward{0%,49%{opacity:.9}50%,100%{opacity:.16}}
@keyframes fluxReverse{0%,49%{opacity:.16}50%,100%{opacity:.9}}
@media(prefers-reduced-motion:reduce){#praxis-original .flux-alternate,#praxis-original .source-pulse,#praxis-original .live-dot{animation:none!important}#praxis-original .flux-alternate{opacity:.62}}
`;
await write('public/simulari/'+id+'/style.css',css);
await write('public/simulari/'+id+'/app.js',await read('aplicatie-transformator/app.js'));
html=withFavicon(html).replace(/[ \t]+(?=\r?$)/gm,'');
await write('public/simulari/'+id+'/index.html',html);
console.log('Integrat: '+id);
