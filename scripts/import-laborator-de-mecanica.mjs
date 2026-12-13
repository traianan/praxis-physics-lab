import {createHash} from 'node:crypto';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {flattenScopedCSS} from './scoped-lesson-css.mjs';
import {labNamespaces} from './lab-registry.mjs';
import {withFavicon} from './favicon.mjs';
import {withLinkPresentation} from './link-presentation.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const id='laborator-de-mecanica';
const source=path.join(root,'sources',id);
const out=path.join(root,'public','simulari',id);
const read=async p=>readFile(path.join(source,p),'utf8');
const write=async(p,value)=>{const file=path.join(root,p);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,value);};
const html=await read('index.html');
let body=html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1];
if(!body)throw Error('Nu am găsit corpul HTML al lecției.');
body=body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<script\b[^>]*><\/script>/gi,'');
body=body.replace(/<main id="main" class="page"/,'<div id="mecanica-root"><main id="main" class="page"');
body=body.replace(/<section class="hero"[\s\S]*?<\/section>/,'').replace(/<nav class="breadcrumb"[\s\S]*?<\/nav>/,'');
body=body.replace(/<noscript>[\s\S]*?<\/noscript>/,'');
body=body.replace(/id="main" class="page"/,'id="main" class="page"');
body=body.replace(/[ \t]+(?=\r?$)/gm,'');
body += '</div>';

