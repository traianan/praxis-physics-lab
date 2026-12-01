const fold=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const includes=(values,value)=>values instanceof Set?values.has(value):values.includes(value);
const populated=values=>Boolean(values&&(values.size??values.length));
const semanticTypes=new Set(['concept','quantity','law']);
const legacyRelations={chapter:'belongs_to',concept:'related',quantity:'related',law:'related'};
const canonicalChapter=node=>node.type==='chapter'?node.id.slice(8):node.chapter;

export function relationshipKey(edge){
 return edge.relation||legacyRelations[edge.type]||edge.type;
}

export function createGraphIndex(nodes,sourceEdges){
 const byId=new Map(nodes.map(node=>[node.id,node]));
 const adjacency=new Map(nodes.map(node=>[node.id,[]]));
 const chapters=new Map(),chapterNodes=new Map(),searchText=new Map();
 for(const node of nodes){
  const chapter=canonicalChapter(node);
  chapters.set(node.id,new Set([chapter,...(node.chapters||[])].filter(Boolean)));
  searchText.set(node.id,fold([node.label,node.labelRo,node.labelEn,node.description,node.symbol,...(node.aliases||[]),...(node.tags||[])].join(' ')));
 }
 const edges=sourceEdges.filter(edge=>byId.has(edge.source)&&byId.has(edge.target));
 for(const edge of edges){
  adjacency.get(edge.source).push({id:edge.target,edge});
  if(edge.source!==edge.target)adjacency.get(edge.target).push({id:edge.source,edge});
  const source=byId.get(edge.source),target=byId.get(edge.target);
  if(source.type==='lesson'&&source.chapter&&semanticTypes.has(target.type))chapters.get(target.id).add(source.chapter);
  if(target.type==='lesson'&&target.chapter&&semanticTypes.has(source.type))chapters.get(source.id).add(target.chapter);
 }
 for(const [id,memberships] of chapters){
  for(const chapter of memberships){
   if(!chapterNodes.has(chapter))chapterNodes.set(chapter,new Set());
   chapterNodes.get(chapter).add(id);
  }
 }
 const degree=new Map([...adjacency].map(([id,links])=>[id,links.length]));
 return {nodes,edges,byId,adjacency,degree,chapters,chapterNodes,searchText};
}

export function findGraphMatches(nodes,edges,query,index=createGraphIndex(nodes,edges)){
 const term=fold(query).trim();
 if(!term)return [];
 const found=new Set();
 for(const node of index.nodes){
  if(!index.searchText.get(node.id).includes(term))continue;
  found.add(node.id);
  if(semanticTypes.has(node.type)){
   for(const {id} of index.adjacency.get(node.id))if(index.byId.get(id).type==='lesson')found.add(id);
  }
 }
 return index.nodes.filter(node=>found.has(node.id));
}

function visibleEdgeSet(index,edges){
 return edges===undefined||edges===index.edges?null:new Set(edges);
}

export function graphNeighborhood(index,startId,depth=1,{limit=350,edges}={}){
 const ids=new Set(),depths=new Map();
 if(!index.byId.has(startId))return {ids,depths,edges:[],truncated:false};
 const allowed=visibleEdgeSet(index,edges);
 const normalizedDepth=Math.min(3,Math.max(1,Math.trunc(Number(depth))||1));
 const maxNodes=Math.max(1,Math.trunc(Number(limit))||350);
 const queue=[startId];
 ids.add(startId);
 depths.set(startId,0);
 let truncated=false;
 for(let position=0;position<queue.length;position++){
  const id=queue[position],distance=depths.get(id);
  if(distance>=normalizedDepth)continue;
  for(const {id:neighbor,edge} of index.adjacency.get(id)){
   if(ids.has(neighbor)||(allowed&&!allowed.has(edge)))continue;
   if(ids.size>=maxNodes){truncated=true;continue;}
   ids.add(neighbor);
   depths.set(neighbor,distance+1);
   queue.push(neighbor);
  }
 }
 return {ids,depths,edges:(edges||index.edges).filter(edge=>ids.has(edge.source)&&ids.has(edge.target)),truncated};
}

