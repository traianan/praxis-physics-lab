import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,preferenceKey,readPreferences,writePreferences,normalizePreferences} from '../public/harta/graph-preferences.js';
import {hierarchyLayout,localLayout} from '../public/harta/graph-layout.js';

test('graph preferences clamp invalid values and safely round-trip supported options',()=>{
 const values=new Map([[preferenceKey,JSON.stringify({theme:'dark',layout:'radial',nodeSize:20,nodeMin:25,nodeMax:8,labels:false,categories:['lesson','unknown']})]]);
 const storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 const prefs=readPreferences(storage);
 assert.equal(prefs.theme,'dark');assert.equal(prefs.layout,'radial');assert.equal(prefs.nodeSize,2);assert.equal(prefs.nodeMin,10);assert.equal(prefs.nodeMax,12);assert.equal(prefs.labels,false);assert.deepEqual(prefs.categories,['lesson']);
 writePreferences(storage,prefs);assert.deepEqual(readPreferences(storage),prefs);
 assert.deepEqual(normalizePreferences({layout:'unknown'}).layout,defaults.layout);
 assert.equal(readPreferences({getItem(){throw Error('blocked')}}).layout,defaults.layout);
});

test('radial and hierarchical layouts return finite deterministic positions with cycles',()=>{
 const nodes=[{id:'lesson:a',type:'lesson'},{id:'lesson:b',type:'lesson'},{id:'concept:c',type:'concept'}];
 const radial=localLayout(nodes,new Map([['lesson:a',0],['lesson:b',1],['concept:c',2]]),'lesson:a');
 assert.deepEqual(radial.get('lesson:a'),{x:720,y:445});
 assert.deepEqual(localLayout(nodes,new Map([['lesson:a',0],['lesson:b',1],['concept:c',2]]),'lesson:a'),radial);
 const edges=[{source:'lesson:a',target:'lesson:b',type:'semantic',relation:'requires',validation:'validated',directed:true},{source:'lesson:b',target:'lesson:a',type:'semantic',relation:'requires',validation:'validated',directed:true}];
 const hierarchy=hierarchyLayout(nodes,edges);
 assert.equal(hierarchy.size,nodes.length);
 for(const point of hierarchy.values())assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y));
});