let css=await read('css/styles.css');
css=css.replace(/:root\b/g,':scope').replace(/(^|[,\s>+~])html(?=[\s.#:[>+~{])/gm,'$1:scope').replace(/(^|[,\s>+~])body(?=[\s.#:[>+~{])/gm,'$1:scope');
css=css.replace(/:scope\.board-mode\s+\.page/g,':scope.board-mode > #main.page')
 .replace(/:scope\.board-mode\s+\.workbench/g,':scope.board-mode .workbench')
 .replace(/:scope\.board-mode\s+\.toolbox/g,':scope.board-mode .toolbox')
 .replace(/:scope\.board-mode\s+\.inspector-col/g,':scope.board-mode .inspector-col')
 .replace(/:scope\.board-mode\s+\.scene-card/g,':scope.board-mode .scene-card');
const adaptation=`
:scope{--petrol:var(--praxis-color-petrol,#103f3b);--petrol-2:var(--praxis-color-primary,#17685f);--mint:var(--praxis-color-success-soft,#c5e8a5);--ivory:var(--praxis-color-canvas,#f7f5ee);--surface:var(--praxis-color-surface,#fffefa);--surface-2:var(--praxis-color-surface-2,#f2f5ef);--ink:var(--praxis-color-ink,#18332f);--muted:var(--praxis-color-muted,#586d63);--border:var(--praxis-color-border,#dce3dc);--border-strong:var(--praxis-color-border-strong,#c5d0c8);--focus:var(--praxis-color-focus,#297f75);font-family:var(--praxis-font-sans,"Segoe UI",Arial,sans-serif);}
#main.page{box-sizing:border-box;width:min(calc(100% - 48px),1400px);max-width:1400px;min-width:0;margin:0 auto;padding:6px 0 12px;}
.tabs-shell{display:none!important;}
.tabs{width:100%;min-width:0;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;scrollbar-color:var(--border-strong) transparent;}
.tab{flex:0 0 auto;min-height:46px;white-space:nowrap;}
.tab:focus-visible{outline:3px solid var(--focus);outline-offset:-3px;}
.workbench{grid-template-columns:minmax(176px,210px) minmax(0,1fr) minmax(290px,360px);gap:8px;align-items:start;}
.stage-col{display:flex;flex-direction:column;align-items:stretch;gap:12px;min-width:0;}
.stage-col>*{width:100%;max-width:none;min-width:0;}
.inspector-col{display:flex;flex-direction:column;align-items:stretch;gap:8px;min-width:0;}
.inspector-col>*{width:100%;max-width:none;min-width:0;}
.toolbox{grid-column:1;min-width:0;padding-bottom:8px;}
.tool-list{grid-template-columns:minmax(0,1fr);}
.tool-btn{min-width:0;min-height:56px;justify-content:flex-start;}
.toolbox .card-head{flex-direction:column;align-items:flex-start;gap:4px;padding:8px 10px 6px;}
.toolbox .card-head h2{width:100%;}
.toolbox-note{display:block;}
#scene-canvas{touch-action:none;max-height:min(65vh,680px);object-fit:contain;}
#mini-chart{max-height:180px;object-fit:contain;}
.chart-tabs button{white-space:nowrap;}
.tool-btn,.ctl,.icon-btn,.model-btn,.text-btn,.tab,.speed-control select{touch-action:manipulation;}

:scope.board-mode > #main.page{max-width:none;padding:4px 10px 10px;}
:scope.board-mode .workbench{grid-template-columns:minmax(176px,210px) minmax(0,1fr) minmax(290px,360px);}
:scope.board-mode .stage-col{display:flex;flex-direction:column;}
:scope.board-mode .inspector-col{display:flex;flex-direction:column;}
:scope.board-mode .toolbox{display:block;grid-column:1;}
:scope.board-mode .tabs-shell{margin-bottom:4px;}
:scope.board-mode .tabs{justify-content:center;}
:scope.board-mode #scene-canvas{width:100%;height:auto;max-width:100%;max-height:min(70vh,1200px);}
@media(max-width:1100px){#main.page{padding-inline:0;}.workbench{grid-template-columns:minmax(168px,188px) minmax(0,1fr);}.toolbox{grid-column:1;grid-row:1 / span 2;}.tool-list{grid-template-columns:minmax(0,1fr);}.tool-btn{min-width:0;min-height:52px;padding:4px 6px;}.stage-col{grid-column:2;grid-template-columns:1fr;}.inspector-col{grid-column:2;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:900px){.workbench{grid-template-columns:1fr;}.toolbox{grid-column:1;grid-row:auto;}.tool-list{grid-template-columns:repeat(3,minmax(0,1fr));}.stage-col,.inspector-col{grid-column:1;}.inspector-col{grid-template-columns:1fr;}.toolbox-note{display:block;}}
@media(max-width:760px){.tab{min-height:48px;padding-inline:12px;font-size:.82rem;}.tool-btn{min-height:60px;}.tool-list{grid-template-columns:repeat(3,minmax(0,1fr));}.workbench{grid-template-columns:1fr;gap:8px;}.stage-col,.inspector-col{grid-template-columns:1fr;}.board-mode .toolbox{display:block;}#main.page{width:calc(100% - 24px);padding-inline:0;}}
@media(max-width:480px){.tool-list{grid-template-columns:repeat(2,minmax(0,1fr));}.tab{font-size:.78rem;padding-inline:10px;}}
`;
const compiledCSS=await flattenScopedCSS(`@scope (#mecanica-root){${css}\n${adaptation}}\n`);
await write('public/shared/mechanics.css',compiledCSS+'\nbody[data-praxis-course="laborator-de-mecanica"]{--praxis-lesson-max-width:1400px}\nbody[data-praxis-course="laborator-de-mecanica"] .praxis-lab-intro{box-sizing:border-box;width:min(calc(100% - 48px),1400px)!important;max-width:1400px!important;margin-inline:auto!important}\nbody[data-praxis-course="laborator-de-mecanica"] .praxis-lab-nav{box-sizing:border-box;width:min(calc(100% - 48px),1400px);max-width:1400px;margin-inline:auto}\n#praxis-original > .topbar:not(.praxis-lab-header),#praxis-original > .reveal-header{display:none!important}\n#praxis-original{width:100%;max-width:none!important;margin:0 auto}\n.praxis-lab-nav{min-height:52px;margin-top:6px;margin-bottom:4px;display:flex;align-items:center;gap:10px}\n.praxis-lab-nav .tabs{display:flex;min-width:0;width:100%;height:auto;gap:4px;overflow-x:auto;align-items:center;padding:0;flex-wrap:nowrap}\n.praxis-lab-nav .tab{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:0;min-height:46px;padding:7px 12px;font-size:.84rem;white-space:nowrap}\n.praxis-lab-nav .tab svg{width:18px;height:18px;flex:none}\n.praxis-lab-nav .tab span{display:inline;font-size:inherit}\n.praxis-lab-nav>details{display:none!important}\n.praxis-course-tools{display:none!important}\n@media(max-width:760px){body[data-praxis-course="laborator-de-mecanica"] .praxis-lab-intro{width:calc(100% - 24px)!important;margin-inline:auto!important}body[data-praxis-course="laborator-de-mecanica"] .praxis-lab-nav{width:calc(100% - 24px)}.praxis-lab-nav{min-height:50px;margin-block:4px}.praxis-lab-nav .tabs{gap:4px}.praxis-lab-nav .tab{min-height:48px;padding-inline:11px;font-size:.78rem}}\nbody.board-mode .praxis-lab-nav{display:none!important}\n');
const assets=path.join(source,'assets');try{await cp(assets,path.join(out,'assets'),{recursive:true,force:true});}catch(error){if(error.code!=='ENOENT')throw error;}
for(const file of ['physics.js','presets.js','i18n.js','content.js','audio.js','render.js','charts.js','app.js']){
 let contents=await read('js/'+file);
 if(file==='app.js')contents=contents.replace("source.postMessage(payload, '*')","source.postMessage(payload, root.location.origin)");
 await write('public/simulari/'+id+'/'+file,contents);
}
const integration=`(()=>{const app=window.MecanicaI18n,root=document.getElementById('mecanica-root');if(!app||!root)return;const titles={ro:'Laboratorul de mecanică',en:'Mechanics laboratory'},subtitles={ro:'Plan înclinat, frecare, scripeți, măsurători și energie',en:'Inclined planes, friction, pulleys, measurements, and energy'};let fromPraxis=false;function syncTitle(){const lang=window.PraxisI18n?.language||'ro',value=titles[lang];for(const title of document.querySelectorAll('.praxis-lab-header strong,h1'))if(title.textContent!==value)title.textContent=value;const subtitle=document.querySelector('h1#praxis-lesson-title + p');if(subtitle&&subtitle.textContent!==subtitles[lang])subtitle.textContent=subtitles[lang];}function syncFromPraxis(){const lang=window.PraxisI18n?.language;if(lang&&app.getLang()!==lang){fromPraxis=true;app.setLang(lang);fromPraxis=false;}syncTitle();}app.onChange(lang=>{if(!fromPraxis&&window.PraxisI18n?.language!==lang)window.PraxisI18n.setLanguage(lang);syncTitle();});window.addEventListener('praxis-language-change',syncFromPraxis);syncFromPraxis();new MutationObserver(()=>{const classes=document.body.className;if(root.className!==classes)root.className=classes;syncTitle();}).observe(document.body,{attributes:true,attributeFilter:['class']});window.addEventListener('praxis-lab-header-ready',syncTitle);window.addEventListener('praxis-language-change',syncTitle);window.addEventListener('load',syncTitle,{once:true});})();`;
const integrationControls=`(()=>{const app=window.MecanicaI18n;if(!app)return;const labels={ro:{lab:'Laborator',theory:'Teorie',charts:'Grafice în timp real',exercises:'Exerciții practice',problems:'Probleme rezolvate',quiz:'Evaluare'},en:{lab:'Lab',theory:'Theory',charts:'Live charts',exercises:'Practice',problems:'Solved problems',quiz:'Assessment'}};function sync(){const lang=app.getLang(),section=document.querySelector('.praxis-lab-nav select');if(section)for(const option of section.options)if(labels[lang][option.value])option.textContent=labels[lang][option.value];const speed=document.getElementById('speed-select');if(speed)for(const option of speed.options)if(option.value==='0.5')option.textContent=lang==='en'?'0.5×':'0,5×';}app.onChange(sync);window.addEventListener('praxis-lab-header-ready',sync);window.addEventListener('praxis-language-change',sync);sync();})();`;
await write('public/simulari/'+id+'/integration.js',integration+'\n'+integrationControls+'\n');
const uiMessages={ro:{'course.title':'Laboratorul de mecanică'},en:{'course.title':'Mechanics laboratory'}};
for(const lang of ['ro','en'])await write('public/locales/courses/'+id+'/ui/'+lang+'.json',JSON.stringify({locale:lang,namespace:'courses/'+id+'/ui',messages:uiMessages[lang]},null,2)+'\n');
const ns=await labNamespaces(id),embedded={ro:{},en:{}};
for(const lang of ['ro','en'])for(const name of ns){embedded[lang][name]=JSON.parse(await readFile(path.join(root,'public/locales',name,lang+'.json'),'utf8'));}
const styles=['design-system/tokens.css','design-system/components.css','design-system/lab-layout.css','design-system/laboratory.css','design-system/compact.css','shared/course.css','shared/mechanics.css'];
const scripts=['sound.js','lab-header.js','canvas-resolution.js','canvas-typography.js','scientific-colors.js','touch-interaction.js','course-localization.js','whiteboard.js'];
const criticalStyle='<style>body[data-praxis-course="'+id+'"] .praxis-lab-intro{box-sizing:border-box;width:min(calc(100% - 48px),1400px)!important;max-width:1400px!important;margin-inline:auto!important}@media(max-width:760px){body[data-praxis-course="'+id+'"] .praxis-lab-intro{width:calc(100% - 24px)!important}}</style>';
const head=criticalStyle+styles.map(file=>'<link rel="stylesheet" href="../../'+file+'">').join('')+'<script src="../../shared/i18n.js"></script><script>PraxisI18n.initEmbedded('+JSON.stringify({namespaceList:ns,embedded}).replaceAll('</script','<\\/script')+');</script>'+scripts.map(file=>'<script src="../../shared/'+file+'"></script>').join('');
const scriptTags=['physics.js','presets.js','i18n.js','content.js','audio.js','render.js','charts.js','app.js','integration.js'].map(file=>'<script src="./'+file+'"></script>').join('');
const page='<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="description" content="Laborator interactiv de mecanică: planuri înclinate, frecare, scripeți, energie și grafice."><title>Laboratorul de mecanică — Praxis Science Lab</title>'+head+'</head><body data-praxis-course="'+id+'" data-praxis-laboratory="true"><div id="praxis-original">'+body+'</div>'+scriptTags+'<script src="../../shared/course.js" data-course="'+id+'" data-title="Laboratorul de mecanică" data-subtitle="Plan înclinat, frecare, scripeți, măsurători și energie"></script></body></html>';
await write('public/simulari/'+id+'/index.html',withFavicon(withLinkPresentation(page)));
const sourceFiles=[];
async function walk(dir){for(const entry of await (await import('node:fs/promises')).readdir(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory())await walk(full);else sourceFiles.push(path.relative(source,full).replaceAll('\\','/'));}}
await walk(source);sourceFiles.sort();const hash=createHash('sha256');for(const file of sourceFiles){hash.update(file+'\0');hash.update(await readFile(path.join(source,file)));hash.update('\0');}
await write('docs/imported-laborator-de-mecanica.json',JSON.stringify({id,source:'sources/laborator-de-mecanica/',sourceFiles:sourceFiles.length,sha256:hash.digest('hex'),adaptations:['Integrated under the shared Praxis header, language selector, course navigation, touch interaction and whiteboard mode','Original six lessons tabs, Newtonian model, local preferences and RO/EN lesson content retained','Lesson styles compiled into isolated selectors for older classroom-board browsers','Outbound parent messaging restricted to the same origin']},null,2)+'\n');
console.log('Import generat pentru '+id+' ('+sourceFiles.length+' fișiere sursă).');
