const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();

export function findGraphMatches(nodes,edges,query){
 const term=fold(query).trim();
 if(!term)return [];
 const semantic=new Set(nodes.filter(node=>['concept','quantity','law'].includes(node.type)&&fold(node.label).includes(term)).map(node=>node.id));
 const matches=nodes.filter(node=>['lesson','concept','quantity','law'].includes(node.type)&&fold(`${node.label} ${node.description||''} ${(node.tags||[]).join(' ')}`).includes(term));
 for(const edge of edges){
  if(semantic.has(edge.target)||semantic.has(edge.source)){
   const lessonId=edge.source.startsWith('lesson:')?edge.source:edge.target.startsWith('lesson:')?edge.target:'';
   const lesson=nodes.find(node=>node.id===lessonId);
   if(lesson&&!matches.some(match=>match.id===lesson.id))matches.push(lesson);
  }
 }
 return nodes.filter(node=>matches.some(match=>match.id===node.id));
}

export function shortestNodePath(nodes,edges,startId,endId){
 if(!nodes.some(node=>node.id===startId)||!nodes.some(node=>node.id===endId))return [];
 if(startId===endId)return [startId];
 const adjacency=new Map(nodes.map(node=>[node.id,[]]));
 for(const edge of edges){adjacency.get(edge.source)?.push(edge.target);adjacency.get(edge.target)?.push(edge.source);}
 const queue=[startId],previous=new Map([[startId,null]]);
 for(let index=0;index<queue.length;index++){
  const current=queue[index];
  for(const next of adjacency.get(current)||[]){
   if(previous.has(next))continue;
   previous.set(next,current);
   if(next===endId){const path=[endId];while(path.at(-1)!==startId)path.push(previous.get(path.at(-1)));return path.reverse();}
   queue.push(next);
  }
 }
 return [];
}

export function similarLessons(nodes,edges,lessonId,limit=3){
 const lessons=nodes.filter(node=>node.type==='lesson'),concepts=new Map(lessons.map(node=>[node.id,new Set(edges.filter(edge=>edge.source===node.id&&edge.type!=='chapter').map(edge=>edge.target))])),base=concepts.get(lessonId);
 if(!base?.size)return [];
 return lessons.filter(node=>node.id!==lessonId).map(node=>{
  const other=concepts.get(node.id),intersection=[...base].filter(id=>other.has(id)).length,union=new Set([...base,...other]).size;
  return{node,score:union?intersection/union:0,shared:intersection};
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

const safeFileName=node=>`${node.type}/${String(node.id).replace(/^[^:]+:/,'').replace(/[^a-z0-9-]+/gi,'-')}.md`;
const escapeYaml=value=>String(value??'').replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/[\r\n]+/g,' ');

export function buildMarkdownNotes(graphData,baseUrl='https://praxis-physics-lab.vercel.app/harta/'){
 const names=new Map(graphData.nodes.map(node=>[node.id,safeFileName(node)])),files=[];
 for(const node of graphData.nodes){
  const related=graphData.edges.filter(edge=>edge.source===node.id||edge.target===node.id).map(edge=>({edge,node:graphData.nodes.find(item=>item.id===(edge.source===node.id?edge.target:edge.source))})).filter(item=>item.node);
  const tags=node.tags?.length?[`tags: [${node.tags.map(tag=>`"${escapeYaml(tag)}"`).join(', ')}]`]:[];
  const url=node.href?`Lecție Praxis: ${new URL(`../${node.href.replace(/^\.\//,'')}`,baseUrl).href}`:'';
  const lines=['---',`title: "${escapeYaml(node.label)}"`,`type: "${node.type}"`,...tags,'---','',`# ${node.label}`,'',`Tip: ${node.type}`,node.description||'',url,'## Conexiuni',...related.map(({edge, node:target})=>`- ${edge.type}: [[${names.get(target.id).replace(/\.md$/,'')}|${target.label}]]`),''];
  files.push({name:names.get(node.id),data:lines.filter(Boolean).join('\n')});
 }
 files.unshift({name:'README.md',data:`# Harta cunoștințelor Praxis\n\n${graphData.nodes.filter(node=>node.type==='lesson').map(node=>`- [[${names.get(node.id).replace(/\.md$/,'')}|${node.label}]]`).join('\n')}\n`});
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
