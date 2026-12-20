/* Runs before application scripts: optional persistence requires explicit consent. */
(() => {
 if(window.PraxisPrivacy)return;
 const key='praxis-privacy-choice-v1',duration=180*24*60*60*1000,memory=new Map();
 const essentialKeys=new Set(['praxis-language']);
 const preferenceKeys=new Set(['praxis-sound-enabled','praxis-sound','praxis-course-colors','praxis-course-text-size','praxis-course-touch','praxis-library-board','praxis-library-board-scale','praxis-optica-board-scale','praxis-waves-volume','mr-theme','mr-sound','stare15.sound','termo14.sound','unde-mecanice-dark','ohm-theme','ohm-board','cv-offline','praxis-site-header-hidden','bohr_app_display_settings_v1','pe-puterea-electrica-v1','ftg_prefs','lmBoard','lmZoom','praxis_ac_unit_system','praxis_ac_tour_completed','praxis_ac_playback_speed','praxis_ac_dark_mode','chitara_acustica_virtuala_prefs_v1','chitara_acustica_virtuala_tour_done_v1','praxis-knowledge-graph-progress','seasons_lab_prefs_v1']);
 const preferencePrefixes=['coarde-tuburi:','praxis-pref-'];
 const isPreference=name=>preferenceKeys.has(name)||preferencePrefixes.some(prefix=>name.startsWith(prefix));
 const root=new URL('../',document.currentScript.src),url=path=>new URL(path,root).href;
 let storage=null,choice=null,previousFocus=null;
 const native={get:Storage.prototype.getItem,set:Storage.prototype.setItem,remove:Storage.prototype.removeItem};
 try{storage=window.localStorage;const saved=JSON.parse(native.get.call(storage,key)||'null');if(saved?.version===1&&['accepted','necessary'].includes(saved.value)&&Date.now()-saved.time>=0&&Date.now()-saved.time<duration)choice=saved.value;}catch{}
 const offline=location.protocol==='file:';
 if(storage){
  Storage.prototype.getItem=function(name){name=String(name);if(this!==storage)return native.get.call(this,name);if(name===key)return native.get.call(this,name);if(memory.has(name))return memory.get(name);if(essentialKeys.has(name))return native.get.call(storage,name);return choice==='accepted'&&isPreference(name)?native.get.call(storage,name):null;};
  Storage.prototype.setItem=function(name,value){name=String(name);value=String(value);if(this!==storage)return native.set.call(this,name,value);if(name===key)return;if(essentialKeys.has(name)){try{native.set.call(storage,name,value);}catch{memory.set(name,value);}return;}memory.set(name,value);if(choice==='accepted'&&isPreference(name))try{native.set.call(storage,name,value);}catch{}};
  Storage.prototype.removeItem=function(name){name=String(name);if(this!==storage)return native.remove.call(this,name);memory.delete(name);if(name!==key)try{native.remove.call(this,name);}catch{}};
 }
 const copy={ro:{about:'Despre',contact:'Contact',terms:'Termeni și condiții',privacy:'Confidențialitate și cookies',settings:'Setări cookies',heading:'Cookies și preferințe',text:'Limba aleasă se memorează pentru funcționarea interfeței. Putem memora pe acest dispozitiv și preferințele opționale pentru sunet și afișare? Aplicația funcționează și dacă refuzi. Nu folosim cookies de publicitate sau analiză. Alegerea ta este memorată timp de 180 de zile.',accept:'Accept preferințele',reject:'Doar necesare',more:'Detalii despre confidențialitate'},en:{about:'About',contact:'Contact',terms:'Terms and conditions',privacy:'Privacy and cookies',settings:'Cookie settings',heading:'Cookies and preferences',text:'Your selected language is stored so the interface works as chosen. May we also remember optional sound and display preferences on this device? The app works if you decline. We do not use advertising or analytics cookies. Your choice is remembered for 180 days.',accept:'Accept preferences',reject:'Necessary only',more:'Privacy details'}};
 const language=()=>window.PraxisI18n?.language||document.documentElement.lang||'ro';
 let banner,footer;
 function render(){
  const text=copy[language()==='en'?'en':'ro'];
  if(footer)footer.innerHTML=`<a href="${url('despre/')}">${text.about}</a><a href="${url('contact/')}">${text.contact}</a><a href="${url('termeni/')}">${text.terms}</a><a href="${url('confidentialitate/')}">${text.privacy}</a><button type="button" data-cookie-settings>${text.settings}</button>`;
  if(banner)banner.innerHTML=`<h2 id="privacy-heading">${text.heading}</h2><p>${text.text}</p><div class="privacy-actions"><button type="button" data-privacy-choice="necessary">${text.reject}</button><button type="button" data-privacy-choice="accepted">${text.accept}</button><a href="${url('confidentialitate/')}">${text.more}</a></div>`;
 }
 function show(){if(!banner)return;previousFocus=document.activeElement;render();if(!banner.open)banner.showModal();banner.querySelector('button')?.focus();}
 function save(value){
  choice=value;
  if(storage)try{
   native.set.call(storage,key,JSON.stringify({version:1,value,time:Date.now()}));
   for(const name of preferenceKeys){if(value==='necessary')native.remove.call(storage,name);else if(memory.has(name))native.set.call(storage,name,memory.get(name));}
    for(const [name,preference] of memory){if(!isPreference(name))continue;if(value==='necessary'){memory.delete(name);native.remove.call(storage,name);}else native.set.call(storage,name,preference);}
   if(value==='necessary')for(const name of Object.keys(storage))if(preferencePrefixes.some(prefix=>name.startsWith(prefix)))native.remove.call(storage,name);
   if(value==='necessary')for(const name of ['praxis_ac_measurements','praxis_ac_experiment_notes','praxis_ac_quiz','chitara_physics_challenges_v1'])native.remove.call(storage,name);
   // Imported lesson histories are no longer persisted, including legacy values.
   for(const name of ['mr-probleme','mr-test-lim','mr-teste'])native.remove.call(storage,name);
  }catch{}
  if(banner.open)banner.close();
  if(previousFocus?.isConnected&&previousFocus!==document.body)previousFocus.focus();
  window.dispatchEvent(new CustomEvent('praxis-privacy-change',{detail:{preferences:value==='accepted'}}));
 }
 window.PraxisPrivacy={open:show,get preferencesAllowed(){return choice==='accepted';}};
 document.addEventListener('click',event=>{if(event.target.closest('[data-cookie-settings]')){event.preventDefault();show();}const button=event.target.closest('[data-privacy-choice]');if(button)save(button.dataset.privacyChoice);});
 window.addEventListener('praxis-language-change',render);
 window.addEventListener('storage',event=>{if(event.key===key)location.reload();});
 document.addEventListener('DOMContentLoaded',()=>{
  footer=document.createElement('nav');footer.className='site-info-links';footer.dataset.noI18n='';footer.setAttribute('aria-label','Praxis Science Lab');
  (document.querySelector('.page-footer')||document.body).append(footer);
  if(!offline){banner=document.createElement('dialog');banner.className='privacy-banner';banner.dataset.noI18n='';banner.setAttribute('aria-labelledby','privacy-heading');banner.addEventListener('cancel',event=>event.preventDefault());document.body.append(banner);if(!choice)show();}
  render();
 });
})();
