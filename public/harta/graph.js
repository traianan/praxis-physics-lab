import{createObsidianCanvas}from'./canvas-export.js';
import{createGraph3D}from'./graph-3d.js';
const svg=document.querySelector('#knowledge-graph'),world=document.querySelector('#graph-world'),search=document.querySelector('#graph-search'),chapterFilter=document.querySelector('#chapter-filter'),localButton=document.querySelector('#local-mode'),pathwayList=document.querySelector('#pathway-list');
const NS='http://www.w3.org/2000/svg',reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const i18n=window.PraxisI18n;
let graphData,points=new Map(),selectedId='',localOnly=false,query='',view={x:0,y:0,k:1},drag=null,initialised=false,labelLayoutKey='',graphDimension='2d';
document.body.dataset.motion=reducedMotion?'reduced':'full';
const svgEl=(tag,attrs={})=>{const el=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));return el;};
const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const setStatus=text=>{document.querySelector('#graph-status').textContent=text;};
function mountSharedHeader(){
 const header=document.querySelector('.topbar');
 if(!header||header.querySelector('.praxis-lab-actions'))return;
 header.classList.add('praxis-lab-header');
 const actions=document.createElement('div');
 actions.className='praxis-lab-actions';
 actions.append(document.querySelector('#board-mode'),window.PraxisSound.createToggle(),i18n.createSelector());
 header.append(actions);
}
const canvas3d=document.querySelector('#knowledge-graph-3d'),dimensionToggle=document.querySelector('#dimension-toggle'),animationToggle=document.querySelector('#animation-toggle');
const graph3d=createGraph3D(canvas3d,{reducedMotion,onSelect:activateNode,onFocusNode:node=>setStatus(`${node.label}. ${i18n.tr('Apasă Enter pentru a selecta.')}`)});
const findSearchMatch=value=>{const term=fold(value),candidates=graphData.nodes.filter(n=>['lesson','concept','quantity','law'].includes(n.type));return candidates.find(n=>fold(n.label)===term)||candidates.find(n=>fold(n.label).startsWith(term))||candidates.find(n=>fold(n.label).includes(term));};

async function loadGraph(){
 const response=await fetch(`../knowledge-graph/data.json?refresh=${Date.now()}`,{cache:'no-store'});
 if(!response.ok)throw new Error(`Nu am putut încărca datele (${response.status}).`);
 const source=await response.json();
 await i18n.init({baseUrl:'../locales/',namespaceList:['common',...source.chapters.map(chapter=>'chapters/'+chapter.id)]});
 const catalog=await import('../catalog.js');catalog.localizeCatalog(namespace=>i18n.getNamespace(namespace));
 const lessonById=new Map(catalog.simulations.map(lesson=>[lesson.id,lesson])),chapterById=new Map(catalog.chapters.map(chapter=>[chapter.id,chapter]));
 graphData=structuredClone(source);
 for(const chapter of graphData.chapters)chapter.title=chapterById.get(chapter.id)?.title||i18n.tr(chapter.title);
 for(const node of graphData.nodes){
  if(node.type==='lesson'){const lesson=lessonById.get(node.id.slice(7));if(lesson){node.label=lesson.title;node.description=lesson.subtitle||lesson.description;node.tags=lesson.tags||node.tags;}}
  else if(node.type==='chapter')node.label=chapterById.get(node.id.slice(8))?.title||node.label;
  else node.label=i18n.tr(node.label);
 }
 for(const group of graphData.pathway){const chapter=chapterById.get(group.id);if(chapter)group.title=chapter.title;group.lessons=group.lessons.map(lesson=>{const localized=lessonById.get(lesson.id);return localized?{...lesson,title:localized.title,subtitle:localized.subtitle||''}:lesson;});}
 selectedId='';localOnly=false;query=search.value.trim();localButton.setAttribute('aria-pressed','false');
 mountSharedHeader();
 i18n.apply(document);
 chapterFilter.replaceChildren(new Option('Toate capitolele',''));
 for(const chapter of graphData.chapters)chapterFilter.add(new Option(chapter.title,chapter.id));
 document.querySelector('#graph-count').textContent=i18n.tr('{lessons} lecții · {edges} conexiuni',{lessons:graphData.nodes.filter(n=>n.type==='lesson').length,edges:graphData.edges.length});
 const exportButton=document.querySelector('#export-obsidian');exportButton.disabled=false;exportButton.textContent=`↓ ${i18n.tr('Exportă .canvas')}`;exportButton.title=i18n.tr('Descarcă harta completă ca fișier Canvas pentru Obsidian');
 buildPathway();drawGraph();if(query){const match=findSearchMatch(query);if(match)selectNode(match.id);else showWelcome();}else showWelcome();i18n.apply(document);updateDimensionControls();initialised=true;setStatus(i18n.tr('Graful a fost actualizat din catalog.'));
}

