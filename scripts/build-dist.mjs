import {cp,lstat,mkdir,realpath,rm,readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildOfflineReader} from './build-offline-reader.mjs';
import {generateSiteMetadata} from './site-metadata.mjs';
import {integratePrivacyPages} from './site-pages.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const dist=path.join(root,'dist');
const existing=await lstat(dist).catch(error=>{if(error.code!=='ENOENT')throw error;});
if(existing){
 const expected=path.join(await realpath(root),'dist');
 if(!existing.isDirectory()||existing.isSymbolicLink()||await realpath(dist)!==expected){
  throw new Error('Refusing to replace output outside the project dist directory');
 }
 await rm(dist,{recursive:true});
}
await mkdir(dist,{recursive:true});
await cp(path.join(root,'public'),dist,{recursive:true,filter:source=>!source.toLowerCase().endsWith('.zip')});
await integratePrivacyPages(dist);
await generateSiteMetadata(new URL('../dist/',import.meta.url));

// Refresh this lesson's cache when its worker, page or shared UI changes.
const vectorSW=path.join(dist,'simulari/calcul-vectorial/sw.js');
try{
 const inputs=['simulari/calcul-vectorial/index.html','shared/course.js','shared/vector-tabs.js','shared/vector-tabs.css','shared/course.css','shared/course-localization.js','shared/scientific-colors.js','shared/canvas-typography.js','shared/lab-header.js','shared/sound.js','shared/i18n.js','design-system/tokens.css','design-system/components.css','design-system/lab-layout.css','design-system/laboratory.css','design-system/compact.css'];
 const shellAssets=['shared/privacy.js','shared/site-info.css','shared/site-navigation.js','shared/site-navigation.css','shared/whiteboard.js'];
 inputs.push(...shellAssets);
 const mathAssets=['simulari/calorimetrie/vendor/katex/katex.min.js',...(await readdir(path.join(dist,'simulari/calorimetrie/vendor/katex/fonts'))).filter(file=>file.endsWith('.woff2')).map(file=>'simulari/calorimetrie/vendor/katex/fonts/'+file)];
 inputs.push(...mathAssets);
 const hash=createHash('sha256');hash.update((await readFile(vectorSW,'utf8')).replaceAll('\r\n','\n'));for(const file of inputs)hash.update(file+'\0').update((await readFile(path.join(dist,file),'utf8')).replaceAll('\r\n','\n'));
 const sw=(await readFile(vectorSW,'utf8')).replace('const PRECACHE = [',"const PRECACHE = [\n  "+[...mathAssets,...shellAssets].map(file=>JSON.stringify('../../'+file)).join(',')+",");await writeFile(vectorSW,sw.replace(/const VERSION = 'praxis-vectori-[^']+';/,"const VERSION = 'praxis-vectori-"+hash.digest('hex').slice(0,12)+"';"));
}catch(error){if(error.code!=='ENOENT')throw error;}
await buildOfflineReader(new URL('../dist/',import.meta.url));
console.log('Construit: dist/ — uniquement à partir de public/.');
