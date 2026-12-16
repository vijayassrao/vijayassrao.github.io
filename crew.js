(() => {
  const layer = document.getElementById('roaming-crew');
  const crew = [...layer.querySelectorAll('.roamer')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.querySelector('main');
  const ORDER = [0, 3, 1, 4, 2, 5];
  let next = 0, timer, cue, mascot, trip, glow;

  function enabled() {
    return !reduce.matches && !document.hidden &&
      !document.body.classList.contains('still') &&
      !document.querySelector('dialog[open], footer.open');
  }

  function reset() {
    clearTimeout(timer);
    clearTimeout(cue);
    trip?.cancel();
    glow?.cancel();
    mascot?.classList.remove('crew-active', 'crew-acting');
    trip = glow = mascot = null;
  }

  function schedule(delay = 950) {
    reset();
    if (enabled()) timer = setTimeout(visit, delay);
  }

  function textBoxes(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].filter(box => box.width > 1 && box.height > 1);
  }

  function stage(page, width, height, turn) {
    const frame = main.getBoundingClientRect();
    const left = 5, right = frame.right - width - 7;
    const top = frame.top + 7, bottom = frame.bottom - height - 7;
    if (right < left || bottom < top) return null;
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    const onstage = box => box.bottom > frame.top && box.top < frame.bottom &&
      box.right > frame.left && box.left < frame.right && box.width > 0 && box.height > 0;

    const landmarks = [...page.querySelectorAll('.role b, h2 b, h1 span, h2, h3')].filter(el =>
      onstage(el.getBoundingClientRect()) && getComputedStyle(el).visibility === 'visible');
    // Prefer titles and short labels, but take turns between visible landmarks.
    const accents = landmarks.filter(el => el.matches('.role b, h2 b, h1 span'));
    const labels = Array.from(new Set([...accents, ...landmarks.filter(el =>
      !el.matches('h2:has(b), h1:has(span)'))])).slice(0, 4);
    const target = labels.length ? labels[turn % labels.length] : null;
    const box = target?.getBoundingClientRect();
    const tx = box ? box.left + box.width / 2 : frame.width / 2;
    const ty = box ? box.top + box.height / 2 : (top + bottom) / 2;
    const protectedRects = [...page.querySelectorAll('h1,h2,h3,p,a,button,summary,.role,.label,.skills span,video,img,.machine')]
      .filter(el => onstage(el.getBoundingClientRect()) && getComputedStyle(el).visibility === 'visible')
      .flatMap(el => el.matches('a,button,summary,video,img,.machine,.skills span') ?
        [el.getBoundingClientRect()] : textBoxes(el));
    const options = [];
    const xs = [box?.right + 14, box?.left - width - 14, tx - width / 2];
    const ys = [ty - height * .44, box?.bottom + 9, box?.top - height - 9];
    for (let x = left; x <= right; x += 18) xs.push(x);
    for (let y = top; y <= bottom; y += 16) ys.push(y);
    xs.push(right);
    ys.push(bottom);
    for (const dx of xs) for (const dy of ys) {
      if (!Number.isFinite(dx + dy)) continue;
      const x = clamp(dx, left, right), y = clamp(dy, top, bottom);
      if (protectedRects.some(r => x + width + 5 > r.left && x - 5 < r.right &&
          y + height + 5 > r.top && y - 5 < r.bottom)) continue;
      const score = Math.hypot(x + width / 2 - tx, y + height / 2 - ty);
      options.push({x, y, score});
    }
    options.sort((a, b) => a.score - b.score);
    const spot = options[0];
    if (!spot) {
      const edge = turn % 2 ? right : left;
      return {x: edge, y: clamp(top + (bottom - top) * .42, top, bottom), left, right, top, bottom, quiet: true};
    }
    return {...spot, left, right, top, bottom, target: spot.score < 195 ? target : null};
  }

  function visit() {
    if (!enabled()) return;
    const page = main.querySelector('section.active');
    if (!page) return schedule();
    const turn = next++;
    mascot = crew[ORDER[turn % ORDER.length]];
    mascot.classList.add('crew-active');
    const {width, height} = mascot.getBoundingClientRect();
    const p = stage(page, width, height, turn);
    if (!p) return schedule(1800);
    const L = p.left - width - 5, R = p.right + width + 16;
    const high = p.top + 2, mid = p.top + (p.bottom - p.top) * .53, low = p.bottom;
    const starts = [[L, low], [R, high], [L, mid], [R, low], [L, high], [R, mid]];
    const exits = [[R, high], [L, mid], [R, low], [L, high], [R, mid], [L, low]];
    const k = turn % starts.length;
    const [sx, sy] = starts[k], [ex, ey] = exits[k];
    const corner = sx === L ? p.left : p.right;
    const leave = ex === L ? p.left : p.right;
    const key = (x, y, opacity, offset) => ({transform: 'translate3d('+x+'px,'+y+'px,0)', opacity, offset});
    const opacity = p.quiet ? .46 : .86;
    trip = mascot.animate([
      key(sx, sy, 0, 0), key(corner, sy, .6, .12), key(corner, p.y, .62, .22),
      key(p.x, p.y, opacity, .34), key(p.x, p.y, opacity, .69),
      key(leave, p.y, .58, .79), key(leave, ey, .56, .91), key(ex, ey, 0, 1)
    ], {duration: 8200, fill: 'both'});
    cue = setTimeout(() => {
      if (!enabled()) return;
      mascot.classList.add('crew-acting');
      if (p.target) glow = p.target.animate([
        {textShadow: 'none'},
        {textShadow: '0 0 7px currentColor, 0 0 16px '+getComputedStyle(mascot).color},
        {textShadow: 'none'}
      ], {duration: 1300, iterations: 2, easing: 'ease-in-out'});
      cue = setTimeout(() => mascot?.classList.remove('crew-acting'), 2850);
    }, 2788);
    trip.onfinish = () => schedule(750);
  }

  new MutationObserver(records => {
    if (records.some(({target}) => target === document.body ||
        target.matches('section, dialog, footer'))) schedule();
  }).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['class', 'open']});
  main.addEventListener('scroll', () => schedule(1200), {capture: true, passive: true});
  main.addEventListener('toggle', () => schedule(1200), true);
  addEventListener('resize', () => schedule(1200), {passive: true});
  document.addEventListener('visibilitychange', () => schedule());
  reduce.addEventListener('change', () => schedule());
  schedule(550);
})();
