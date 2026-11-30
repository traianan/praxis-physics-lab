import{createObsidianCanvas}from'./canvas-export.js';
import{createGraph3D}from'./graph-3d.js';
import{buildMarkdownNotes,createStoredZip,findGraphMatches,nodeFromHash,nodeHash,shortestNodePath,similarLessons}from'./graph-utils.js';
const svg=document.querySelector('#knowledge-graph'),world=document.querySelector('#graph-world'),search=document.querySelector('#graph-search'),searchResults=document.querySelector('#graph-search-results'),chapterFilter=document.querySelector('#chapter-filter'),localButton=document.querySelector('#local-mode'),pathwayList=document.querySelector('#pathway-list');
const NS='http://www.w3.org/2000/svg',reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const i18n=window.PraxisI18n;
let graphData,points=new Map(),selectedId='',localOnly=false,query='',view={x:0,y:0,k:1},drag=null,touchCandidate=null,lastTouchTap=0,pinchStart=null,initialised=false,labelLayoutKey='',graphDimension='2d',searchTimer=0,suggestionIndex=-1,pathEdges=new Set(),pathNodes=new Set(),showPathway=false;
const enabledTypes=new Set(['chapter','lesson','concept','quantity','law']),visited=new Set();
try{for(const id of JSON.parse(localStorage.getItem('praxis-knowledge-graph-progress')||'[]'))if(typeof id==='string')visited.add(id);}catch{}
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
const degreeOf=id=>graphData.edges.filter(edge=>edge.source===id||edge.target===id).length;
const typeName=node=>i18n.tr(({lesson:'Lecție',chapter:'Capitol',concept:'Concept',quantity:'Mărime fizică',law:'Lege'})[node.type]||'Concept');
const lessons=()=>graphData.nodes.filter(node=>node.type==='lesson');
function saveProgress(){try{localStorage.setItem('praxis-knowledge-graph-progress',JSON.stringify([...visited]));}catch{}}
function updateHash(node,push=true){const hash=nodeHash(node);if(location.hash===hash)return;if(push)history.pushState({graph:true},'',hash);else history.replaceState({graph:true},'',hash);}
function drawSuggestions(){
 if(!graphData)return;
 const matches=findGraphMatches(graphData.nodes,graphData.edges,query).slice(0,8);
 searchResults.replaceChildren();suggestionIndex=-1;search.removeAttribute('aria-activedescendant');
 searchResults.hidden=!query||!matches.length;
 for(const [index,node] of matches.entries()){
  const item=document.createElement('li'),label=document.createElement('span'),meta=document.createElement('small');
  item.id=`graph-suggestion-${index}`;item.role='option';item.tabIndex=-1;item.setAttribute('aria-selected','false');
  label.textContent=node.label;meta.textContent=`${typeName(node)} · ${degreeOf(node.id)} ${i18n.tr('conexiuni')}`;
  item.append(label,meta);item.addEventListener('pointerdown',event=>event.preventDefault());
  item.addEventListener('click',()=>{searchResults.hidden=true;selectNode(node.id);svg.querySelector(`[data-id="${CSS.escape(node.id)}"]`)?.focus();});
  searchResults.append(item);
 }
}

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
 for(const id of ['route-start','route-end']){const select=document.querySelector(`#${id}`);select.replaceChildren(...lessons().map(node=>new Option(node.label,node.id)));}
 document.querySelector('#graph-count').textContent=i18n.tr('{lessons} lecții · {edges} conexiuni',{lessons:graphData.nodes.filter(n=>n.type==='lesson').length,edges:graphData.edges.length});
 const exportButton=document.querySelector('#export-obsidian'),notesButton=document.querySelector('#export-notes');exportButton.disabled=false;notesButton.disabled=false;exportButton.textContent=`↓ ${i18n.tr('Exportă .canvas')}`;exportButton.title=i18n.tr('Descarcă harta completă ca fișier Canvas pentru Obsidian');
 buildPathway();drawGraph();const linked=nodeFromHash(location.hash,graphData.nodes);if(linked)restoreNode(linked);else showWelcome();i18n.apply(document);updateDimensionControls();initialised=true;setStatus(i18n.tr('Graful a fost actualizat din catalog.'));
}

