// Every tap is answered at once: the thing pressed dims under the finger, and a link that leaves for
// another site shows a thin gold line and "Opening…" until that site takes over.
(() => {
  const css = document.createElement('style');
  css.textContent = `
a.tap, button.tap { opacity: .7 !important; transition: opacity .04s linear !important; }
.tap-bar { position: fixed; left: 0; top: 0; z-index: 95; width: 100%; height: 3px; overflow: hidden; background: rgb(228 194 58 / .16); opacity: 0; transition: opacity .15s ease; pointer-events: none; }
.tap-bar::before { content: ""; position: absolute; inset: 0; width: 42%; background: linear-gradient(90deg, rgb(228 194 58 / 0), #f0d68a, #e4c23a, rgb(228 194 58 / 0)); animation: tap-run 1s ease-in-out infinite; }
.tap-chip { position: fixed; left: 50%; bottom: calc(28px + env(safe-area-inset-bottom)); z-index: 95; display: flex; align-items: center; gap: 9px; margin: 0; padding: 10px 18px; border: 1px solid rgb(228 194 58 / .5); border-radius: 99px; background: #2e011b; box-shadow: 0 12px 28px rgb(0 0 0 / .4); font: 500 13.5px/1.2 Montserrat, system-ui, sans-serif; color: #f2dfa4; white-space: nowrap; opacity: 0; transform: translate(-50%, 8px); transition: opacity .15s ease, transform .15s ease; pointer-events: none; }
.tap-chip i { width: 14px; height: 14px; border: 1.6px solid rgb(228 194 58 / .3); border-top-color: #f0d68a; border-radius: 50%; animation: tap-spin .7s linear infinite; }
.tap-bar.on { opacity: 1; }
.tap-chip.on { opacity: 1; transform: translate(-50%, 0); }
@keyframes tap-run { from { transform: translateX(-100%); } to { transform: translateX(240%); } }
@keyframes tap-spin { to { transform: rotate(360deg); } }`;
  document.head.append(css);

  // 1. pressed feel (phones only show :active when something listens for touches, and many links have no pressed style)
  let held = null;
  let since = 0;
  const release = () => {
    if (!held) return;
    const el = held;
    held = null;
    setTimeout(() => el.classList.remove('tap'), Math.max(0, 110 - (performance.now() - since)));
  };
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest && e.target.closest('a[href], button');
    if (!el || el.classList.contains('slide')) return; // the hoardings are swiped, not pressed
    release();
    held = el;
    since = performance.now();
    el.classList.add('tap');
  }, { passive: true });
  ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach((t) => addEventListener(t, release, { passive: true, capture: true }));
  document.addEventListener('touchstart', () => {}, { passive: true });

  // 2. no tap is lost. Phones sometimes deliver the touch but not the click that should follow it
  //    (inside a framed page, or after a small wobble). If the click has not come shortly after a
  //    clean tap, it is sent for them. A click that does arrive is left alone.
  let down = null;
  let wait = 0;
  let sent = { el: null, at: 0 };
  let lastScroll = 0;
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true, capture: true });
  addEventListener('pointerdown', (e) => {
    down = null;
    if (!e.isPrimary || e.pointerType === 'mouse') return;
    if (performance.now() - lastScroll < 160) return; // this touch is stopping a scroll, it is not a tap
    const el = e.target.closest && e.target.closest('a[href], button');
    if (!el || el.classList.contains('slide')) return;
    down = { el, id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
  }, { passive: true, capture: true });
  addEventListener('pointercancel', () => { down = null; }, { passive: true, capture: true });
  addEventListener('pointerup', (e) => {
    const d = down;
    down = null;
    if (!d || e.pointerId !== d.id || d.el.disabled) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10 || performance.now() - d.at > 700) return;
    clearTimeout(wait);
    wait = setTimeout(() => {
      if (!d.el.isConnected) return;
      sent = { el: d.el, at: performance.now() };
      d.el.click();
    }, 300);
  }, { passive: true, capture: true });
  addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (sent.el && performance.now() - sent.at < 900 && sent.el.contains(e.target)) {
      // the real click came after all, late: the tap has already been acted on
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    clearTimeout(wait);
  }, true);

  // 3. leaving for another site: say so until it arrives
  let bar = null;
  let chip = null;
  let timer = 0;
  const stop = () => {
    clearTimeout(timer);
    if (bar) bar.classList.remove('on');
    if (chip) chip.classList.remove('on');
  };
  const start = () => {
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'tap-bar';
      chip = document.createElement('p');
      chip.className = 'tap-chip';
      chip.setAttribute('role', 'status');
      chip.innerHTML = '<i></i>Opening\u2026';
      document.body.append(bar, chip);
      bar.offsetWidth; // so the first showing fades in too
    }
    bar.classList.add('on');
    chip.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(stop, 7000); // an app opened instead, or the visitor stayed
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || !/^https?:$/.test(a.protocol) || a.origin === location.origin) return;
    start();
  });
  addEventListener('pageshow', stop); // came back with the phone's Back
  document.addEventListener('visibilitychange', () => { if (!document.hidden) stop(); });
})();
