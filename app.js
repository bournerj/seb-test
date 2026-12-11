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
  BREEDS.forEach((b, i) => { b.i = i; byCountry[b.c].breeds.push(b); });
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
  world.setAttribute('aria-hidden', 'true');
  svg.append(world, pins);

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
      <circle class="bg" r="15"/>
      <path class="cat" d="${CAT}" transform="translate(0 1.5) scale(.95)"/>
      ${n > 1 ? `<circle class="nb" cx="13" cy="-12" r="9"/><text class="n" x="13" y="-8">${n}</text>` : ''}
    </g>`;
  }).join('');
  const pinEls = [...pins.children];

  // View state: screen = map * k + (tx, ty)
  let k = 1, tx = 0, ty = 0, W = 0, H = 0, kMin = 1;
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

  // ---------- Sheet and links ----------
  const sheet = $('sheet'), body = $('sheet-body'), title = $('sheet-title');
  let selPin = null, pushed = false, last = null, pendingReload = false;
  const hashNow = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };

  function breedCard(b) {
    const c = byCountry[b.c];
    const where = b.where === c.name ? c.name : `${b.where}, ${c.name}`;
    return `<div class="hero">${portrait(b)}<div><h3>${esc(b.name)}</h3><p>${esc(where)}</p></div></div>
      <dl class="stats">
        <div><dt>Weight</dt><dd>${esc(b.weight)}</dd></div>
        <div><dt>Lifespan</dt><dd>${esc(b.life)}</dd></div>
        <div class="wide"><dt>Coat</dt><dd>${esc(b.coat)}</dd></div>
      </dl>
      <ul class="tags" aria-label="Temperament">${b.temper.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="about">${esc(b.about)}</p>
      <button class="btn" type="button" data-share="${slug(b)}">Share this breed</button>`;
  }

  function selectPin(id) {
    if (selPin) selPin.classList.remove('sel');
    selPin = id ? pins.querySelector(`[data-id="${id}"]`) : null;
    if (selPin) selPin.classList.add('sel');
  }

  function showCountry(b) {
    const c = byCountry[b.c];
    title.textContent = `${c.name} · ${c.breeds.length} breed${c.breeds.length > 1 ? 's' : ''}`;
    body.innerHTML = (c.breeds.length > 1
      ? `<div class="chips" role="group" aria-label="Breeds from ${esc(c.name)}">${c.breeds.map(x =>
          `<button type="button" data-b="${x.i}" aria-pressed="${x === b}">${esc(x.name)}</button>`).join('')}</div>`
      : '') + breedCard(b);
    body.scrollTop = 0;
    const chip = body.querySelector('[aria-pressed=true]');
    if (chip) chip.scrollIntoView({ inline: 'center', block: 'nearest' });
    selectPin(c.id);
  }

  function showList() {
    title.textContent = `All ${BREEDS.length} breeds`;
    body.innerHTML = `<input class="search" type="search" placeholder="Search breed or country" aria-label="Search breeds" autocomplete="off"><ul class="list"></ul>`;
    body.querySelector('.search').addEventListener('input', e => fillList(e.target.value));
    fillList('');
    selectPin(null);
  }
  function fillList(q) {
    const t = q.trim().toLowerCase();
    const items = [...BREEDS].sort((a, b) => a.name.localeCompare(b.name))
      .filter(b => !t || b.name.toLowerCase().includes(t) || byCountry[b.c].name.toLowerCase().includes(t));
    body.querySelector('.list').innerHTML = items.length
      ? items.map(b => `<li><button type="button" data-b="${b.i}">${portrait(b)}<span>${esc(b.name)}<br><small>${esc(byCountry[b.c].name)}</small></span></button></li>`).join('')
      : '<li class="empty">No breeds match.</li>';
  }

  function showAbout() {
    title.textContent = 'About Cat Atlas';
    body.innerHTML = `<div class="prose">
      <p>A world map of where cat breeds come from. Tap a cat, or a highlighted country, to meet the breed. After your first visit it also works with no connection.</p>
      <h3>Getting around</h3>
      <ul>
        <li>Drag to move the map and pinch or use the + and − buttons to zoom.</li>
        <li>With a keyboard: Tab to a cat and press Enter. Arrow keys move the map, + and − zoom, 0 resets.</li>
        <li><strong>All breeds</strong> lists every breed with search, if you would rather not use the map.</li>
      </ul>
      <h3>How much to trust it</h3>
      <p>The breed summaries are general overviews written for this app. They have not yet been checked against the breed registries (CFA, TICA, FIFe, GCCF). Weights and lifespans are typical ranges, and every cat is different. Where a breed's origin is disputed, treat the map as one reasonable answer.</p>
      <p>This is not veterinary or buying advice. Before getting a cat, talk to a vet and consider a rescue or a registered breeder.</p>
      <h3>Privacy</h3>
      <p>Cat Atlas has no accounts, ads, cookies or tracking, and loads nothing from other websites. It stores only its own files on your device so it can work offline.</p>
      <h3>Credits</h3>
      <p>Map shapes: Natural Earth (public domain), via the world-atlas package. Borders are simplified and are not a statement about any boundary. Cat portraits are simple drawings, not photographs.</p>
      <p><small>Version ${esc(APP_VERSION)}</small></p>
    </div>`;
    selectPin(null);
  }

  // The address bar always matches what is open: #maine-coon, #all or #about.
  function route(h, fromUrl) {
    if (h === last && !!h === sheet.open) return;
    last = h;
    if (!h) { if (sheet.open) sheet.close(); return; }
    const b = bySlug[h];
    if (h === 'about') showAbout();
    else if (h === 'all') showList();
    else if (b) { showCountry(b); if (fromUrl) centreOn(b.c, 2.5); }
    else { // unknown link: show the plain map
      last = null;
      if (sheet.open) sheet.close(); else history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    if (!sheet.open) sheet.showModal();
  }
  function go(h) {
    // Opening pushes one history entry, so the Back button closes the sheet. Moving around inside it replaces.
    if (hashNow() !== h) {
      if (sheet.open) history.replaceState(null, '', '#' + h);
      else { history.pushState(null, '', '#' + h); pushed = true; }
    }
    route(h, false);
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

  body.addEventListener('click', e => {
    const sh = e.target.closest('[data-share]');
    if (sh) { share(sh.dataset.share, sh); return; }
    const btn = e.target.closest('[data-b]');
    if (!btn) return;
    const b = BREEDS[+btn.dataset.b];
    const fromList = !!btn.closest('.list');
    go(slug(b));
    if (fromList) centreOn(b.c, 2.5);
    else say(`${b.name}, ${byCountry[b.c].name}`);
  });

  $('all').addEventListener('click', () => go('all'));
  $('about').addEventListener('click', () => go('about'));
  $('close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); }); // tap the dimmed backdrop
  sheet.addEventListener('close', () => {
    selectPin(null);
    last = null;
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
