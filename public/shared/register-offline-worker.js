(()=>{
 if(!('serviceWorker'in navigator)||!window.isSecureContext)return;
 const script=new URL('../sw.js',document.currentScript.src);
 navigator.serviceWorker.register(script,{scope:new URL('../',script).pathname}).catch(()=>{});
})();
