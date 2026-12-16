(() => {
  const layer = document.getElementById('roaming-crew');
  const crew = [...layer.querySelectorAll('.roamer')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.querySelector('main');
  const rail = layer.querySelector('.crew-rail');
  const ORDER = [6, 8, 0, 9, 7, 10, 3, 11, 1, 4, 2, 5];
  let next = 0, timer, cue, mascot, trip, previousStop;

  function enabled() {
    return !reduce.matches && !document.hidden &&
      !document.body.classList.contains('still') &&
      !document.querySelector('dialog[open], footer.open');
  }

  function reset() {
    clearTimeout(timer);
    clearTimeout(cue);
    trip?.cancel();
    mascot?.classList.remove('crew-active', 'crew-acting');
    rail.hidden = true;
    trip = mascot = null;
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

  const random = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function obstacles(page,frame,vertical=false) {
    const onstage = box => box.bottom > frame.top && box.top < frame.bottom &&
      box.right > frame.left && box.left < frame.right && box.width > 0 && box.height > 0;
    return [...page.querySelectorAll('h1,h2,h3,p,li,a,button,summary,small,.role,.label,.skills span,video,img,.machine')]
      .filter(el => onstage(el.getBoundingClientRect()) && getComputedStyle(el).visibility === 'visible')
      .flatMap(el => el.matches('a,button,summary,video,img,.machine,.skills span') ?
        [el.getBoundingClientRect()].map(r => vertical && el.matches('.machine') ?
          {left:r.left+r.width*.16,right:r.right-r.width*.16,top:r.top,bottom:r.bottom,width:r.width*.68,height:r.height} : r)
        : textBoxes(el)).filter(onstage);
  }

  function routeThroughSpace(page, width, height) {
    const frame = main.getBoundingClientRect();
    const step = frame.width > 1500 ? 22 : 16;
    const columns = Math.floor((frame.width - width - 12) / step) + 1;
    const rows = Math.floor((frame.height - height - 12) / step) + 1;
    if (columns < 2 || rows < 2) return null;

    const boxes = obstacles(page,frame);
    const fits = (x,y,w,h,pad) => boxes.every(r => x + w + pad < r.left ||
      x - w - pad > r.right || y + h + pad < r.top || y - h - pad > r.bottom);
    const cells = Array.from({length: columns * rows}, (_, i) => {
      const x = frame.left + 6 + width / 2 + (i % columns) * step;
      const y = frame.top + 6 + height / 2 + Math.floor(i / columns) * step;
      // Only the robot is visible while walking. A vignette needs more room.
      return {i,x,y,path:fits(x,y,width*.23,height*.32,step/2+5),
        stop:fits(x,y,width/2,height/2,5)};
    });
    const neighbours = i => {
      const x = i % columns;
      return [i-columns,i+columns,x ? i-1 : -1,x+1<columns ? i+1 : -1]
        .filter(j => cells[j]?.path);
    };
    const visited = new Set(), groups = [];
    for (const first of cells) {
      if (!first.path || visited.has(first.i)) continue;
      const group = [first.i];
      visited.add(first.i);
      for (let n = 0; n < group.length; n++) for (const j of neighbours(group[n])) {
        if (visited.has(j)) continue;
        visited.add(j);
        group.push(j);
      }
      if (group.length >= 7) groups.push(group);
    }
    let starts = groups.flatMap(group => group.filter(i => cells[i].stop));
    if (!starts.length) return null;
    if (previousStop?.page === page) {
      const other = starts.filter(i => Math.hypot(cells[i].x-previousStop.x,cells[i].y-previousStop.y) > 75);
      if (other.length) starts = other;
    }
    const stop = pick(starts);
    const parent = new Map([[stop,-1]]), distance = new Map([[stop,0]]), search = [stop];
    // Randomize which equally short path gets picked.
    const flip = Math.random() < .5;
    for (let n = 0; n < search.length; n++) {
      const i = search[n], links = neighbours(i);
      if (flip) links.reverse();
      for (const j of links) {
        if (parent.has(j)) continue;
        parent.set(j,i);
        distance.set(j,distance.get(i)+1);
        search.push(j);
      }
    }
    const furthest = Math.max(...distance.values());
    const far = search.filter(i => distance.get(i) >= Math.max(3,Math.ceil(furthest*.44)));
    if (far.length < 2) return null;
    const start = pick(far);
    const path = i => {
      const points = [];
      while (i >= 0) { points.push(cells[i]); i = parent.get(i); }
      return points;
    };
    const enter = path(start);
    // Prefer leaving by a different side of the stopping point, when possible.
    const exits = far.filter(i => i !== start && path(i).at(-2) !== enter.at(-2));
    const leave = path(pick(exits.length ? exits : far.filter(i => i !== start))).reverse();
    previousStop = {page,x:cells[stop].x,y:cells[stop].y};
    return {enter:enter.reverse(),leave};
  }

  function verticalLane(page,width,height) {
    const frame = main.getBoundingClientRect();
    // The 3D viewport is transparent at the sides; leave its center and all text clear.
    const boxes = obstacles(page,frame,true);
    const first = frame.top + height/2 + 7;
    const last = frame.bottom - height/2 - 7;
    const left = frame.left + width/2 + 4;
    const right = frame.right - width/2 - 6;
    const lanes = [];
    // A single clear column keeps the prop and the robot out of the text.
    for (let x = left; x <= right; x += 6) {
      const blocked = boxes.filter(r => x+width/2+4>r.left && x-width/2-4<r.right)
        .map(r => [Math.max(first,r.top-height/2-5),Math.min(last,r.bottom+height/2+5)])
        .filter(([a,b]) => a < b).sort((a,b) => a[0]-b[0]);
      let y = first;
      for (const [a,b] of [...blocked,[last,last]]) {
        if (a-y >= 128) lanes.push({x,top:y,bottom:a,span:a-y});
        y = Math.max(y,b);
      }
    }
    if (!lanes.length) return null;
    const longest = Math.max(...lanes.map(l => l.span));
    return pick(lanes.filter(l => l.span >= Math.max(128,longest*.82)));
  }

  function vertical(page,kind) {
    const {width,height} = mascot.getBoundingClientRect();
    const lane = verticalLane(page,width,height);
    if (!lane) return false;
    const rope = kind === 6;
    const x = lane.x-width/2;
    const from = rope ? lane.top : lane.bottom;
    const to = rope ? lane.bottom : lane.top;
    const hold = from+(to-from)*random(.35,.63);
    rail.dataset.kind = rope ? 'rope' : 'ladder';
    const propWidth = rope ? 3 : width*2/3;
    const propX = (rope ? x+width*.79 : lane.x)-propWidth/2;
    rail.style.width = propWidth+'px';
    rail.style.transform = 'translate('+propX+'px,'+(lane.top-height*.48)+'px)';
    rail.style.height = lane.span+height*.92+'px';
    rail.hidden = false;
    const key = (y,opacity,offset) => ({
      transform:'translate3d('+x+'px,'+(y-height/2)+'px,0)', opacity, offset
    });
    trip = mascot.animate([
      key(from,0,0),key(from+(hold-from)*.22,1,.1),
      key(hold,1,.45),key(hold,1,.57),
      key(to-(to-hold)*.18,1,.88),key(to,0,1)
    ], {duration:rope ? 4700 : 5400,fill:'both'});
    trip.onfinish = () => schedule(random(450,900));
    return true;
  }

  function visit() {
    if (!enabled()) return;
    const page = main.querySelector('section.active');
    if (!page) return schedule();
    const kind = ORDER[next % ORDER.length];
    mascot = crew[kind];
    mascot.classList.add('crew-active');
    if (kind === 6 || kind === 7) {
      next++;
      if (!vertical(page,kind)) schedule(200);
      return;
    }
    const {width,height} = mascot.getBoundingClientRect();
    const route = routeThroughSpace(page,width,height);
    if (!route) return schedule(2600);
    const {enter,leave} = route;
    const speed = random(90,135);
    const walkTime = n => Math.min(4300,Math.max(1150,n*16000/speed));
    const inTime = walkTime(enter.length-1), outTime = walkTime(leave.length-1);
    const showTime = random(2500,3350);
    const key = (point,opacity) => ({
      transform:'translate3d('+(point.x-width/2)+'px,'+(point.y-height/2)+'px,0)', opacity
    });
    trip = mascot.animate(enter.map((p,i) => key(p,i===0 ? 0 : i===enter.length-1 ? .92 : .77)),
      {duration:inTime, fill:'both'});
    const depart = () => {
      if (!enabled()) return;
      mascot.classList.remove('crew-acting');
      trip.cancel();
      trip = mascot.animate(leave.map((p,i) => key(p,i===leave.length-1 ? 0 : i===0 ? .92 : .77)),
        {duration:outTime,fill:'both'});
      trip.onfinish = () => schedule(random(500,1400));
    };
    trip.onfinish = () => {
      if (!enabled()) return;
      const b = mascot.getBoundingClientRect();
      // Fonts, images or expanded content can move while a mascot is walking.
      const blocked = obstacles(page,main.getBoundingClientRect()).some(r =>
        b.right+4>r.left && b.left-4<r.right && b.bottom+4>r.top && b.top-4<r.bottom);
      if (blocked) return depart();
      next++;
      mascot.classList.add('crew-acting');
      cue = setTimeout(depart,showTime);
    };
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