export function isCrossChapterEdge(index,edge){
 if(typeof edge.crossChapter==='boolean')return edge.crossChapter;
 if(relationshipKey(edge)==='belongs_to')return false;
 const source=index.chapters.get(edge.source),target=index.chapters.get(edge.target);
 if(!source?.size||!target?.size)return false;
 return [...source].some(chapter=>!target.has(chapter))||[...target].some(chapter=>!source.has(chapter));
}

function chapterScope(index,chapters,edges,external){
 if(!populated(chapters))return null;
 const members=new Set();
 for(const chapter of chapters)for(const id of index.chapterNodes.get(chapter)||[])members.add(id);
 if(!external)return members;
 const scope=new Set(members);
 for(const edge of edges){
  if(members.has(edge.source))scope.add(edge.target);
  if(members.has(edge.target))scope.add(edge.source);
 }
 return scope;
}

export function filterGraph(index,{
 types,chapters,relations,minDegree=0,hideIsolated=false,external=true,selectedId,depth=1,
 local=false,crossChapterOnly=false,selectedChapterOnly=false,limit=350,
}={}){
 const chapterMembers=chapterScope(index,chapters,index.edges,false);
 const scoped=external&&!selectedChapterOnly?chapterScope(index,chapters,index.edges,true):chapterMembers;
 const eligible=new Set(index.nodes.filter(node=>(types==null||includes(types,node.type))&&(!scoped||scoped.has(node.id))).map(node=>node.id));
 let edges=index.edges.filter(edge=>eligible.has(edge.source)&&eligible.has(edge.target)
  &&(relations==null||includes(relations,relationshipKey(edge))||includes(relations,edge.type))
  &&(!crossChapterOnly||isCrossChapterEdge(index,edge))
  &&(!selectedChapterOnly||!chapterMembers||(chapterMembers.has(edge.source)&&chapterMembers.has(edge.target))));
 const neighborhood=eligible.has(selectedId)?graphNeighborhood(index,selectedId,depth,{limit,edges}):null;
 if(local&&neighborhood){
  for(const id of eligible)if(!neighborhood.ids.has(id))eligible.delete(id);
  edges=neighborhood.edges;
 }
 if(hideIsolated||minDegree>0){
  const counts=new Map();
  for(const edge of edges){
   counts.set(edge.source,(counts.get(edge.source)||0)+1);
   if(edge.source!==edge.target)counts.set(edge.target,(counts.get(edge.target)||0)+1);
  }
  for(const id of eligible)if(id!==selectedId&&(counts.get(id)||0)<Math.max(minDegree,hideIsolated?1:0))eligible.delete(id);
  edges=edges.filter(edge=>eligible.has(edge.source)&&eligible.has(edge.target));
 }
 return {nodes:index.nodes.filter(node=>eligible.has(node.id)),edges,neighborhood};
}

export function sharedChapterNodes(index,chapterIds){
 const chapterFilter=populated(chapterIds)?new Set(chapterIds):null;
 return index.nodes.filter(node=>semanticTypes.has(node.type)&&index.chapters.get(node.id).size>=2
  &&(!chapterFilter||[...chapterFilter].every(chapter=>index.chapters.get(node.id).has(chapter))));
}

export function shortestGraphPath(index,startId,endId,{relations,maxLength=Infinity,mode='structural'}={}){
 const noPath={nodes:[],edges:[]};
 if(!index.byId.has(startId)||!index.byId.has(endId))return noPath;
 if(startId===endId)return {nodes:[startId],edges:[]};
 const queue=[startId],previous=new Map([[startId,null]]),distance=new Map([[startId,0]]);
 for(let position=0;position<queue.length;position++){
  const current=queue[position],depth=distance.get(current);
  if(depth>=maxLength)continue;
  for(const {id:next,edge} of index.adjacency.get(current)){
   const key=relationshipKey(edge);
   if(previous.has(next)||(relations!=null&&!includes(relations,key)&&!includes(relations,edge.type)))continue;
   // A requires edge points from a dependent node to its prerequisite.
   if(mode==='study'&&(key!=='requires'||edge.validation!=='validated'||edge.directed!==true||edge.target!==current))continue;
   previous.set(next,{current,edge});
   if(next===endId){
    const nodes=[endId],edges=[];
    while(nodes.at(-1)!==startId){
     const step=previous.get(nodes.at(-1));
     edges.push(step.edge);
     nodes.push(step.current);
    }
    return {nodes:nodes.reverse(),edges:edges.reverse()};
   }
   distance.set(next,depth+1);
   queue.push(next);
  }
 }
 return noPath;
}

