// Intro: the Talla website's loader. It plays for 1.7 seconds, then fades; a tap or scroll skips it.
// Coming back from one of the inner pages there is no intro at all (see the script in <head>).
document.documentElement.classList.add('js');
const loader = document.querySelector('.loader');
if (loader && document.documentElement.classList.contains('no-intro')) {
  loader.remove();
  document.documentElement.classList.add('ready');
} else if (!loader) {
  document.documentElement.classList.add('ready');
} else {
  const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gone = false;
  const close = () => {
    if (gone) return;
    gone = true;
    loader.classList.add('out');
    document.documentElement.classList.remove('is-loading');
    document.documentElement.classList.add('ready');
    setTimeout(() => loader.remove(), 500);
  };
  setTimeout(close, quick ? 300 : 1700);
  ['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, close, { once: true, passive: true }));
}

// Lower sections fade up as they come into view.
const io = new IntersectionObserver((entries) => {
  // anything already scrolled past counts as seen, so nothing above the screen stays hidden
  entries.forEach((e) => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -35px 0px' });
const watch = () => document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
if (document.documentElement.classList.contains('no-intro')) {
  // Back from an inner page: what is on screen (or above it) is simply there, with no replay.
  // Sections further down still fade up as the visitor scrolls to them.
  const root = document.documentElement;
  root.classList.add('settle');
  const start = () => {
    document.querySelectorAll('.reveal').forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); });
    watch();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('settle')));
  };
  // wait for the page (and the scroll position the browser restores) before deciding what is on screen
  if (document.readyState === 'complete') setTimeout(start, 60);
  else addEventListener('load', () => setTimeout(start, 60));
} else {
  watch();
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Banner carousel: changes by itself; also tap a side banner, swipe, or use the arrow keys.
const hero = document.querySelector('.hero');
const slides = [...hero.querySelectorAll('.slide')]; // in order: current, next, previous
let current = 0;
let lastChange = performance.now();

function show(index) {
  current = (index + slides.length) % slides.length;
  lastChange = performance.now();
  slides.forEach((slide, i) => {
    const offset = (i - current + slides.length) % slides.length;
    slide.dataset.pos = offset === 0 ? 'center' : offset === 1 ? 'right' : offset === slides.length - 1 ? 'left' : 'hidden';
  });
}

// Next banner every 5 seconds, held while someone is pointing at it or tabbing through it.
let held = false;
hero.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
hero.addEventListener('pointerleave', () => { held = false; lastChange = performance.now(); });
setInterval(() => {
  const busy = held || startX !== null || document.hidden || calm.matches || hero.querySelector(':focus-visible');
  if (busy) lastChange = performance.now();
  else if (performance.now() - lastChange >= 5000) show(current + 1);
}, 250);

let startX = null;
let swiped = false;
hero.addEventListener('pointerdown', (e) => { startX = e.clientX; swiped = false; });
window.addEventListener('pointerup', (e) => {
  if (startX === null) return;
  const dx = e.clientX - startX;
  startX = null;
  if (Math.abs(dx) > 30) {
    swiped = true;
    show(current + (dx < 0 ? 1 : -1));
  }
});
window.addEventListener('pointercancel', () => { startX = null; });
hero.addEventListener('click', (e) => {
  if (swiped) { swiped = false; return; }
  if (e.detail === 0) { // Enter or Space on a focused banner
    show(slides.indexOf(e.target.closest('.slide')));
    return;
  }
  // Go by the side that was tapped, since banners may still be sliding.
  const box = hero.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width;
  if (x > 400 / 440) show(current + 1);
  else if (x < 40 / 440) show(current - 1);
});
hero.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') show(current + 1);
  if (e.key === 'ArrowLeft') show(current - 1);
});

