// A little snow for Christmas and New Year: a few slow flakes over the card and settled snow on the buttons.
// It switches itself off after New Year's Day (2 January 2027), so nothing has to be removed by hand.
(() => {
  if (new Date() >= new Date(2027, 0, 2)) return;
  const root = document.documentElement;
  root.classList.add('snowy'); // the snow lying on the buttons (style.css)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const box = document.createElement('div');
  box.className = 'snow';
  box.setAttribute('aria-hidden', 'true');
  const count = innerWidth < 500 ? 14 : 22; // only a few: it should be noticed, not watched
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < count; i++) {
    const f = document.createElement('i');
    // most flakes are small and far away; a few are close: larger, softer, faster
    const depth = Math.random();
    const near = depth > 0.92;
    const size = near ? rnd(7, 10) : depth > 0.55 ? rnd(3.5, 5.5) : rnd(2, 3.5);
    const time = near ? rnd(8, 11) : rnd(13, 24) - size;
    f.className = near ? 'near' : '';
    f.style.cssText = `left:${rnd(-4, 100).toFixed(1)}%;--s:${size.toFixed(1)}px;` +
      `--o:${(near ? rnd(0.22, 0.38) : rnd(0.45, 0.9)).toFixed(2)};` +
      `--dx:${rnd(8, 46).toFixed(0)}px;--sway:${rnd(5, 16).toFixed(0)}px;--st:${rnd(2.6, 5.2).toFixed(1)}s;` +
      `animation-duration:${time.toFixed(1)}s;animation-delay:${(-rnd(0, time)).toFixed(1)}s`;
    box.append(f);
  }
  const add = () => document.body.append(box);
  // start once the opening animation is over
  if (root.classList.contains('is-loading')) setTimeout(add, Math.max(0, 1900 - performance.now()));
  else add();
})();
