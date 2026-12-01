import test from 'node:test';
import assert from 'node:assert/strict';
import {
 buildMarkdownNotes, createGraphIndex, filterGraph, findGraphMatches, graphNeighborhood,
 isCrossChapterEdge, sharedChapterNodes, shortestGraphPath,
} from '../public/harta/graph-utils.js';
import {createObsidianCanvas} from '../public/harta/canvas-export.js';

const nodes=[
 {id:'chapter:mechanics',type:'chapter',label:'Mecanică'},
 {id:'chapter:circuits',type:'chapter',label:'Circuite'},
 {id:'lesson:oscillator',type:'lesson',label:'Oscilator mecanic',chapter:'mechanics'},
 {id:'lesson:circuit',type:'lesson',label:'Circuit LC',chapter:'circuits'},
 {id:'lesson:advanced',type:'lesson',label:'Oscilator amortizat',chapter:'mechanics'},
 {id:'quantity:frequency',type:'quantity',label:'Frecvență',aliases:['ritm'],symbol:'ν',unit:'Hz',definition:'Numărul de cicluri pe unitatea de timp.'},
 {id:'quantity:wavelength',type:'quantity',label:'Lungimea de undă',symbol:'λ',unit:'m'},
 {id:'law:hooke',type:'law',label:'Legea lui Hooke',equation:'F = −kx'},
];
const edges=[
 {source:'lesson:oscillator',target:'chapter:mechanics',type:'chapter'},
 {source:'lesson:circuit',target:'chapter:circuits',type:'chapter'},
 {source:'lesson:oscillator',target:'quantity:frequency',type:'quantity'},
 {source:'lesson:circuit',target:'quantity:frequency',type:'quantity'},
 {source:'lesson:oscillator',target:'law:hooke',type:'law'},
 {id:'requires-1',source:'lesson:advanced',target:'lesson:oscillator',type:'requires',relation:'requires',directed:true,validation:'validated',label:'Necesită'},
 {id:'requires-2',source:'lesson:circuit',target:'lesson:advanced',type:'requires',relation:'requires',directed:true,validation:'suggestion',label:'Necesită'},
 {id:'analogy-1',source:'lesson:oscillator',target:'lesson:circuit',type:'analogous_to',relation:'analogous_to',directed:false,validation:'validated',label:'Analog cu',explanation:'Ecuațiile au aceeași formă.',references:['lesson:oscillator']},
 {source:'lesson:circuit',target:'concept:missing',type:'concept'},
];
const chapters=[{id:'mechanics',title:'Mecanică'},{id:'circuits',title:'Circuite'}];
const index=createGraphIndex(nodes,edges);

test('indexed breadth-first neighborhoods handle cycles, missing edges, limits and all three depths',()=>{
 const expected=[
  ['chapter:mechanics','law:hooke','lesson:advanced','lesson:circuit','lesson:oscillator','quantity:frequency'],
  ['chapter:circuits','chapter:mechanics','law:hooke','lesson:advanced','lesson:circuit','lesson:oscillator','quantity:frequency'],
 ];
 for(let depth=1;depth<=3;depth++){
  const result=graphNeighborhood(index,'lesson:oscillator',depth);
  assert.deepEqual([...result.ids].sort(),expected[Math.min(depth-1,1)]);
  assert.equal(result.depths.get('lesson:circuit'),1);
  assert.equal(result.truncated,false);
 }
 const chain=edges.filter(edge=>edge.id!=='analogy-1'&&edge.id!=='requires-2');
 const extended=createGraphIndex(nodes,chain);
 assert.equal(graphNeighborhood(extended,'law:hooke',2).ids.has('lesson:circuit'),false);
 assert.equal(graphNeighborhood(extended,'law:hooke',3).depths.get('lesson:circuit'),3);
 assert.deepEqual([...graphNeighborhood(index,'quantity:wavelength',3).ids],['quantity:wavelength']);
 assert.equal(graphNeighborhood(index,'concept:missing',3).ids.size,0);
 const limited=graphNeighborhood(index,'lesson:oscillator',3,{limit:2});
 assert.equal(limited.truncated,true);
 assert.equal(limited.ids.size,2);
});

test('filter scopes chapters and composes node, relationship, degree and local constraints',()=>{
 const mechanics=filterGraph(index,{chapters:['mechanics'],external:false});
 assert.ok(mechanics.nodes.some(n=>n.id==='quantity:frequency'));
 assert.ok(!mechanics.nodes.some(n=>n.id==='lesson:circuit'));
 assert.ok(filterGraph(index,{chapters:['mechanics']}).nodes.some(n=>n.id==='lesson:circuit'));
 assert.equal(filterGraph(index,{chapters:['mechanics','circuits'],types:['chapter']}).nodes.length,2);
 const isolated=filterGraph(index,{types:['lesson','quantity'],relations:['quantity'],hideIsolated:true,minDegree:2});
 assert.deepEqual(isolated.nodes.map(n=>n.id),['quantity:frequency']);
 const analogies=filterGraph(index,{relations:new Set(['analogous_to']),selectedId:'lesson:oscillator',local:true,crossChapterOnly:true});
 assert.deepEqual(analogies.nodes.map(n=>n.id),['lesson:oscillator','lesson:circuit']);
 assert.equal(analogies.edges[0].id,'analogy-1');
 assert.equal(filterGraph(index,{types:[]}).nodes.length,0);
 assert.equal(filterGraph(index,{relations:[],hideIsolated:true}).edges.length,0);
 assert.equal(filterGraph(index,{chapters:['mechanics'],selectedChapterOnly:true}).edges.some(e=>e.id==='analogy-1'),false);
 assert.ok(isCrossChapterEdge(index,edges[2]));
 assert.deepEqual(sharedChapterNodes(index,['mechanics','circuits']).map(n=>n.id),['quantity:frequency']);
});