export function shortestNodePath(nodes,edges,startId,endId){
 return shortestGraphPath(createGraphIndex(nodes,edges),startId,endId).nodes;
}

export function similarLessons(nodes,edges,lessonId,limit=3,index=createGraphIndex(nodes,edges)){
 const lessons=index.nodes.filter(node=>node.type==='lesson');
 const conceptIds=id=>new Set((index.adjacency.get(id)||[]).filter(link=>semanticTypes.has(index.byId.get(link.id).type)).map(link=>link.id));
 const base=conceptIds(lessonId);
 if(!base.size)return [];
 return lessons.filter(node=>node.id!==lessonId).map(node=>{
  const other=conceptIds(node.id),intersection=[...base].filter(id=>other.has(id)).length,union=base.size+other.size-intersection;
  return {node,score:intersection/union,shared:intersection};
 }).filter(item=>item.shared>0).sort((a,b)=>b.score-a.score||b.shared-a.shared||a.node.label.localeCompare(b.node.label)).slice(0,limit);
}

export function nodeHash(node){
 if(!node)return '#';
 return node.type==='chapter'?`#capitol/${encodeURIComponent(node.id.slice(8))}`:`#nod/${encodeURIComponent(node.id)}`;
}

export function nodeFromHash(hash,nodes){
 const match=String(hash||'').match(/^#(?:nod|capitol)\/(.+)$/);
 if(!match)return null;
 let id;try{id=decodeURIComponent(match[1]);}catch{return null;}
 return nodes.find(node=>node.id===(hash.startsWith('#capitol/')?`chapter:${id}`:id))||null;
}

const escapeYaml=value=>JSON.stringify(String(value??'').replace(/[\r\n]+/g,' '));
const yamlList=values=>'['+values.map(escapeYaml).join(', ')+']';
const safeWikiLabel=value=>String(value).replace(/[\[\]|\r\n]/g,' ');

function noteNames(nodes){
 const names=new Map(),used=new Set();
 for(const node of nodes){
  const type=node.type.replace(/[^a-z0-9-]+/gi,'-')||'node';
  const base=fold(node.id.split(':').slice(1).join(':')||node.id)
   .replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'')||'node';
  const stem=/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(base)?'node-'+base:base;
  let name=type+'/'+stem,suffix=1;
  while(used.has(name.toLowerCase()))name=type+'/'+stem+'-'+(++suffix);
  names.set(node.id,name);
  used.add(name.toLowerCase());
 }
 return names;
}

