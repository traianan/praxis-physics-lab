import {createGraphIndex, relationshipKey} from './graph-utils.js';

const COLORS={chapter:'#bc8843',lesson:'#408f7b',concept:'#8972b9',quantity:'#507e9c',law:'#bd694f'};
const EDGE_COLORS={chapter:'#8fa99b',concept:'#8972b9',quantity:'#507e9c',law:'#bd694f',requires:'#306495',analogous_to:'#70479b',mathematically_related:'#326b77',physically_related:'#447557'};
const TYPE_LABELS={chapter:'Capitol',lesson:'Lecție',concept:'Concept',quantity:'Mărime fizică',law:'Lege'};
const EDGE_LABELS={chapter:'capitol',concept:'concept',quantity:'mărime',law:'lege'};
const COLUMNS=4,NODE_WIDTH=260,NODE_HEIGHT=170,COLUMN_GAP=38,ROW_GAP=28,GROUP_PADDING=44,GROUP_HEADER=90;
const GROUP_WIDTH=COLUMNS*NODE_WIDTH+(COLUMNS-1)*COLUMN_GAP+GROUP_PADDING*2;

function assignChapter(node,index,chapterOrder){
 if(node.type==='chapter')return node.id.slice(8);
 if(node.type==='lesson')return node.chapter;
 const totals=new Map();
 for(const {id} of index.adjacency.get(node.id)){
  const other=index.byId.get(id);
  if(other.type==='lesson'&&other.chapter)totals.set(other.chapter,(totals.get(other.chapter)||0)+1);
 }
 return [...totals].sort((a,b)=>b[1]-a[1]||(chapterOrder.get(a[0])??Infinity)-(chapterOrder.get(b[0])??Infinity))[0]?.[0];
}

function groupedPositions(index,chapters,translate){
 const chapterOrder=new Map(chapters.map((chapter,i)=>[chapter.id,i]));
 const groups=new Map(chapters.map(chapter=>[chapter.id,{...chapter,nodes:[]}]));
 const loose={id:'cross-disciplinary',title:translate('Concepte transversale'),nodes:[]};
 for(const node of index.nodes){
  const group=groups.get(assignChapter(node,index,chapterOrder))||loose;
  if(node.type==='chapter')group.nodes.unshift(node);
  else group.nodes.push(node);
 }
 const sections=[...groups.values(),loose].filter(group=>group.nodes.length);
 const positions=new Map(),frames=[];
 let y=0;
 for(let row=0;row<sections.length;row+=2){
  let rowHeight=0;
  sections.slice(row,row+2).forEach((group,column)=>{
   const x=column*(GROUP_WIDTH+120),height=GROUP_HEADER+Math.ceil(group.nodes.length/COLUMNS)*(NODE_HEIGHT+ROW_GAP)+GROUP_PADDING;
   frames.push({id:'group:'+group.id,type:'group',x,y,width:GROUP_WIDTH,height,label:group.title,color:'#dcebe4'});
   group.nodes.forEach((node,i)=>positions.set(node.id,{
    x:x+GROUP_PADDING+(i%COLUMNS)*(NODE_WIDTH+COLUMN_GAP),
    y:y+GROUP_HEADER+Math.floor(i/COLUMNS)*(NODE_HEIGHT+ROW_GAP),
   }));
   rowHeight=Math.max(rowHeight,height);
  });
  y+=rowHeight+120;
 }
 return {frames,positions};
}

function normalizePositions(index,positions){
 if(!positions||!index.nodes.every(node=>Number.isFinite(positions.get(node.id)?.x)&&Number.isFinite(positions.get(node.id)?.y)))return null;
 const normalized=new Map();
 for(const node of index.nodes){
  const point=positions.get(node.id);
  normalized.set(node.id,{x:Math.round(point.x*5),y:Math.round(point.y*5)});
 }
 return normalized;
}

function uniqueId(base,used){
 let id=base,suffix=1;
 while(used.has(id))id=base+'-'+(++suffix);
 used.add(id);
 return id;
}

export function createObsidianCanvas(graphData,translate=value=>value,baseUrl='https://praxis-physics-lab.vercel.app/harta/',{positions}={}){
 const index=createGraphIndex(graphData.nodes,graphData.edges);
 const positioned=normalizePositions(index,positions);
 const layout=positioned?{frames:[],positions:positioned}:groupedPositions(index,graphData.chapters||[],translate);
 const usedNodeIds=new Set(index.nodes.map(node=>node.id));
 const canvasNodes=layout.frames.map(frame=>({...frame,id:uniqueId(frame.id,usedNodeIds)}));
 for(const node of index.nodes){
  const text=[`# ${node.label}`,`**${translate(TYPE_LABELS[node.type]||'Concept')}**`];
  if(node.href){
   const url=new URL(`../${node.href.replace(/^\.\//,'')}`,baseUrl).href;
   text.push(`[${translate('Deschide lecția')}](${url})`);
  }
  if(node.description)text.push(node.description);
  if(node.definition)text.push(node.definition);
  if(node.symbol||node.unit)text.push([node.symbol,node.unit].filter(Boolean).join(' · '));
  if(node.equation)text.push(node.equation);
  if(node.tags?.length)text.push(`${translate('Etichete')}: ${node.tags.join(', ')}`);
  const related=index.adjacency.get(node.id).map(({id})=>index.byId.get(id)).filter(item=>item.type!=='chapter'&&item.type!=='lesson');
  if(related.length)text.push(`${translate('Conexiuni')}: ${[...new Set(related.map(item=>item.label))].join(', ')}`);
  canvasNodes.push({id:node.id,type:'text',...layout.positions.get(node.id),width:NODE_WIDTH,height:NODE_HEIGHT,text:text.join('\n\n'),color:COLORS[node.type]||COLORS.lesson});
 }
 const legendY=canvasNodes.reduce((bottom,node)=>Math.max(bottom,node.y+node.height),0)+100;
 canvasNodes.push({id:uniqueId('legend:praxis',usedNodeIds),type:'text',x:0,y:legendY,width:GROUP_WIDTH,height:180,text:`# ${translate('Legendă')}\n\n${Object.values(TYPE_LABELS).map(label=>`- **${translate(label)}**`).join('\n')}\n\n${translate('Cardurile lecțiilor includ linkuri directe către Praxis.')}`,color:'#e7f0eb'});
 const usedEdgeIds=new Set();
 const edges=index.edges.map(edge=>({
  id:uniqueId(edge.id||`${edge.source}|${relationshipKey(edge)}|${edge.target}`,usedEdgeIds),
  fromNode:edge.source,fromEnd:'none',toNode:edge.target,toEnd:edge.directed?'arrow':'none',
  color:EDGE_COLORS[relationshipKey(edge)]||EDGE_COLORS[edge.type]||'#aebdb7',
  label:edge.label||translate(EDGE_LABELS[edge.type]||'conexiune'),
 }));
 return {nodes:canvasNodes,edges};
}