// Promises wheel: medallions travel along an arc, one step at a time (as on the Talla website).
const wheel = document.querySelector('[data-wheel]');
if (wheel) {
  const list = wheel.querySelector('ul');
  // each icon can draw itself: every stroke is measured as one unit long
  list.querySelectorAll('.pr-ic svg *').forEach((s) => s.setAttribute('pathLength', '1'));
  [...list.children].forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); list.append(c); });
  const items = [...list.children];
  const STEP = 20;
  const span = items.length * STEP;
  const where = (i, o) => ((i * STEP + o) % span + span) % span - span / 2;
  let off = 0, target = 0, last = performance.now(), stepAt = last, paused = false, front = -1;
  const draw = () => {
    const R = 400 * (items[0].offsetWidth / 136); // the arc grows with the medallions (each is 136 design pixels wide)
    items.forEach((li, i) => {
      const a = where(i, off);
      const r = a * Math.PI / 180;
      const k = Math.max(0, 1 - Math.abs(a) / STEP); // 1 in the middle, 0 at the neighbours
      li.style.transform = `translate(${(R * Math.sin(r)).toFixed(1)}px, ${(R * (1 - Math.cos(r))).toFixed(1)}px) rotate(${(a * .35).toFixed(2)}deg) scale(${(.84 + .3 * k).toFixed(3)})`;
      li.style.opacity = (Math.max(0, Math.min(1, (32 - Math.abs(a)) / 18)) * (.6 + .4 * k)).toFixed(3);
      li.style.setProperty('--k', k.toFixed(3));
    });
  };
  // the promise in the middle is "on": its icon draws, its label turns gold
  const mark = () => {
    const now = items.findIndex((li, i) => Math.abs(where(i, target)) < 1);
    if (now === front) return;
    front = now;
    items.forEach((li, i) => li.classList.toggle('on', i === now));
  };
  const step = (dir, t) => { target += dir * STEP; stepAt = t; mark(); };
  const tick = (t) => {
    const dt = t - last; last = t;
    if (!paused && t - stepAt > 2400) step(-1, t);
    off += (target - off) * Math.min(1, dt / 260);
    draw();
    requestAnimationFrame(tick);
  };
  wheel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') paused = true; });
  wheel.addEventListener('pointerleave', () => { paused = false; });
  // a sideways swipe turns the wheel by one promise
  let downX = null;
  wheel.addEventListener('pointerdown', (e) => { downX = e.clientX; });
  wheel.addEventListener('pointerup', (e) => {
    if (downX === null) return;
    const dx = e.clientX - downX; downX = null;
    if (Math.abs(dx) > 24) step(dx > 0 ? 1 : -1, performance.now());
  });
  wheel.addEventListener('pointercancel', () => { downX = null; });
  draw();
  mark();
  if (!calm.matches) requestAnimationFrame(tick);
}

// Category cards: drift left forever, and follow the finger or mouse when dragged.
const cards = document.querySelector('.cards');
const track = cards.querySelector('.track');
const originals = [...track.children];
const LOOP = originals.length * 190; // card 180 + gap 10, in design pixels
const DRIFT = 24; // design pixels per second

originals.forEach((card) => {
  const copy = card.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.tabIndex = -1;
  track.append(copy);
});
cards.classList.add('moving');

let offset = 0;
let speed = 0;
let hovering = false;
let drag = null;
let dragged = false;
let last = performance.now();
const unit = () => cards.clientWidth / 440;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!drag) {
    const rest = hovering || calm.matches || cards.querySelector(':focus-visible') ? 0 : DRIFT;
    speed += (rest - speed) * Math.min(1, dt * 3); // eases a flick back into the drift
    offset += speed * dt;
  }
  offset = ((offset % LOOP) + LOOP) % LOOP;
  track.style.transform = `translate3d(${-offset * unit()}px, 0, 0)`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