function buildPathway(){
 pathwayList.replaceChildren();
 for(const chapter of graphData.pathway){
  const details=document.createElement('details');details.className='pathway-group';details.open=true;
  const summary=document.createElement('summary');summary.textContent=chapter.title;details.append(summary);
  const list=document.createElement('ol');
  chapter.lessons.forEach((lesson,index)=>{const item=document.createElement('li'),link=document.createElement('a'),step=document.createElement('span'),status=document.createElement('span'),done=visited.has(`lesson:${lesson.id}`);link.href=`../${lesson.href.replace(/^\.\//,'')}`;link.dataset.lessonId=lesson.id;status.id=`pathway-status-${lesson.id}`;status.className='sr-only';status.textContent=done?i18n.tr('Vizitată'):i18n.tr('De parcurs');link.setAttribute('aria-describedby',status.id);step.className='step-number';step.setAttribute('aria-hidden','true');step.textContent=done?'✓':String(index+1);link.append(step,document.createTextNode(lesson.title),status);link.addEventListener('click',event=>{event.preventDefault();focusLesson(lesson.id);});item.append(link);list.append(item);});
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
 const chapter=chapterFilter.value,term=fold(query),matchingIds=new Set(findGraphMatches(graphData.nodes,graphData.edges,query).map(node=>node.id));
 let allow=new Set();
 if(localOnly&&selectedId){allow.add(selectedId);const neighbors=graphData.edges.filter(e=>e.source===selectedId||e.target===selectedId);for(const edge of neighbors){allow.add(edge.source);allow.add(edge.target);}if(selectedId.startsWith('lesson:')){const shared=neighbors.map(edge=>edge.source===selectedId?edge.target:edge.source).filter(id=>!id.startsWith('chapter:'));for(const edge of graphData.edges)if(edge.source.startsWith('lesson:')&&shared.some(id=>edge.target===id))allow.add(edge.source);}}
 else if(chapter){allow=new Set(graphData.nodes.filter(node=>node.type==='chapter'&&node.id===`chapter:${chapter}`).map(node=>node.id));for(const node of graphData.nodes)if(node.type==='lesson'&&node.chapter===chapter)allow.add(node.id);for(const edge of graphData.edges)if(allow.has(edge.source)||allow.has(edge.target)){allow.add(edge.source);allow.add(edge.target);}}
 const visible=graphData.nodes.filter(node=>enabledTypes.has(node.type)&&(!allow.size||allow.has(node.id)));return {visible,matchingIds};
}

function addChapterHulls(nodes,layer,labelLayer){
 for(const chapter of graphData.chapters){
  const members=nodes.filter(node=>node.type==='lesson'&&node.chapter===chapter.id).map(node=>points.get(node.id)).filter(Boolean);
  if(!members.length)continue;
  if(members.length<2){
   if(chapterFilter.value&&chapter.id!==chapterFilter.value){const p=members[0],label=svgEl('text',{class:'chapter-hull-label chapter-hull-label-single','data-chapter':chapter.id,'data-base-x':p.x,'data-base-y':p.y-28,x:p.x,y:p.y-28,'text-anchor':'middle'});label.textContent=chapter.title;labelLayer.append(label);}
   continue;
  }
  const x=members.reduce((sum,p)=>sum+p.x,0)/members.length,y=members.reduce((sum,p)=>sum+p.y,0)/members.length,rx=Math.max(55,...members.map(p=>Math.abs(p.x-x)))+52,ry=Math.max(42,...members.map(p=>Math.abs(p.y-y)))+38;
  const hull=svgEl('ellipse',{class:'chapter-hull','data-chapter':chapter.id,cx:x,cy:y,rx,ry,'aria-label':chapter.title,role:'button',tabindex:'-1'});
  hull.addEventListener('click',()=>activateNode(graphData.nodes.find(node=>node.id===`chapter:${chapter.id}`)));
  layer.append(hull);
  if(chapterFilter.value&&chapter.id!==chapterFilter.value){const label=svgEl('text',{class:'chapter-hull-label','data-chapter':chapter.id,'data-base-x':x,'data-base-y':y-ry-9,x,y:y-ry-9,'text-anchor':'middle'});label.textContent=chapter.title;labelLayer.append(label);}
 }
}

function makeNodeShape(node,p,size){
 if(node.type==='chapter'||node.type==='lesson')return svgEl('circle',{class:'node-shape',cx:p.x,cy:p.y,r:size});
 if(node.type==='concept')return svgEl('rect',{class:'node-shape',x:p.x-size,y:p.y-size,width:size*2,height:size*2,rx:2});
 if(node.type==='quantity')return svgEl('path',{class:'node-shape',d:`M${p.x},${p.y-size*1.35} L${p.x+size*1.35},${p.y} L${p.x},${p.y+size*1.35} L${p.x-size*1.35},${p.y} Z`});
 return svgEl('path',{class:'node-shape',d:`M${p.x},${p.y-size*1.45} L${p.x+size*1.3},${p.y+size} L${p.x-size*1.3},${p.y+size} Z`});
}

function drawGraph(){
 if(!graphData)return;world.replaceChildren();points=chapterLayout();
 const {visible,matchingIds}=visibleNodes(),ids=new Set(visible.map(n=>n.id));
 if(graphDimension==='3d'){svg.hidden=true;canvas3d.hidden=false;graph3d.setData({nodes:visible,edges:graphData.edges.filter(edge=>ids.has(edge.source)&&ids.has(edge.target)),points,chapters:graphData.chapters,selectedId,matchingIds});updateBreadcrumb();return;}
 svg.hidden=false;canvas3d.hidden=true;
 const hullLayer=svgEl('g',{class:'chapter-hulls'}),hullLabelLayer=svgEl('g',{class:'chapter-hull-labels','aria-hidden':'true'});addChapterHulls(visible,hullLayer,hullLabelLayer);
 const edgeLayer=svgEl('g',{class:'edges'});
 graphData.edges.filter(e=>ids.has(e.source)&&ids.has(e.target)).forEach((edge,index)=>{const a=points.get(edge.source),b=points.get(edge.target),line=svgEl('path',{class:`edge ${edge.type==='chapter'?'chapter':''} ${pathEdges.has(`${edge.source}|${edge.target}`)||pathEdges.has(`${edge.target}|${edge.source}`)?'is-pathway':''}`,d:`M${a.x},${a.y} L${b.x},${b.y}`,'data-key':`${edge.source}|${edge.target}`,'data-type':edge.type,'style':`animation-delay:-${(index%24)/3}s`});line.addEventListener('pointerenter',()=>setStatus(`${graphData.nodes.find(node=>node.id===edge.source)?.label} — ${i18n.tr(({chapter:'Apartenență la capitol',concept:'Concept comun',quantity:'Mărime comună',law:'Lege comună'})[edge.type]||'Conexiune')} — ${graphData.nodes.find(node=>node.id===edge.target)?.label}`));edgeLayer.append(line);});
 const nodeLayer=svgEl('g',{class:'nodes'});
 visible.forEach((node,index)=>{
  const p=points.get(node.id),size=(node.type==='chapter'?11:node.type==='lesson'?6:4)+Math.min(5,Math.sqrt(degreeOf(node.id))*.85),group=svgEl('g',{class:`graph-node ${node.type} ${visited.has(node.id)?'is-visited':''}`,'data-id':node.id,tabindex:selectedId===node.id||(!selectedId&&index===0)?'0':'-1',role:'button','aria-label':`${typeName(node)}: ${node.label}. ${degreeOf(node.id)} ${i18n.tr('conexiuni')}.`});
  const shape=makeNodeShape(node,p,size),text=svgEl('text',{x:p.x,y:p.y-size-6,'text-anchor':'middle'});text.textContent=node.label;const tooltip=svgEl('title');tooltip.textContent=`${typeName(node)} · ${node.label} · ${degreeOf(node.id)} ${i18n.tr('conexiuni')}. ${node.href?new URL(`../${node.href.replace(/^\.\//,'')}`,location.href).href:i18n.tr('Selectează pentru detalii')}`;
  group.append(shape,text,tooltip);group.addEventListener('click',()=>activateNode(node));group.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();activateNode(node);}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)){event.preventDefault();focusAdjacentNode(node,event.key,visible);}});
  group.addEventListener('focus',()=>{nodeLayer.querySelectorAll('.graph-node').forEach(other=>other.tabIndex=other===group?0:-1);updateGraphLabels(true);});
  group.addEventListener('pointerenter',()=>setStatus(`${typeName(node)}: ${node.label}. ${degreeOf(node.id)} ${i18n.tr('conexiuni')}.`));
  if(selectedId===node.id)group.classList.add('is-selected');
  if(query&&matchingIds.has(node.id))group.classList.add('is-match');
  nodeLayer.append(group);
 });
 world.append(hullLayer,edgeLayer,nodeLayer,hullLabelLayer);if(showPathway)world.querySelectorAll('.edge').forEach(edge=>edge.classList.toggle('is-pathway',pathEdges.has(edge.dataset.key)||pathEdges.has(edge.dataset.key.split('|').reverse().join('|'))));fitGraph(visible);applyHighlights();updateBreadcrumb();
}