function buildPathway(){
 pathwayList.replaceChildren();
 for(const chapter of graphData.pathway){
  const details=document.createElement('details');details.className='pathway-group';details.open=true;
  const summary=document.createElement('summary');summary.textContent=chapter.title;details.append(summary);
  const list=document.createElement('ol');
  chapter.lessons.forEach((lesson,index)=>{const item=document.createElement('li'),link=document.createElement('a'),step=document.createElement('span');link.href=`../${lesson.href.replace(/^\.\//,'')}`;link.dataset.lessonId=lesson.id;step.className='step-number';step.textContent=String(index+1);link.append(step,document.createTextNode(lesson.title));link.addEventListener('click',event=>{event.preventDefault();focusLesson(lesson.id);});item.append(link);list.append(item);});
  details.append(list);pathwayList.append(details);
 }
}

function chapterLayout(){
 const center={x:720,y:445},map=new Map(),chapters=graphData.chapters,n=chapters.length;
 chapters.forEach((chapter,index)=>{const angle=(index/n)*Math.PI*2-Math.PI/2;map.set(`chapter:${chapter.id}`,{x:center.x+350*Math.cos(angle),y:center.y+230*Math.sin(angle)});});
 for(const node of graphData.nodes.filter(n=>n.type==='lesson')){
  const siblings=graphData.nodes.filter(other=>other.type==='lesson'&&other.chapter===node.chapter),index=siblings.findIndex(other=>other.id===node.id),total=Math.max(1,siblings.length),anchor=map.get(`chapter:${node.chapter}`),angle=(index/total)*Math.PI*2+(chapters.findIndex(c=>c.id===node.chapter)*.43),radius=125+Math.min(75,total*2);
  map.set(node.id,{x:anchor.x+radius*Math.cos(angle),y:anchor.y+radius*Math.sin(angle)});
 }
 const semanticNodes=graphData.nodes.filter(n=>!['chapter','lesson'].includes(n.type));
 semanticNodes.forEach((node,index)=>{const neighbors=graphData.edges.filter(e=>e.target===node.id).map(e=>map.get(e.source)).filter(Boolean);if(neighbors.length){const x=neighbors.reduce((sum,p)=>sum+p.x,0)/neighbors.length,y=neighbors.reduce((sum,p)=>sum+p.y,0)/neighbors.length,angle=index*2.399963,radius=18+Math.sqrt(index%9)*8;map.set(node.id,{x:x+radius*Math.cos(angle),y:y+radius*Math.sin(angle)});}else{const angle=index*2.4;map.set(node.id,{x:center.x+170*Math.cos(angle),y:center.y+120*Math.sin(angle)});}});
 return map;
}

function visibleNodes(){
 const chapter=chapterFilter.value,term=fold(query),lessonNodes=graphData.nodes.filter(n=>n.type==='lesson');
 const semanticNodes=graphData.nodes.filter(n=>['concept','quantity','law'].includes(n.type)&&term),exactMatches=semanticNodes.filter(n=>fold(n.label)===term),semanticMatches=new Set((exactMatches.length?exactMatches:semanticNodes.filter(n=>fold(n.label).includes(term))).map(n=>n.id));
 const matchingIds=new Set(lessonNodes.filter(n=>(!chapter||n.chapter===chapter)&&(!term||fold(`${n.label} ${n.description} ${(n.tags||[]).join(' ')}`).includes(term)||graphData.edges.some(e=>e.source===n.id&&semanticMatches.has(e.target)))).map(n=>n.id));
 let allow=new Set();
 if(localOnly&&selectedId){allow.add(selectedId);const neighbors=graphData.edges.filter(e=>e.source===selectedId||e.target===selectedId);for(const edge of neighbors){allow.add(edge.source);allow.add(edge.target);}if(selectedId.startsWith('lesson:')){const shared=neighbors.map(edge=>edge.source===selectedId?edge.target:edge.source).filter(id=>!id.startsWith('chapter:'));for(const edge of graphData.edges)if(edge.source.startsWith('lesson:')&&shared.some(id=>edge.target===id))allow.add(edge.source);}}
 else if(chapter||term){allow=new Set(matchingIds);if(chapter)allow.add(`chapter:${chapter}`);for(const edge of graphData.edges)if(matchingIds.has(edge.source)&&(edge.target.startsWith('chapter:')||!term||semanticMatches.has(edge.target)))allow.add(edge.target);}
 const visible=graphData.nodes.filter(n=>!allow.size||allow.has(n.id));return {visible,matchingIds};
}

