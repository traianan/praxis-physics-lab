(() => {
  const root = document.getElementById('root');
  if (!root) return;

  const makeScrollableRegionsFocusable = () => {
    for (const element of root.querySelectorAll('*')) {
      const style = getComputedStyle(element);
      const scrollsX = ['auto', 'scroll', 'overlay'].includes(style.overflowX) && element.scrollWidth > element.clientWidth + 1;
      const scrollsY = ['auto', 'scroll', 'overlay'].includes(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
      if ((scrollsX || scrollsY) && element.tabIndex < 0) element.tabIndex = 0;
    }
  };

  const observer = new MutationObserver(makeScrollableRegionsFocusable);
  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'open'] });
  window.addEventListener('resize', makeScrollableRegionsFocusable);
  makeScrollableRegionsFocusable();
  document.fonts?.ready.then(makeScrollableRegionsFocusable);
})();