cards.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
cards.addEventListener('pointerleave', () => { hovering = false; });
cards.addEventListener('pointerdown', (e) => {
  dragged = false;
  if (e.button === 0) drag = { id: e.pointerId, startX: e.clientX, x: e.clientX, time: e.timeStamp };
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (Math.abs(e.clientX - drag.startX) > 10) dragged = true; // a finger never lands perfectly still: a small wobble is still a tap
  if (!dragged) return;
  const moved = (drag.x - e.clientX) / unit();
  const seconds = Math.max((e.timeStamp - drag.time) / 1000, 0.008);
  offset += moved;
  speed = Math.max(-1500, Math.min(1500, moved / seconds));
  drag.x = e.clientX;
  drag.time = e.timeStamp;
});
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!dragged || e.timeStamp - drag.time > 100) speed = 0;
    drag = null;
  });
}
cards.addEventListener('dragstart', (e) => e.preventDefault());
cards.addEventListener('click', (e) => { if (dragged) e.preventDefault(); }, true);
cards.addEventListener('focusin', (e) => {
  const i = originals.indexOf(e.target);
  if (i >= 0 && e.target.matches(':focus-visible')) offset = i * 190;
  cards.scrollLeft = 0;
});

// Links without an address yet should not jump to the top of the page.
document.addEventListener('click', (e) => {
  if (e.target.closest('a[href="#"]')) e.preventDefault();
});

// Store badges glide slowly from side to side; a finger can drag them, and they rest a moment after.
const storeRow = document.querySelector('.stores');
const storeTrack = storeRow && storeRow.querySelector('.stores-track');
if (storeTrack) {
  const WIDTH = 645; // design width of the six badges at their 1.06 scale, with a margin at each end
  let x = 0, dir = 1, prev = performance.now(), restUntil = performance.now() + 4000, grab = null, moved = false;
  const max = () => Math.max(0, WIDTH - 440);
  const step = (now) => {
    const dt = Math.min((now - prev) / 1000, 0.1);
    prev = now;
    if (!grab && now > restUntil && !calm.matches && !document.hidden) {
      x += dir * 14 * dt;
      if (x >= max() || x <= 0) { x = Math.min(max(), Math.max(0, x)); dir = -dir; restUntil = now + 2200; }
    }
    storeTrack.style.transform = `translate3d(${-x * unit()}px, 0, 0)`;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  storeRow.addEventListener('pointerdown', (e) => { grab = { id: e.pointerId, x: e.clientX, from: e.clientX }; moved = false; });
  window.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const dx = (grab.x - e.clientX) / unit();
    if (Math.abs(e.clientX - grab.from) > 10) moved = true; // a small wobble is still a tap
    x = Math.min(max(), Math.max(0, x + dx));
    grab.x = e.clientX;
  });
  ['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, () => { if (grab) { grab = null; restUntil = performance.now() + 3000; } }));
  storeRow.addEventListener('click', (e) => { if (moved) e.preventDefault(); }, true);
  storeRow.addEventListener('dragstart', (e) => e.preventDefault());
}

// Share this card: the phone's own share sheet where it exists, otherwise copy the link.
const shareBtn = document.querySelector('.share');
const toastEl = document.querySelector('.toast');
let toastTimer = 0;
const toast = (text) => {
  if (!toastEl) return;
  toastEl.textContent = text;
  toastEl.hidden = false;
  requestAnimationFrame(() => toastEl.classList.add('on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.classList.remove('on'); setTimeout(() => { toastEl.hidden = true; }, 300); }, 2200);
};
if (shareBtn) {
  shareBtn.addEventListener('click', async () => {
    const url = location.origin + location.pathname.replace(/index\.html$/, '');
    const data = { title: 'Talla Jewellers | Smart OneLink', text: 'Talla Jewellers. Fine jewellery & diamonds since 1960. Shop online, find your nearest showroom, call us, follow us and review us, all in one link.', url };
    if (navigator.share) {
      try { await navigator.share(data); } catch (e) { /* the visitor closed the sheet */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied');
    } catch (e) {
      // very old browsers: select-and-copy through a hidden field
      const f = document.createElement('textarea');
      f.value = url; f.setAttribute('readonly', ''); f.style.cssText = 'position:fixed;opacity:0';
      document.body.append(f); f.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { /* blocked */ }
      f.remove();
      toast(ok ? 'Link copied' : url);
    }
  });
}
