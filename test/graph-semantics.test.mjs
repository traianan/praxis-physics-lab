import test from 'node:test';
import assert from 'node:assert/strict';
import {buildKnowledgeGraph,readManifest} from '../scripts/lab-registry.mjs';
import {createSemanticEdge,validateKnowledgeGraph} from '../scripts/knowledge-graph-semantics.mjs';

const graph=buildKnowledgeGraph(await readManifest());

test('catalog membership and legacy edge types remain stable in the enriched graph',()=>{
 const node=graph.nodes.find(item=>item.id==='lesson:oscilator-mecanic');
 const edge=graph.edges.find(item=>item.source===node.id&&item.type==='chapter');
 assert.equal(edge.target,'chapter:'+node.chapter);
 assert.equal(edge.relation,'belongs_to');
 assert.equal(edge.directed,true);
 assert.equal(edge.validation,'catalog');
 assert.equal(graph.statistics.nodes,graph.nodes.length);
 assert.equal(graph.statistics.edges,graph.edges.length);
 assert.deepEqual(validateKnowledgeGraph(graph),graph.statistics);
});

test('semantic relationships distinguish certified content from catalog links',()=>{
 const edge=graph.edges.find(item=>item.relation==='analogous_to'&&item.source==='lesson:oscilator-mecanic');
 assert.equal(edge.target,'lesson:circuitul-oscilant');
 assert.equal(edge.directed,false);
 assert.equal(edge.crossChapter,true);
 assert.equal(edge.validation,'validated');
 assert.equal(edge.analogy.correspondences.length,6);
 assert.ok(edge.analogy.limitsEn);
 assert.ok(edge.references.every(id=>id.startsWith('lesson:')));
 assert.ok(graph.statistics.validatedAnalogies>=3);
 const angular=graph.nodes.find(node=>node.id==='quantity:angular-frequency');
 assert.equal(angular.symbol,'ω');
 assert.equal(angular.classification,'scalar');
 const rotational=graph.nodes.find(node=>node.id==='quantity:angular-velocity');
 assert.equal(rotational.symbol,'ω');
 assert.equal(rotational.classification,'vector');
});

test('invalid nodes, edges, references and scientific fields are rejected',()=>{
 const scenarios=[
  [g=>g.nodes.push(g.nodes[0]),/duplicate graph node/],
  [g=>g.edges.push(g.edges[0]),/duplicate graph edge/],
  [g=>g.edges[0].target='quantity:nonexistent',/invalid graph edge endpoint/i],
  [g=>g.edges[0].references=['lesson:nonexistent'],/invalid graph lesson reference/i],
  [g=>g.edges[0].relation='unsupported',/unsupported graph relationship/i],
  [g=>g.nodes.find(n=>n.id==='quantity:frequency').unit='',/invalid physical quantity/i],
  [g=>g.nodes.find(n=>n.type==='lesson').href='../external',/invalid graph lesson URL/i],
 ];
 for(const [mutate,message]of scenarios){
  const copy=structuredClone(graph);
  mutate(copy);
  assert.throws(()=>validateKnowledgeGraph(copy),message);
 }
});

test('opposing prerequisites are detected as a cycle',()=>{
 const copy=structuredClone(graph),edge=copy.edges.find(item=>item.relation==='requires');
 copy.edges.push({...createSemanticEdge(edge.target,edge.source,'semantic','requires',edge),crossChapter:edge.crossChapter});
 assert.throws(()=>validateKnowledgeGraph(copy),/cyclic graph prerequisite/i);
});
