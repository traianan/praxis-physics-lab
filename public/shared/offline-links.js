(()=>{
 const script=document.currentScript;
 const asset=script?.dataset.asset;
 const repository=script?.dataset.repository;
 const tag=script?.dataset.release;
 if(!asset||!repository||!tag)return;
 const target=`https://github.com/${repository}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(asset)}`;
 const selector='a[data-offline-download],a[href$=".zip"]';
 const update=root=>{
  if(root instanceof HTMLAnchorElement&&root.matches(selector))root.href=target;
  root.querySelectorAll?.(selector).forEach(link=>{link.href=target;});
 };
 update(document);
 new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===Node.ELEMENT_NODE)update(node);}))).observe(document.documentElement,{childList:true,subtree:true});
})();
