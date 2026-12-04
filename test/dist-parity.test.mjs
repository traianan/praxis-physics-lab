import assert from 'node:assert/strict';
import {readdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const root=fileURLToPath(new URL('../',import.meta.url));

async function assertCovered(source,output,relative=''){
 const entries=await readdir(source,{withFileTypes:true});
 for(const entry of entries){
  if(!entry.isDirectory()&&entry.name.toLowerCase().endsWith('.zip'))continue;
  const child=path.join(relative,entry.name),sourcePath=path.join(source,entry.name),outputPath=path.join(output,entry.name);
  const outputInfo=await stat(outputPath).catch(()=>null);
  assert.ok(outputInfo,`dist is missing public/${child}`);
  if(entry.isDirectory()){
   assert.ok(outputInfo.isDirectory(),`dist/public type mismatch at ${child}`);
   await assertCovered(sourcePath,outputPath,child);
  }else assert.ok(outputInfo.isFile(),`dist/public type mismatch at ${child}`);
 }
}

async function assertNoArchives(directory){
 for(const entry of await readdir(directory,{withFileTypes:true})){
  const file=path.join(directory,entry.name);
  if(entry.isDirectory())await assertNoArchives(file);
  else assert.ok(!entry.name.toLowerCase().endsWith('.zip'),`dist must not ship ${path.relative(path.join(root,'dist'),file)}`);
 }
}

test('dist contains every file and directory from public',async()=>{
 await assertCovered(path.join(root,'public'),path.join(root,'dist'));
 await assertNoArchives(path.join(root,'dist'));
});
