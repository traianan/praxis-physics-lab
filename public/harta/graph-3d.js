const COLORS={lesson:'#408f7b',concept:'#8972b9',quantity:'#507e9c',law:'#bd694f'};

export function createGraph3D(canvas,{onSelect=()=>{},onFocusNode=()=>{},reducedMotion=false}={}){
 const context=canvas.getContext('2d');
 if(!context)return{available:false,setData(){},setSelection(){},setActive(){},setPaused(){},zoomBy(){},reset(){},refresh(){},destroy(){},paused:true};
 const listeners=new AbortController(),signal=listeners.signal;
 const listen=(target,type,listener,options={})=>target.addEventListener(type,listener,{...options,signal});
 let sceneCenter={x:720,y:445,z:0},settings={},palette,neighborhood=null;
 const defaultPalette={ink:'#153733',halo:'#fff',edge:'#69897e',analogy:'#7a58aa',prerequisite:'#9a591e',path:'#895a13',focus:'#236959',grid:'#5d87772e'};
 function readPalette(){
  const style=getComputedStyle(document.body);
  return Object.fromEntries(Object.entries({ink:'--ink',halo:'--graph-label-halo',edge:'--graph-edge',analogy:'--graph-analogous',prerequisite:'--graph-prerequisite',path:'--graph-path',focus:'--graph-focus',grid:'--graph-grid-line'}).map(([key,property])=>[key,style.getPropertyValue(property).trim()||defaultPalette[key]]));
 }
 let width=0,height=0,dpr=1,nodes=[],edges=[],points=new Map(),projected=[],selectedId='',hoveredId='',focusedId='',matchingIds=new Set(),relatedIds=new Set(),pathEdges=new Set(),active=false,paused=true,frame=0,animationTime=0,lastFrame=0,yaw=-.25,pitch=.12,zoom=1,fitScale=1,panX=0,panY=0,drag=null;
 const hash=value=>{let h=2166136261;for(const char of String(value)){h^=char.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0)/4294967295;};
 const radius=node=>Math.max(Number(settings.nodeMin)||4,Math.min(Number(settings.nodeMax)||21,(node.type==='chapter'?10:node.type==='lesson'?6.5:5.2)*(Number(settings.nodeSize)||1)));
 function resize(){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);context.setTransform(dpr,0,0,dpr,0,0);fitScaleForScene();render();}
 function fitScaleForScene(){
  if(!nodes.length||!width||!height)return;
  const coords=nodes.map(node=>points.get(node.id)).filter(Boolean);
  if(!coords.length)return;
  const extent=axis=>coords.reduce(([min,max],point)=>[Math.min(min,point[axis]),Math.max(max,point[axis])],[Infinity,-Infinity]);
  const [minX,maxX]=extent('x'),[minY,maxY]=extent('y'),[minZ,maxZ]=extent('z');
  sceneCenter={x:(minX+maxX)/2,y:(minY+maxY)/2,z:(minZ+maxZ)/2};
  const spanX=maxX-minX,spanY=maxY-minY,spanZ=maxZ-minZ;
  fitScale=Math.min(width/(Math.max(120,spanX+.35*spanZ)+120),height/(Math.max(120,spanY+.30*spanZ)+100))*.84;
 }
 function setData(data){
  const previousIds=nodes.map(node=>node.id).join('|'),nextNodes=data.nodes||[];nodes=nextNodes;edges=data.edges||[];settings=data.settings||{};palette=readPalette();neighborhood=data.relatedIds?new Set(data.relatedIds):null;selectedId=data.selectedId||'';matchingIds=new Set(data.matchingIds||[]);pathEdges=new Set(data.pathEdges||[]);const nextIds=nodes.map(node=>node.id).join('|');
  const chapterDepth=new Map((data.chapters||[]).map((chapter,index)=>[chapter.id,(index-((data.chapters.length-1)/2))*42]));const fixedDepth=new Map(),lessonIndex=new Map();
  for(const chapter of data.chapters||[]){const list=nodes.filter(node=>node.type==='lesson'&&node.chapter===chapter.id);list.forEach((node,index)=>lessonIndex.set(node.id,list.length?(index-(list.length-1)/2)*24:0));}
  for(const node of nodes){if(node.type==='chapter')fixedDepth.set(node.id,chapterDepth.get(node.id.slice(8))||0);else if(node.type==='lesson')fixedDepth.set(node.id,(chapterDepth.get(node.chapter)||0)+(lessonIndex.get(node.id)||0));else fixedDepth.set(node.id,node.type==='concept'?210:node.type==='quantity'?290:360);}
  points=new Map();for(const node of nodes){const base=data.points?.get(node.id)||{x:720,y:445};const z=fixedDepth.get(node.id)||0;points.set(node.id,{x:base.x,y:base.y,z});}
  relatedIds=new Set(neighborhood||[selectedId]);for(const edge of edges)if(edge.source===selectedId||edge.target===selectedId){relatedIds.add(edge.source);relatedIds.add(edge.target);}
  fitScaleForScene();if(previousIds!==nextIds){zoom=1;panX=0;panY=0;if(!nodes.some(node=>node.id===focusedId))focusedId='';}
  render();
 }
 function project(node){const point=points.get(node.id);if(!point)return null;const scale=fitScale*zoom,x=(point.x-sceneCenter.x)*scale,y=(point.y-sceneCenter.y)*scale,z=(point.z-sceneCenter.z)*scale,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),rx=x*cy+z*sy,rz=-x*sy+z*cy,ry=y*cp-rz*sp,depth=y*sp+rz*cp,camera=Math.max(width,height)*1.25,perspective=Math.max(.48,Math.min(1.8,camera/(camera-depth)));return{x:width/2+panX+rx*perspective,y:height/2+panY+ry*perspective,depth,perspective,radius:radius(node)*(.62+perspective*.52)};}
 function shape(node,x,y,r){
  context.beginPath();
  if(node.type==='chapter'||node.type==='lesson')context.arc(x,y,r,0,Math.PI*2);
  else if(node.type==='concept')context.rect(x-r,y-r,2*r,2*r);
  else{
   context.moveTo(x,y-r*1.35);
   context.lineTo(x+r*1.18,node.type==='law'?y+r:y);
   if(node.type==='quantity')context.lineTo(x,y+r*1.35);
   context.lineTo(x-r*1.18,node.type==='law'?y+r:y);
   context.closePath();
  }
 }
 function render(){
  if(!width||!height)return;
  palette??=readPalette();
  context.clearRect(0,0,width,height);
  if(settings.grid??document.body.dataset.graphGrid==='true')drawGrid();
  projected=nodes.map(node=>({node,...project(node)})).filter(item=>Number.isFinite(item.x)).sort((a,b)=>a.depth-b.depth);
  const screen=new Map(projected.map(item=>[item.node.id,item]));
  context.save();context.lineCap='round';
  for(const edge of edges){
   const a=screen.get(edge.source),b=screen.get(edge.target);
   if(!a||!b)continue;
   const focused=selectedId&&(edge.source===selectedId||edge.target===selectedId),dimmed=selectedId&&(!relatedIds.has(edge.source)||!relatedIds.has(edge.target));
   const onPath=pathEdges.has(edge.source+'|'+edge.target)||pathEdges.has(edge.target+'|'+edge.source),color=onPath?palette.path:edge.relation==='analogous_to'?palette.analogy:edge.relation==='requires'?palette.prerequisite:palette.edge;
   context.globalAlpha=onPath?1:dimmed?.10:focused?.92:Number(settings.edgeOpacity)||.52;
   context.strokeStyle=color;context.lineWidth=(onPath?3:focused?2.2:1.3)*(Number(settings.edgeWidth)||1);
   context.setLineDash(onPath?[8,5]:edge.relation==='analogous_to'?[6,4]:edge.relation==='requires'?[3,3]:[]);
   context.lineDashOffset=-animationTime*.018;
   context.beginPath();context.moveTo(a.x,a.y);context.lineTo(b.x,b.y);context.stroke();
   if(edge.directed&&(settings.arrows??document.body.dataset.graphArrows!=='false')){
    const angle=Math.atan2(b.y-a.y,b.x-a.x),offset=b.radius+3;
    const x=b.x-Math.cos(angle)*offset,y=b.y-Math.sin(angle)*offset;
    context.setLineDash([]);context.fillStyle=color;context.beginPath();context.moveTo(x,y);
    context.lineTo(x-Math.cos(angle-.45)*8,y-Math.sin(angle-.45)*8);
    context.lineTo(x-Math.cos(angle+.45)*8,y-Math.sin(angle+.45)*8);
    context.closePath();context.fill();
   }
  }
  context.setLineDash([]);
  for(const {node,x,y,radius:nodeRadius} of projected){
   const dimmed=selectedId&&!relatedIds.has(node.id),match=matchingIds.has(node.id);
   context.globalAlpha=dimmed?.18:match?1:.92;
   context.fillStyle=node.type==='chapter'?node.color||'#bc8843':COLORS[node.type]||'#408f7b';
   shape(node,x,y,nodeRadius);context.fill();
   if(node.id===selectedId||node.id===hoveredId||node.id===focusedId){
    context.globalAlpha=1;context.strokeStyle=palette.focus;context.lineWidth=node.id===selectedId?2.5:2;
    shape(node,x,y,nodeRadius+2.5);context.stroke();
   }
  }
  if(settings.labels??document.body.dataset.graphLabels!=='false')drawLabels(projected);
  context.restore();
 }
 function drawLabels(items){
  const prioritize=node=>node.id===selectedId||node.id===hoveredId||node.id===focusedId;
  const candidates=items.filter(({node})=>prioritize(node)||(selectedId&&relatedIds.has(node.id))||(!selectedId&&(node.type==='chapter'||zoom>=1.30)));
  const rank=item=>prioritize(item.node)?0:item.node.type==='chapter'?1:item.node.type==='lesson'?2:3;
  const ordered=candidates.sort((a,b)=>rank(a)-rank(b)||b.depth-a.depth),occupied=[];
  const fontSize=Math.max(11,Number(settings.labelSize)||13)+(document.body.classList.contains('board-mode')?2:0);
  context.font='600 '+fontSize+'px "Segoe UI", Arial, sans-serif';context.textAlign='center';context.textBaseline='bottom';
  for(const item of ordered){
   const label=item.node.label||'',w=Math.min(width-12,context.measureText(label).width+8),h=fontSize+5;
   const x=Math.max(6+w/2,Math.min(width-6-w/2,item.x)),y=Math.max(h+4,Math.min(height-4,item.y-item.radius-7)),box={left:x-w/2,right:x+w/2,top:y-h,bottom:y};
   if(!prioritize(item.node)&&occupied.some(other=>box.left<other.right&&box.right>other.left&&box.top<other.bottom&&box.bottom>other.top))continue;
   occupied.push(box);context.globalAlpha=1;context.lineWidth=4;context.strokeStyle=palette.halo;context.strokeText(label,x,y,w);context.fillStyle=palette.ink;context.fillText(label,x,y,w);
  }
 }
 function drawGrid(){
  context.save();context.strokeStyle=palette.grid;context.lineWidth=1;
  const spacing=40;
  context.beginPath();
  for(let x=width/2%spacing;x<width;x+=spacing){context.moveTo(x,0);context.lineTo(x,height);}
  for(let y=height/2%spacing;y<height;y+=spacing){context.moveTo(0,y);context.lineTo(width,y);}
  context.stroke();context.restore();
 }
 function tick(now){frame=0;if(!active||paused||document.hidden)return;if(lastFrame&&now-lastFrame<33){frame=requestAnimationFrame(tick);return;}const delta=lastFrame?Math.min(40,now-lastFrame):0;animationTime+=delta;lastFrame=now;if(!drag)yaw+=delta*.000045;render();frame=requestAnimationFrame(tick);}
 function start(){if(active&&!paused&&!document.hidden&&!frame)frame=requestAnimationFrame(tick);}
 function setActive(value){active=Boolean(value);if(active){requestAnimationFrame(()=>{if(active){palette=readPalette();resize();start();}});}else if(frame){cancelAnimationFrame(frame);frame=0;lastFrame=0;}}
 function setPaused(value){paused=Boolean(value);lastFrame=0;if(frame){cancelAnimationFrame(frame);frame=0;}if(!paused)start();render();}
 function zoomBy(factor){zoom=Math.max(.55,Math.min(3.2,zoom*factor));render();}
 function reset(){yaw=-.25;pitch=.12;zoom=1;panX=0;panY=0;fitScaleForScene();render();}
 function nearest(x,y){let best=null,bestDistance=Infinity;for(const item of projected){const distance=Math.hypot(item.x-x,item.y-y);if(distance<Math.max(document.body.classList.contains('board-mode')?22:14,item.radius+5)&&distance<bestDistance){best=item;bestDistance=distance;}}return best;}
 listen(canvas,'pointerdown',event=>{if(event.button!==0&&event.button!==1&&event.button!==2)return;event.preventDefault();const mode=event.pointerType==='touch'||event.button===1||event.button===2||(event.button===0&&event.shiftKey)?'pan':'rotate';drag={x:event.clientX,y:event.clientY,yaw,pitch,panX,panY,mode,moved:false};canvas.style.cursor=mode==='pan'?'move':'grabbing';canvas.setPointerCapture(event.pointerId);});
 listen(canvas,'pointermove',event=>{const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;if(drag){const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;if(drag.mode==='pan'){panX=drag.panX+dx;panY=drag.panY+dy;canvas.style.cursor='move';}else{yaw=drag.yaw+dx*.006;pitch=Math.max(-1.12,Math.min(1.12,drag.pitch+dy*.005));canvas.style.cursor='grabbing';}render();return;}const hit=nearest(x,y),next=hit?.node.id||'';if(next!==hoveredId){hoveredId=next;canvas.style.cursor=hit?'pointer':'grab';render();}});
 listen(canvas,'pointerup',event=>{if(!drag)return;const {moved,mode}=drag;drag=null;const rect=canvas.getBoundingClientRect(),hit=nearest(event.clientX-rect.left,event.clientY-rect.top);canvas.style.cursor=hit?'pointer':'grab';if(!moved&&hit)onSelect(hit.node);render();});
 listen(canvas,'pointercancel',()=>{drag=null;canvas.style.cursor='grab';});
 listen(canvas,'pointerleave',()=>{if(!drag&&hoveredId){hoveredId='';render();}});
 listen(canvas,'contextmenu',event=>event.preventDefault());
 listen(canvas,'wheel',event=>{event.preventDefault();zoomBy(event.deltaY<0?1.12:1/1.12);},{passive:false});
 let touchDistance=0,touchZoom=1;
 listen(canvas,'touchstart',event=>{if(event.touches.length!==2)return;event.preventDefault();const[a,b]=event.touches;touchDistance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);touchZoom=zoom;drag=null;},{passive:false});
 listen(canvas,'touchmove',event=>{if(event.touches.length!==2||!touchDistance)return;event.preventDefault();const[a,b]=event.touches;zoom=Math.max(.55,Math.min(3.2,touchZoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/touchDistance));render();},{passive:false});
 listen(canvas,'touchend',event=>{if(event.touches.length<2)touchDistance=0;},{passive:true});
 listen(canvas,'keydown',event=>{if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(event.key)&&nodes.length){event.preventDefault();const current=nodes.findIndex(node=>node.id===focusedId),step=event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1,index=(current+step+nodes.length)%nodes.length;focusedId=nodes[index].id;onFocusNode(nodes[index]);render();}else if(event.key==='Enter'&&focusedId){const node=nodes.find(item=>item.id===focusedId);if(node)onSelect(node);}else if(event.key==='+'||event.key==='='){event.preventDefault();zoomBy(1.2);}else if(event.key==='-'){event.preventDefault();zoomBy(1/1.2);}});
 const observer=new ResizeObserver(()=>{if(active)resize();});observer.observe(canvas);
 const themeObserver=new MutationObserver(()=>{if(active)refresh();});themeObserver.observe(document.body,{attributes:true,attributeFilter:['data-graph-theme','data-graph-grid','data-graph-arrows','data-graph-labels','class']});
 listen(document,'visibilitychange',()=>{lastFrame=0;if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else start();});
 function refresh(){palette=readPalette();render();}
 function destroy(){setActive(false);observer.disconnect();themeObserver.disconnect();listeners.abort();}
 function setSelection(id){if(id!==selectedId)neighborhood=null;selectedId=id||'';relatedIds=new Set(neighborhood||[selectedId]);for(const edge of edges)if(edge.source===selectedId||edge.target===selectedId){relatedIds.add(edge.source);relatedIds.add(edge.target);}render();}
 return{available:true,setData,setSelection,setActive,setPaused,zoomBy,reset,refresh,destroy,get paused(){return paused;}};
}