function focusAdjacentNode(current,key,nodes){
 const origin=points.get(current.id),candidates=nodes.filter(node=>node.id!==current.id).map(node=>({node,point:points.get(node.id)})).filter(item=>item.point).map(item=>{const dx=item.point.x-origin.x,dy=item.point.y-origin.y,forward=key==='ArrowRight'?dx>0:key==='ArrowLeft'?dx<0:key==='ArrowDown'?dy>0:key==='ArrowUp'?dy<0:false,primary=key==='ArrowRight'||key==='ArrowLeft'?Math.abs(dx):Math.abs(dy),secondary=key==='ArrowRight'||key==='ArrowLeft'?Math.abs(dy):Math.abs(dx);return{...item,score:primary+secondary*2,forward};});
 const ordered=candidates.filter(item=>item.forward).sort((a,b)=>a.score-b.score),target=key==='Home'?nodes[0]:key==='End'?nodes.at(-1):ordered[0]?.node;if(target)world.querySelector(`[data-id="${CSS.escape(target.id)}"]`)?.focus();
}

function fitGraph(nodes){
 const coords=nodes.map(node=>points.get(node.id)).filter(Boolean);if(!coords.length)return;
 const padX=115,padY=54,minX=Math.min(...coords.map(p=>p.x))-padX,maxX=Math.max(...coords.map(p=>p.x))+padX,minY=Math.min(...coords.map(p=>p.y))-padY,maxY=Math.max(...coords.map(p=>p.y))+padY;
 const width=maxX-minX,height=maxY-minY,maxScale=localOnly?2.7:chapterFilter.value||query?1.65:1;
 const k=Math.min(1440/width,900/height,maxScale),x=(1440-width*k)/2-minX*k,y=(900-height*k)/2-minY*k;
 view={x,y,k};world.style.transition=reducedMotion?'none':'transform 420ms cubic-bezier(.16,1,.3,1)';updateView();setTimeout(()=>{world.style.transition='';updateGraphLabels(true);},450);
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
 world.querySelectorAll('.graph-node').forEach(node=>{const id=node.dataset.id,dim=focus&&!neighbors.has(id),chapterContext=Boolean(chapterFilter.value&&dim&&node.classList.contains('lesson'));node.classList.toggle('is-dim',dim);node.classList.toggle('is-chapter-context',chapterContext);});
 world.querySelectorAll('.edge').forEach(edge=>{const [from,to]=edge.dataset.key.split('|');edge.classList.toggle('is-dim',focus&&!(neighbors.has(from)&&neighbors.has(to)));edge.classList.toggle('is-related',focus&&(from===selectedId||to===selectedId));});
 updateGraphLabels(true);if(graphDimension==='3d')graph3d.setSelection(selectedId);
}

