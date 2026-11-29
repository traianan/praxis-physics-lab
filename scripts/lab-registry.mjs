import {readFile,stat} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function validateManifest(manifest){
 if(manifest.version!==1||!Array.isArray(manifest.chapters)||!Array.isArray(manifest.labs))throw Error('Unsupported laboratory manifest');
 const chapters=new Set(),ids=new Set(),additionSlots=new Set();
 for(const chapter of manifest.chapters){if(!slug.test(chapter.id)||chapters.has(chapter.id))throw Error('Invalid/duplicate chapter: '+chapter.id);chapters.add(chapter.id);}
 for(const lab of manifest.labs){
  const {metadata:m,locales,offline,workspace}=lab;
  if(!m||!slug.test(m.id)||ids.has(m.id))throw Error('Invalid/duplicate laboratory: '+m?.id);ids.add(m.id);
  if(!chapters.has(m.chapter))throw Error('Unknown chapter: '+m.chapter);
  if(m.href!==`./simulari/${m.id}/index.html`)throw Error('Invalid laboratory entry: '+m.id);
  if(!m.title||!m.description||!Array.isArray(m.tags)||!workspace||!Array.isArray(workspace.workspaces))throw Error('Incomplete laboratory: '+m.id);
  if(m.status!=='available'||typeof m.alt!=='string'||!m.alt.trim()||typeof m.image!=='string'||!/^\.\/assets\/[a-z0-9-]+\.(svg|png|webp|jpe?g)$/.test(m.image))throw Error('Invalid catalog card: '+m.id);
  if(m.addedOn!==undefined||m.addedOrder!==undefined){
   const date=new Date(m.addedOn);
   if(typeof m.addedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(m.addedOn)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==m.addedOn)throw Error('Invalid addition date: '+m.id);
   const slot=m.addedOn+'/'+m.addedOrder;
   if(!Number.isSafeInteger(m.addedOrder)||m.addedOrder<1||additionSlots.has(slot))throw Error('Invalid/duplicate addition order: '+m.id);
   additionSlots.add(slot);
  }
  if(!Array.isArray(locales)||!locales.length||new Set(locales).size!==locales.length||locales.some(ns=>!ns.split('/').every(part=>slug.test(part))))throw Error('Invalid namespaces: '+m.id);
  if((lab.inlineLocales||[]).some(ns=>!locales.includes(ns)))throw Error('Undeclared inline namespace: '+m.id);
  if(!['archive','faraday','standalone-page','web-only'].includes(offline?.kind))throw Error('Unknown offline builder: '+m.id);
  if(['archive','faraday'].includes(offline.kind)&&!/^[a-z0-9-]+\.zip$/.test(offline.file))throw Error('Invalid archive path: '+m.id);
 }
 return manifest;
}
export async function readManifest(){
 const manifest=validateManifest(JSON.parse(await readFile(new URL('labs.manifest.json',root),'utf8')));
 await Promise.all(manifest.labs.map(async ({metadata:{id,image}})=>{
  const asset=await stat(new URL('public/'+image,root),{throwIfNoEntry:false});
  if(!asset?.isFile())throw Error('Missing catalog image: '+id+' ('+image+')');
 }));
 return manifest;
}
export async function labNamespaces(id){const lab=(await readManifest()).labs.find(lab=>lab.metadata.id===id);if(!lab)throw Error('Unknown laboratory: '+id);return lab.locales;}
export async function labMetadata(id){const lab=(await readManifest()).labs.find(lab=>lab.metadata.id===id);if(!lab)throw Error('Unknown laboratory: '+id);return lab.metadata;}
export function registryOutputs(manifest){
 validateManifest(manifest);
 const generated='// Generated from labs.manifest.json; run npm run registry:generate.\n';
 const graph=buildKnowledgeGraph(manifest);
 return {
  'public/catalog-data.js':generated+'export const chapters = '+JSON.stringify(manifest.chapters,null,2)+';\nexport const simulations = '+JSON.stringify(manifest.labs.map(lab=>lab.metadata),null,2)+';\n',
  'public/shared/lab-locales.js':generated+'export const labNamespaces = '+JSON.stringify(Object.fromEntries(manifest.labs.map(lab=>[lab.metadata.id,lab.locales])),null,2)+';\n',
  'public/design-system/lab-workspaces.json':JSON.stringify(Object.fromEntries(manifest.labs.map(lab=>[lab.metadata.id,lab.workspace])),null,2)+'\n',
  'public/knowledge-graph/data.json':JSON.stringify(graph,null,2)+'\n'
 };
}

