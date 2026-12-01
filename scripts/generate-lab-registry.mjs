import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {readManifest,registryOutputs} from './lab-registry.mjs';
const root=new URL('../',import.meta.url),manifest=await readManifest();
for(const lab of manifest.labs)for(const ns of lab.locales){
 if(lab.inlineLocales?.includes(ns))continue;
 for(const language of ['ro','en']){
  const data=JSON.parse(await readFile(new URL(`public/locales/${ns}/${language}.json`,root),'utf8'));
  if(data.locale!==language||(data.namespace!==undefined&&data.namespace!==ns))throw Error('Incorrect locale identity: '+ns+'/'+language);
 }
}
const outputs=registryOutputs(manifest),check=process.argv.includes('--check');
if(check){
 await Promise.all(manifest.labs.map(async ({metadata})=>{
  const entry=await stat(new URL('public/'+metadata.href,root),{throwIfNoEntry:false});
  if(!entry?.isFile())throw Error('Missing knowledge graph lesson URL: '+metadata.href);
 }));
}
for(const [file,source]of Object.entries(outputs)){
 if(process.argv.includes('--check')){
  if((await readFile(new URL(file,root),'utf8')).replaceAll('\r\n','\n')!==source)throw Error('Stale registry output: '+file+'; run npm run registry:generate');
 }else{const output=new URL(file,root);await mkdir(new URL('.',output),{recursive:true});await writeFile(output,source);}
}
const {statistics}=JSON.parse(outputs['public/knowledge-graph/data.json']);
console.log(`Knowledge graph validated: ${statistics.nodes} nodes, ${statistics.edges} edges, ${statistics.validatedAnalogies} analogies, ${statistics.validatedPrerequisites} prerequisites.`);
console.log(`Laboratory registry: ${manifest.labs.length} laboratories; ${process.argv.includes('--check')?'verified':'generated'}.`);