function drawGraph(){
 if(!graphData)return;world.replaceChildren();points=chapterLayout();
 const {visible,matchingIds}=visibleNodes(),ids=new Set(visible.map(n=>n.id));
 if(graphDimension==='3d'){svg.hidden=true;canvas3d.hidden=false;graph3d.setData({nodes:visible,edges:graphData.edges.filter(edge=>ids.has(edge.source)&&ids.has(edge.target)),points,chapters:graphData.chapters,selectedId,matchingIds});updateBreadcrumb();return;}
 svg.hidden=false;canvas3d.hidden=true;
 const edgeLayer=svgEl('g',{class:'edges'});
 graphData.edges.filter(e=>ids.has(e.source)&&ids.has(e.target)).forEach((edge,index)=>{const a=points.get(edge.source),b=points.get(edge.target),line=svgEl('path',{class:`edge ${edge.type==='chapter'?'chapter':''}`,d:`M${a.x},${a.y} L${b.x},${b.y}`,'data-key':`${edge.source}|${edge.target}`,'style':`animation-delay:-${(index%24)/3}s`});edgeLayer.append(line);});
 const nodeLayer=svgEl('g',{class:'nodes'});
 visible.forEach(node=>{
  const p=points.get(node.id),size=node.type==='chapter'?12:node.type==='lesson'?7:5,labels={lesson:'Lecție',chapter:'Capitol',concept:'Concept',quantity:'Mărime fizică',law:'Lege'},group=svgEl('g',{class:`graph-node ${node.type}`,'data-id':node.id,tabindex:'0',role:'button','aria-label':`${i18n.tr(labels[node.type]||'Concept')}: ${node.label}`});
  const circle=svgEl('circle',{cx:p.x,cy:p.y,r:size});
  const text=svgEl('text',{x:p.x,y:p.y-size-6,'text-anchor':'middle'});text.textContent=node.label;const tooltip=svgEl('title');tooltip.textContent=`${i18n.tr(labels[node.type]||'Concept')}: ${node.label}`;
  group.append(circle,text,tooltip);group.addEventListener('click',()=>activateNode(node));group.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();activateNode(node);}});
  if(selectedId===node.id)group.classList.add('is-selected');
  if(query&&matchingIds.has(node.id))group.classList.add('is-match');
  nodeLayer.append(group);
 });
 world.append(edgeLayer,nodeLayer);fitGraph(visible);applyHighlights();updateBreadcrumb();
}

function fitGraph(nodes){
 const coords=nodes.map(node=>points.get(node.id)).filter(Boolean);if(!coords.length)return;
 const padX=115,padY=54,minX=Math.min(...coords.map(p=>p.x))-padX,maxX=Math.max(...coords.map(p=>p.x))+padX,minY=Math.min(...coords.map(p=>p.y))-padY,maxY=Math.max(...coords.map(p=>p.y))+padY;
 const width=maxX-minX,height=maxY-minY,maxScale=localOnly?2.7:chapterFilter.value||query?1.65:1;
 const k=Math.min(1440/width,900/height,maxScale),x=(1440-width*k)/2-minX*k,y=(900-height*k)/2-minY*k;
 view={x,y,k};updateView();
}

function activateNode(node){
 if(node.type==='chapter'){
  chapterFilter.value=node.id.slice(8);search.value='';query='';selectedId=node.id;localOnly=false;localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';drawGraph();
 }else if(node.type==='lesson'){
  chapterFilter.value='';search.value='';query='';selectedId=node.id;localOnly=true;localButton.setAttribute('aria-pressed','true');document.body.dataset.view='local';drawGraph();
 }
 selectNode(node.id);
}

