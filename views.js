// Showrooms and Reviews open on top of the card, with no page load.
// Once the card has settled, both pages are loaded quietly behind it, so a tap only has to show them.
// Until they are ready (or on a data-saving connection) the links open the pages the ordinary way.
window.TallaViews = (() => {
  const PAGES = { stores: 'stores.html', reviews: 'reviews.html' };
  const TITLES = { stores: 'Our Showrooms', reviews: 'Customer Reviews' };
  const root = document.documentElement;
  const frames = {};
  let open = null; // the page on screen, if any
  let homeY = 0;
  let rest = 0;

  const ready = (name) => !!(frames[name] && frames[name].dataset.ready);

  const show = (name, o, animate) => {
    const f = frames[name];
    if (open && open !== name) hide(false);
    if (!open) homeY = scrollY;
    open = name;
    try { f.contentWindow.TallaPage.enter(o || {}); } catch (e) { /* the page will show as it was */ }
    f.classList.toggle('no-anim', !animate);
    f.classList.add('is-open');
    f.removeAttribute('aria-hidden');
    f.tabIndex = 0;
    root.classList.add('view-open');
    // once the page covers the card, stop drawing the card behind it
    clearTimeout(rest);
    rest = setTimeout(() => root.classList.add('view-rest'), animate ? 220 : 0);
    try { f.focus({ preventScroll: true }); } catch (e) { /* older browsers */ }
  };

  const hide = (animate) => {
    const f = frames[open];
    if (!f) return;
    clearTimeout(rest);
    root.classList.remove('view-rest', 'view-open');
    f.classList.toggle('no-anim', !animate);
    f.classList.remove('is-open');
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    open = null;
    if (Math.abs(scrollY - homeY) > 2) scrollTo(0, homeY);
  };

  // the page's own Back button
  const close = () => {
    if (!open) return;
    hide(true);
    if (history.state && history.state.view) history.back();
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const m = /^(stores|reviews)\.html(\?[^#]*)?(#.*)?$/.exec(a.getAttribute('href'));
    if (!m || !ready(m[1])) return;
    e.preventDefault();
    const o = { view: m[1], near: /[?&]near\b/.test(m[2] || ''), id: (m[3] || '').slice(1) };
    history.pushState(o, '');
    show(m[1], o, true);
  });

  // the phone's Back and Forward
  addEventListener('popstate', (e) => {
    const s = e.state;
    if (s && s.view && ready(s.view)) show(s.view, s, false);
    else if (open) hide(false);
  });

  const build = (name) => {
    const f = document.createElement('iframe');
    f.className = 'view';
    f.title = TITLES[name];
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.addEventListener('load', () => {
      try { if (f.contentWindow.TallaPage) f.dataset.ready = '1'; } catch (e) { return; }
      // returning to the card from another site while a page was open: put it back
      const s = history.state;
      if (f.dataset.ready && !open && s && s.view === name) show(name, s, false);
    });
    f.src = PAGES[name];
    document.body.append(f);
    frames[name] = f;
  };

  const start = () => {
    const conn = navigator.connection;
    if (conn && conn.saveData) return;
    build('stores');
    setTimeout(() => build('reviews'), 200);
  };
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 300);
  // let the opening animation finish first
  const wait = root.classList.contains('is-loading') ? Math.max(0, 1900 - performance.now()) : 150;
  const go = () => setTimeout(() => idle(start), wait);
  if (document.readyState === 'complete') go(); else addEventListener('load', go);

  return { close, ready };
})();
