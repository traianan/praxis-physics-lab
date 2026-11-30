const COLORS={chapter:'#bc8843',lesson:'#408f7b',concept:'#8972b9',quantity:'#507e9c',law:'#bd694f'};
const EDGE_COLORS={chapter:'#8fa99b',concept:'#8972b9',quantity:'#507e9c',law:'#bd694f'};
const TYPE_LABELS={chapter:'Capitol',lesson:'Lecție',concept:'Concept',quantity:'Mărime fizică',law:'Lege'};
const COLUMNS=4,NODE_WIDTH=260,NODE_HEIGHT=170,COLUMN_GAP=38,ROW_GAP=28,GROUP_PADDING=44,GROUP_HEADER=90;

function createId(used){
 let id;
 do{id=[...crypto.getRandomValues(new Uint8Array(8))].map(byte=>byte.toString(16).padStart(2,'0')).join('');}while(used.has(id));
 used.add(id);return id;
}

function assignChapter(node,nodesById,edges,chapterOrder){
 if(node.type==='lesson')return node.chapter;
 const totals=new Map();
 for(const edge of edges){
  const otherId=edge.source===node.id?edge.target:edge.target===node.id?edge.source:null;
  const other=otherId&&nodesById.get(otherId);
  if(other?.type==='lesson')totals.set(other.chapter,(totals.get(other.chapter)||0)+1);
 }
 return [...totals].sort((a,b)=>b[1]-a[1]||(chapterOrder.get(a[0])??Number.MAX_SAFE_INTEGER)-(chapterOrder.get(b[0])??Number.MAX_SAFE_INTEGER))[0]?.[0]||'';
}

export function createObsidianCanvas(graphData,translate=value=>value,baseUrl='https://praxis-physics-lab.vercel.app/harta/'){
 const usedIds=new Set(),nodesById=new Map(graphData.nodes.map(node=>[node.id,node])),chapterOrder=new Map(graphData.chapters.map((chapter,index)=>[chapter.id,index]));
 const chapters=graphData.chapters.map(chapter=>({id:chapter.id,title:chapter.title,nodes:[]}));
 const groupsById=new Map(chapters.map(chapter=>[chapter.id,chapter]));
 const looseNodes=[];
 for(const node of graphData.nodes){
  if(node.type==='chapter')continue;
  const chapterId=assignChapter(node,nodesById,graphData.edges,chapterOrder),group=groupsById.get(chapterId);
  if(group)group.nodes.push(node);else looseNodes.push(node);
 }
 if(looseNodes.length)chapters.push({id:'cross-disciplinary',title:translate('Concepte transversale'),nodes:looseNodes});
 for(const chapter of chapters){
  const chapterNode=graphData.nodes.find(node=>node.type==='chapter'&&node.id===`chapter:${chapter.id}`);
  if(chapterNode)chapter.nodes.unshift(chapterNode);
 }

 const groupWidth=COLUMNS*NODE_WIDTH+(COLUMNS-1)*COLUMN_GAP+GROUP_PADDING*2;
 const layouts=chapters.map((chapter,index)=>{
  const rows=Math.max(1,Math.ceil(chapter.nodes.length/COLUMNS));
  return {...chapter,index,rows,width:groupWidth,height:GROUP_HEADER+rows*(NODE_HEIGHT+ROW_GAP)+GROUP_PADDING};
 });
 const rowTops=[];
 for(let row=0;row<Math.ceil(layouts.length/2);row++){
  const rowLayouts=layouts.slice(row*2,row*2+2),top=row===0?0:rowTops[row-1]+Math.max(...layouts.slice((row-1)*2,(row-1)*2+2).map(layout=>layout.height))+120;
  rowTops.push(top);
  for(const layout of rowLayouts){layout.x=(layout.index%2)*(groupWidth+120);layout.y=top;}
 }

 const idsByNodeId=new Map(graphData.nodes.map(node=>[node.id,createId(usedIds)]));
 const canvasNodes=[];
 for(const layout of layouts){
  canvasNodes.push({id:createId(usedIds),type:'group',x:layout.x,y:layout.y,width:layout.width,height:layout.height,label:layout.title,color:'#dcebe4'});
 }
 for(const layout of layouts){
  layout.nodes.forEach((node,index)=>{
   const typeLabel=translate(TYPE_LABELS[node.type]||'Concept');
   const text=[`# ${node.label}`,`**${typeLabel}**`];
   if(node.type==='lesson'&&node.href){const url=new URL(`../${node.href.replace(/^\.\//,'')}`,baseUrl).href;text.push(`[${translate('Deschide lecția')}](${url})`);}
   if(node.description)text.push(node.description);
   if(node.tags?.length)text.push(`${translate('Etichete')}: ${node.tags.join(', ')}`);
   const related=graphData.edges.filter(edge=>edge.source===node.id||edge.target===node.id).map(edge=>graphData.nodes.find(item=>item.id===(edge.source===node.id?edge.target:edge.source))).filter(item=>item&&item.type!=='chapter'&&item.type!=='lesson');
   if(related.length)text.push(`${translate('Conexiuni')}: ${related.map(item=>`[[${item.label}]]`).join(', ')}`);
   canvasNodes.push({id:idsByNodeId.get(node.id),type:'text',x:layout.x+GROUP_PADDING+(index%COLUMNS)*(NODE_WIDTH+COLUMN_GAP),y:layout.y+GROUP_HEADER+Math.floor(index/COLUMNS)*(NODE_HEIGHT+ROW_GAP),width:NODE_WIDTH,height:NODE_HEIGHT,text:text.join('\n\n'),color:COLORS[node.type]||'#408f7b'});
  });
 }
 const legendId=createId(usedIds),legendX=0,legendY=Math.max(...layouts.map(layout=>layout.y+layout.height))+100;
 canvasNodes.push({id:legendId,type:'text',x:legendX,y:legendY,width:groupWidth,height:180,text:`# ${translate('Legendă')}\n\n${Object.entries(TYPE_LABELS).map(([type,label])=>`- **${translate(label)}** — ${translate('formă și culoare specifice')}`).join('\n')}\n\n${translate('Cardurile lecțiilor includ linkuri directe către Praxis.')}`,color:'#e7f0eb'});
 const edges=graphData.edges.map(edge=>({id:createId(usedIds),fromNode:idsByNodeId.get(edge.source),fromEnd:'none',toNode:idsByNodeId.get(edge.target),toEnd:'none',color:EDGE_COLORS[edge.type]||'#aebdb7',label:translate(({chapter:'capitol',concept:'concept',quantity:'mărime',law:'lege'})[edge.type]||'conexiune')}));
 return {nodes:canvasNodes,edges};
}
