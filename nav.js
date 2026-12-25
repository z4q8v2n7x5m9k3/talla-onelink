// Moving between the Talla pages. Nothing here waits: a tap opens the page at once.
// Going back returns the visitor to exactly where they were.
(() => {
  const inner = /^(stores|reviews|book)\.html([?#].*)?$/;
  const key = 'talla-y:' + location.pathname;
  // held ready inside the card (views.js)? Then the card shows and hides this page; nothing is loaded.
  let host = null;
  try { if (window.self !== window.top && window.parent.TallaViews) host = window.parent.TallaViews; } catch (e) { /* another site's frame */ }
  const cameFromHere = () => {
    try { return !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { return false; }
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.classList.contains('back')) {
      if (host) { e.preventDefault(); host.close(); return; }
      // the page we came from is still in history: return to it exactly as it was left
      if (cameFromHere() && history.length > 1) { e.preventDefault(); history.back(); }
      return;
    }
    if (host || !inner.test(a.getAttribute('href'))) return;
    // remember the scroll position, then let the link open normally
    try { sessionStorage.setItem(key, String(Math.round(scrollY))); } catch (err) { /* private mode */ }
  });

  if (host) {
    document.documentElement.classList.add('framed');
    // links to Google, the phone dialler and so on leave the card, not just this page
    const base = document.createElement('base');
    base.target = '_top';
    document.head.append(base);
    // have every picture decoded before the page is first shown
    document.querySelectorAll('img').forEach((i) => { if (i.decode) i.decode().catch(() => {}); });
    window.TallaPage = {
      // called each time the card shows this page: o.id = the showroom that was tapped, o.near = "Nearest Store"
      enter(o) {
        o = o || {};
        document.querySelectorAll('.is-target').forEach((el) => el.classList.remove('is-target'));
        dispatchEvent(new CustomEvent('talla:enter', { detail: o }));
        const el = o.id ? document.getElementById(o.id) : null;
        if (el) el.classList.add('is-target');
        scrollTo(0, el ? Math.max(0, el.getBoundingClientRect().top + scrollY - 16) : 0);
      },
    };
    return;
  }

  // If the browser reloads the page on "back", put the visitor where they were.
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') {
    let y = NaN;
    try { y = Number(sessionStorage.getItem(key)); } catch (err) { /* private mode */ }
    if (y > 0) addEventListener('load', () => { if (Math.abs(scrollY - y) > 4) scrollTo(0, y); });
  }

  // Once this page has settled, fetch what the card needs, so going back to it is instant.
  const warm = () => {
    const home = !/(stores|reviews|book)\.html$/.test(location.pathname);
    const list = home
      ? [] // the card loads its two pages itself (views.js)
      : ['index.html', 'style.css', 'script.js'];
    const conn = navigator.connection;
    if (conn && conn.saveData) return;
    list.forEach((u) => { try { fetch(u, { credentials: 'same-origin' }).catch(() => {}); } catch (e) { /* offline */ } });
  };
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 600));
  if (document.readyState === 'complete') idle(warm);
  else addEventListener('load', () => idle(warm));
})();
