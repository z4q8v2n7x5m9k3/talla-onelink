// Shared by the Showrooms and Reviews pages: find where the visitor is and put the closest showroom first.
// The position is remembered for this visit only, so the second page does not have to ask again.
window.TallaNear = (() => {
  const KEY = 'talla-pos';
  const km = (a, b, c, d) => {
    const r = (x) => x * Math.PI / 180;
    const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
    return 12742 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  };
  const ask = (opts) => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, opts));
  const supported = () => !!navigator.geolocation && window.isSecureContext;

  // a position found in the last 15 minutes of this visit
  const remembered = () => {
    try {
      const p = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      return p && Date.now() - p.t < 900000 ? p : null;
    } catch (e) { return null; }
  };

  // Resolves with { lat, lng }. Rejects with the browser's error (code 1 = the visitor said no).
  const find = async () => {
    let pos;
    try {
      // quick answer first (network / last known position), which is plenty to tell showrooms apart
      pos = await ask({ enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
    } catch (e) {
      if (e.code === 1) throw e;
      // no quick answer: ask the GPS and give it longer
      pos = await ask({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    }
    const p = { lat: pos.coords.latitude, lng: pos.coords.longitude, t: Date.now() };
    try { sessionStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* private mode */ }
    return p;
  };

  // true if the visitor has already allowed location for this site
  const allowed = async () => {
    try { return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'; } catch (e) { return false; }
  };

  // Reorder the cards in `list` (each has data-lat / data-lng and a .store-near line). Returns the nearest card.
  const sort = (list, p) => {
    const cards = [...list.children].map((el) => ({ el, d: km(p.lat, p.lng, +el.dataset.lat, +el.dataset.lng) }));
    cards.sort((x, y) => x.d - y.d).forEach(({ el, d }, i) => {
      const tag = el.querySelector('.store-near');
      if (tag) {
        tag.hidden = false;
        tag.textContent = (i === 0 ? 'Nearest to you \u00b7 ' : '') + (d < 100 ? d.toFixed(1) : Math.round(d)) + ' km';
      }
      el.classList.toggle('is-near', i === 0);
      el.style.animation = 'none';
      list.append(el);
    });
    return list.firstElementChild;
  };

  // run `fn` once the page is really on screen (a page loaded ahead of time must wait)
  const whenShown = (fn) => {
    if (document.prerendering) document.addEventListener('prerenderingchange', fn, { once: true });
    else fn();
  };

  return { supported, remembered, find, allowed, sort, whenShown };
})();
