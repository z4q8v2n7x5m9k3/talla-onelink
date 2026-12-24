// Moving between the Talla pages.
// Going in: a short plum veil with the gold monogram, then the page opens.
// Going back: straight to where the visitor was, with no intro and no veil.
(() => {
  const root = document.documentElement;
  const inner = /^(stores|reviews|book)\.html(#.*)?$/;
  const key = 'talla-y:' + location.pathname;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    e.preventDefault();
    try { sessionStorage.setItem(key, String(Math.round(scrollY))); } catch (err) { /* private mode */ }
    root.classList.add('leaving');
    setTimeout(() => { location.href = a.href; }, calm ? 0 : 420);
  });

  // A page restored from the back/forward cache must not still be wearing the veil.
  addEventListener('pageshow', () => root.classList.remove('leaving'));

  // If the browser reloads the page on "back", put the visitor where they were.
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') {
    let y = NaN;
    try { y = Number(sessionStorage.getItem(key)); } catch (err) { /* private mode */ }
    if (y > 0) addEventListener('load', () => { if (Math.abs(scrollY - y) > 4) scrollTo(0, y); });
  }
})();