function applyHighlights(){
 const neighbors=new Set([selectedId]);for(const edge of graphData.edges)if(edge.source===selectedId||edge.target===selectedId){neighbors.add(edge.source);neighbors.add(edge.target);}
 const focus=Boolean(selectedId);
 world.querySelectorAll('.graph-node').forEach(node=>{const id=node.dataset.id;node.classList.toggle('is-dim',focus&&!neighbors.has(id));});
 world.querySelectorAll('.edge').forEach(edge=>{const [from,to]=edge.dataset.key.split('|');edge.classList.toggle('is-dim',focus&&!(neighbors.has(from)&&neighbors.has(to)));edge.classList.toggle('is-related',focus&&(from===selectedId||to===selectedId));});
 updateGraphLabels(true);if(graphDimension==='3d')graph3d.setSelection(selectedId);
}

function updateGraphLabels(force=false){
 if(!graphData)return;
 const nodes=[...world.querySelectorAll('.graph-node')],key=`${view.k}|${chapterFilter.value}|${localOnly}|${query}|${nodes.map(node=>node.dataset.id).join('|')}`;if(!force&&key===labelLayoutKey)return;labelLayoutKey=key;
 const chapterLabels=view.k>=1.05,lessonView=Boolean(chapterFilter.value||localOnly||query),conceptLabels=view.k>=1.4&&!lessonView,physicalLabels=view.k>=1.7&&!lessonView,lessonLabels=view.k>=(lessonView?1.1:2.25),canvas=document.querySelector('.canvas-wrap').getBoundingClientRect(),canvasScale=Math.min(canvas.width/1440,canvas.height/900);
 const labelSize=lessonView&&canvas.width<600?9:12;
 for(const node of nodes){const text=node.querySelector('text');if(text){const p=points.get(node.dataset.id),size=node.classList.contains('chapter')?12:node.classList.contains('lesson')?7:5;text.style.fontSize=`${Math.min(64,Math.max(4,labelSize/(view.k*canvasScale)))}px`;text.setAttribute('x',p.x);text.setAttribute('y',p.y-size-6);text.setAttribute('text-anchor','middle');}node.classList.remove('is-label-visible');node.classList.toggle('chapter-label-suppressed',Boolean(chapterFilter.value&&node.classList.contains('chapter')));}
 const pinned=nodes.filter(node=>!(chapterFilter.value&&node.classList.contains('chapter'))&&(node.classList.contains('is-selected')||node.matches(':hover')||node.matches(':focus-within')));
 const candidates=nodes.filter(node=>{const type=node.classList[1];return !(chapterFilter.value&&type==='chapter')&&((type==='lesson'&&lessonLabels)||(type==='chapter'&&chapterLabels)||(type==='concept'&&conceptLabels)||(['quantity','law'].includes(type)&&physicalLabels));}).filter(node=>!pinned.includes(node));
 const ordered=[...pinned,...candidates.sort((a,b)=>{const rank=node=>node.classList[1]==='lesson'?0:node.classList[1]==='chapter'?1:node.classList[1]==='concept'?2:3;return rank(a)-rank(b)||graphData.edges.filter(edge=>edge.source===b.dataset.id||edge.target===b.dataset.id).length-graphData.edges.filter(edge=>edge.source===a.dataset.id||edge.target===a.dataset.id).length;})],occupied=[];
 for(const node of ordered){const text=node.querySelector('text');if(!text)continue;const p=points.get(node.dataset.id),size=node.classList.contains('chapter')?12:node.classList.contains('lesson')?7:5,original={x:p.x,y:p.y-size-6,anchor:'middle'},positions=node.classList.contains('lesson')&&lessonView?[original,{x:p.x,y:p.y+size+30,anchor:'middle'},{x:p.x-size-30,y:p.y+4,anchor:'end'},{x:p.x+size+30,y:p.y+4,anchor:'start'},{x:p.x,y:p.y-size-38,anchor:'middle'},{x:p.x-size-55,y:p.y+4,anchor:'end'},{x:p.x+size+55,y:p.y+4,anchor:'start'}]:[original];let placed=null;
  for(const position of positions){text.setAttribute('x',position.x);text.setAttribute('y',position.y);text.setAttribute('text-anchor',position.anchor);const rect=text.getBoundingClientRect(),pad=3,box={left:rect.left-pad,right:rect.right+pad,top:rect.top-pad,bottom:rect.bottom+pad};
   const outside=box.left<canvas.left||box.right>canvas.right||box.top<canvas.top||box.bottom>canvas.bottom,overlap=occupied.some(other=>box.left<other.right&&box.right>other.left&&box.top<other.bottom&&box.bottom>other.top);
   if(!outside&&!overlap){placed=box;break;}
  }
  if(placed||node.classList.contains('is-selected')||node.matches(':hover')||node.matches(':focus-within')){node.classList.add('is-label-visible');occupied.push(placed||(()=>{const r=text.getBoundingClientRect();return{left:r.left-3,right:r.right+3,top:r.top-3,bottom:r.bottom+3};})());}
  else{text.setAttribute('x',original.x);text.setAttribute('y',original.y);text.setAttribute('text-anchor',original.anchor);}
 }
}

