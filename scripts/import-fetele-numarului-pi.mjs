import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {flattenScopedCSS} from './scoped-lesson-css.mjs';
import {build} from 'esbuild';

const root=new URL('../',import.meta.url),id='fetele-numarului-pi',base='sources/'+id+'/';
const read=path=>readFile(new URL(path,root),'utf8');
const write=async(path,value)=>{const url=new URL(path,root);await mkdir(new URL('./',url),{recursive:true});await writeFile(url,value,'utf8');};
const [original,sourceCss,sourceJs,english]=await Promise.all([
 read(base+'index.html'),read(base+'styles.css'),read(base+'app.js'),read('scripts/adaptations/'+id+'-en.json').then(JSON.parse)
]);
let html=original;
html=html.replace('href="./styles.css"','href="./style.css"')
 .replace(/<header class="topbar">[\s\S]*?<\/header>/,'<header hidden><button type="button" id="btn-board"></button><button type="button" id="btn-text"></button></header>')
 .replace(/<nav class="crumbs"[\s\S]*?<\/nav>/,'')
 .replace(/<section class="banner"[\s\S]*?<\/section>/,'')
 .replace('<body>','<body data-praxis-course="'+id+'" data-praxis-laboratory="true">')
 .replace('<main class="wrap">','<main id="praxis-original" class="wrap" tabindex="-1">');
if(html===original)throw new Error('Pi lesson shell adaptation no longer matches the source.');
html=html.replace(/<button type="button" class="tab( active)?" role="tab" aria-selected="(true|false)" data-tab="([^"]+)">/g,(all,active,selected,name)=>'<button type="button" class="tab'+(active||'')+'" id="tab-button-'+name+'" role="tab" aria-selected="'+selected+'" aria-controls="panel-'+name+'" tabindex="'+(selected==='true'?'0':'-1')+'" data-tab="'+name+'">');
html=html.replace(/<section class="panel( active)?" id="panel-([^"]+)" role="tabpanel">/g,(all,active,name)=>'<section class="panel'+(active||'')+'" id="panel-'+name+'" role="tabpanel" aria-labelledby="tab-button-'+name+'" tabindex="0"'+(active?'':' hidden')+'>');
html=html.replace('</head>',[
 'design-system/tokens.css','design-system/components.css','design-system/lab-layout.css','design-system/laboratory.css','design-system/compact.css','design-system/whiteboard.css','shared/course.css'
].map(path=>'<link rel="stylesheet" href="../../'+path+'">').join('')+
 '<link rel="icon" type="image/svg+xml" href="../../assets/favicon.svg">'+
 '<script src="../../shared/i18n.js"></script>'+['sound.js','lab-header.js','canvas-resolution.js','canvas-typography.js','scientific-colors.js','course-localization.js','whiteboard.js'].map(path=>'<script src="../../shared/'+path+'"></script>').join('')+'</head>');
html=html.replace('<script src="./app.js"></script>','<script src="./lesson.js"></script>');
html=html.replace('</body>','<script src="../../shared/course.js" data-course="'+id+'" data-title="Fețele numărului π" data-subtitle="Geometria cercului, mișcare periodică, câmpuri sferice și probabilitate"></script><script defer src="../../shared/offline-links.js" data-praxis-offline-links data-asset="fetele-numarului-pi.zip" data-repository="traianan/praxis-physics-lab" data-release="offline-archives-v1"></script></body>');
html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>Fețele numărului π · Praxis Science Lab</title>');
const conceptLabels={pi:'Numărul π',geometrie:'Geometrie și Arhimede',cinematica:'Cinematica Rotației',oscilatii:'Oscilații și Unde',campuri:'Câmpuri Sferice 3D',probabilitati:'Probabilități (Buffon)',astronomie:'Astronomie (Kepler)'};
html=html.replace(/<g class="concept-node" data-node="([^"]+)"/g,(all,key)=>all+' aria-label="'+conceptLabels[key]+'"');
html=html.replace(/[ \t]+$/gm,'');

