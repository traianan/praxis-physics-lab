import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {readManifest} from './lab-registry.mjs';

export async function buildOfflineReader(base){
 const read=(file,encoding)=>readFile(new URL(file,base),encoding);
 const {labs}=await readManifest();
 const release=JSON.parse(await readFile(new URL('../offline-archives.release.json',import.meta.url),'utf8'));
 const eligible=labs.filter(({offline})=>['archive','faraday'].includes(offline.kind));
 if(release.archives.length!==eligible.length)throw new Error('Offline release manifest does not cover every archive laboratory');
 const byId=new Map(release.archives.map(archive=>[archive.id,archive]));
 const archives=eligible.map(({metadata,offline})=>{
  const asset=byId.get(metadata.id);
  if(!asset||asset.asset!==metadata.id+'.zip'||asset.sourceFile!==offline.file||!/^([a-f0-9]{64})$/.test(asset.sha256))throw new Error('Offline release manifest mismatch for '+metadata.id);
  return {id:metadata.id,title:metadata.title,url:`https://github.com/${release.repository}/releases/download/${release.tag}/${encodeURIComponent(asset.asset)}`,sha256:asset.sha256,bytes:asset.bytes};
 });
 const previous=JSON.parse(await readFile(new URL('./offline-previous-archives.json',import.meta.url),'utf8'));
 const catalog=JSON.stringify({archives,previous});
 await writeFile(new URL('offline/archives.json',base),catalog+'\n');
 const shell=['offline/sw.js','offline/index.html','offline/offline.css','offline/app.js','offline/zip.js','design-system/tokens.css','assets/favicon.svg','shared/privacy.js','shared/site-navigation.js','shared/site-info.css','shared/site-navigation.css','shared/i18n.js','locales/common/ro.json','locales/common/en.json'];
 const version=createHash('sha256').update(catalog);
 for(const file of shell)version.update((await read(file,'utf8')).replaceAll('\r\n','\n'));
 await writeFile(new URL('offline/shell-version.js',base),'const VERSION = '+JSON.stringify(version.digest('hex'))+';\n');
}