export function buildMarkdownNotes(graphData,baseUrl='https://praxis-physics-lab.vercel.app/harta/',translate=value=>value){
 const index=createGraphIndex(graphData.nodes,graphData.edges);
 const names=noteNames(index.nodes),files=[];
 const wiki=node=>`[[${names.get(node.id)}|${safeWikiLabel(node.label)}]]`;
 const headings={lesson:'Lecție',chapter:'Capitol',concept:'Concept',quantity:'Mărime fizică',law:'Lege'};
 for(const node of index.nodes){
  const chapters=[...index.chapters.get(node.id)];
  const lines=['---',`id: ${escapeYaml(node.id)}`,`title: ${escapeYaml(node.label)}`,`type: ${escapeYaml(node.type)}`];
  if(chapters.length)lines.push(`chapters: ${yamlList(chapters)}`);
  if(node.tags?.length)lines.push(`tags: ${yamlList(node.tags)}`);
  if(node.aliases?.length)lines.push(`aliases: ${yamlList(node.aliases)}`);
  if(node.symbol)lines.push(`symbol: ${escapeYaml(node.symbol)}`);
  if(node.unit)lines.push(`unit: ${escapeYaml(node.unit)}`);
  lines.push('---','',`# ${node.label}`,'');
  if(node.description)lines.push(node.description,'');
  if(node.definition)lines.push(node.definition,'');
  if(node.classification)lines.push(`${translate('Clasificare')}: ${translate(node.classification)}`);
  if(node.equation)lines.push(`${translate('Relație matematică')}: ${node.equation}`);
  if(node.conditions)lines.push(`${translate('Condiții de valabilitate')}: ${node.conditions}`);
  const graphUrl=new URL(nodeHash(node),baseUrl).href;
  lines.push(`[${translate('Vezi nodul în harta Praxis')}](${graphUrl})`);
  if(node.href)lines.push(`[${translate('Deschide lecția')}](${new URL(`../${node.href.replace(/^\.\//,'')}`,baseUrl).href})`);
  const related=index.adjacency.get(node.id);
  if(related.length){
   lines.push('',`## ${translate('Conexiuni')}`,'');
   const lessonLinks=new Set();
   for(const {edge,id} of related){
    const target=index.byId.get(id);
    const arrow=edge.directed?(edge.source===node.id?' → ':' ← '):' — ';
    const explanation=edge.explanation?` — ${edge.explanation}`:'';
    const refs=(edge.references||[]).map(id=>index.byId.get(id)).filter(Boolean);
    lines.push(`- **${edge.label||translate(edge.type||relationshipKey(edge))}**${arrow}${wiki(target)}${explanation}`);
    if(refs.length)lines.push(`  - ${translate('Lecții de referință')}: ${refs.map(wiki).join(', ')}`);
    if(target.type==='lesson')lessonLinks.add(target);
   }
   if(lessonLinks.size)lines.push('',`## ${translate('Lecții asociate')}`,'',...[...lessonLinks].map(lesson=>`- ${wiki(lesson)}`));
  }
  files.push({name:names.get(node.id)+'.md',data:lines.join('\n')+'\n'});
 }
 files.unshift({name:'README.md',data:[
  `# ${translate('Harta cunoștințelor Praxis')}`,'',
  translate('Dezarhivează toate folderele într-un seif Obsidian și deschide această notiță. Păstrează structura folderelor pentru ca legăturile interne să funcționeze.'),'',
  ...Object.entries(headings).flatMap(([type,label])=>{
   const matches=index.nodes.filter(node=>node.type===type);
   return matches.length?[`## ${translate(label)}`,'',...matches.map(node=>`- ${wiki(node)}`),'']:[];
  }),
 ].join('\n')});
 return files;
}

export function createStoredZip(files){
 const encoder=new TextEncoder(),crcTable=Array.from({length:256},(_,index)=>{let value=index;for(let bit=0;bit<8;bit++)value=value&1?0xedb88320^(value>>>1):value>>>1;return value>>>0;}),crc32=data=>{let value=0xffffffff;for(const byte of data)value=crcTable[(value^byte)&255]^(value>>>8);return(value^0xffffffff)>>>0;};
 const local=[],directory=[];let offset=0;
 for(const file of files){const name=encoder.encode(file.name),data=encoder.encode(file.data),crc=crc32(data),header=new Uint8Array(30+name.length),view=new DataView(header.buffer);view.setUint32(0,0x04034b50,true);view.setUint16(4,20,true);view.setUint16(6,0x800,true);view.setUint16(8,0,true);view.setUint32(14,crc,true);view.setUint32(18,data.length,true);view.setUint32(22,data.length,true);view.setUint16(26,name.length,true);header.set(name,30);local.push(header,data);
  const central=new Uint8Array(46+name.length),cv=new DataView(central.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(10,0,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);central.set(name,46);directory.push(central);offset+=header.length+data.length;
 }
 const directorySize=directory.reduce((sum,part)=>sum+part.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,directorySize,true);ev.setUint32(16,offset,true);
 return new Blob([...local,...directory,end],{type:'application/zip'});
}