function updateBreadcrumb(){
 if(!graphData)return;
 const nav=document.querySelector('#graph-breadcrumb-nav'),list=document.querySelector('#graph-breadcrumb');list.replaceChildren();nav.setAttribute('aria-label',i18n.tr('Fir de navigare'));
 const addCurrent=label=>{const item=document.createElement('li'),text=document.createElement('span');text.textContent=label;text.setAttribute('aria-current','page');item.append(text);list.append(item);};
 const addButton=(label,kind,value='')=>{const item=document.createElement('li'),button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.crumb=kind;if(value)button.dataset.value=value;item.append(button);list.append(item);};
 addButton(i18n.tr('Hartă'),'root');
 const selected=graphData.nodes.find(node=>node.id===selectedId);
 if(selected?.type==='lesson'){
  const chapter=graphData.chapters.find(item=>item.id===selected.chapter);if(chapter)addButton(chapter.title,'chapter',chapter.id);
  addCurrent(selected.label);
 }else if(selected?.type==='chapter')addCurrent(selected.label);
 else if(selected){addCurrent(`${i18n.tr(selected.type==='quantity'?'Mărime fizică':selected.type==='law'?'Lege':'Concept')}: ${selected.label}`);}
 else if(chapterFilter.value){const chapter=graphData.chapters.find(item=>item.id===chapterFilter.value);addCurrent(chapter?.title||chapterFilter.value);}
 else if(query)addCurrent(`${i18n.tr('Căutare')}: ${search.value.trim()}`);
 else addCurrent(i18n.tr('Graf complet'));
}

function showWelcome(){
 updateBreadcrumb();
 document.querySelector('#graph-title').textContent=i18n.tr('Graf complet');
 document.querySelector('#graph-hint').textContent=i18n.tr('Mărește pentru a afișa capitolele, apoi conceptele și mărimile fizice. Trage pentru deplasare.');
 document.querySelector('#detail-title').textContent=i18n.tr('Alege un nod');
 document.querySelector('#detail-copy').textContent=i18n.tr('Selectează o lecție din graf ca să vezi conceptele apropiate și să deschizi direct laboratorul.');
 document.querySelector('#detail-links').replaceChildren();
}

