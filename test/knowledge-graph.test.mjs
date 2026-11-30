import test from 'node:test';
import assert from 'node:assert/strict';
import {createObsidianCanvas} from '../public/harta/canvas-export.js';
import {buildMarkdownNotes,createStoredZip,findGraphMatches,nodeFromHash,nodeHash,shortestNodePath,similarLessons} from '../public/harta/graph-utils.js';

const nodes=[
 {id:'lesson:a',type:'lesson',label:'Mecanică A',chapter:'mechanics',href:'./simulari/mecanica-a/index.html'},
 {id:'lesson:b',type:'lesson',label:'Mecanică B'},
 {id:'lesson:c',type:'lesson',label:'Optică C'},
 {id:'concept:force',type:'concept',label:'Forță'},
 {id:'concept:energy',type:'concept',label:'Energie'},
 {id:'chapter:mechanics',type:'chapter',label:'Mecanică'}
];
const edges=[
 {source:'lesson:a',target:'concept:force',type:'concept'},
 {source:'lesson:a',target:'concept:energy',type:'concept'},
 {source:'lesson:b',target:'concept:force',type:'concept'},
 {source:'lesson:b',target:'chapter:mechanics',type:'chapter'},
 {source:'lesson:c',target:'concept:energy',type:'concept'}
];

test('search folds Romanian diacritics and includes related lessons',()=>{
 assert.deepEqual(findGraphMatches(nodes,edges,'forta').map(node=>node.id),['lesson:a','lesson:b','concept:force']);
});
test('shortest graph path returns the minimal connected route',()=>{
 assert.deepEqual(shortestNodePath(nodes,edges,'lesson:a','lesson:b'),['lesson:a','concept:force','lesson:b']);
 assert.deepEqual(shortestNodePath(nodes,edges,'lesson:a','missing'),[]);
});
test('lesson similarity uses shared concept Jaccard score',()=>{
 assert.equal(similarLessons(nodes,edges,'lesson:a')[0].node.id,'lesson:b');
 assert.equal(similarLessons(nodes,edges,'lesson:a')[0].score,.5);
});
test('deep links round-trip stable chapter and node identifiers',()=>{
 assert.equal(nodeFromHash(nodeHash(nodes[3]),nodes).id,'concept:force');
 assert.equal(nodeFromHash(nodeHash(nodes[5]),nodes).id,'chapter:mechanics');
});
test('Obsidian notes contain wikilinks and a direct lesson URL',()=>{
 const notes=buildMarkdownNotes({...{nodes,edges,chapters:[]}},'https://example.test/harta/');
 assert.match(notes.find(file=>file.name==='lesson/a.md').data,/https:\/\/example\.test\/simulari\/mecanica-a\/index\.html/);
 assert.match(notes.find(file=>file.name==='lesson/a.md').data,/\[\[concept\/force\|Forță\]\]/);
});
test('Obsidian Canvas includes lesson links, a legend and typed edges',()=>{
 const canvas=createObsidianCanvas({nodes:[nodes[0],nodes[3],nodes[5]],edges:[edges[0],edges[3]],chapters:[{id:'mechanics',title:'Mecanică'}]},value=>value,'https://example.test/harta/');
 assert.ok(canvas.nodes.some(node=>node.text?.includes('https://example.test/simulari/mecanica-a/index.html')));
 assert.ok(canvas.nodes.some(node=>node.text?.includes('# Legendă')));
 assert.equal(canvas.edges[0].label,'concept');
 assert.equal(canvas.edges[0].color,'#8972b9');
});
test('stored ZIP is a valid archive envelope with UTF-8 entries',async()=>{
 const bytes=Buffer.from(await createStoredZip([{name:'README.md',data:'Harta ✓'}]).arrayBuffer());
 assert.equal(bytes.readUInt32LE(0),0x04034b50);
 assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);
 assert.ok(bytes.includes(Buffer.from('README.md')));
});
