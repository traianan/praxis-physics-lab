import {performance} from 'node:perf_hooks';
import {buildMarkdownNotes,createGraphIndex,filterGraph,findGraphMatches,graphNeighborhood,shortestGraphPath} from '../public/harta/graph-utils.js';

const nodes=Array.from({length:3000},(_,i)=>({
 id:(i<500?'lesson:':'concept:')+i,
 type:i<500?'lesson':'concept',
 chapter:i<500?'chapter-'+i%8:undefined,
 label:'Nod reprezentativ '+i,
}));
const edges=Array.from({length:500},(_,i)=>Array.from({length:10},(_,j)=>({
 source:nodes[i].id,
 target:nodes[500+(i*7+j*31)%2500].id,
 type:'concept',
}))).flat();
const batch=(label,repeats,operation)=>{
 operation();
 const start=performance.now();
 for(let i=0;i<repeats;i++)operation();
 console.log(label,((performance.now()-start)/repeats).toFixed(2),'ms/op');
};

console.log(process.version,process.arch,nodes.length+' nodes / '+edges.length+' edges');
const index=createGraphIndex(nodes,edges);
batch('index',15,()=>createGraphIndex(nodes,edges));
batch('search',15,()=>findGraphMatches(nodes,edges,'reprezentativ 23',index));
batch('shortest',100,()=>shortestGraphPath(index,nodes[0].id,nodes[42].id));
batch('notes',5,()=>buildMarkdownNotes({nodes,edges}));
batch('depth 3 neighborhood',100,()=>graphNeighborhood(index,nodes[0].id,3));
batch('chapter filter',100,()=>filterGraph(index,{chapters:['chapter-0'],hideIsolated:true}));
