import {chapters as baseChapters,simulations as baseSimulations} from './catalog-data.js';
export const chapters=baseChapters.map(chapter=>({...chapter}));
export const simulations=baseSimulations.map(sim=>({...sim}));
const baseById=new Map(baseSimulations.map(sim=>[sim.id,sim]));
export const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// Publication date in this app; addedOrder resolves additions on the same day.
export function getLatestSimulations(limit=3){
 return simulations.filter(sim=>sim.addedOn).sort((a,b)=>b.addedOn.localeCompare(a.addedOn)||(b.addedOrder||0)-(a.addedOrder||0)).slice(0,limit);
}
export function getHomeSimulations(){
 const latest=[...getLatestSimulations(simulations.length),...simulations.filter(sim=>!sim.addedOn)];
 return chapters.flatMap(chapter=>latest.filter(sim=>sim.chapter===chapter.id).slice(0,2));
}
export function findSimulations(chapter='',query='',contentIndex={},activity='all') {
 const words=normalize(query).trim().split(/\s+/).filter(Boolean);
 const hasActivity=(sim)=>{
  if(activity==='all')return true;
  const text=normalize([sim.title,sim.subtitle,sim.description,sim.keywords,...(sim.tags||[])].join(' '));
  if(activity==='experiment')return /experiment|measurement|measurements|măsur|masur|jurnal|lab log|export/.test(text);
  if(activity==='assessment')return /test|quiz|verific|evaluat|auto.?evaluat|assessment|check/.test(text);
  return true;
 };
 return simulations.filter(s=>(!chapter||s.chapter===chapter)&&hasActivity(s)&&words.every(w=>normalize([s.title,s.subtitle,s.description,s.keywords,...s.tags,contentIndex[s.id]||''].join(' ')).includes(w)));
}
export function localizeCatalog(getNamespace){
 for(const [index,chapter] of chapters.entries()){
  const content=getNamespace('chapters/'+chapter.id);
  chapter.title=content?.title||baseChapters[index].title;
  for(const sim of simulations.filter(s=>s.chapter===chapter.id)){
   const base=baseById.get(sim.id);
   const translated=content?.simulations?.[sim.id];
   // Resolve each localized field against the catalog, including optional fields.
   for(const key of ['title','subtitle','description','tags','keywords','alt','image']){
    const value=translated?.[key]??base[key];
    if(value===undefined)delete sim[key];
    else sim[key]=value;
   }
  }
 }
}
