import details from './knowledge-graph-details.json' with {type:'json'};

export const relations = Object.freeze({
 belongs_to: ['Aparține capitolului', 'Belongs to chapter'],
 associated_with: ['Asociere din catalog', 'Catalog association'],
 introduces: ['Introduce', 'Introduces'],
 requires: ['Are ca prerechizit', 'Requires prior study of'],
 defines: ['Definește', 'Defines'],
 describes: ['Descrie', 'Describes'],
 measures: ['Măsoară', 'Measures'],
 uses: ['Folosește', 'Uses'],
 derived_from: ['Se deduce din', 'Is derived from'],
 special_case_of: ['Este caz particular al', 'Is a special case of'],
 mathematically_related: ['Legătură matematică', 'Mathematically related'],
 physically_related: ['Legătură fizică', 'Physically related'],
 analogous_to: ['Analogie fizică', 'Physical analogy'],
 applies_to: ['Se aplică la', 'Applies to'],
 conserved_in: ['Se conservă în', 'Is conserved in'],
 demonstrated_by: ['Este ilustrată de', 'Is demonstrated by'],
});

const symmetric = new Set(['associated_with','mathematically_related','physically_related','analogous_to']);
const nodeTypes = new Set(['lesson','chapter','concept','quantity','law']);
const classificationNames = new Set(['scalar','vector']);
const canonical = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim().toLowerCase();
const text = value => typeof value === 'string' && value.trim().length > 0;
const textList = values => Array.isArray(values) && values.every(text) && new Set(values).size === values.length;

export function createSemanticEdge(source,target,type,relation,content={}){
 const [label,labelEn]=relations[relation]||[];
 const directed=!symmetric.has(relation);
 const endpoints=directed?[source,target]:[source,target].sort();
 return {
  id:[relation,...endpoints].join('|'),source,target,type,relation,label,labelEn,
  explanation:content.explanation,explanationEn:content.explanationEn,directed,
  validation:content.validation||'catalog',references:content.references||[],
  ...(content.analogy?{analogy:content.analogy}:{}),
 };
}

export function enrichGraph(nodes,edges){
 const byId=new Map(nodes.map(node=>[node.id,node]));
 for(const [id,metadata] of Object.entries(details.nodes)){
  const node=byId.get(id);
  if(!node)throw Error('Unknown knowledge graph detail node: '+id);
  for(const field of Object.keys(metadata)){
   if(!['aliases','symbol','unit','classification','definition','definitionEn','equation','conditions','conditionsEn','variables','variablesEn','labelEn'].includes(field))throw Error('Unsupported node detail: '+field);
  }
  Object.assign(node,metadata);
 }
 for(const node of nodes)node.chapters=node.type==='chapter'?[node.id.slice(8)]:node.chapter?[node.chapter]:[];
 // Chapter membership of shared concepts comes from the curated catalog links only.
 const chaptersByNode=new Map(nodes.map(node=>[node.id,new Set(node.chapters)]));
 for(const edge of edges){
  const lesson=byId.get(edge.source);
  if(lesson?.type==='lesson'&&edge.type!=='chapter')chaptersByNode.get(edge.target)?.add(lesson.chapter);
 }
 for(const node of nodes)node.chapters=[...chaptersByNode.get(node.id)].sort();
 for(const content of details.relationships){
  edges.push(createSemanticEdge(content.source,content.target,'semantic',content.relation,{...content,validation:'validated'}));
 }
 for(const edge of edges){
  edge.crossChapter=edge.type!=='chapter'&&new Set([...chaptersByNode.get(edge.source)??[],...chaptersByNode.get(edge.target)??[]]).size>1;
 }
}

