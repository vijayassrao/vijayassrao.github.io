(() => {
  const layer = document.getElementById('roaming-crew');
  const crew = [...layer.querySelectorAll('.roamer')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.querySelector('main');
  const railTemplate = layer.querySelector('.crew-rail');
  const recent = new WeakMap();
  const running = new Map();
  const visiblePage = () => main.querySelector('section.active');
  let page = visiblePage(), motionAllowed = enabled();
  let timer, auditFrame, previousStop, round = [], lastCast = [];
  const rotationKey = 'portfolio.crew.rotation.v1';
  const HORIZONTAL = [8,0,9,10,3,11,1,4,2,5];
  const MAX_ROAMERS = 2; // The original Scout is separate.
  const PACE = 1.18;

  function enabled() {
    return !reduce.matches && !document.body.classList.contains('still');
  }

  function shuffle(items) {
    const list = [...items];
    for (let i = list.length-1; i > 0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [list[i],list[j]] = [list[j],list[i]];
    }
    return list;
  }

  function newRound() {
    const list = shuffle([6,7,...HORIZONTAL]);
    return [...list.filter(i => !lastCast.includes(i)),...list.filter(i => lastCast.includes(i))];
  }

  function loadRotation() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(rotationKey) || 'null');
      const valid = n => Number.isInteger(n) && n >= 0 && n < crew.length;
      if (saved && Array.isArray(saved.rest) && Array.isArray(saved.recent)) {
        round = [...new Set(saved.rest.filter(valid))];
        lastCast = saved.recent.filter(valid).slice(0,4);
      }
    } catch {}
    if (!round.length) round = newRound();
  }

  function saveRotation() {
    try {sessionStorage.setItem(rotationKey,JSON.stringify({rest:round,recent:lastCast}));} catch {}
  }

  function remove(state) {
    state.trip?.cancel();
    state.fade?.cancel();
    state.actor.classList.remove('crew-active','crew-acting','crew-compact');
    state.rail?.remove();
    running.delete(state.kind);
  }

  function reset(delay) {
    clearTimeout(timer);
    timer = null;
    running.forEach(remove);
    if (enabled()) queue(delay);
  }

  function queue(delay = 100) {
    if (!enabled()) return;
    clearTimeout(timer);
    timer = setTimeout(pump,delay);
  }

  function nextCheck() {
    if (!timer) queue(random(380,680));
  }
  function textBoxes(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].filter(box => box.width > 1 && box.height > 1);
  }

  const random = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function remember(page, entry, exit) {
    const prior = recent.get(page) || [];
    recent.set(page, [entry,exit,...prior].slice(0,6));
  }

  function awayFromRecent(list,page,point,minimum=85) {
    const prior = recent.get(page) || [];
    if (!prior.length) return list;
    const gap = candidate => {
      const p = point(candidate);
      return Math.min(...prior.map(q => Math.hypot(p.x-q.x,p.y-q.y)));
    };
    const away = list.filter(candidate => gap(candidate) >= minimum);
    if (away.length) return away;
    const best = Math.max(...list.map(gap));
    return list.filter(candidate => gap(candidate) >= best*.85);
  }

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

  function routeThroughSpace(page, width, height, extra) {
    const frame = main.getBoundingClientRect();
    const step = frame.width > 1500 ? 22 : 16;
    const columns = Math.floor((frame.width - width - 12) / step) + 1;
    const rows = Math.floor((frame.height - height - 12) / step) + 1;
    if (columns < 2 || rows < 2) return null;

    const boxes = [...obstacles(page,frame),...extra];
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
    for (const stop of shuffle(starts).slice(0,18)) {
      const spot = cells[stop];
      const parent = new Map([[stop,-1]]), search = [stop];
      const flip = Math.random() < .5;
      for (let n = 0; n < search.length; n++) {
        const i = search[n], links = neighbours(i);
        if (flip) links.reverse();
        for (const j of links) {
          if (parent.has(j)) continue;
          parent.set(j,i);
          search.push(j);
        }
      }
      const path = i => {
        const points = [];
        while (i >= 0) { points.push(cells[i]); i = parent.get(i); }
        return points;
      };
      for (const axis of shuffle(['x','y'])) {
        const sides = [-1,1].map(sign => {
          const options = search.filter(i => sign*(cells[i][axis]-spot[axis]) >= step*2);
          if (!options.length) return [];
          const reach = Math.max(...options.map(i => sign*(cells[i][axis]-spot[axis])));
          return options.filter(i => sign*(cells[i][axis]-spot[axis]) >= reach*.64);
        });
        if (!sides.every(list => list.length)) continue;
        const first = Math.random() < .5 ? 0 : 1;
        const starts = awayFromRecent(sides[first],page,i => cells[i],frame.width < 550 ? 53 : 100);
        for (const start of shuffle(starts).slice(0,8)) {
          const enter = path(start);
          // Opposite sides of the stop and no shared segment to retrace.
          const exits = sides[1-first].filter(i => path(i).at(-2) !== enter.at(-2));
          if (!exits.length) continue;
          const leave = path(pick(exits)).reverse();
          previousStop = {page,x:spot.x,y:spot.y};
          remember(page,enter[0],leave.at(-1));
          return {enter,leave};
        }
      }
    }
    return null;
  }

  function verticalLane(page,width,height,rope,extra,minSpan=128) {
    const frame = main.getBoundingClientRect();
    // The 3D viewport is transparent at the sides; leave its center and all text clear.
    const boxes = [...obstacles(page,frame,true),...extra];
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
        if (a-y >= minSpan) lanes.push({x,top:y,bottom:a,span:a-y});
        y = Math.max(y,b);
      }
    }
    if (!lanes.length) return null;
    const longest = Math.max(...lanes.map(l => l.span));
    const long = lanes.filter(l => l.span >= Math.max(minSpan,longest*.82));
    return pick(awayFromRecent(long,page,l => ({x:l.x,y:rope ? l.top : l.bottom}),58));
  }


  function intersections(b,r,pad=0) {
    return b.right+pad>r.left && b.left-pad<r.right &&
      b.bottom+pad>r.top && b.top-pad<r.bottom;
  }

  function castBoxes(except) {
    const list = [];
    for (const s of running.values()) {
      if (s === except || s.retiring) continue;
      if (s.stop) list.push(s.stop);
      if (s.corridor) list.push(s.corridor);
      if (s.rail) list.push(s.rail.getBoundingClientRect());
      list.push(s.actor.getBoundingClientRect());
    }
    return list;
  }

  function finish(state) {
    if (running.get(state.kind) !== state) return;
    remove(state);
    queue(random(80,180));
  }

  function performOnce(state, depart) {
    state.actor.classList.add('crew-acting');
    const scene = state.actor.querySelector('.roamer-scene');
    const motions = scene?.getAnimations({subtree:true}).filter(a =>
      Number.isFinite(a.effect.getComputedTiming().endTime)) || [];
    Promise.allSettled(motions.map(a => a.finished)).then(() => {
      if (running.get(state.kind) === state && !state.retiring) depart();
    });
  }

  function vertical(state, width, height, extra) {
    const rope = state.kind === 6;
    const lane = verticalLane(page,width,height,rope,extra);
    if (!lane) return false;
    const x = lane.x-width/2;
    state.corridor = {left:x,right:x+width,top:lane.top-height/2,bottom:lane.bottom+height/2};
    const from = rope ? lane.top : lane.bottom;
    const to = rope ? lane.bottom : lane.top;
    remember(page,{x:lane.x,y:from},{x:lane.x,y:to});
    const hold = from+(to-from)*random(.35,.63);
    const rail = state.rail = railTemplate.cloneNode(false);
    rail.dataset.kind = rope ? 'rope' : 'ladder';
    const propWidth = rope ? 3 : width*2/3;
    const propX = (rope ? x+width*.79 : lane.x)-propWidth/2;
    rail.style.width = propWidth+'px';
    rail.style.transform = 'translate('+propX+'px,'+(lane.top-height*.48)+'px)';
    rail.style.height = lane.span+height*.92+'px';
    rail.hidden = false;
    layer.prepend(rail);
    const key = (y,opacity,offset) => ({
      transform:'translate3d('+x+'px,'+(y-height/2)+'px,0)',opacity,offset
    });
    const duration = (rope ? 4700 : 5400)*PACE;
    state.trip = state.actor.animate([
      key(from,.58,0),key(from+(hold-from)*.22,1,.1),
      key(hold,1,.50),key(to-(to-hold)*.18,1,.84),key(to,0,1)
    ], {duration,fill:'both'});
    state.rail.animate([{opacity:1,offset:0},{opacity:1,offset:.84},{opacity:0,offset:1}],{duration,fill:'both'});
    state.trip.onfinish = () => finish(state);
    return true;
  }

  function horizontal(state,width,height,extra) {
    const route = routeThroughSpace(page,width,height,extra);
    if (!route) return false;
    const {enter,leave} = route;
    const spot = enter.at(-1);
    state.stop = {left:spot.x-width/2,right:spot.x+width/2,top:spot.y-height/2,bottom:spot.y+height/2};
    const speed = random(100,140);
    const walkTime = n => PACE * Math.min(4300,Math.max(1250,n*16000/speed));
    const inTime = walkTime(enter.length-1), outTime = walkTime(leave.length-1);
    const actor = state.actor;
    const key = (point,opacity) => ({
      transform:'translate3d('+(point.x-width/2)+'px,'+(point.y-height/2)+'px,0)',opacity
    });
    state.trip = actor.animate(enter.map((p,i) => key(p,i===0 ? .58 : i===enter.length-1 ? 1 : .94)),
      {duration:inTime,fill:'both'});
    const depart = () => {
      if (state.retiring || running.get(state.kind) !== state) return;
      actor.classList.remove('crew-acting');
      state.stop = null;
      state.trip.cancel();
      state.trip = actor.animate(leave.map((p,i) => key(p,i===leave.length-1 ? 0 : i===0 ? 1 : .94)),
        {duration:outTime,fill:'both'});
      state.trip.onfinish = () => finish(state);
    };
    state.trip.onfinish = () => {
      if (state.retiring || running.get(state.kind) !== state) return;
      const b = actor.getBoundingClientRect();
      const frame = main.getBoundingClientRect();
      const blocked = b.left < frame.left || b.right > frame.right ||
        b.top < frame.top || b.bottom > frame.bottom ||
        [...obstacles(page,frame),...castBoxes(state)].some(r => intersections(b,r,3));
      if (blocked) return depart();
      performOnce(state,depart);
    };
    return true;
  }

  function compactRoute(state,extra) {
    const actor = state.actor;
    actor.classList.add('crew-compact');
    const {width,height} = actor.getBoundingClientRect();
    if (horizontal(state,width,height,extra)) return true;
    // On short phones there is often no full-size stop beside the 3D computer.
    // In that case use the narrow, transparent space along its side.
    const down = Math.random() < .5;
    const lane = verticalLane(page,width,height,down,extra,78);
    if (!lane) return false;
    const x = lane.x-width/2, from = down ? lane.top : lane.bottom, to = down ? lane.bottom : lane.top;
    const stop = from+(to-from)*random(.34,.66);
    const key = (y,opacity,offset) => ({transform:'translate3d('+x+'px,'+(y-height/2)+'px,0)',opacity,offset});
    const inTime = random(1150,1900)*PACE, outTime = random(1400,2100)*PACE;
    state.corridor = {left:x,right:x+width,top:lane.top-height/2,bottom:lane.bottom+height/2};
    remember(page,{x:lane.x,y:from},{x:lane.x,y:to});
    state.trip = actor.animate([key(from,.6),key(stop,.97)],{duration:inTime,fill:'both'});
    state.trip.onfinish = () => {
      if (running.get(state.kind) !== state || state.retiring) return;
      performOnce(state,() => {
        actor.classList.remove('crew-acting');
        state.trip.cancel();
        state.trip = actor.animate([key(stop,.97,0),key(stop+(to-stop)*.78,.97,.78),key(to,0,1)],{duration:outTime,fill:'both'});
        state.trip.onfinish = () => finish(state);
      });
    };
    return true;
  }

  function start(kind) {
    if (running.has(kind)) return false;
    const extra = castBoxes();
    const actor = crew[kind];
    const state = {kind,actor};
    actor.classList.add('crew-active');
    const {width,height} = actor.getBoundingClientRect();
    const planned = kind === 6 || kind === 7 ?
      vertical(state,width,height,extra) :
      (horizontal(state,width,height,extra) || compactRoute(state,extra));
    if (!planned) {
      actor.classList.remove('crew-active','crew-compact');
      return false;
    }
    running.set(kind,state);
    lastCast = [kind,...lastCast].slice(0,4);
    return true;
  }

  function pump() {
    timer = null;
    if (!enabled() || !page) return;
    if (running.size < MAX_ROAMERS) {
      if (!round.length) round = newRound();
      let pickIndex = -1;
      for (let i = 0; i < round.length; i++) {
        if (!lastCast.includes(round[i]) && start(round[i])) {pickIndex = i;break;}
      }
      if (pickIndex >= 0) {
        round.splice(pickIndex,1);
        saveRotation();
        if (running.size < MAX_ROAMERS) queue(random(155,350));
      } else {
        // Keep the unplayed cast in the queue; a narrow scene should not cause repeats.
        queue(random(230,440));
      }
    }
  }

  function auditLayout() {
    if (auditFrame) return;
    auditFrame = requestAnimationFrame(() => {
      auditFrame = null;
      if (!page || !enabled()) return;
      const frame = main.getBoundingClientRect();
      const regular = obstacles(page,frame);
      const props = obstacles(page,frame,true);
      for (const state of running.values()) {
        if (state.retiring) continue;
        const b = state.actor.getBoundingClientRect();
        const occupied = state.rail ? state.rail.getBoundingClientRect() :
          state.actor.classList.contains('crew-acting') ? b : {
            left:b.left+b.width*.29,right:b.right-b.width*.29,
            top:b.top+b.height*.2,bottom:b.top+b.height*.62
          };
        if (intersections(frame,b) &&
           !(state.corridor ? props : regular).some(r => intersections(occupied,r,3))) continue;
        state.retiring = true;
        state.trip.onfinish = null;
        state.trip.pause();
        state.fade = state.actor.animate([{opacity:getComputedStyle(state.actor).opacity},{opacity:0}],
          {duration:180,fill:'both'});
        state.fade.onfinish = () => {remove(state);nextCheck()};
      }
      nextCheck();
    });
  }

  const changes = new MutationObserver(() => {
    const current = visiblePage(), allowed = enabled();
    if (current === page && allowed === motionAllowed) return;
    const changedPage = current !== page;
    page = current;
    motionAllowed = allowed;
    reset(changedPage ? random(1050,1600) : random(340,650));
  });
  const classes = {attributes:true,attributeFilter:['class']};
  changes.observe(document.body,classes);
  main.querySelectorAll('section').forEach(section => changes.observe(section,classes));
  main.addEventListener('scroll',auditLayout,{capture:true,passive:true});
  main.addEventListener('toggle',auditLayout,true);
  addEventListener('resize',auditLayout,{passive:true});
  reduce.addEventListener('change',() => {
    motionAllowed = enabled();
    reset(random(340,650));
  });
  loadRotation();
  queue(random(600,1000));
})();