test('search resolves chapter names, symbols, aliases and accentless queries',()=>{
 for(const term of ['frecventa','RITM','ν'])assert.deepEqual(findGraphMatches(nodes,edges,term,index).map(n=>n.id),['lesson:oscillator','lesson:circuit','quantity:frequency']);
 assert.deepEqual(findGraphMatches(nodes,edges,'λ',index).map(n=>n.id),['quantity:wavelength']);
 assert.ok(findGraphMatches(nodes,edges,'MECANICA',index).some(n=>n.id==='chapter:mechanics'));
 assert.deepEqual(findGraphMatches(nodes,edges,'',index),[]);
});

test('structural and validated prerequisite paths follow different rules',()=>{
 assert.deepEqual(shortestGraphPath(index,'lesson:circuit','lesson:oscillator',{maxLength:1}).nodes,['lesson:circuit','lesson:oscillator']);
 assert.equal(shortestGraphPath(index,'lesson:circuit','lesson:oscillator',{relations:['quantity'],maxLength:1}).nodes.length,0);
 const structural=shortestGraphPath(index,'lesson:circuit','lesson:oscillator',{relations:['quantity'],maxLength:2});
 assert.deepEqual(structural.nodes,['lesson:circuit','quantity:frequency','lesson:oscillator']);
 assert.equal(structural.edges.length,2);
 assert.deepEqual(shortestGraphPath(index,'lesson:oscillator','lesson:advanced',{mode:'study'}).nodes,['lesson:oscillator','lesson:advanced']);
 assert.equal(shortestGraphPath(index,'lesson:advanced','lesson:oscillator',{mode:'study'}).nodes.length,0);
 assert.equal(shortestGraphPath(index,'lesson:oscillator','lesson:circuit',{mode:'study'}).nodes.length,0);
 assert.equal(shortestGraphPath(index,'lesson:oscillator','quantity:wavelength').nodes.length,0);
});

test('Canvas preserves canonical IDs, semantics, positions and valid endpoints',()=>{
 const scope={nodes:nodes.slice(2,5),edges,chapters};
 const positions=new Map(scope.nodes.map((node,i)=>[node.id,{x:i*80,y:5}]));
 const canvas=createObsidianCanvas(scope,undefined,undefined,{positions});
 const ids=new Set(canvas.nodes.map(node=>node.id));
 assert.equal(ids.size,canvas.nodes.length);
 assert.equal(canvas.nodes.find(node=>node.id==='lesson:circuit').x,400);
 assert.ok(canvas.edges.every(edge=>ids.has(edge.fromNode)&&ids.has(edge.toNode)));
 const analogy=canvas.edges.find(e=>e.id==='analogy-1');
 assert.equal(analogy.label,'Analog cu');
 assert.equal(analogy.toEnd,'none');
 assert.equal(canvas.edges.find(e=>e.id==='requires-1').toEnd,'arrow');
});

test('Markdown provides definitions, measurement metadata and stable internal links',()=>{
 const scope={nodes:[...nodes,{id:'quantity:Frequency!',type:'quantity',label:'Coliziune'}],edges,chapters};
 const notes=buildMarkdownNotes(scope,'https://example.test/harta/');
 const names=new Set(notes.map(note=>note.name));
 assert.equal(names.size,notes.length);
 assert.ok(names.has('quantity/frequency-2.md'));
 const frequency=notes.find(note=>note.name==='quantity/frequency.md');
 assert.match(frequency.data,/symbol: "ν"\nunit: "Hz"/);
 assert.match(frequency.data,/Numărul de cicluri/);
 assert.match(frequency.data,/chapters: \["mechanics", "circuits"\]/);
 const lesson=notes.find(note=>note.name==='lesson/oscillator.md');
 assert.match(lesson.data,/Analog cu.*Ecuațiile au aceeași formă/);
 assert.match(lesson.data,/Lecții de referință/);
 assert.match(lesson.data,/https:\/\/example\.test\/harta\/#nod\/lesson%3Aoscillator/);
 assert.doesNotMatch(lesson.data,/concept\/missing/);
 for(const note of notes){
  for(const [,target] of note.data.matchAll(/\[\[([^|\]]+)\|/g))assert.ok(names.has(target+'.md'),target);
 }
});