function selectNode(id){
 const node=graphData.nodes.find(item=>item.id===id);if(!node)return;selectedId=id;
 updateBreadcrumb();
 const title=document.querySelector('#detail-title'),copy=document.querySelector('#detail-copy'),links=document.querySelector('#detail-links');title.textContent=node.label;links.replaceChildren();
 const typeLabels={lesson:'Lecție',chapter:'Capitol',concept:'Concept',quantity:'Mărime fizică',law:'Lege'},typeLabel=i18n.tr(typeLabels[node.type]||'Concept'),connected=graphData.edges.filter(e=>e.source===id||e.target===id).map(e=>graphData.nodes.find(n=>n.id===(e.source===id?e.target:e.source))).filter(Boolean);
 copy.textContent=node.type==='lesson'?(node.description||i18n.tr('Lecție din biblioteca Praxis.')):node.type==='chapter'?i18n.tr('{count} lecții în acest capitol. Selectează un nod apropiat pentru a continua.',{count:connected.filter(n=>n.type==='lesson').length}):i18n.tr('{type}: {count} lecții sunt legate direct de acest element.',{type:typeLabel,count:connected.filter(n=>n.type==='lesson').length});
 const badge=document.createElement('span');badge.className='eyebrow';badge.textContent=typeLabel;links.append(badge);
 if(node.type==='lesson'){const link=document.createElement('a');link.className='primary-link';link.href=`../${node.href.replace(/^\.\//,'')}`;link.textContent=i18n.tr('Deschide lecția →');links.append(link);}
 for(const related of connected.filter(n=>n.type!=='lesson'&&n.type!=='chapter')){const link=document.createElement('a');link.href='#';link.textContent=related.label;link.addEventListener('click',event=>{event.preventDefault();selectNode(related.id);});links.append(link);}
 if(node.type!=='lesson')for(const related of connected.filter(n=>n.type==='lesson')){const link=document.createElement('a');link.href='#';link.textContent=related.label;link.addEventListener('click',event=>{event.preventDefault();focusLesson(related.id.slice(7));});links.append(link);}
 document.querySelectorAll('.pathway-group a').forEach(link=>link.setAttribute('aria-current',String(link.dataset.lessonId===node.id)));
 document.querySelector('#graph-title').textContent=node.type==='lesson'?i18n.tr('Graf local · {lesson}',{lesson:node.label}):node.type==='chapter'?i18n.tr('Graf local · {chapter}',{chapter:node.label}):i18n.tr('Graf complet');
 document.querySelector('#graph-hint').textContent=node.type==='lesson'?i18n.tr('Lecțiile din jur împart concepte, mărimi fizice sau legi cu aceasta.'):node.type==='chapter'?i18n.tr('Lecțiile și conceptele din acest capitol.'):i18n.tr('Selectează un nod apropiat pentru a vedea relațiile sale.');
 world.querySelectorAll('.graph-node').forEach(n=>n.classList.toggle('is-selected',n.dataset.id===id));applyHighlights();setStatus(i18n.tr('{type} selectat: {name}. {count} conexiuni.',{type:typeLabel,name:node.label,count:connected.length}));i18n.apply(links);
}

function focusLesson(id){localOnly=true;localButton.setAttribute('aria-pressed','true');document.body.dataset.view='local';search.value='';query='';chapterFilter.value='';drawGraph();selectNode(`lesson:${id}`);document.querySelector('.graph-panel').scrollIntoView({behavior:reducedMotion?'instant':'smooth',block:'start'});}