let css=sourceCss.replace(/@import\s+[^;]+;/g,'').replace(/:root\b|(?<![-\w])html\b|(?<![-\w])body\b/g,':scope');
css+='\n#praxis-original{max-width:96rem;width:100%;min-width:0;margin-inline:auto;padding:0 clamp(.65rem,2vw,1.5rem);color:var(--praxis-color-ink);font-family:var(--praxis-font-ui,Segoe UI,Arial,sans-serif)}\n'+
'#praxis-original .panel[hidden]{display:none!important}\n'+
'#praxis-original .tab{min-height:48px;touch-action:manipulation}\n'+
'#praxis-original .panel,#praxis-original .card,#praxis-original .lab-grid,#praxis-original .theory-grid{min-width:0;max-width:100%}\n'+
'#praxis-original .canvas-wrap{width:100%;min-width:0;overflow:hidden}\n'+
'#praxis-original canvas{display:block;max-width:100%;touch-action:pan-y}\n'+
'#praxis-original :is(button,input,select,a):focus-visible{outline:3px solid var(--praxis-color-focus,#b46b12);outline-offset:3px}\n'+
'#praxis-original .concept-node{cursor:pointer}#praxis-original .concept-node:focus-visible{outline:3px solid var(--praxis-color-focus,#b46b12);outline-offset:3px}\n'+
'html[data-praxis-whiteboard=true] #praxis-original{max-width:none;padding:1rem 1.25rem}\n'+
'html[data-praxis-whiteboard=true] #praxis-original .panel.active{min-height:calc(100vh - 8rem)}\n'+
'html[data-course-touch=true] #praxis-original :is(.tab,.scene-btn,.step,.chip,.unit-btn,.btn,.q-opt){min-height:52px;touch-action:manipulation}\n'+
'html[data-course-touch=true] #praxis-original input[type=range]{min-height:52px;touch-action:pan-y}\n'+
'@media(max-width:760px){#praxis-original{padding-inline:.55rem}#praxis-original .theory-grid,#praxis-original .examples,#praxis-original .lab-grid{grid-template-columns:minmax(0,1fr)}#praxis-original .tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#praxis-original .tab{padding:.5rem}#praxis-original .span-2{grid-column:auto}}\n'+
'@media(max-width:380px){#praxis-original .tabs{grid-template-columns:1fr}#praxis-original .tab{width:100%}}\n';

let js=sourceJs;

const namespace='courses/'+id+'/ui',messages={ro:Object.fromEntries(Object.keys(english).map(key=>[key,key])),en:english};
for(const lang of ['ro','en'])await write('public/locales/'+namespace+'/'+lang+'.json',JSON.stringify({locale:lang,namespace,messages:messages[lang]},null,2)+'\n');
const embedded={ro:{},en:{}};
for(const lang of ['ro','en'])for(const ns of ['common','chapters/elemente-de-matematica','courses/shared',namespace])embedded[lang][ns]=JSON.parse(await read('public/locales/'+ns+'/'+lang+'.json'));
html=html.replace('</head>','<script>PraxisI18n.initEmbedded('+JSON.stringify({namespaceList:['common','chapters/elemente-de-matematica','courses/shared',namespace],embedded}).replaceAll('</script','<\\/script')+');</script></head>');

const target='public/simulari/'+id+'/';
await build({entryPoints:['sources/'+id+'/toolkit-demo.js'],bundle:true,format:'esm',target:'es2020',outfile:'public/simulari/'+id+'/toolkit-demo.js',legalComments:'inline'});
await write(target+'THIRD-PARTY-LICENSES.txt','Pts.js 1.0.3 — Apache License 2.0\n'+await read('node_modules/pts/LICENSE')+'\n\nAnime.js 5.0.1 — MIT License\n'+await read('node_modules/animejs/LICENSE.md'));
await write(target+'index.html',html);
await write(target+'style.css',await flattenScopedCSS(css));
await write(target+'lesson.js',js);
await write('docs/imported-'+id+'.json',JSON.stringify({id,source:'sources/'+id,sha256:createHash('sha256').update(original).digest('hex'),languages:['ro','en'],activities:['teorie','animatii','exemple','exerseaza','harta'],boardWorkspaces:5},null,2)+'\n');
console.log('Imported the pi lesson with shared navigation, localization and touch/whiteboard layout.');