export function validateKnowledgeGraph({nodes,edges}){
 const byId=new Map(),canonicalNames=new Set(),edgeIds=new Set(),requires=new Map();
 for(const node of nodes){
  if(byId.has(node.id)||!nodeTypes.has(node.type)||!node.id.startsWith(node.type+':')||!text(node.label))throw Error('Invalid or duplicate graph node: '+node.id);
  byId.set(node.id,node);
  const name=[node.type,canonical(node.label)].join('|');
  if(['concept','quantity','law'].includes(node.type)&&canonicalNames.has(name))throw Error('Duplicate canonical graph name: '+node.label);
  canonicalNames.add(name);
  if(!textList(node.chapters)||node.aliases!==undefined&&!textList(node.aliases))throw Error('Invalid graph node lists: '+node.id);
  const quantityMetadata=['symbol','unit','classification'].some(key=>node[key]!==undefined);
  if(quantityMetadata&&(node.type!=='quantity'||!text(node.symbol)||!text(node.unit)||!classificationNames.has(node.classification)))throw Error('Invalid physical quantity metadata: '+node.id);
  for(const field of ['definition','definitionEn','equation','conditions','conditionsEn','labelEn']){
   if(node[field]!==undefined&&!text(node[field]))throw Error('Invalid '+field+': '+node.id);
  }
  if(node.variables!==undefined&&(!textList(node.variables)||!textList(node.variablesEn)||node.variables.length!==node.variablesEn.length))throw Error('Invalid formula variables: '+node.id);
  if(node.equation!==undefined&&(!node.conditions||!node.conditionsEn||!node.variables?.length))throw Error('Incomplete equation context: '+node.id);
  if(node.type==='lesson'){
   if(node.href!=='./simulari/'+node.id.slice(7)+'/index.html'||node.chapters.length!==1||node.chapters[0]!==node.chapter)throw Error('Invalid graph lesson URL or chapter: '+node.id);
  }
 }
 for(const node of nodes){
  for(const id of node.chapters)if(byId.get('chapter:'+id)?.type!=='chapter')throw Error('Invalid graph chapter for '+node.id);
 }
 for(const edge of edges){
  const source=byId.get(edge.source),target=byId.get(edge.target);
  if(!source||!target||source===target)throw Error('Invalid graph edge endpoint: '+edge.id);
  if(!Object.hasOwn(relations,edge.relation)||!['chapter','concept','quantity','law','semantic'].includes(edge.type)||edge.directed===symmetric.has(edge.relation))throw Error('Unsupported graph relationship: '+edge.id);
  if(!['catalog','validated'].includes(edge.validation)||!text(edge.explanation)||!text(edge.explanationEn)||!text(edge.label)||!text(edge.labelEn)||typeof edge.crossChapter!=='boolean')throw Error('Invalid graph relationship metadata: '+edge.id);
  const id=createSemanticEdge(edge.source,edge.target,edge.type,edge.relation).id;
  if(edge.id!==id||edgeIds.has(id))throw Error('Invalid or duplicate graph edge: '+edge.id);
  edgeIds.add(id);
  if(!textList(edge.references)||edge.references.some(ref=>byId.get(ref)?.type!=='lesson')||edge.validation==='validated'&&edge.references.length===0)throw Error('Invalid graph lesson reference: '+id);
  if(edge.relation==='belongs_to'&&(source.type!=='lesson'||target.id!=='chapter:'+source.chapter))throw Error('Invalid graph chapter assignment: '+id);
  if(edge.relation==='requires'){
   if(source.type!=='lesson'||target.type!=='lesson'||edge.validation!=='validated')throw Error('Invalid graph prerequisite: '+id);
   if(!requires.has(source.id))requires.set(source.id,[]);
   requires.get(source.id).push(target.id);
  }
  if(edge.relation==='analogous_to'){
   const a=edge.analogy;
   if(!a||edge.validation!=='validated'||a.systems?.length!==2||!a.systems.every(s=>[s.label,s.labelEn,s.equation].every(text))||
     !a.correspondences?.length||!a.correspondences.every(c=>[c.left,c.right,c.label,c.labelEn].every(text))||
     !['structure','structureEn','differences','differencesEn','limits','limitsEn'].every(key=>text(a[key])))throw Error('Incomplete graph analogy: '+id);
  }
 }
 const incoming=new Map(nodes.filter(node=>node.type==='lesson').map(node=>[node.id,0]));
 for(const targets of requires.values())for(const id of targets)incoming.set(id,incoming.get(id)+1);
 const queue=[...incoming].filter(([,n])=>!n).map(([id])=>id);
 for(let i=0;i<queue.length;i++)for(const target of requires.get(queue[i])||[]){
  const remaining=incoming.get(target)-1;incoming.set(target,remaining);if(remaining===0)queue.push(target);
 }
 if(queue.length!==incoming.size)throw Error('Cyclic graph prerequisite relationships');
 return {nodes:nodes.length,edges:edges.length,crossChapterEdges:edges.filter(edge=>edge.crossChapter).length,
  validatedCrossChapterEdges:edges.filter(edge=>edge.crossChapter&&edge.validation==='validated').length,
  sharedNodes:nodes.filter(node=>node.chapters.length>1).length,
  validatedAnalogies:edges.filter(edge=>edge.relation==='analogous_to'&&edge.validation==='validated').length,
  validatedPrerequisites:edges.filter(edge=>edge.relation==='requires').length};
}