const ignoreTag=/^(laborator(?:iu)?|simulare|simulatie|lectie|fizica|physics|touch|interactiv|interactive|experiment|practice|online|offline|calcul(?:ator)?)$/i;
const topics=[
 {id:'miscare',label:'Mișcare și forțe',terms:['miscare','viteza','accelerat','forta','newton','pendul','circular','curbilin','rectil','gravit','orbita','mecanica']},
 {id:'energie',label:'Lucru și energie',terms:['lucru mecanic','energie','putere','randament','conservare']},
 {id:'unde',label:'Unde și oscilații',terms:['unda','oscil','frecventa','amplitudine','rezonanta','armonice','sunet','coarde','chladni','seismic','acustic','fourier']},
 {id:'termodinamica',label:'Căldură și termodinamică',terms:['termic','termodinam','calor','temperatura','caldura','gaz ideal','politrop','carnot','agregare','motor']},
 {id:'electricitate',label:'Electricitate și circuite',terms:['electric','curent','tensiune','ohm','rezistor','rezistenta','condensator','coulomb','faraday','inductie','generator','daniell','circuit','magnet']},
 {id:'lumina',label:'Lumină și optică',terms:['lumina','optic','reflex','refract','oglinda','lentila','polariz','radiat','fotoelectric','compton']},
 {id:'cuantic',label:'Fizică cuantică',terms:['cuantic','atomic','bohr','foton','corpuscul','dualism','interactii atomice']},
 {id:'matematica',label:'Instrumente matematice',terms:['matematic','vector','unghi','trigonom','functie','conice','grafic','marimi fizice','unitati']}
];
function fold(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[–—]/g,'-').trim();}
function buildKnowledgeGraph(manifest){
 const nodes=[],edges=[],concepts=new Map(),chapterById=new Map(manifest.chapters.map(chapter=>[chapter.id,chapter]));
 const edgeKeys=new Set();
 const connect=(source,target,type)=>{const key=[source,target,type].join('|');if(!edgeKeys.has(key)){edgeKeys.add(key);edges.push({source,target,type});}};
 for(const chapter of manifest.chapters)nodes.push({id:`chapter:${chapter.id}`,type:'chapter',label:chapter.title,color:chapter.color});
 for(const topic of topics){nodes.push({id:`topic:${topic.id}`,type:'concept',label:topic.label,group:topic.id});concepts.set(topic.id,`topic:${topic.id}`);}
 const getTagConcept=tag=>{
  const key=fold(tag).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  if(ignoreTag.test(fold(tag))||!key)return null;
  const id=`tag:${key}`;
  if(!concepts.has(key)){concepts.set(key,id);nodes.push({id,type:'concept',label:String(tag).trim(),group:'tag'});}
  return concepts.get(key);
 };
 const pathway=[];
 for(const {metadata:lab} of manifest.labs){
  nodes.push({id:`lesson:${lab.id}`,type:'lesson',label:lab.title,href:lab.href,chapter:lab.chapter,description:lab.subtitle||lab.description,tags:lab.tags});
  connect(`lesson:${lab.id}`,`chapter:${lab.chapter}`,'chapter');
  for(const tag of lab.tags){const concept=getTagConcept(tag);if(concept)connect(`lesson:${lab.id}`,concept,'tag');}
  const text=fold([lab.title,lab.subtitle,lab.description,lab.keywords].join(' '));
  for(const topic of topics)if(topic.terms.some(term=>text.includes(fold(term))))connect(`lesson:${lab.id}`,`topic:${topic.id}`,'topic');
  const chapter=chapterById.get(lab.chapter);
  let group=pathway.find(item=>item.id===lab.chapter);
  if(!group){group={id:lab.chapter,title:chapter.title,lessons:[]};pathway.push(group);}
  group.lessons.push({id:lab.id,title:lab.title,href:lab.href,subtitle:lab.subtitle||''});
 }
 return {schemaVersion:1,generatedFrom:'labs.manifest.json',chapters:manifest.chapters.map(({id,title,color})=>({id,title,color})),nodes,edges,pathway};
}