document.querySelector('#graph-breadcrumb').addEventListener('click',event=>{const button=event.target.closest('[data-crumb]');if(!button)return;if(button.dataset.crumb==='root'){search.value='';query='';chapterFilter.value='';selectedId='';localOnly=false;localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';drawGraph();showWelcome();}else if(button.dataset.crumb==='chapter'){const chapter=graphData.nodes.find(node=>node.id===`chapter:${button.dataset.value}`);if(chapter)activateNode(chapter);}});
function updateView(){if(graphDimension==='3d')return;world.setAttribute('transform',`translate(${view.x} ${view.y}) scale(${view.k})`);updateGraphLabels();}
function zoomAt(factor,x=720,y=445){if(graphDimension==='3d'){graph3d.zoomBy(factor);return;}const next=Math.min(2.8,Math.max(.42,view.k*factor)),scale=next/view.k;view={k:next,x:x-(x-view.x)*scale,y:y-(y-view.y)*scale};updateView();}
function resetView(){if(graphDimension==='3d'){graph3d.reset();return;}if(graphData)fitGraph(visibleNodes().visible);else{view={x:0,y:0,k:1};updateView();}}
function updateDimensionControls(){const nextDimension=graphDimension==='3d'?'2d':'3d',targetLabel=i18n.tr(`Comută la vizualizarea ${nextDimension.toUpperCase()}`);dimensionToggle.textContent=nextDimension.toUpperCase();dimensionToggle.setAttribute('aria-label',targetLabel);dimensionToggle.title=targetLabel;dimensionToggle.setAttribute('aria-pressed',String(graphDimension==='3d'));animationToggle.hidden=graphDimension!=='3d';const animationLabel=i18n.tr(graph3d.paused?'Reia animația':'Pauză animație');animationToggle.textContent=animationLabel;animationToggle.setAttribute('aria-label',animationLabel);animationToggle.title=animationLabel;animationToggle.setAttribute('aria-pressed',String(graph3d.paused));}
function setGraphDimension(value){if(value===graphDimension)return;graphDimension=value;document.body.dataset.graphDimension=graphDimension;updateDimensionControls();graph3d.setActive(graphDimension==='3d');drawGraph();setStatus(i18n.tr(graphDimension==='3d'?'Vizualizarea 3D este activă. Trage cu stânga pentru rotire; cu dreapta pentru deplasare.':'Vizualizarea 2D este activă.'));}

search.addEventListener('input',()=>{query=search.value.trim();if(!graphData)return;selectedId='';if(query){localOnly=false;localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';}drawGraph();if(query){const match=findSearchMatch(query);if(match)selectNode(match.id);}else showWelcome();});
chapterFilter.addEventListener('change',()=>{selectedId='';localOnly=false;localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';drawGraph();showWelcome();});
localButton.addEventListener('click',()=>{if(!selectedId){const first=graphData.nodes.find(node=>node.type==='lesson');if(first)selectedId=first.id;}localOnly=!localOnly;localButton.setAttribute('aria-pressed',String(localOnly));document.body.dataset.view=localOnly?'local':'all';drawGraph();if(selectedId)selectNode(selectedId);});
dimensionToggle.addEventListener('click',()=>setGraphDimension(graphDimension==='3d'?'2d':'3d'));
animationToggle.addEventListener('click',()=>{graph3d.setPaused(!graph3d.paused);updateDimensionControls();});
document.querySelector('#refresh-graph').addEventListener('click',async event=>{const button=event.currentTarget;button.disabled=true;button.textContent=i18n.tr('↻ Se actualizează…');try{await loadGraph();}catch(error){setStatus(error.message);document.querySelector('#detail-copy').textContent=error.message;}finally{button.disabled=false;button.textContent='↻ '+i18n.tr('Actualizează');}});
document.querySelector('#export-obsidian').addEventListener('click',()=>{if(!graphData)return;try{const canvas=createObsidianCanvas(graphData,key=>i18n.tr(key)),blob=new Blob([JSON.stringify(canvas,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='praxis-harta-cunostintelor.canvas';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus(i18n.tr('Harta a fost exportată în format Canvas pentru Obsidian.'));}catch(error){setStatus(i18n.tr('Exportul hărții a eșuat: {message}',{message:error.message}));}});
document.querySelector('#zoom-in').addEventListener('click',()=>zoomAt(1.2));document.querySelector('#zoom-out').addEventListener('click',()=>zoomAt(1/1.2));document.querySelector('#zoom-reset').addEventListener('click',resetView);
window.addEventListener('resize',()=>updateGraphLabels(true));
svg.addEventListener('wheel',event=>{event.preventDefault();const rect=svg.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width*1440,y=(event.clientY-rect.top)/rect.height*900;zoomAt(event.deltaY<0?1.12:1/1.12,x,y);},{passive:false});
svg.addEventListener('pointerdown',event=>{if(event.target.closest('.graph-node'))return;drag={x:event.clientX,y:event.clientY,viewX:view.x,viewY:view.y};svg.classList.add('dragging');svg.setPointerCapture(event.pointerId);});
svg.addEventListener('pointermove',event=>{if(!drag)return;const rect=svg.getBoundingClientRect();view.x=drag.viewX+(event.clientX-drag.x)*1440/rect.width;view.y=drag.viewY+(event.clientY-drag.y)*900/rect.height;updateView();});
svg.addEventListener('pointerup',()=>{drag=null;svg.classList.remove('dragging');});
document.querySelector('#path-toggle').addEventListener('click',event=>{const expanded=event.currentTarget.getAttribute('aria-expanded')==='true';event.currentTarget.setAttribute('aria-expanded',String(!expanded));event.currentTarget.textContent=expanded?'+':'−';event.currentTarget.setAttribute('aria-label',expanded?'Extinde traseul didactic':'Restrânge traseul didactic');pathwayList.hidden=expanded;});
document.querySelector('#board-mode').addEventListener('click',event=>{const active=document.body.classList.toggle('board-mode');event.currentTarget.setAttribute('aria-pressed',String(active));event.currentTarget.textContent=i18n.tr(active?'▣ Ieși din modul tablă':'▣ Mod tablă');resetView();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('board-mode'))document.querySelector('#board-mode').click();});
try{await loadGraph();}catch(error){document.querySelector('#graph-count').textContent=i18n.tr('Graful nu este disponibil');document.querySelector('#detail-copy').textContent=i18n.tr('{message} Rulează mai întâi „npm run registry:generate”.',{message:error.message});setStatus(error.message);}
window.addEventListener('praxis-language-change',async()=>{const previous=selectedId;try{await loadGraph();if(previous)selectNode(previous);}catch(error){setStatus(error.message);}});
