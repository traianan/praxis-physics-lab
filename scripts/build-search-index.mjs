import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(await readFile(path.join(root,'labs.manifest.json'),'utf8'));
const decode=value=>value.replace(/&#(x[\da-f]+|\d+);/gi,(_,code)=>String.fromCodePoint(code[0].toLowerCase()==='x'?parseInt(code.slice(1),16):Number(code))).replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'");
const index={};
for(const {metadata} of manifest.labs){
 const file=path.join(root,'public/simulari',metadata.id,'index.html');
 const html=await readFile(file,'utf8');
 const readable=html.replace(/<(script|style|noscript|svg|math|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
 const chunks=[...readable.matchAll(/<(h[1-4]|p|li|dt|dd|th|td|summary|label)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)]
  .map(([,tag,text])=>decode(text.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')).trim()).filter(Boolean);
 index[metadata.id]=chunks.join(' ').slice(0,24000);
}
await writeFile(path.join(root,'public/search-index.json'),JSON.stringify(index)+'\n');
console.log(`Generated lesson search index for ${Object.keys(index).length} laboratories.`);