function updateGraphLabels(force=false){
 if(!graphData)return;
 const nodes=[...world.querySelectorAll('.graph-node')],key=`${view.k}|${chapterFilter.value}|${localOnly}|${query}|${nodes.map(node=>node.dataset.id).join('|')}`;if(!force&&key===labelLayoutKey)return;labelLayoutKey=key;
 const chapterLabels=true,lessonView=Boolean(chapterFilter.value||localOnly||query),conceptLabels=view.k>=1.4&&!lessonView,physicalLabels=view.k>=1.7&&!lessonView,lessonLabels=view.k>=(lessonView?1.1:2.25),canvas=document.querySelector('.canvas-wrap').getBoundingClientRect(),canvasScale=Math.min(canvas.width/1440,canvas.height/900),hullLabels=[...world.querySelectorAll('.chapter-hull-label')],hullLabelScale=Math.max(.01,canvasScale*view.k);
 for(const label of hullLabels){label.setAttribute('x',label.dataset.baseX);label.setAttribute('y',label.dataset.baseY);const rect=label.getBoundingClientRect();let dx=rect.left<canvas.left+8?(canvas.left+8-rect.left)/hullLabelScale:rect.right>canvas.right-8?(canvas.right-8-rect.right)/hullLabelScale:0,dy=rect.top<canvas.top+8?(canvas.top+8-rect.top)/hullLabelScale:rect.bottom>canvas.bottom-8?(canvas.bottom-8-rect.bottom)/hullLabelScale:0;if(dx)label.setAttribute('x',String(Number(label.dataset.baseX)+dx));if(dy)label.setAttribute('y',String(Number(label.dataset.baseY)+dy));}
 const labelSize=lessonView&&canvas.width<600?9:12;
 for(const node of nodes){const text=node.querySelector('text');if(text){const p=points.get(node.dataset.id),size=node.classList.contains('chapter')?12:node.classList.contains('lesson')?7:5;text.style.fontSize=`${Math.min(64,Math.max(4,labelSize/(view.k*canvasScale)))}px`;text.setAttribute('x',p.x);text.setAttribute('y',p.y-size-6);text.setAttribute('text-anchor','middle');}node.classList.remove('is-label-visible');node.classList.toggle('chapter-label-suppressed',Boolean(chapterFilter.value&&node.classList.contains('chapter')));}
 const pinned=nodes.filter(node=>!(chapterFilter.value&&node.classList.contains('chapter'))&&(node.classList.contains('is-selected')||node.matches(':hover')||node.matches(':focus-within')));
 const candidates=nodes.filter(node=>{const type=node.classList[1];return !(chapterFilter.value&&type==='chapter')&&((type==='lesson'&&lessonLabels)||(type==='chapter'&&chapterLabels)||(type==='concept'&&conceptLabels)||(['quantity','law'].includes(type)&&physicalLabels));}).filter(node=>!pinned.includes(node));
 const ordered=[...pinned,...candidates.sort((a,b)=>{const rank=node=>node.classList.contains('is-chapter-context')?0:node.classList[1]==='lesson'?1:node.classList[1]==='chapter'?2:node.classList[1]==='concept'?3:4;return rank(a)-rank(b)||graphData.edges.filter(edge=>edge.source===b.dataset.id||edge.target===b.dataset.id).length-graphData.edges.filter(edge=>edge.source===a.dataset.id||edge.target===a.dataset.id).length;})],occupied=hullLabels.map(label=>{const rect=label.getBoundingClientRect();return{left:rect.left-4,right:rect.right+4,top:rect.top-4,bottom:rect.bottom+4};});
 for(const node of ordered){const text=node.querySelector('text');if(!text)continue;const p=points.get(node.dataset.id),size=node.classList.contains('chapter')?12:node.classList.contains('lesson')?7:5,original={x:p.x,y:p.y-size-6,anchor:'middle'},positions=node.classList.contains('lesson')&&lessonView?[original,{x:p.x,y:p.y+size+30,anchor:'middle'},{x:p.x-size-30,y:p.y+4,anchor:'end'},{x:p.x+size+30,y:p.y+4,anchor:'start'},{x:p.x,y:p.y-size-38,anchor:'middle'},{x:p.x-size-55,y:p.y+4,anchor:'end'},{x:p.x+size+55,y:p.y+4,anchor:'start'},{x:p.x,y:p.y-size-62,anchor:'middle'},{x:p.x,y:p.y+size+58,anchor:'middle'},{x:p.x-size-82,y:p.y+4,anchor:'end'},{x:p.x+size+82,y:p.y+4,anchor:'start'},{x:p.x-size-48,y:p.y-size-22,anchor:'end'},{x:p.x+size+48,y:p.y-size-22,anchor:'start'},{x:p.x-size-48,y:p.y+size+22,anchor:'end'},{x:p.x+size+48,y:p.y+size+22,anchor:'start'},{x:p.x,y:p.y-size-92,anchor:'middle'},{x:p.x,y:p.y+size+90,anchor:'middle'},{x:p.x-size-120,y:p.y+4,anchor:'end'},{x:p.x+size+120,y:p.y+4,anchor:'start'},{x:p.x-size-84,y:p.y-size-34,anchor:'end'},{x:p.x+size+84,y:p.y-size-34,anchor:'start'},{x:p.x-size-84,y:p.y+size+34,anchor:'end'},{x:p.x+size+84,y:p.y+size+34,anchor:'start'}]:[original];let placed=null;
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
 selectedId='';world.querySelectorAll('.graph-node').forEach(node=>node.classList.remove('is-selected','is-related'));
 updateBreadcrumb();
 document.querySelector('#graph-title').textContent=i18n.tr('Graf complet');
 document.querySelector('#graph-hint').textContent=i18n.tr('Mărește pentru a afișa capitolele, apoi conceptele și mărimile fizice. Trage pentru deplasare.');
 document.querySelector('#detail-title').textContent=i18n.tr('Alege un nod');
 document.querySelector('#detail-copy').textContent=i18n.tr('Selectează o lecție din graf ca să vezi conceptele apropiate și să deschizi direct laboratorul.');
 document.querySelector('#detail-links').replaceChildren();
}

function selectNode(id,{pushHistory=true}={}){
 const node=graphData.nodes.find(item=>item.id===id);if(!node)return;selectedId=id;if(graphDimension==='3d')graph3d.setSelection(id);
 updateHash(node,pushHistory);
 if(node.type==='lesson'&&!visited.has(node.id)){visited.add(node.id);saveProgress();}
 updateBreadcrumb();
 const title=document.querySelector('#detail-title'),copy=document.querySelector('#detail-copy'),links=document.querySelector('#detail-links');title.textContent=node.label;links.replaceChildren();
 const typeLabels={lesson:'Lecție',chapter:'Capitol',concept:'Concept',quantity:'Mărime fizică',law:'Lege'},typeLabel=i18n.tr(typeLabels[node.type]||'Concept'),connected=graphData.edges.filter(e=>e.source===id||e.target===id).map(e=>graphData.nodes.find(n=>n.id===(e.source===id?e.target:e.source))).filter(Boolean);
 copy.textContent=node.type==='lesson'?(node.description||i18n.tr('Lecție din biblioteca Praxis.')):node.type==='chapter'?i18n.tr('{count} lecții în acest capitol. Selectează un nod apropiat pentru a continua.',{count:connected.filter(n=>n.type==='lesson').length}):i18n.tr('{type}: {count} lecții sunt legate direct de acest element.',{type:typeLabel,count:connected.filter(n=>n.type==='lesson').length});
 const badge=document.createElement('span');badge.className='eyebrow';badge.textContent=typeLabel;links.append(badge);
 if(node.type==='lesson'){const link=document.createElement('a');link.className='primary-link';link.href=`../${node.href.replace(/^\.\//,'')}`;link.textContent=i18n.tr('Deschide lecția →');links.append(link);}
 for(const related of connected.filter(n=>n.type!=='lesson'&&n.type!=='chapter')){const link=document.createElement('a');link.href='#';link.textContent=`${typeName(related)} · ${related.label}`;link.addEventListener('click',event=>{event.preventDefault();selectNode(related.id);});links.append(link);}
 if(node.type!=='lesson')for(const related of connected.filter(n=>n.type==='lesson')){const link=document.createElement('a');link.href='#';link.textContent=related.label;link.addEventListener('click',event=>{event.preventDefault();focusLesson(related.id.slice(7));});links.append(link);}
 document.querySelectorAll('.pathway-group a').forEach(link=>link.setAttribute('aria-current',String(link.dataset.lessonId===node.id)));
 document.querySelector('#graph-title').textContent=localOnly&&node.type==='lesson'?i18n.tr('Graf local · {lesson}',{lesson:node.label}):chapterFilter.value?i18n.tr('Graf capitolului · {chapter}',{chapter:node.label}):i18n.tr('Graf complet');
 document.querySelector('#graph-hint').textContent=node.type==='lesson'?i18n.tr('Lecțiile din jur împart concepte, mărimi fizice sau legi cu aceasta.'):node.type==='chapter'?i18n.tr('Lecțiile și conceptele din acest capitol.'):i18n.tr('Selectează un nod apropiat pentru a vedea relațiile sale.');
 world.querySelectorAll('.graph-node').forEach(n=>{n.classList.toggle('is-selected',n.dataset.id===id);n.classList.toggle('is-visited',visited.has(n.dataset.id));});applyHighlights();setStatus(i18n.tr('{type} selectat: {name}. {count} conexiuni.',{type:typeLabel,name:node.label,count:connected.length}));
 if(node.type==='lesson'){
  for(const similar of similarLessons(graphData.nodes,graphData.edges,node.id)){const link=document.createElement('a');link.href='#';link.textContent=`${i18n.tr('Similar')} · ${similar.node.label} (${Math.round(similar.score*100)}%)`;link.addEventListener('click',event=>{event.preventDefault();focusLesson(similar.node.id.slice(7));});links.append(link);}
  const group=graphData.pathway.find(item=>item.id===node.chapter),index=group?.lessons.findIndex(item=>item.id===node.id.slice(7))??-1,next=group?.lessons[index+1];if(next){const link=document.createElement('a');link.className='primary-link';link.href='#';link.textContent=`${i18n.tr('Următoarea lecție')}: ${next.title} →`;link.addEventListener('click',event=>{event.preventDefault();focusLesson(next.id);});links.append(link);}
 }
}

function restoreNode(node){if(!node)return;if(node.type==='chapter'){chapterFilter.value=node.id.slice(8);localOnly=false;}else if(node.type==='lesson'){localOnly=true;chapterFilter.value='';}else{localOnly=false;chapterFilter.value='';}localButton.setAttribute('aria-pressed',String(localOnly));document.body.dataset.view=localOnly?'local':'all';selectedId=node.id;drawGraph();selectNode(node.id,{pushHistory:false});}

function setPathway(nodes){pathNodes=new Set(nodes);pathEdges=new Set();for(let index=1;index<nodes.length;index++)pathEdges.add(`${nodes[index-1]}|${nodes[index]}`);drawGraph();}

function buildDidacticPath(){const ids=graphData.pathway.flatMap(group=>group.lessons.map(lesson=>`lesson:${lesson.id}`));const route=[];for(const id of ids){if(route.length){const segment=shortestNodePath(graphData.nodes,graphData.edges,route.at(-1),id);if(segment.length>1)route.push(...segment.slice(1));}else route.push(id);}setPathway(route);setStatus(i18n.tr('Traseul didactic complet este evidențiat. Lecțiile vizitate sunt salvate local.'));}

function renderRouteChallenge(){const start=document.querySelector('#route-start').value,end=document.querySelector('#route-end').value,result=document.querySelector('#challenge-result'),path=shortestNodePath(graphData.nodes,graphData.edges,start,end);if(!path.length){result.textContent=i18n.tr('Nu există un traseu între lecțiile selectate.');return;}search.value='';query='';chapterFilter.value='';localOnly=false;selectedId='';localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';updateHash(null);setPathway(path);result.replaceChildren();const list=document.createElement('ol');for(const id of path){const node=graphData.nodes.find(item=>item.id===id),item=document.createElement('li'),link=document.createElement('a');link.href='#';link.textContent=`${typeName(node)} · ${node.label}`;link.addEventListener('click',event=>{event.preventDefault();restoreNode(node);});item.append(link);list.append(item);}result.append(document.createTextNode(i18n.tr('{count} pași în cel mai scurt drum.',{count:path.length-1})),list);}

function startBridgeQuiz(){const candidates=[];for(const lesson of lessons()){const neighbors=graphData.edges.filter(edge=>edge.source===lesson.id&&edge.type!=='chapter').map(edge=>edge.target);if(neighbors.length)candidates.push({lesson,neighbors});}const first=candidates[Math.floor(Math.random()*candidates.length)],pairs=candidates.filter(item=>item.lesson.id!==first?.lesson.id&&item.neighbors.some(id=>first.neighbors.includes(id)));if(!first||!pairs.length)return;const second=pairs[Math.floor(Math.random()*pairs.length)],correct=first.neighbors.filter(id=>second.neighbors.includes(id)).map(id=>graphData.nodes.find(node=>node.id===id)),pool=graphData.nodes.filter(node=>['concept','quantity','law'].includes(node.type)&&!correct.some(item=>item.id===node.id)),options=[...correct.slice(0,1),...pool.sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5),result=document.querySelector('#challenge-result');result.replaceChildren();const prompt=document.createElement('p');prompt.textContent=i18n.tr('Ce element leagă „{a}” și „{b}”?',{a:first.lesson.label,b:second.lesson.label});result.append(prompt);for(const option of options){const button=document.createElement('button');button.type='button';button.className='control-button';button.textContent=option.label;button.addEventListener('click',()=>{result.querySelectorAll('button').forEach(item=>item.disabled=true);const correctAnswer=correct.some(item=>item.id===option.id);const feedback=document.createElement('p');feedback.textContent=correctAnswer?i18n.tr('Corect! Element comun găsit.'):i18n.tr('Nu chiar. Răspunsul corect: {answer}.',{answer:correct[0]?.label||''});result.append(feedback);if(correctAnswer)selectNode(option.id);});result.append(button);}}

function focusLesson(id){localOnly=true;localButton.setAttribute('aria-pressed','true');document.body.dataset.view='local';search.value='';query='';chapterFilter.value='';selectedId=`lesson:${id}`;drawGraph();selectNode(`lesson:${id}`);document.querySelector('.graph-panel').scrollIntoView({behavior:reducedMotion?'instant':'smooth',block:'start'});}

document.querySelector('#graph-breadcrumb').addEventListener('click',event=>{const button=event.target.closest('[data-crumb]');if(!button)return;if(button.dataset.crumb==='root'){search.value='';query='';chapterFilter.value='';selectedId='';localOnly=false;localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';drawGraph();showWelcome();updateHash(null);}else if(button.dataset.crumb==='chapter'){const chapter=graphData.nodes.find(node=>node.id===`chapter:${button.dataset.value}`);if(chapter)activateNode(chapter);}});
function updateView(){if(graphDimension==='3d')return;world.setAttribute('transform',`translate(${view.x} ${view.y}) scale(${view.k})`);updateGraphLabels();}
function zoomAt(factor,x=720,y=445){if(graphDimension==='3d'){graph3d.zoomBy(factor);return;}const next=Math.min(2.8,Math.max(.42,view.k*factor)),scale=next/view.k;view={k:next,x:x-(x-view.x)*scale,y:y-(y-view.y)*scale};updateView();}
function resetView(){if(graphDimension==='3d'){graph3d.reset();return;}if(graphData)fitGraph(visibleNodes().visible);else{view={x:0,y:0,k:1};updateView();}}
function updateDimensionControls(){const nextDimension=graphDimension==='3d'?'2d':'3d',targetLabel=i18n.tr(`Comută la vizualizarea ${nextDimension.toUpperCase()}`);dimensionToggle.textContent=nextDimension.toUpperCase();dimensionToggle.setAttribute('aria-label',targetLabel);dimensionToggle.title=targetLabel;dimensionToggle.setAttribute('aria-pressed',String(graphDimension==='3d'));animationToggle.hidden=graphDimension!=='3d';const animationLabel=i18n.tr(graph3d.paused?'Reia animația':'Pauză animație');animationToggle.textContent=animationLabel;animationToggle.setAttribute('aria-label',animationLabel);animationToggle.title=animationLabel;animationToggle.setAttribute('aria-pressed',String(graph3d.paused));}
function setGraphDimension(value){if(value===graphDimension)return;graphDimension=value;document.body.dataset.graphDimension=graphDimension;updateDimensionControls();graph3d.setActive(graphDimension==='3d');drawGraph();setStatus(i18n.tr(graphDimension==='3d'?'Vizualizarea 3D este activă. Trage cu stânga pentru rotire; cu dreapta pentru deplasare.':'Vizualizarea 2D este activă.'));}

function updateSearch(){query=search.value.trim();searchResults.hidden=true;suggestionIndex=-1;const matches=findGraphMatches(graphData.nodes,graphData.edges,query),ids=new Set(matches.map(node=>node.id));if(selectedId){selectedId='';showWelcome();}updateHash(null);if(!query){world.querySelectorAll('.graph-node,.edge').forEach(node=>node.classList.remove('is-match','is-dim'));showWelcome();setStatus(i18n.tr('Graful afișează toate conexiunile.'));updateHash(null);return;}localOnly=false;localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';world.querySelectorAll('.graph-node').forEach(node=>{node.classList.toggle('is-match',ids.has(node.dataset.id));node.classList.toggle('is-dim',!ids.has(node.dataset.id));});world.querySelectorAll('.edge').forEach(edge=>{const [from,to]=edge.dataset.key.split('|');edge.classList.toggle('is-dim',!ids.has(from)&&!ids.has(to));});document.querySelector('#graph-title').textContent=i18n.tr('{count} rezultate · Graf complet',{count:matches.length});document.querySelector('#graph-hint').textContent=matches.length?i18n.tr('Alege un rezultat sau continuă să explorezi graful complet.'):i18n.tr('Nu am găsit rezultate. Schimbă termenul sau șterge căutarea.');updateBreadcrumb();setStatus(matches.length?i18n.tr('{count} rezultate pentru {query}. Graful complet rămâne vizibil.',{count:matches.length,query}):i18n.tr('Nu am găsit rezultate pentru {query}.',{query}));drawSuggestions();}
search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(updateSearch,150);});
search.addEventListener('keydown',event=>{const options=[...searchResults.querySelectorAll('[role=option]')];if(event.key==='ArrowDown'||event.key==='ArrowUp'){if(!options.length)return;event.preventDefault();suggestionIndex=(suggestionIndex+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===suggestionIndex)));search.setAttribute('aria-activedescendant',options[suggestionIndex].id);}else if(event.key==='Enter'&&suggestionIndex>=0){event.preventDefault();options[suggestionIndex].click();}else if(event.key==='Escape'){searchResults.hidden=true;search.removeAttribute('aria-activedescendant');}});
search.addEventListener('focus',()=>{if(query)drawSuggestions();});
document.addEventListener('click',event=>{if(!event.target.closest('.search-wrap'))searchResults.hidden=true;});
chapterFilter.addEventListener('change',()=>{selectedId='';search.value='';query='';localOnly=false;localButton.setAttribute('aria-pressed','false');document.body.dataset.view='all';drawGraph();showWelcome();updateHash(null);});
localButton.addEventListener('click',()=>{if(!selectedId){setStatus(i18n.tr('Selectează întâi o lecție pentru a deschide graful local.'));return;}localOnly=!localOnly;localButton.setAttribute('aria-pressed',String(localOnly));document.body.dataset.view=localOnly?'local':'all';drawGraph();selectNode(selectedId);});
dimensionToggle.addEventListener('click',()=>setGraphDimension(graphDimension==='3d'?'2d':'3d'));
animationToggle.addEventListener('click',()=>{graph3d.setPaused(!graph3d.paused);updateDimensionControls();});
document.querySelector('#refresh-graph').addEventListener('click',async event=>{const button=event.currentTarget;button.disabled=true;button.textContent=i18n.tr('↻ Se actualizează…');try{await loadGraph();}catch(error){setStatus(error.message);document.querySelector('#detail-copy').textContent=error.message;}finally{button.disabled=false;button.textContent='↻ '+i18n.tr('Actualizează');}});
document.querySelector('#export-obsidian').addEventListener('click',()=>{if(!graphData)return;try{const canvas=createObsidianCanvas(graphData,key=>i18n.tr(key),location.href),blob=new Blob([JSON.stringify(canvas,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='praxis-harta-cunostintelor.canvas';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus(i18n.tr('Harta a fost exportată în format Canvas pentru Obsidian.'));}catch(error){setStatus(i18n.tr('Exportul hărții a eșuat: {message}',{message:error.message}));}});
document.querySelector('#export-notes').addEventListener('click',()=>{try{const zip=createStoredZip(buildMarkdownNotes(graphData,location.href)),url=URL.createObjectURL(zip),link=document.createElement('a');link.href=url;link.download='praxis-harta-notite-obsidian.zip';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus(i18n.tr('Arhiva Obsidian cu notițe Markdown conectate a fost descărcată.'));}catch(error){setStatus(i18n.tr('Exportul notițelor a eșuat: {message}',{message:error.message}));}});
document.querySelector('#zoom-in').addEventListener('click',()=>zoomAt(1.2));document.querySelector('#zoom-out').addEventListener('click',()=>zoomAt(1/1.2));document.querySelector('#zoom-reset').addEventListener('click',resetView);
document.querySelector('#show-pathway').addEventListener('click',event=>{showPathway=!showPathway;event.currentTarget.setAttribute('aria-pressed',String(showPathway));event.currentTarget.textContent=i18n.tr(showPathway?'Ascunde traseul':'Traseu');if(showPathway)buildDidacticPath();else{pathEdges.clear();pathNodes.clear();drawGraph();}});
document.querySelector('#find-route').addEventListener('click',renderRouteChallenge);document.querySelector('#start-quiz').addEventListener('click',startBridgeQuiz);
document.querySelectorAll('[data-graph-filter]').forEach(button=>button.addEventListener('click',()=>{const type=button.dataset.graphFilter;if(enabledTypes.has(type))enabledTypes.delete(type);else enabledTypes.add(type);button.setAttribute('aria-pressed',String(enabledTypes.has(type)));drawGraph();}));
document.querySelector('#graph-search-results').addEventListener('keydown',event=>{if(event.key==='Escape'){search.focus();searchResults.hidden=true;}});
window.addEventListener('resize',()=>updateGraphLabels(true));
svg.addEventListener('wheel',event=>{event.preventDefault();const rect=svg.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width*1440,y=(event.clientY-rect.top)/rect.height*900;zoomAt(event.deltaY<0?1.12:1/1.12,x,y);},{passive:false});
svg.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'){const closest=[...points.entries()].map(([id,p])=>({id,screen:new DOMPoint(p.x,p.y).matrixTransform(world.getScreenCTM())})).map(item=>({...item,distance:Math.hypot(item.screen.x-event.clientX,item.screen.y-event.clientY)})).sort((a,b)=>a.distance-b.distance)[0];if(closest?.distance<=24){touchCandidate={id:closest.id,x:event.clientX,y:event.clientY,viewX:view.x,viewY:view.y};svg.setPointerCapture(event.pointerId);return;}}if(event.target.closest('.graph-node'))return;drag={x:event.clientX,y:event.clientY,viewX:view.x,viewY:view.y};svg.classList.add('dragging');svg.setPointerCapture(event.pointerId);});
svg.addEventListener('pointermove',event=>{if(touchCandidate){if(Math.hypot(event.clientX-touchCandidate.x,event.clientY-touchCandidate.y)>10){drag={x:touchCandidate.x,y:touchCandidate.y,viewX:touchCandidate.viewX,viewY:touchCandidate.viewY};touchCandidate=null;svg.classList.add('dragging');}else return;}if(!drag)return;const rect=svg.getBoundingClientRect();view.x=drag.viewX+(event.clientX-drag.x)*1440/rect.width;view.y=drag.viewY+(event.clientY-drag.y)*900/rect.height;updateView();});
svg.addEventListener('pointerup',event=>{if(touchCandidate){const node=graphData.nodes.find(item=>item.id===touchCandidate.id);touchCandidate=null;if(node)activateNode(node);}drag=null;svg.classList.remove('dragging');});
svg.addEventListener('pointercancel',()=>{touchCandidate=null;drag=null;svg.classList.remove('dragging');});
svg.addEventListener('touchstart',event=>{if(event.touches.length!==2)return;event.preventDefault();const [a,b]=event.touches,rect=svg.getBoundingClientRect(),x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;pinchStart={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),scale:view.k,x:(x-rect.left)/rect.width*1440,y:(y-rect.top)/rect.height*900};drag=null;touchCandidate=null;},{passive:false});
svg.addEventListener('touchmove',event=>{if(event.touches.length!==2||!pinchStart)return;event.preventDefault();const [a,b]=event.touches,distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),target=Math.max(.42,Math.min(2.8,pinchStart.scale*distance/pinchStart.distance)),scale=target/view.k;view={k:target,x:pinchStart.x-(pinchStart.x-view.x)*scale,y:pinchStart.y-(pinchStart.y-view.y)*scale};updateView();},{passive:false});
svg.addEventListener('touchend',event=>{if(event.touches.length<2)pinchStart=null;if(event.changedTouches.length!==1)return;const touch=event.changedTouches[0],now=Date.now(),rect=svg.getBoundingClientRect();if(now-lastTouchTap<320){event.preventDefault();zoomAt(1.45,(touch.clientX-rect.left)/rect.width*1440,(touch.clientY-rect.top)/rect.height*900);lastTouchTap=0;}else lastTouchTap=now;},{passive:false});
document.querySelector('#path-toggle').addEventListener('click',event=>{const expanded=event.currentTarget.getAttribute('aria-expanded')==='true';event.currentTarget.setAttribute('aria-expanded',String(!expanded));event.currentTarget.textContent=expanded?'+':'−';event.currentTarget.setAttribute('aria-label',expanded?'Extinde traseul didactic':'Restrânge traseul didactic');pathwayList.hidden=expanded;});
document.querySelector('#board-mode').addEventListener('click',event=>{const active=document.body.classList.toggle('board-mode');event.currentTarget.setAttribute('aria-pressed',String(active));event.currentTarget.textContent=i18n.tr(active?'▣ Ieși din modul tablă':'▣ Mod tablă');resetView();});
const mapGuide=document.querySelector('#map-guide');
document.querySelector('#open-map-guide').addEventListener('click',()=>{i18n.apply(mapGuide);mapGuide.showModal();});
for(const id of ['close-map-guide','done-map-guide'])document.querySelector(`#${id}`).addEventListener('click',()=>mapGuide.close());
mapGuide.addEventListener('click',event=>{if(event.target===mapGuide)mapGuide.close();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('board-mode'))document.querySelector('#board-mode').click();});
window.addEventListener('popstate',()=>{const node=nodeFromHash(location.hash,graphData.nodes);if(node)restoreNode(node);else{selectedId='';localOnly=false;chapterFilter.value='';search.value='';query='';drawGraph();showWelcome();}});
try{await loadGraph();}catch(error){document.querySelector('#graph-count').textContent=i18n.tr('Graful nu este disponibil');document.querySelector('#detail-copy').textContent=i18n.tr('{message} Rulează mai întâi „npm run registry:generate”.',{message:error.message});setStatus(error.message);}
window.addEventListener('praxis-language-change',async()=>{const previous=selectedId;try{await loadGraph();if(previous)selectNode(previous,{pushHistory:false});}catch(error){setStatus(error.message);}});
