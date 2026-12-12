(() => {
  const failBox = document.getElementById('fail');
  const fail = () => { failBox.hidden = false; };
  addEventListener('error', fail, true); // script load errors and runtime errors
  document.getElementById('retry').addEventListener('click', () => location.reload());
  if (typeof BREEDS === 'undefined' || typeof WORLD === 'undefined') { fail(); return; }
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const byCountry = {};
  for (const c of COUNTRIES) byCountry[c.id] = { ...c, breeds: [] };
  BREEDS.forEach((b, i) => {
    const t = TRAITS[b.name];
    Object.assign(b, { i, size: t[0], hair: t[1], energy: t[2], groom: t[3], voice: t[4], kind: t[5], wiki: t[6], checked: !!t[7], era: HISTORY[b.name].era });
    byCountry[b.c].breeds.push(b);
  });
  const countries = Object.values(byCountry).filter(c => c.breeds.length);
  const hotNames = new Map(countries.filter(c => c.map).map(c => [c.map, c.id]));

  $('sub').textContent = `${BREEDS.length} breeds from ${countries.length} countries. Tap a cat.`;
  const slug = b => b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const bySlug = {};
  BREEDS.forEach(b => { bySlug[slug(b)] = b; });
  const say = t => { $('live').textContent = ''; setTimeout(() => { $('live').textContent = t; }, 50); };

  // ---------- Map ----------
  const svg = $('map');
  const world = document.createElementNS(NS, 'g');
  const pins = document.createElementNS(NS, 'g');
  const arcs = document.createElementNS(NS, 'g');
  world.setAttribute('aria-hidden', 'true');
  arcs.setAttribute('aria-hidden', 'true');
  svg.append(world, arcs, pins);

  world.innerHTML = WORLD.countries.map(([name, d]) => {
    const id = hotNames.get(name);
    return `<path class="c${id ? ' on' : ''}"${id ? ` data-id="${id}"` : ''} d="${d}"/>`;
  }).join('');

  // A simple cat-head silhouette, 24px wide, centred on 0,0.
  const CAT = 'M-9 -9 L-5 -2.5 Q0 -4.5 5 -2.5 L9 -9 L10 1 Q10 9 0 9.5 Q-10 9 -10 1 Z';
  // West to east, which is also a sensible keyboard tab order.
  pins.innerHTML = countries.sort((a, b) => WORLD.pins[a.id][0] - WORLD.pins[b.id][0]).map(c => {
    const n = c.breeds.length;
    return `<g class="pin" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(c.name)}: ${n} breed${n > 1 ? 's' : ''}">
      <circle r="25" fill="transparent"/>
      <circle class="ring" r="21"/>
      ${c.map ? '' : '<circle class="halo" r="21"/>'}
      <circle class="bg" r="15"/>
      <path class="cat" d="${CAT}" transform="translate(0 1.5) scale(.95)"/>
      ${n > 1 ? `<circle class="nb" cx="13" cy="-12" r="9"/><text class="n" x="13" y="-8">${n}</text>` : ''}
    </g>`;
  }).join('');
  const pinEls = [...pins.children];

  // View state: screen = map * k + (tx, ty)
  let k = 1, tx = 0, ty = 0, W = 0, H = 0, kMin = 1, journey = null;
  const kMax = 14;

  function clamp() {
    k = Math.min(kMax, Math.max(kMin, k));
    const mw = WORLD.w * k, mh = WORLD.h * k;
    tx = mw <= W ? (W - mw) / 2 : Math.min(0, Math.max(W - mw, tx));
    ty = mh <= H ? (H - mh) / 2 : Math.min(0, Math.max(H - mh, ty));
  }
  function render() {
    clamp();
    world.setAttribute('transform', `translate(${tx} ${ty}) scale(${k})`);
    const s = Math.min(1, 0.85 + k * 0.08); // pins grow slightly as you zoom in
    for (const el of pinEls) {
      const [x, y] = WORLD.pins[el.dataset.id];
      el.setAttribute('transform', `translate(${x * k + tx} ${y * k + ty}) scale(${s})`);
    }
    drawArcs();
  }
  function drawArcs() {
    if (!journey) { arcs.innerHTML = ''; return; }
    const at = id => [WORLD.pins[id][0] * k + tx, WORLD.pins[id][1] * k + ty];
    const stops = [journey.from, ...journey.to];
    let d = '';
    for (let i = 1; i < stops.length; i++) {
      const [x0, y0] = at(stops[i - 1]), [x1, y1] = at(stops[i]);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - Math.hypot(x1 - x0, y1 - y0) * 0.28;
      d += `<path class="arc" d="M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}"/><circle class="arcdot" cx="${x1}" cy="${y1}" r="5"/>`;
    }
    arcs.innerHTML = d;
  }
  function showJourney(j) { journey = j; drawArcs(); }
  function fitIds(ids, up) {
    if (!ids) { fit(true); return; }
    const xs = ids.map(i => WORLD.pins[i][0]), ys = ids.map(i => WORLD.pins[i][1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const bw = Math.max(x1 - x0, 60), bh = Math.max(y1 - y0, 40);
    k = Math.min(6, Math.max(kMin, Math.min((W - 90) / bw, (up ? H * 0.3 : H - 260) / bh)));
    tx = W / 2 - ((x0 + x1) / 2) * k;
    ty = (up ? H * 0.27 : H / 2 + 20) - ((y0 + y1) / 2) * k;
    render();
  }
  function zoomAt(f, px, py) {
    const nk = Math.min(kMax, Math.max(kMin, k * f));
    tx = px - (px - tx) * (nk / k);
    ty = py - (py - ty) * (nk / k);
    k = nk;
    render();
  }
  function centreOn(id, minK) {
    const [x, y] = WORLD.pins[id];
    k = Math.max(k, minK || 0);
    clamp();
    tx = W / 2 - x * k;
    ty = H * 0.3 - y * k; // keep it above the sheet
    render();
  }
  function fit(first) {
    const r = svg.getBoundingClientRect();
    W = r.width; H = r.height;
    kMin = Math.min(W / WORLD.w, H / WORLD.h);
    if (first) {
      // Start large enough that the map fills most of a phone screen, centred on Europe/Africa.
      k = Math.max(kMin, Math.min(H * 0.62 / WORLD.h, 3));
      tx = W / 2 - 540 * k;
      ty = H * 0.52 - (WORLD.h / 2) * k;
    }
    render();
  }
  new ResizeObserver(() => { const first = !W; fit(first); if (first) route(hashNow(), true); }).observe(svg);

  // Pan, pinch and tap with pointer events.
  const pts = new Map();
  let start = null, moved = false;
  const pinchInfo = () => {
    const [a, b] = [...pts.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { start = { x: e.clientX, y: e.clientY, tx, ty, target: e.target }; moved = false; }
    if (pts.size === 2) { start = { ...pinchInfo(), k, tx, ty }; moved = true; }
  });
  svg.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1 && start) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) { tx = start.tx + dx; ty = start.ty + dy; render(); }
    } else if (pts.size === 2) {
      const p = pinchInfo();
      const nk = Math.min(kMax, Math.max(kMin, start.k * p.d / start.d));
      tx = p.x - (start.x - start.tx) * (nk / start.k);
      ty = p.y - (start.y - start.ty) * (nk / start.k);
      k = nk;
      render();
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 0 && start && !moved) tap(start.target);
    if (pts.size === 1) { const [p] = pts.values(); start = { x: p.x, y: p.y, tx, ty }; }
    if (pts.size === 0) start = null;
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', e => { pts.delete(e.pointerId); start = null; });
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  svg.addEventListener('dblclick', e => zoomAt(2, e.clientX, e.clientY));
  svg.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.pin')) { e.preventDefault(); tap(e.target); return; }
    const step = 60, keys = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (keys[e.key]) { e.preventDefault(); tx += keys[e.key][0]; ty += keys[e.key][1]; render(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(1.5, W / 2, H / 2); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAt(1 / 1.5, W / 2, H / 2); }
    else if (e.key === '0') { e.preventDefault(); fit(true); }
  });
  // Stop Safari treating a pinch on the map as a page zoom. Everywhere else, page zoom stays available.
  svg.addEventListener('gesturestart', e => e.preventDefault());

  function tap(target) {
    const el = target && target.closest && target.closest('[data-id]');
    if (el) go(slug(byCountry[el.dataset.id].breeds[0]));
  }

  $('zin').addEventListener('click', () => zoomAt(1.8, W / 2, H / 2));
  $('zout').addEventListener('click', () => zoomAt(1 / 1.8, W / 2, H / 2));

  // ---------- Cat portraits ----------
  function portrait(b) {
    const f = b.fur, dark = 'rgba(40,25,15,.45)';
    const pt = b.points;
    const ear = b.bigEars ? 'M14 46 L20 4 L42 30 Z M86 46 L80 4 L58 30 Z'
      : b.fold ? 'M22 34 Q26 20 40 26 Q30 30 28 38 Z M78 34 Q74 20 60 26 Q70 30 72 38 Z'
      : b.curl ? 'M20 40 L24 12 Q34 6 40 16 L40 28 Z M80 40 L76 12 Q66 6 60 16 L60 28 Z'
      : 'M18 42 L24 12 L44 28 Z M82 42 L76 12 L56 28 Z';
    const inner = b.fold ? '' : b.curl ? '' : b.bigEars
      ? 'M20 38 L23 14 L36 30 Z M80 38 L77 14 L64 30 Z' : 'M23 38 L27 19 L39 29 Z M77 38 L73 19 L61 29 Z';
    const flat = b.flat;
    const eyeY = flat ? 52 : 50, eyeR = flat ? 8 : 7;
    const e2 = b.eye2 || b.eye;
    let marks = '';
    if (b.stripes) marks += `<path d="M44 27 L46 40 M50 25 L50 40 M56 27 L54 40 M20 58 L32 60 M20 66 L31 65 M80 58 L68 60 M80 66 L69 65" stroke="${dark}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
    if (b.spots) marks += `<g fill="${dark}"><circle cx="38" cy="34" r="3"/><circle cx="62" cy="34" r="3"/><circle cx="50" cy="31" r="2.5"/><circle cx="27" cy="62" r="3"/><circle cx="73" cy="62" r="3"/><circle cx="31" cy="72" r="2.5"/><circle cx="69" cy="72" r="2.5"/></g>`;
    if (b.cap) marks += `<path d="M24 40 Q50 18 76 40 Q66 34 50 42 Q34 34 24 40 Z" fill="${b.cap}"/>`;
    if (b.patch) marks += `<path d="M58 30 Q78 28 82 50 Q74 58 60 52 Q52 42 58 30 Z" fill="${b.patch}"/>`;
    if (b.patch2) marks += `<path d="M22 44 Q26 30 40 32 Q42 44 32 50 Q24 50 22 44 Z" fill="${b.patch2}"/>`;
    if (pt) marks += `<ellipse cx="50" cy="68" rx="19" ry="16" fill="${pt}" opacity=".85"/>`;
    if (b.bald) marks += `<path d="M40 30 Q50 26 60 30 M42 36 Q50 33 58 36" stroke="rgba(120,60,50,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const nose = flat ? 62 : 64;
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="${ear}" fill="${pt || f}"/>
      ${inner ? `<path d="${inner}" fill="#e9a3a0" opacity=".8"/>` : ''}
      <ellipse cx="50" cy="56" rx="36" ry="${flat ? 32 : 31}" fill="${f}"/>
      ${marks}
      <g><ellipse cx="36" cy="${eyeY}" rx="${eyeR}" ry="${eyeR - 1}" fill="${b.eye}"/><ellipse cx="64" cy="${eyeY}" rx="${eyeR}" ry="${eyeR - 1}" fill="${e2}"/>
      <ellipse cx="36" cy="${eyeY}" rx="2" ry="${eyeR - 2}" fill="#111"/><ellipse cx="64" cy="${eyeY}" rx="2" ry="${eyeR - 2}" fill="#111"/>
      <circle cx="38" cy="${eyeY - 2}" r="1.5" fill="#fff"/><circle cx="66" cy="${eyeY - 2}" r="1.5" fill="#fff"/></g>
      <path d="M46 ${nose} L54 ${nose} L50 ${nose + 5} Z" fill="#d9777a"/>
      <path d="M50 ${nose + 5} Q46 ${nose + 10} 42 ${nose + 8} M50 ${nose + 5} Q54 ${nose + 10} 58 ${nose + 8}" stroke="rgba(30,20,15,.55)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M30 ${nose + 2} L12 ${nose - 2} M30 ${nose + 5} L12 ${nose + 6} M70 ${nose + 2} L88 ${nose - 2} M70 ${nose + 5} L88 ${nose + 6}" stroke="rgba(255,255,255,.75)" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`;
  }

  // ---------- Traits, filters, favourites ----------
  const LAB = {
    size: { s: 'Small', m: 'Medium', l: 'Large' },
    hair: { n: 'Hairless', s: 'Short', l: 'Long', b: 'Short or long' },
    energy: { 1: 'Calm', 2: 'Moderate', 3: 'Very active' },
    groom: { 1: 'Low', 2: 'Medium', 3: 'High' },
    voice: { 1: 'Quiet', 2: 'Moderate', 3: 'Chatty' },
    kind: { n: 'Natural', d: 'Developed by breeders', h: 'Wild-cat hybrid' },
    era: { a: 'Before 1800 (natural)', b: '1800s', c: '1900 to 1949', d: '1950 to 1979', e: '1980 onwards' },
  };
  const FILTERS = [['size', 'Size', ['s', 'm', 'l']], ['hair', 'Coat', ['n', 's', 'l']], ['energy', 'Energy', [1, 2, 3]],
    ['groom', 'Grooming', [1, 2, 3]], ['voice', 'Voice', [1, 2, 3]], ['kind', 'Type', ['n', 'd', 'h']],
    ['era', 'Origins', ['a', 'b', 'c', 'd', 'e']]];
  const filt = {};
  let query = '', cmpFrom = null, quizResult = null;
  const matches = b => FILTERS.every(([f]) => !filt[f] || String(b[f]) === filt[f] ||
    (f === 'hair' && b.hair === 'b' && (filt.hair === 's' || filt.hair === 'l')));

  const favs = new Set();
  try { JSON.parse(localStorage.getItem('catatlas.fav') || '[]').forEach(x => { if (bySlug[x]) favs.add(x); }); } catch { /* private mode */ }
  const saveFavs = () => { try { localStorage.setItem('catatlas.fav', JSON.stringify([...favs])); } catch { /* ignore */ } };
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 5 6.3 5c2 0 3.6 1.1 5.7 3.2C14.1 6.1 15.7 5 17.7 5 21 5 23.1 8.3 21.6 11.7 19.5 16.4 12 21 12 21z"/></svg>';

  // ---------- Sheet and links ----------
  const sheet = $('sheet'), body = $('sheet-body'), title = $('sheet-title');
  let selPin = null, pushed = false, last = null, pendingReload = false, keepTrip = null;
  const hashNow = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };

  function selectPin(id) {
    if (selPin) selPin.classList.remove('sel');
    selPin = id ? pins.querySelector(`[data-id="${id}"]`) : null;
    if (selPin) selPin.classList.add('sel');
    if (!id) showJourney(null);
  }

  const tabs = active => `<div class="tabs" role="group" aria-label="Browse views">${[['all', 'Browse'], ['quiz', 'Find my cat'], ['saved', `Saved${favs.size ? ' (' + favs.size + ')' : ''}`]]
    .map(([t, l]) => `<button type="button" data-tab="${t}" aria-pressed="${t === active}">${l}</button>`).join('')}</div>`;
  const favBtn = b => `<button class="heart" type="button" data-fav="${slug(b)}" aria-pressed="${favs.has(slug(b))}" aria-label="Save ${esc(b.name)}">${HEART}</button>`;
  const row = b => `<li class="row"><button class="open" type="button" data-b="${b.i}">${portrait(b)}<span>${esc(b.name)}<br><small>${esc(byCountry[b.c].name)} · ${LAB.size[b.size]}</small></span></button>${favBtn(b)}</li>`;

  // --- Breed card ---
  function historyBlock(b) {
    const h = HISTORY[b.name];
    const pair = h.thenLook ? `<figure class="pair"><div><figcaption>Then</figcaption>${portrait({ ...b, ...h.thenLook })}</div><div><figcaption>Now</figcaption>${portrait(b)}</div></figure>
      <p class="src">Simplified drawings to show the change in head shape.</p>` : '';
    return `<h4 class="hh">How it came to be</h4>
      <p class="about">${esc(h.story)}</p>
      <h4 class="hh">What it looked like</h4>
      <p class="about">${esc(h.then)}</p>${pair}
      <details class="hist"><summary>Timeline</summary><ol class="tl">${h.tl.map(([y, t]) => `<li><b>${esc(y)}</b><span>${esc(t)}</span></li>`).join('')}</ol></details>
      <p class="src">${h.w ? 'History summarised from Wikipedia.' : 'History not yet fact-checked.'}</p>`;
  }

  function breedCard(b) {
    const c = byCountry[b.c], sl = slug(b);
    const where = b.where === c.name ? c.name : `${b.where}, ${c.name}`;
    const trip = SPREAD[b.name];
    return `<div class="hero">${portrait(b)}<div><h3>${esc(b.name)}</h3><p>${esc(where)}</p></div></div>
      <dl class="stats">
        <div><dt>Weight</dt><dd>${esc(b.weight)}</dd></div>
        <div><dt>Lifespan</dt><dd>${esc(b.life)}</dd></div>
        <div class="wide"><dt>Coat</dt><dd>${esc(b.coat)}</dd></div>
        <div><dt>Size</dt><dd>${LAB.size[b.size]}</dd></div>
        <div><dt>Energy</dt><dd>${LAB.energy[b.energy]}</dd></div>
        <div><dt>Grooming</dt><dd>${LAB.groom[b.groom]}</dd></div>
        <div><dt>Voice</dt><dd>${LAB.voice[b.voice]}</dd></div>
        <div class="wide"><dt>Type</dt><dd>${LAB.kind[b.kind]}</dd></div>
      </dl>
      <ul class="tags" aria-label="Temperament">${b.temper.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="about">${esc(b.about)}</p>
      ${NOTES[b.name] ? `<p class="note">${esc(NOTES[b.name])}</p>` : ''}
      ${historyBlock(b)}
      ${trip ? `<ul class="journey" aria-label="Where it went next">${trip.map(([to, n]) => `<li>→ <strong>${esc(byCountry[to].name)}</strong>: ${esc(n)}</li>`).join('')}</ul><button class="btn alt" type="button" data-trip="${sl}">Show journey on map</button>` : ''}
      <div class="actions">
        <button class="btn alt" type="button" data-fav="${sl}" aria-pressed="${favs.has(sl)}">${favs.has(sl) ? 'Saved' : 'Save'}</button>
        <button class="btn alt" type="button" data-cmp="${sl}">Compare</button>
        <button class="btn" type="button" data-share="${sl}">Share</button>
      </div>
      <p class="src">Size, energy, grooming and voice are general tendencies; individual cats vary. ${b.checked ? 'Origin cross-checked against Wikipedia.' : 'Not yet fact-checked.'}
        <a href="https://en.wikipedia.org/wiki/${encodeURIComponent(b.wiki).replace(/%28/g, '(').replace(/%29/g, ')')}" target="_blank" rel="noopener noreferrer">Read more on Wikipedia</a></p>`;
  }

  function showCountry(b, focus) {
    const c = byCountry[b.c];
    title.textContent = `${c.name} · ${c.breeds.length} breed${c.breeds.length > 1 ? 's' : ''}`;
    body.innerHTML = (c.breeds.length > 1
      ? `<div class="chips" role="group" aria-label="Breeds from ${esc(c.name)}">${c.breeds.map(x =>
          `<button type="button" data-b="${x.i}" aria-pressed="${x === b}">${esc(x.name)}</button>`).join('')}</div>`
      : '') + breedCard(b);
    body.scrollTop = 0;
    const chip = body.querySelector('[aria-pressed=true]');
    if (chip && chip.closest('.chips')) chip.scrollIntoView({ inline: 'center', block: 'nearest' });
    selectPin(c.id);
    const trip = SPREAD[b.name];
    if (trip) {
      const ids = trip.map(t => t[0]);
      showJourney({ from: b.c, to: ids });
      fitIds([b.c, ...ids], true);
    } else { showJourney(null); if (focus) centreOn(b.c, 2.5); }
  }

  // --- Browse ---
  function showBrowse() {
    title.textContent = 'Browse breeds';
    const from = cmpFrom && bySlug[cmpFrom];
    body.innerHTML = tabs('all') +
      (from ? `<div class="banner"><span>Pick a breed to compare with <strong>${esc(from.name)}</strong>.</span><button type="button" data-cancel>Cancel</button></div>` : '') +
      `<input class="search" type="search" placeholder="Search breed or country" aria-label="Search breeds" autocomplete="off" value="${esc(query)}">
       <details class="fdet"${FILTERS.some(([f]) => filt[f]) ? ' open' : ''}><summary>Filters<span id="fcount"></span></summary><div class="filters">${FILTERS.map(([f, l, opts]) => `<div><label for="f-${f}">${l}</label><select id="f-${f}" data-f="${f}"><option value="">Any</option>${
         opts.map(o => `<option value="${o}"${String(o) === filt[f] ? ' selected' : ''}>${LAB[f][o]}</option>`).join('')}</select></div>`).join('')}</div></details>
       <p class="count" role="status"></p><ul class="list"></ul>`;
    body.querySelector('.search').addEventListener('input', e => { query = e.target.value; fillList(); });
    body.querySelectorAll('select').forEach(sel => sel.addEventListener('change', e => { filt[e.target.dataset.f] = e.target.value; fillList(); }));
    fillList();
    selectPin(null);
  }
  function fillList() {
    const t = query.trim().toLowerCase();
    const items = BREEDS.filter(matches).sort((a, b) => a.name.localeCompare(b.name))
      .filter(b => !t || b.name.toLowerCase().includes(t) || byCountry[b.c].name.toLowerCase().includes(t));
    body.querySelector('.count').textContent = `${items.length} of ${BREEDS.length} breeds`;
    const nf = FILTERS.filter(([f]) => filt[f]).length;
    body.querySelector('#fcount').textContent = nf ? ` (${nf} on)` : '';
    body.querySelector('.list').innerHTML = items.length ? items.map(row).join('') : '<li class="empty">No breeds match. Try removing a filter.</li>';
  }

  // --- Saved ---
  function showSaved() {
    title.textContent = 'Saved breeds';
    const items = [...favs].map(x => bySlug[x]).sort((a, b) => a.name.localeCompare(b.name));
    body.innerHTML = tabs('saved') + (items.length
      ? `<ul class="list">${items.map(row).join('')}</ul>`
      : '<p class="empty">Tap the heart on any breed to save it here. Saved breeds stay on this device only.</p>');
    selectPin(null);
  }

  // --- Quiz ---
  const QUIZ = [
    ['energy', 'How lively should your cat be?', [[1, 'Calm and cuddly'], [2, 'A bit of both'], [3, 'Playful and energetic']]],
    ['groom', 'How much grooming are you happy to do?', [[1, 'As little as possible'], [2, 'A little each week'], [3, 'Daily brushing is fine']]],
    ['voice', 'How chatty?', [[1, 'Quiet'], [2, 'Some chat is fine'], [3, 'Love a talker']]],
    ['size', 'What size?', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['any', 'No preference']]],
    ['hair', 'What coat?', [['n', 'Hairless'], ['s', 'Short'], ['l', 'Long'], ['any', 'No preference']]],
  ];
  function score(b, a) {
    let t = 0, n = 0;
    if (a.energy) { n++; t += 1 - Math.abs(b.energy - a.energy) / 2; }
    if (a.groom) { n++; t += b.groom <= a.groom ? 1 : 1 - (b.groom - a.groom) / 2; }
    if (a.voice) { n++; t += 1 - Math.abs(b.voice - a.voice) / 2; }
    if (a.size && a.size !== 'any') { n++; t += b.size === a.size ? 1 : (b.size === 'm' || a.size === 'm' ? 0.5 : 0); }
    if (a.hair && a.hair !== 'any') { n++; t += b.hair === a.hair || (b.hair === 'b' && (a.hair === 's' || a.hair === 'l')) ? 1 : 0; }
    return n ? t / n : 0;
  }
  function showQuiz() {
    title.textContent = 'Find my cat';
    if (quizResult) {
      const top = BREEDS.map(b => [b, score(b, quizResult)]).sort((x, y) => y[1] - x[1] || x[0].name.localeCompare(y[0].name)).slice(0, 6);
      body.innerHTML = tabs('quiz') + `<p class="about">Your closest matches, based on general breed tendencies:</p><ul class="list">${top.map(([b, sc]) =>
        `<li class="row"><button class="open" type="button" data-b="${b.i}">${portrait(b)}<span class="match"><b>${Math.round(sc * 100)}%</b><span>${esc(b.name)}<br><small>${esc(byCountry[b.c].name)}</small><progress class="meter" max="100" value="${Math.round(sc * 100)}" aria-hidden="true"></progress></span></span></button>${favBtn(b)}</li>`).join('')}</ul>
        <p class="src">A match is only a starting point. Every cat is an individual, no cat is truly allergy-free, and shelters have many wonderful mixed-breed cats.</p>
        <div class="actions"><button class="btn alt" type="button" data-quiz="again">Start again</button></div>`;
    } else {
      body.innerHTML = tabs('quiz') + QUIZ.map(([k, q, opts]) => `<fieldset><legend>${q}</legend><div class="opts">${opts.map(([v, l]) =>
        `<input type="radio" name="${k}" id="q-${k}-${v}" value="${v}"><label for="q-${k}-${v}">${l}</label>`).join('')}</div></fieldset>`).join('') +
        `<div class="actions"><button class="btn" type="button" data-quiz="go">Show my matches</button></div><p class="src" id="quiz-msg" role="status">Skip any question you do not mind about.</p>`;
    }
    selectPin(null);
  }

  // --- Compare ---
  function showCompare(a, b) {
    title.textContent = 'Compare breeds';
    const rows = [
      ['Origin', x => byCountry[x.c].name], ['Size', x => LAB.size[x.size]], ['Weight', x => x.weight], ['Lifespan', x => x.life],
      ['Coat', x => x.coat], ['Energy', x => LAB.energy[x.energy]], ['Grooming', x => LAB.groom[x.groom]],
      ['Voice', x => LAB.voice[x.voice]], ['Type', x => LAB.kind[x.kind]], ['Temperament', x => x.temper.join(', ')],
    ];
    body.innerHTML = `<table class="cmp"><thead><tr><th scope="col"><span class="sr">Feature</span></th>${[a, b].map(x => `<th scope="col">${portrait(x)}${esc(x.name)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([l, f]) => `<tr><th scope="row">${l}</th><td>${esc(f(a))}</td><td>${esc(f(b))}</td></tr>`).join('')}</tbody></table>
      <div class="actions mt"><button class="btn alt" type="button" data-go="${slug(a)}">About ${esc(a.name)}</button><button class="btn alt" type="button" data-go="${slug(b)}">About ${esc(b.name)}</button></div>
      <p class="src">Traits are general tendencies; individual cats vary.</p>`;
    selectPin(null);
  }

  // --- About ---
  function showAbout() {
    title.textContent = 'About Cat Atlas';
    const nChecked = BREEDS.filter(b => b.checked).length;
    body.innerHTML = `<div class="prose">
      <p>A world map of where cat breeds come from. Tap a cat, or a highlighted country, to meet the breed. After your first visit it also works with no connection.</p>
      <h3>Getting around</h3>
      <ul>
        <li>Drag to move the map and pinch or use the + and − buttons to zoom. The buttons along the top jump to a region.</li>
        <li>With a keyboard: Tab to a cat and press Enter. Arrow keys move the map, + and − zoom, 0 resets.</li>
        <li><strong>All breeds</strong> lets you search and filter, take a short quiz, compare two breeds and save favourites. <strong>Random cat</strong> picks one for you.</li>
        <li>Some breeds show a dashed line for where they went next. Each card also tells the history of the breed and what it looked like in the past.</li>
      </ul>
      <h3>How much to trust it</h3>
      <p>The breed summaries are general overviews written for this app. For ${nChecked} of ${BREEDS.length} breeds, the origin and summary were cross-checked against Wikipedia, and each card says so. The rest are marked "Not yet fact-checked". The history sections of ${BREEDS.filter(b => HISTORY[b.name].w).length} breeds were summarised from their Wikipedia articles; the rest say "not yet fact-checked". Weights, lifespans and traits (size, energy, grooming, voice) are typical ranges and tendencies that I have not verified against the breed registries, and every cat is different.</p>
      <p>This is not veterinary or buying advice. Before getting a cat, talk to a vet and consider a rescue or a registered breeder. No cat is completely allergy-free.</p>
      <h3>Privacy</h3>
      <p>Cat Atlas has no accounts, ads, cookies or tracking, and loads nothing from other websites. Your saved breeds stay on your device. The "Read more" links open Wikipedia in a new tab.</p>
      <h3>Credits</h3>
      <p>Map shapes: Natural Earth (public domain), via the world-atlas package. Borders are simplified and are not a statement about any boundary. Cat portraits are simple drawings, not photographs.</p>
      <p><small>Version ${esc(APP_VERSION)}</small></p>
    </div>`;
    selectPin(null);
  }

  // The address bar always matches what is open: #maine-coon, #maine-coon~ragdoll, #all, #quiz, #saved or #about.
  function route(h, focus) {
    if (h === last && !!h === sheet.open) return;
    last = h;
    if (!h) { if (sheet.open) sheet.close(); return; }
    const b = bySlug[h], cm = /^([a-z0-9-]+)~([a-z0-9-]+)$/.exec(h);
    if (h === 'about') showAbout();
    else if (h === 'all') showBrowse();
    else if (h === 'quiz') showQuiz();
    else if (h === 'saved') showSaved();
    else if (cm && bySlug[cm[1]] && bySlug[cm[2]]) showCompare(bySlug[cm[1]], bySlug[cm[2]]);
    else if (b) showCountry(b, focus);
    else { // unknown link: show the plain map
      last = null;
      if (sheet.open) sheet.close(); else history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    body.scrollTop = 0;
    if (!sheet.open) sheet.showModal();
  }
  function go(h, focus) {
    // Opening pushes one history entry, so the Back button closes the sheet. Moving around inside it replaces.
    if (hashNow() !== h) {
      if (sheet.open) history.replaceState(null, '', '#' + h);
      else { history.pushState(null, '', '#' + h); pushed = true; }
    }
    last = null; // always redraw, even if the address did not change
    route(h, !!focus);
  }
  addEventListener('popstate', () => route(hashNow(), true));
  addEventListener('hashchange', () => route(hashNow(), true));

  async function share(sl, btn) {
    const b = bySlug[sl];
    const url = `${location.origin}${location.pathname}#${sl}`;
    try {
      if (navigator.share) { await navigator.share({ title: `${b.name} · Cat Atlas`, text: `${b.name}, a cat breed from ${byCountry[b.c].name}`, url }); return; }
    } catch (err) { if (err && err.name === 'AbortError') return; }
    try {
      await navigator.clipboard.writeText(url);
      const old = btn.textContent; btn.textContent = 'Link copied'; say('Link copied');
      setTimeout(() => { btn.textContent = old; }, 2000);
    } catch { say('Could not copy. Copy the link from the address bar.'); }
  }

  function toggleFav(sl) {
    const b = bySlug[sl];
    if (favs.has(sl)) favs.delete(sl); else favs.add(sl);
    saveFavs();
    const on = favs.has(sl);
    body.querySelectorAll(`[data-fav="${sl}"]`).forEach(el => {
      el.setAttribute('aria-pressed', on);
      if (el.classList.contains('btn')) el.textContent = on ? 'Saved' : 'Save';
    });
    const t = body.querySelector('[data-tab="saved"]'); if (t) t.textContent = `Saved${favs.size ? ' (' + favs.size + ')' : ''}`;
    say(`${b.name} ${on ? 'saved' : 'removed from saved'}`);
    if (!on && hashNow() === 'saved') showSaved();
  }

  body.addEventListener('click', e => {
    const q = sel => e.target.closest(sel);
    let el;
    if ((el = q('[data-trip]'))) { const b = bySlug[el.dataset.trip]; keepTrip = { from: b.c, to: SPREAD[b.name].map(t => t[0]) }; return sheet.close(); }
    if ((el = q('[data-share]'))) return share(el.dataset.share, el);
    if ((el = q('[data-fav]'))) return toggleFav(el.dataset.fav);
    if ((el = q('[data-cmp]'))) { cmpFrom = el.dataset.cmp; return go('all'); }
    if ((el = q('[data-tab]'))) return go(el.dataset.tab);
    if (q('[data-cancel]')) { cmpFrom = null; return showBrowse(); }
    if ((el = q('[data-go]'))) return go(el.dataset.go, true);
    if ((el = q('[data-quiz]'))) {
      if (el.dataset.quiz === 'again') { quizResult = null; return showQuiz(); }
      const a = {};
      QUIZ.forEach(([k]) => { const r = body.querySelector(`input[name=${k}]:checked`); if (r) a[k] = isNaN(+r.value) ? r.value : +r.value; });
      if (!Object.keys(a).length) { $('quiz-msg').textContent = 'Pick at least one answer first.'; return; }
      quizResult = a; return showQuiz();
    }
    if ((el = q('[data-b]'))) {
      const b = BREEDS[+el.dataset.b], fromList = !!el.closest('.list');
      if (cmpFrom && fromList && slug(b) !== cmpFrom) { const a = cmpFrom; cmpFrom = null; return go(`${a}~${slug(b)}`); }
      go(slug(b), fromList);
      if (!fromList) say(`${b.name}, ${byCountry[b.c].name}`);
    }
  });

  // ---------- Map controls ----------
  const regionBox = $('regions');
  regionBox.innerHTML = Object.entries(REGIONS).map(([key, [label]]) => `<button type="button" data-r="${key}" aria-pressed="${key === 'all'}">${label}</button>`).join('');
  const setRegion = key => regionBox.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === key));
  regionBox.addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    setRegion(b.dataset.r); fitIds(REGIONS[b.dataset.r][1]);
    say(`Showing ${REGIONS[b.dataset.r][0]}`);
  });
  svg.addEventListener('pointerdown', () => setRegion(null));

  $('all').addEventListener('click', () => go('all'));
  $('about').addEventListener('click', () => go('about'));
  $('random').addEventListener('click', () => {
    const b = BREEDS[Math.floor(Math.random() * BREEDS.length)];
    go(slug(b), true); say(`${b.name}, ${byCountry[b.c].name}`);
  });
  $('close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); }); // tap the dimmed backdrop
  sheet.addEventListener('close', () => {
    selectPin(null);
    if (keepTrip) { // leave the dashed journey on the map after closing the card
      showJourney(keepTrip);
      fitIds([keepTrip.from, ...keepTrip.to]);
      say('Journey shown on the map');
      keepTrip = null;
    }
    last = null; cmpFrom = null;
    if (hashNow()) {
      if (pushed) history.back();
      else history.replaceState(null, '', location.pathname + location.search);
    }
    pushed = false;
    if (pendingReload) location.reload();
  });

  // ---------- Offline support ----------
  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {}); // the app works fine online without it
    // When an updated version takes over, reload so you see it, but never while you are reading a card.
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      if (sheet.open) pendingReload = true;
      else { reloaded = true; location.reload(); }
    });
  }
})();
