// Bombsite cases and skins: earn cases from matches, open them for weapon skins, equip one skin per gun.
// Everything is cosmetic and saved in this browser only (localStorage), so it never changes how a match plays.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ── Rarities (odds per case) ──
  const RAR = {
    standard: { name: 'Standard', col: '#4b8dff', odds: 79.92 },
    elite: { name: 'Elite', col: '#9a5bff', odds: 15.98 },
    prized: { name: 'Prized', col: '#e03fd8', odds: 3.2 },
    legend: { name: 'Legendary', col: '#ff4d4d', odds: 0.64 },
    exotic: { name: 'Exotic', col: '#f5c518', odds: 0.26 },
  };
  const RAR_ORDER = ['standard', 'elite', 'prized', 'legend', 'exotic'];
  const KNIFE_NAME = { karambit: '★ Karambit', butterfly: '★ Butterfly Knife', bowie: '★ Bowie Knife' };
  const nameOf = s => s.knife ? KNIFE_NAME[s.knife] : GUN_NAME[s.gun];
  const GUN_NAME = { glock: 'P-18', usp: 'K-45', deagle: 'Viper .50', smg: 'Hornet', shotgun: 'Brawler', galil: 'Scrapper', famas: 'Burstline', ak: 'AR-7', m4: 'M-Carbine', scout: 'Scout', awp: 'Longbow', knife: '★ Knife' };

  // ── The Dunehold Case ──
  // pat: solid | camo | tiger | fade | hex | marble · c: three colours · scale: pattern size · shine: 0..1 gloss · wear: [min, max]
  const SKINS = [
    { id: 'p18-sandcastle', gun: 'glock', name: 'Sandcastle', r: 'standard', pat: 'camo', c: [0xd2b07a, 0x8f6e45, 0x5d4a33], scale: 26 },
    { id: 'k45-slate', gun: 'usp', name: 'Slate', r: 'standard', pat: 'solid', c: [0x5a7390, 0x2d3a4b, 0x2d3a4b], scale: 14, shine: 0.3 },
    { id: 'hornet-toxic', gun: 'smg', name: 'Toxic', r: 'standard', pat: 'hex', c: [0x2e3529, 0x9be22d, 0x5f7f1c], scale: 22 },
    { id: 'scrapper-rustbelt', gun: 'galil', name: 'Rust Belt', r: 'standard', pat: 'marble', c: [0x7d4325, 0x3a271b, 0xc4803f], scale: 9 },
    { id: 'burstline-arctic', gun: 'famas', name: 'Arctic', r: 'standard', pat: 'camo', c: [0xe9eff3, 0x9fb1bf, 0x56687a], scale: 14 },
    { id: 'brawler-moss', gun: 'shotgun', name: 'Moss', r: 'standard', pat: 'tiger', c: [0x6c7a47, 0x2c3322, 0x9ea56c], scale: 9 },
    { id: 'viper-ember', gun: 'deagle', name: 'Ember', r: 'elite', pat: 'fade', c: [0xffc04a, 0xd6451b, 0x2a0d05], scale: 30, shine: 0.45 },
    { id: 'ar7-jungle', gun: 'ak', name: 'Jungle Tiger', r: 'elite', pat: 'tiger', c: [0xe39a2a, 0x1d1a14, 0xf3d49a], scale: 9 },
    { id: 'mcarbine-cobalt', gun: 'm4', name: 'Cobalt', r: 'elite', pat: 'hex', c: [0x1f4fbf, 0x0d1530, 0x6fb8ff], scale: 18, shine: 0.3 },
    { id: 'scout-riptide', gun: 'scout', name: 'Riptide', r: 'elite', pat: 'marble', c: [0x0f6f86, 0x08303d, 0x8fe6f0], scale: 8, shine: 0.2 },
    { id: 'ar7-neon', gun: 'ak', name: 'Neon Rider', r: 'prized', pat: 'fade', c: [0x22e0ff, 0x7a2bff, 0xff2fa8], scale: 20, shine: 0.35 },
    { id: 'longbow-dragon', gun: 'awp', name: 'Dragon Scale', r: 'prized', pat: 'hex', c: [0x1d7a3e, 0x08180e, 0xe7c35a], scale: 22, shine: 0.3 },
    { id: 'mcarbine-solar', gun: 'm4', name: 'Solar Flare', r: 'prized', pat: 'fade', c: [0xd1261b, 0xff8a1f, 0xfff07a], scale: 20, shine: 0.35 },
    { id: 'ar7-inferno', gun: 'ak', name: 'Inferno', r: 'legend', pat: 'marble', c: [0x1a0a06, 0xff4a12, 0xffd23a], scale: 7, shine: 0.3 },
    { id: 'longbow-storm', gun: 'awp', name: 'Storm', r: 'legend', pat: 'marble', c: [0x18203a, 0x4fc3ff, 0xf2fbff], scale: 6, shine: 0.4 },
    // Exotic: knives. knife = which knife model; pat 'none' = plain steel
    { id: 'knife-fade', gun: 'knife', knife: 'karambit', name: 'Fade', r: 'exotic', pat: 'fade', c: [0xffd64a, 0xff3fa4, 0x7a3cff], scale: 40, shine: 0.85, wear: [0, 0.08] },
    { id: 'knife-gold', gun: 'knife', knife: 'butterfly', name: 'Gold Leaf', r: 'exotic', pat: 'solid', c: [0xf0c050, 0xa87418, 0xa87418], scale: 30, shine: 1, wear: [0, 0.2] },
    { id: 'knife-night', gun: 'knife', knife: 'bowie', name: 'Night Tiger', r: 'exotic', pat: 'tiger', c: [0x2a2f3a, 0x0a0b0e, 0x6c7890], scale: 30, shine: 0.6 },
    { id: 'karambit-plain', gun: 'knife', knife: 'karambit', name: 'Plain', r: 'exotic', pat: 'none', c: [0xffffff], wear: [0, 0.5] },
    { id: 'karambit-amber', gun: 'knife', knife: 'karambit', name: 'Amber Tiger', r: 'exotic', pat: 'tiger', c: [0xf2a33a, 0x2a1606, 0xffd08a], scale: 34, shine: 0.7, wear: [0, 0.1] },
    { id: 'butterfly-plain', gun: 'knife', knife: 'butterfly', name: 'Plain', r: 'exotic', pat: 'none', c: [0xffffff], wear: [0, 0.5] },
    { id: 'butterfly-deepsea', gun: 'knife', knife: 'butterfly', name: 'Deep Sea', r: 'exotic', pat: 'marble', c: [0x061a3a, 0x1fa3ff, 0x9ff3ff], scale: 22, shine: 0.7 },
    { id: 'bowie-plain', gun: 'knife', knife: 'bowie', name: 'Plain', r: 'exotic', pat: 'none', c: [0xffffff], wear: [0, 0.5] },
    { id: 'bowie-fade', gun: 'knife', knife: 'bowie', name: 'Fade', r: 'exotic', pat: 'fade', c: [0xffd64a, 0xff3fa4, 0x7a3cff], scale: 40, shine: 0.85, wear: [0, 0.08] },
    { id: 'bowie-storm', gun: 'knife', knife: 'bowie', name: 'Storm', r: 'exotic', pat: 'marble', c: [0x18203a, 0x4fc3ff, 0xf2fbff], scale: 18, shine: 0.5 },
  ];
  const SKIN = Object.fromEntries(SKINS.map(s => [s.id, s]));
  const CASE = { id: 'dunehold', name: 'Dunehold Case', skins: SKINS };
  const WEAR = [[0.07, 'Pristine'], [0.15, 'Light Wear'], [0.38, 'Used'], [0.45, 'Worn'], [1.01, 'Battered']];
  const wearName = w => WEAR.find(x => w < x[0])[1];

  // ── Inventory (this browser only) ──
  const KEY = 'bombsite-inv';
  function load() {
    try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && Array.isArray(v.items)) return { cases: v.cases | 0, items: v.items.filter(i => SKIN[i.s]), eq: v.eq || {}, n: v.n | 0 }; } catch (e) { }
    return { cases: 0, items: [], eq: {}, n: 0 };
  }
  let inv = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(inv)); } catch (e) { } }

  // What a single owned item looks like to the gun models
  function skinOf(item) {
    const s = SKIN[item.s];
    return { id: s.id + ':' + item.seed, knife: s.knife, pat: s.pat, c: s.c, scale: s.scale, shine: s.shine || 0, wear: item.w, seed: (item.seed % 97) * 0.731 };
  }
  // The skin equipped on a gun model id (look), or null
  function skinFor(gun) {
    const uid = inv.eq[gun]; if (!uid) return null;
    const it = inv.items.find(i => i.u === uid); return it && SKIN[it.s].gun === gun ? skinOf(it) : null;
  }

  // ── Rolling ──
  function roll() {
    let x = Math.random() * 100, r = 'standard';
    for (const k of RAR_ORDER) { x -= RAR[k].odds; if (x < 0) { r = k; break; } }
    const pool = SKINS.filter(s => s.r === r), s = pool[Math.random() * pool.length | 0];
    const [a, b] = s.wear || [0, 0.8];
    return { u: ++inv.n + '-' + Date.now().toString(36), s: s.id, w: +(a + Math.random() * (b - a)).toFixed(4), seed: Math.random() * 1000 | 0, t: Date.now() };
  }

  // ── Cases from a match ──
  // stats: { finished, won, kills, deaths, mvps, top, ranked, level, levelName } → { n, why: [[label, count]], cap, capped }
  // level: practice difficulty (Easy 0 … Expert 3) or the ranked bots' tier (Bronze 0 … Champion 5): +1 case per step up.
  // Ranked pays 50% more on top, and the per-match cap grows with the level.
  function reward(m) {
    if (!m.finished) return { n: 0, why: [], cap: 0, capped: false };
    const why = [['Finished the match', 1]], lv = Math.max(0, m.level | 0);
    if (m.won) why.push(['Won', 1]);
    const k = Math.floor(m.kills / 8); if (k) why.push([`${m.kills} kills`, k]);
    if (m.top && m.kills > 0) why.push(['Top fragger', 1]);
    if (m.mvps >= 3) why.push([`${m.mvps} MVPs`, 1]);
    if (lv) why.push([m.levelName || 'Harder bots', lv]);
    let n = 0; for (const w of why) n += w[1];
    let cap = 5 + lv;
    if (m.ranked) { const extra = Math.ceil(n * 0.5); why.push(['Ranked +50%', extra]); n += extra; cap = Math.ceil(cap * 1.5); }
    const capped = n > cap; n = Math.min(cap, n);
    inv.cases += n; save(); renderInv();
    return { n, why, cap, capped };
  }

  // ── Pictures of the skins ──
  let THREE = null, models = null, audio = null, R3 = null, scene = null, cam = null;
  const thumbs = new Map();
  function setup3d() {
    if (R3 || !THREE) return !!R3;
    try { R3 = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return false; }
    R3.setPixelRatio(1); R3.setSize(512, 256, false);
    scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x55473a, 0.95));
    const d = new THREE.DirectionalLight(0xffffff, 0.8); d.position.set(-1, 1.4, 0.6); scene.add(d);
    const d2 = new THREE.DirectionalLight(0xffffff, 0.35); d2.position.set(1, 0.3, -1); scene.add(d2);
    cam = new THREE.OrthographicCamera(-1, 1, 0.5, -0.5, -10, 10);
    return true;
  }
  // Put a gun in the middle of the picture, seen from its left side, muzzle pointing left
  let shown = null, shownKey = '';
  function frame(gun, skin, yaw) {
    const k = gun + '|' + (skin ? skin.id + skin.wear : '');
    if (k !== shownKey) {
      if (shown) scene.remove(shown);
      const inner = models.gun(gun, skin), box = new THREE.Box3().setFromObject(inner), c = box.getCenter(new THREE.Vector3());
      inner.position.sub(c);
      shown = new THREE.Group(); shown.add(inner); scene.add(shown); shownKey = k;
      shown.userData.size = box.getSize(new THREE.Vector3());
    }
    const sz = shown.userData.size, half = Math.max(sz.z * 0.56, sz.y * 1.12);
    cam.left = -half; cam.right = half; cam.top = half / 2; cam.bottom = -half / 2; cam.updateProjectionMatrix();
    cam.position.set(-3, 0.15 * half, 0); cam.lookAt(0, 0, 0);
    shown.rotation.set(0, yaw || 0, 0);
    R3.render(scene, cam);
  }
  function thumb(gun, skin) {
    const k = gun + '|' + (skin ? skin.id + skin.wear : '');
    if (thumbs.has(k)) return thumbs.get(k);
    if (!setup3d()) return '';
    frame(gun, skin, 0);
    const url = R3.domElement.toDataURL('image/png');
    thumbs.set(k, url); return url;
  }

  // ── Sounds ──
  function tone(f, dur, vol, type) {
    const ctx = audio && audio.ctx; if (!ctx || (muted && muted())) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const tick = () => tone(1300, 0.035, 0.05, 'square');
  function fanfare(r) {
    const steps = { standard: [523], elite: [523, 659], prized: [523, 659, 784], legend: [523, 659, 784, 1047], exotic: [523, 659, 784, 1047, 1319] }[r];
    steps.forEach((f, i) => setTimeout(() => tone(f, 0.25, 0.07, 'triangle'), i * 90));
  }

  // ── Menu card ──
  let filter = 'all';
  function renderInv() {
    const box = $('csInv'); if (!box) return;
    $('csCount').textContent = inv.cases;
    $('csOpen').disabled = inv.cases < 1;
    $('csOpen').textContent = inv.cases > 0 ? `Open case (${inv.cases})` : 'No cases yet';
    const items = inv.items.slice().sort((a, b) => RAR_ORDER.indexOf(SKIN[b.s].r) - RAR_ORDER.indexOf(SKIN[a.s].r) || b.t - a.t);
    $('csEmpty').hidden = items.length > 0;
    box.innerHTML = items.map(it => {
      const s = SKIN[it.s], on = inv.eq[s.gun] === it.u;
      return `<button type="button" class="skin${on ? ' eq' : ''}" data-u="${esc(it.u)}" style="--rc:${RAR[s.r].col}" title="${on ? 'Click to unequip' : 'Click to equip'}">
        <img alt="" src="${thumb(s.gun, skinOf(it))}"><b>${esc(nameOf(s))} | ${esc(s.name)}</b><small>${wearName(it.w)} · ${it.w.toFixed(3)}</small>${on ? '<em>Equipped</em>' : ''}</button>`;
    }).join('');
  }
  function toggleEquip(uid) {
    const it = inv.items.find(i => i.u === uid); if (!it) return;
    const g = SKIN[it.s].gun;
    if (inv.eq[g] === uid) delete inv.eq[g]; else inv.eq[g] = uid;
    save(); renderInv(); if (onChange) onChange();
  }
  function renderOdds() {
    $('csOdds').innerHTML = RAR_ORDER.map(r => `<div class="oddrow" style="--rc:${RAR[r].col}"><span>${RAR[r].name}</span><b>${RAR[r].odds}%</b><small>${SKINS.filter(s => s.r === r).map(s => esc(nameOf(s) + ' | ' + s.name)).join(' · ')}</small></div>`).join('');
  }

  // ── Opening ──
  const TILE = 132; // px per reel tile, gap included
  let spinning = false, revealRaf = 0, last = null;
  function openCase() {
    if (spinning || inv.cases < 1) return;
    if (audio && audio.init) audio.init();
    inv.cases--; const won = roll(); inv.items.push(won); save();
    last = won; spinning = true;
    // Reel: random items by the same odds, the prize at slot 42
    const strip = [];
    for (let i = 0; i < 50; i++) {
      if (i === 42) { strip.push(SKIN[won.s]); continue; }
      let x = Math.random() * 100, r = 'standard';
      for (const k of RAR_ORDER) { x -= RAR[k].odds; if (x < 0) { r = k; break; } }
      if (r === 'exotic') { strip.push(null); continue; }
      const pool = SKINS.filter(s => s.r === r); strip.push(pool[Math.random() * pool.length | 0]);
    }
    const reel = $('csReel');
    reel.innerHTML = strip.map(s => s ? `<div class="tile" style="--rc:${RAR[s.r].col}"><img alt="" src="${thumb(s.gun, { id: s.id, knife: s.knife, pat: s.pat, c: s.c, scale: s.scale, shine: s.shine || 0, wear: 0.05, seed: 3 })}"><span>${esc(nameOf(s))}</span><b>${esc(s.name)}</b></div>`
      : `<div class="tile gold" style="--rc:${RAR.exotic.col}"><i>★</i><span>Rare special item</span></div>`).join('');
    $('csBox').hidden = false; $('csSpin').hidden = false; $('csReveal').hidden = true;
    const view = $('csWin').clientWidth || 600;
    const end = 42 * TILE + TILE / 2 - view / 2 + (Math.random() - 0.5) * TILE * 0.7, dur = 5600, t0 = performance.now();
    let lastTile = -1;
    reel.style.transform = 'translateX(0px)';
    const step = now => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4), x = end * e;
      reel.style.transform = `translateX(${-x}px)`;
      const tl = Math.floor((x + view / 2) / TILE); if (tl !== lastTile) { lastTile = tl; tick(); }
      if (t < 1) requestAnimationFrame(step); else setTimeout(reveal, 450);
    };
    requestAnimationFrame(step);
    renderInv();
  }
  function reveal() {
    spinning = false;
    const it = last, s = SKIN[it.s], rr = RAR[s.r];
    $('csSpin').hidden = true; $('csReveal').hidden = false;
    $('csRevName').innerHTML = `${esc(nameOf(s))} | <b>${esc(s.name)}</b>`;
    $('csRevRar').textContent = rr.name; $('csReveal').style.setProperty('--rc', rr.col);
    $('csRevWear').textContent = `${wearName(it.w)} · wear ${it.w.toFixed(3)} · pattern ${it.seed}`;
    $('csEquip').textContent = inv.eq[s.gun] === it.u ? 'Equipped' : 'Equip';
    $('csAgain').hidden = inv.cases < 1; $('csAgain').textContent = `Open another (${inv.cases})`;
    fanfare(s.r);
    // Turning 3D view of the new skin
    const cv = $('csRevCv'), ctx2 = cv.getContext('2d'), t0 = performance.now();
    if (setup3d()) {
      cancelAnimationFrame(revealRaf);
      const spin = now => {
        if ($('csReveal').hidden || $('csBox').hidden) return;
        frame(s.gun, skinOf(it), Math.sin((now - t0) / 1400) * 0.6);
        ctx2.clearRect(0, 0, cv.width, cv.height); ctx2.drawImage(R3.domElement, 0, 0, cv.width, cv.height);
        revealRaf = requestAnimationFrame(spin);
      };
      revealRaf = requestAnimationFrame(spin);
    }
  }
  function closeBox() { if (spinning) return; $('csBox').hidden = true; cancelAnimationFrame(revealRaf); renderInv(); }

  let onChange = null, muted = null;
  function init(o) {
    THREE = o.THREE; models = o.models; audio = o.audio; onChange = o.onChange || null; muted = o.muted || null;
    if (!$('csCard')) return;
    $('csOpen').onclick = openCase;
    $('csAgain').onclick = openCase;
    $('csClose').onclick = closeBox;
    $('csEquip').onclick = () => { if (last) { const s = SKIN[last.s]; if (inv.eq[s.gun] !== last.u) toggleEquip(last.u); $('csEquip').textContent = 'Equipped'; } };
    $('csInv').onclick = ev => { const b = ev.target.closest('.skin'); if (b) toggleEquip(b.dataset.u); };
    $('csOddsBtn').onclick = () => { const o2 = $('csOdds'); o2.hidden = !o2.hidden; if (!o2.hidden) renderOdds(); };
    renderInv();
  }

  window.BombsiteCases = {
    init, reward, skinFor, openCase, renderInv, SKINS, RAR, CASE,
    get cases() { return inv.cases; },
    give(n) { inv.cases += n | 0; save(); renderInv(); },
    show() { $('csCard') && $('csCard').scrollIntoView({ behavior: 'smooth', block: 'center' }); if (inv.cases > 0) openCase(); },
  };
})();
