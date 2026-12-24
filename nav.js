// Moving between the Talla pages. Nothing here waits: a tap opens the page at once.
// Going back returns the visitor to exactly where they were.
(() => {
  const inner = /^(stores|reviews|book)\.html([?#].*)?$/;
  const key = 'talla-y:' + location.pathname;
  const cameFromHere = () => {
    try { return !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { return false; }
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.classList.contains('back')) {
      // the page we came from is still in history: return to it exactly as it was left
      if (cameFromHere() && history.length > 1) { e.preventDefault(); history.back(); }
      return;
    }
    if (!inner.test(a.getAttribute('href'))) return;
    // remember the scroll position, then let the link open normally
    try { sessionStorage.setItem(key, String(Math.round(scrollY))); } catch (err) { /* private mode */ }
  });

  // If the browser reloads the page on "back", put the visitor where they were.
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') {
    let y = NaN;
    try { y = Number(sessionStorage.getItem(key)); } catch (err) { /* private mode */ }
    if (y > 0) addEventListener('load', () => { if (Math.abs(scrollY - y) > 4) scrollTo(0, y); });
  }

  // Once this page has settled, fetch what the other pages need, so they open instantly.
  // (Browsers that prerender do this themselves; this covers the ones that do not.)
  const warm = () => {
    const home = !/(stores|reviews|book)\.html$/.test(location.pathname);
    const list = home
      ? ['stores.html?near', 'stores.html', 'reviews.html', 'page.css', 'near.js', 'assets/pages/showroom-wide.webp',
        'assets/pages/badge-gandhi-nagar.webp', 'assets/pages/badge-lakhdata-bazar.webp', 'assets/pages/badge-janipur.webp',
        'assets/pages/badge-udhampur.webp', 'assets/pages/badge-akhnoor.webp', 'assets/pages/badge-kathua.webp']
      : ['index.html', 'style.css', 'script.js'];
    const conn = navigator.connection;
    if (conn && conn.saveData) return;
    list.forEach((u) => { try { fetch(u, { credentials: 'same-origin' }).catch(() => {}); } catch (e) { /* offline */ } });
  };
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 600));
  if (document.readyState === 'complete') idle(warm);
  else addEventListener('load', () => idle(warm));
})();
