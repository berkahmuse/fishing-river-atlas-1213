// RIVER ATLAS — 5 Fishing Spots, 15 Fish, 6 Lures, 1 Boss Catfish.
// Map the river, pick a spot/lure/depth, cast at a visible fish, read its
// chase, strike on the bite, then win a stamina duel against its run pattern.
import { SPOTS, SPECIES, LURES, RODS, QUESTS, speciesById, lureById, spotById } from './data.js';
import { drawFish, drawAngler, drawTree } from './fishart.js';
import { audioInit, toggleMute, isMuted, sfx } from './audio.js';

const cv = document.getElementById('game'), c = cv.getContext('2d');
const W = 1280, H = 720, SURF = 302, BOT = 694;
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 7) >>> 0;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const G = {
  screen: 'map', phase: 'aim', panel: null, paused: false, t: 0, day: 1,
  spot: spotById('pool'), lure: 'worm', rod: 'bamboo', depth: 0.7, drag: 0.5,
  coins: 140, caught: 0, score: 0, earned: 0, biggest: 0, bossHooked: 0,
  ownedLures: new Set(['worm']), ownedRods: new Set(['bamboo']),
  journal: {}, log: [], questsDone: new Set(),
  fish: [], lurePos: null, castAnim: null, hooked: null, lastCatch: null,
  biteTimer: 0, nibbles: 0, msg: '', msgT: 0, shake: 0, particles: [], ripples: [],
  mouse: { x: 800, y: 480, down: false }, keys: {}, buttons: [], hint: '',
  duel: null, shopTab: 'lures', tutorial: true,
};
try { const s = JSON.parse(localStorage.getItem('river-atlas') || 'null'); if (s) Object.assign(G, s, { ownedLures: new Set(s.ownedLures), ownedRods: new Set(s.ownedRods), questsDone: new Set(s.questsDone), fish: [], buttons: [], particles: [], ripples: [], keys: {}, mouse: G.mouse, spot: spotById(s.spotId || 'pool') }); } catch { /* fresh day */ }
function save() { try { localStorage.setItem('river-atlas', JSON.stringify({ coins: G.coins, caught: G.caught, score: G.score, earned: G.earned, biggest: G.biggest, journal: G.journal, log: G.log.slice(-30), lure: G.lure, rod: G.rod, spotId: G.spot.id, ownedLures: [...G.ownedLures], ownedRods: [...G.ownedRods], questsDone: [...G.questsDone], day: G.day })); } catch { /* private mode */ } }

// ---------- fish population ----------
function spawnFish() {
  G.fish = [];
  const ids = G.spot.species;
  for (let i = 0; i < 9; i++) {
    let id = ids[Math.floor(rnd() * ids.length)];
    if (id === 'boss' && rnd() > 0.35) id = ids[0];
    const sp = speciesById(id), kg = rr(sp.kg[0], sp.kg[1]);
    G.fish.push({ sp, kg, x: rr(430, 1210), y: SURF + 40 + clamp(sp.depth + rr(-0.14, 0.14), 0.05, 0.97) * (BOT - SURF - 70),
      dir: rnd() > 0.5 ? 1 : -1, speed: rr(14, 34), phase: rr(0, 9), mood: 'cruise', interest: 0, homeY: 0 });
    G.fish[i].homeY = G.fish[i].y;
  }
  if (G.spot.id === 'pool' || G.spot.id === 'mouth') { // the boss always lurks somewhere deep
    const sp = speciesById('boss');
    G.fish.push({ sp, kg: rr(14, 20), x: rr(900, 1150), y: BOT - 52, dir: -1, speed: 11, phase: 2, mood: 'cruise', interest: 0, homeY: BOT - 52 });
  }
}
const fishLen = (f) => clamp(46 + Math.cbrt(f.kg) * 52, 52, 215);

// ---------- flow ----------
function goFishing() { G.screen = 'fish'; G.phase = 'aim'; G.hooked = null; G.lurePos = null; spawnFish(); say(`${G.spot.name} — aim with the mouse, click to cast at a fish.`); sfx.ui(); }
function castTo(tx, ty) {
  G.phase = 'castfly'; sfx.cast();
  G.castAnim = { t: 0, tx: clamp(tx, 380, 1240), ty: clamp(ty, SURF + 26, BOT - 30) };
}
function landLure() {
  const a = G.castAnim; G.castAnim = null; G.phase = 'wait'; G.nibbles = 0;
  G.lurePos = { x: a.tx, y: SURF + 8, targetY: SURF + 30 + G.depth * (BOT - SURF - 70), wig: 0 };
  ripple(a.tx, SURF + 6, 26); splash(a.tx, SURF, 14); sfx.plop();
  say('Lure sinking… twitch it with A / D or mouse wiggle. Watch who follows.');
}
function startBite(f) { G.phase = 'bite'; G.hooked = f; G.biteTimer = 0.85; f.mood = 'bite'; sfx.bite(); splash(f.x, SURF + 4, 10); say('BITE! Press SPACE or click to strike!'); }
function strike() {
  if (G.phase !== 'bite') return;
  const f = G.hooked, rod = RODS.find((r) => r.id === G.rod);
  G.phase = 'duel';
  G.duel = { dist: clamp(0.45 + f.kg * 0.05, 0.5, 1), stamina: 1, tension: 42, run: 0, runT: 1.2, runKind: 'rest', reelClick: 0 };
  if (f.sp.id === 'boss') { G.bossHooked = 1; sfx.boss(); say('OLD LANTERN! Lean against its runs, reel only when it rests!'); }
  else say(`Hooked a ${f.sp.name}! Hold SPACE to reel, lean A/D against its run, W/S = drag.`);
  f.mood = 'hooked'; G.shake = 5; splash(f.x, SURF, 22); checkQuests();
}
function landFish() {
  const f = G.hooked, value = Math.round(f.kg * f.sp.value);
  G.phase = 'caught'; G.lastCatch = { ...f, value }; G.caught++; G.biggest = Math.max(G.biggest, f.kg);
  G.journal[f.sp.id] = Math.max(G.journal[f.sp.id] || 0, f.kg);
  G.score += Math.round(value / 4) + f.sp.rare * 25;
  G.log.unshift({ name: f.sp.name, kg: +f.kg.toFixed(2), value, spot: G.spot.name.split('· ')[1], day: G.day });
  splash(330, SURF, 34); sfx.catchFanfare(); if (f.sp.id === 'boss') sfx.boss();
  say(`Landed! ${f.sp.name}, ${f.kg.toFixed(2)} kg — worth ${value} coins.`);
  checkQuests(); save();
}
function loseFish(why) {
  sfx.snap(); G.phase = 'aim'; G.hooked = null; G.lurePos = null; G.duel = null; spawnFish();
  say(why); G.shake = 7;
}
function sellCatch() { if (!G.lastCatch) return; G.coins += G.lastCatch.value; G.earned += G.lastCatch.value; sfx.coin(); G.lastCatch = null; G.phase = 'aim'; spawnFish(); checkQuests(); save(); }
function releaseCatch() { G.score += 40; say('Released with respect. +40 score.'); G.lastCatch = null; G.phase = 'aim'; spawnFish(); save(); }
function checkQuests() {
  const m = { caught: G.caught, biggest: G.biggest, species: Object.keys(G.journal).length, earned: G.earned, boss: G.bossHooked };
  for (const q of QUESTS) if (!G.questsDone.has(q.id) && m[q.metric] >= q.goal) {
    G.questsDone.add(q.id); G.coins += q.reward; say(`Quest done: ${q.text}  +${q.reward} coins!`); sfx.coin();
  }
}
function say(m) { G.msg = m; G.msgT = 6; }
function ripple(x, y, r) { G.ripples.push({ x, y, r: 4, max: r }); }
function splash(x, y, n) { for (let i = 0; i < n; i++) G.particles.push({ x: x + rr(-14, 14), y, vx: rr(-70, 70), vy: rr(-190, -40), life: rr(0.35, 0.8), col: '#dff4ff' }); }

// ---------- update ----------
function update(dt) {
  if (G.paused) return;
  G.t += dt; G.msgT = Math.max(0, G.msgT - dt); G.shake = Math.max(0, G.shake - dt * 14);
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.ripples) r.r += dt * 46;
  G.ripples = G.ripples.filter((r) => r.r < r.max);
  if (rnd() < dt * 1.4) ripple(rr(360, 1240), SURF + rr(2, 14), rr(16, 42));
  if (G.screen !== 'fish') return;

  const lure = lureById(G.lure);
  if (G.phase === 'castfly' && G.castAnim) { G.castAnim.t += dt * 1.5; if (G.castAnim.t >= 1) landLure(); }
  if (G.lurePos && (G.phase === 'wait' || G.phase === 'bite')) {
    const L = G.lurePos;
    L.y = lerp(L.y, L.targetY, dt * (0.4 + lure.sink * 1.6));
    L.x += Math.sin(G.t * 2.2) * G.spot.flow * 16 * dt + (G.keys.a ? -90 * dt : 0) + (G.keys.d ? 90 * dt : 0);
    L.x = clamp(L.x, 360, 1250); L.wig = Math.max(0, L.wig - dt * 2);
    if (G.keys.a || G.keys.d) L.wig = 1;
  }
  // fish AI: cruise, notice a well-matched lure, chase, flee a bad splash, bite
  for (const f of G.fish) {
    if (f === G.hooked && (G.phase === 'duel' || G.phase === 'bite' || G.phase === 'caught')) continue;
    const L = G.lurePos;
    let tx = null, ty = null, sp = f.speed;
    if (L && G.phase === 'wait') {
      const dist = Math.hypot(f.x - L.x, f.y - L.y);
      const depthMatch = 1 - Math.abs((L.y - SURF) / (BOT - SURF) - f.sp.depth);
      const fav = f.sp.lure === G.lure ? 1.5 : 0.75;
      if (dist < 330 && depthMatch > 0.55) f.interest = clamp(f.interest + dt * fav * depthMatch * (0.5 + L.wig), 0, 1.4);
      else f.interest = Math.max(0, f.interest - dt * 0.25);
      if (f.interest > 0.35) { f.mood = 'chase'; tx = L.x; ty = L.y; sp = 52 + f.interest * 55; }
      if (dist < 34 && f.interest > 0.8) {
        if (G.nibbles < 2 && rnd() < 0.6) { G.nibbles++; f.interest = 0.45; sfx.nibble(); ripple(L.x, SURF + 4, 18); say('Nibble… wait for the real bite…'); }
        else startBite(f);
      }
    } else { f.mood = 'cruise'; f.interest = Math.max(0, f.interest - dt); }
    if (tx !== null) { const a = Math.atan2(ty - f.y, tx - f.x); f.x += Math.cos(a) * sp * dt; f.y += Math.sin(a) * sp * dt; f.dir = Math.cos(a) >= 0 ? 1 : -1; }
    else {
      f.x += f.dir * sp * dt; f.y = lerp(f.y, f.homeY + Math.sin(G.t * 0.8 + f.phase) * 16, dt * 1.4);
      if (f.x < 390) f.dir = 1; if (f.x > 1230) f.dir = -1;
    }
    f.y = clamp(f.y, SURF + 34, BOT - 34);
  }
  if (G.phase === 'bite') { G.biteTimer -= dt; if (G.biteTimer <= 0) loseFish('Too slow — it spat the lure and vanished into the reeds.'); }
  if (G.phase === 'duel' && G.duel && G.hooked) updateDuel(dt);
}
function updateDuel(dt) {
  const d = G.duel, f = G.hooked, rod = RODS.find((r) => r.id === G.rod);
  d.runT -= dt;
  if (d.runT <= 0) { // telegraphed run pattern: left / right / deep / rest
    const kinds = ['left', 'right', 'deep', 'rest', 'rest'];
    d.runKind = kinds[Math.floor(rnd() * kinds.length)] + (f.sp.id === 'boss' && rnd() < 0.4 ? '' : '');
    if (f.sp.id === 'boss' && rnd() < 0.35) d.runKind = rnd() > 0.5 ? 'left' : 'deep';
    d.runT = rr(1.5, 2.6) / (0.7 + f.sp.fight * 0.4);
    if (d.runKind !== 'rest') { splash(f.x, SURF, 12); sfx.splash(); }
  }
  const running = d.runKind !== 'rest';
  const lean = (G.keys.a ? -1 : 0) + (G.keys.d ? 1 : 0);
  const wantLean = d.runKind === 'left' ? 1 : d.runKind === 'right' ? -1 : 0;
  const leaningRight = wantLean !== 0 && lean === wantLean;
  if (G.keys.w) G.drag = clamp(G.drag + dt * 0.7, 0.05, 1);
  if (G.keys.s) G.drag = clamp(G.drag - dt * 0.7, 0.05, 1);
  const reeling = G.keys[' '] || G.mouse.down;
  // tension: reeling into a run spikes it; leaning against the run relieves it
  let target = 26 + G.drag * 22;
  if (running) target += f.sp.fight * 30 * (leaningRight ? 0.45 : 1.15);
  if (reeling) target += running ? 34 : 16;
  if (d.runKind === 'deep') target += 14;
  d.tension = clamp(lerp(d.tension, target, dt * 3.2), 0, 118);
  if (d.tension >= 112) return loseFish('SNAP! The line parted — ease off during a run, or lower the drag (S).');
  if (reeling && d.tension < 96) {
    d.dist -= dt * 0.085 * rod.power * (0.55 + G.drag) * (running ? 0.35 : 1);
    d.reelClick -= dt; if (d.reelClick <= 0) { sfx.reel(); d.reelClick = 0.09; }
  }
  if (running && !reeling) d.dist += dt * 0.028 * f.sp.fight; // it takes line back
  if (d.tension > 34 && d.tension < 88) d.stamina -= dt * 0.055 * rod.power; // green zone tires it
  if (d.stamina <= 0) d.dist -= dt * 0.16; // spent: it comes in
  d.dist = clamp(d.dist, 0, 1.08);
  if (d.dist >= 1.07) return loseFish('It reached the snags and shook free. Keep some pressure on!');
  // position: distance maps across the pool, runs pull it sideways/deep
  const baseX = 400 + d.dist * 720;
  f.x = lerp(f.x, baseX + (d.runKind === 'left' ? -130 : d.runKind === 'right' ? 130 : 0), dt * 2.2);
  f.y = lerp(f.y, d.runKind === 'deep' ? BOT - 60 : SURF + 120 + f.sp.depth * 190, dt * 2);
  f.dir = d.runKind === 'left' ? -1 : 1;
  if (rnd() < dt * 6) ripple(f.x, SURF + 5, 30);
  if (d.dist <= 0.02) landFish();
}

// ---------- drawing helpers ----------
function rr2(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function panel(x, y, w, h, fill = 'rgba(10,34,44,.88)') { c.fillStyle = fill; rr2(x, y, w, h, 16); c.fill(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.5; c.stroke(); }
function text(s, x, y, size = 18, col = '#fff', align = 'left', weight = 700) {
  c.fillStyle = col; c.font = `${weight} ${size}px system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function button(x, y, w, h, label, fn, opts = {}) {
  const hot = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  c.fillStyle = opts.disabled ? 'rgba(90,100,105,.75)' : opts.active ? '#ffb52e' : hot ? '#1d7d96' : 'rgba(13,74,94,.92)';
  rr2(x, y, w, h, 11); c.fill();
  c.strokeStyle = opts.active ? '#fff2cf' : 'rgba(255,255,255,.35)'; c.lineWidth = opts.active ? 2.5 : 1.2; c.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 16, opts.active ? '#4a2c00' : '#fff', 'center', 800);
  if (!opts.disabled) G.buttons.push({ x, y, w, h, fn });
}
function bar(x, y, w, h, frac, col, bg = 'rgba(255,255,255,.18)') {
  c.fillStyle = bg; rr2(x, y, w, h, h / 2); c.fill();
  c.fillStyle = col; if (frac > 0.01) { rr2(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); c.fill(); }
}
function skyAndHills() {
  const g = c.createLinearGradient(0, 0, 0, SURF);
  g.addColorStop(0, '#7ec8ee'); g.addColorStop(0.7, '#cdeef7'); g.addColorStop(1, '#fdf3d0');
  c.fillStyle = g; c.fillRect(0, 0, W, SURF + 4);
  c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(1150, 74, 40, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,243,176,.4)'; c.beginPath(); c.arc(1150, 74, 62, 0, 7); c.fill();
  for (let i = 0; i < 5; i++) { const cx = ((i * 300 + G.t * 9) % 1420) - 80, cy = 52 + (i % 3) * 34;
    c.fillStyle = 'rgba(255,255,255,.92)'; for (const [dx, dy, r] of [[0, 0, 30], [30, 4, 22], [-30, 5, 20]]) { c.beginPath(); c.arc(cx + dx, cy + dy, r, 0, 7); c.fill(); } }
  c.fillStyle = '#8fbf7a'; c.beginPath(); c.moveTo(0, SURF);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, SURF - 58 - Math.sin(x * 0.008 + 2) * 34);
  c.lineTo(W, SURF); c.fill();
  c.fillStyle = '#6fa85c'; c.beginPath(); c.moveTo(0, SURF);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, SURF - 26 - Math.cos(x * 0.011) * 22);
  c.lineTo(W, SURF); c.fill();
  for (let i = 0; i < 9; i++) drawTree(c, 60 + i * 150 + (i % 2) * 34, SURF - 18 - (i % 3) * 12, 0.72 + (i % 3) * 0.16, G.t + i);
  // birds
  c.strokeStyle = 'rgba(30,60,80,.7)'; c.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) { const bx = ((G.t * 26 + i * 430) % 1400) - 60, by = 92 + i * 30 + Math.sin(G.t * 2 + i) * 6, f = Math.sin(G.t * 9 + i * 2) * 6;
    c.beginPath(); c.moveTo(bx - 13, by + f); c.quadraticCurveTo(bx, by - 6, bx + 1, by); c.quadraticCurveTo(bx + 8, by - 6, bx + 15, by + f); c.stroke(); }
}
function topBar() {
  panel(14, 12, 1252, 56, 'rgba(8,42,56,.9)');
  text('🗺 RIVER ATLAS', 34, 41, 25, '#ffd76a', 'left', 900);
  text('5 spots · 15 fish · 6 lures · 1 boss', 268, 42, 15, '#bfe6f2', 'left', 600);
  text(`🪙 ${G.coins}`, 640, 41, 20, '#ffe9a8', 'center', 900);
  text(`🎣 ${G.caught} caught`, 772, 41, 17, '#fff', 'center');
  text(`⭐ ${G.score}`, 892, 41, 17, '#fff', 'center');
  text(`Day ${G.day}`, 972, 41, 17, '#bfe6f2', 'center');
  button(1018, 22, 52, 36, isMuted() ? '🔇' : '🔊', () => toggleMute(), { size: 17 });
  button(1078, 22, 52, 36, G.paused ? '▶' : '⏸', () => { G.paused = !G.paused; }, { size: 17 });
  button(1138, 22, 112, 36, '↺ New Day', () => { G.day++; G.screen = 'map'; G.panel = null; G.phase = 'aim'; say(`Day ${G.day} on the river. The fish are rising.`); save(); }, { size: 15 });
}

// ---------- map screen ----------
function drawMap() {
  skyAndHills();
  c.fillStyle = '#a8d18a'; c.fillRect(0, SURF - 6, W, H - SURF + 6);
  for (let i = 0; i < 260; i++) { const x = (i * 173) % W, y = SURF + 16 + ((i * 97) % 390);
    c.strokeStyle = i % 3 ? 'rgba(70,130,60,.5)' : 'rgba(255,240,170,.55)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(G.t * 2 + i) * 3, y - 9); c.stroke(); }
  // the winding river, top-down
  const path = [[-40, 470], [150, 400], [300, 500], [400, 392], [520, 470], [610, 300], [720, 420], [820, 430], [940, 320], [1040, 300], [1180, 380], [1330, 330]];
  const river = (wdt, col) => { c.strokeStyle = col; c.lineWidth = wdt; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(path[0][0], path[0][1]);
    for (let i = 1; i < path.length - 1; i++) c.quadraticCurveTo(path[i][0], path[i][1], (path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2);
    c.stroke(); };
  river(118, '#d9c58f'); river(102, '#2e9ec4'); river(78, '#43b7d8'); river(40, 'rgba(150,225,245,.65)');
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.setLineDash([16, 26]); c.lineDashOffset = -G.t * 42;
  c.beginPath(); c.moveTo(path[0][0], path[0][1]);
  for (let i = 1; i < path.length - 1; i++) c.quadraticCurveTo(path[i][0], path[i][1], (path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2);
  c.stroke(); c.setLineDash([]);
  // spot markers sit on the river bends (screen coords derived from data x/y)
  const pos = { rapids: [168, 408], pool: [402, 400], marsh: [612, 318], falls: [822, 428], mouth: [1046, 306] };
  for (const s of SPOTS) {
    const [x, y] = pos[s.id], sel = G.spot.id === s.id;
    if (sel) { c.fillStyle = 'rgba(255,181,46,.35)'; c.beginPath(); c.arc(x, y, 58 + Math.sin(G.t * 3) * 5, 0, 7); c.fill(); }
    c.fillStyle = sel ? '#ffb52e' : '#ffffff'; c.beginPath(); c.arc(x, y, 27, 0, 7); c.fill();
    c.strokeStyle = '#0d4a5e'; c.lineWidth = 3; c.stroke();
    text(s.name[0], x, y + 1, 24, '#0d4a5e', 'center', 900);
    panel(x - 92, y + 36, 184, 30, sel ? 'rgba(255,181,46,.95)' : 'rgba(8,42,56,.88)');
    text(s.name.split('· ')[1], x, y + 52, 15, sel ? '#4a2c00' : '#fff', 'center', 800);
    G.buttons.push({ x: x - 92, y: y - 30, w: 184, h: 96, fn: () => { G.spot = s; sfx.ui(); say(`${s.name}: ${s.blurb}`); } });
    // little fish shadows drifting at each spot
    for (let i = 0; i < 3; i++) { const fx = x + Math.sin(G.t * 0.7 + i * 2.2 + x) * 52, fy = y + Math.cos(G.t * 0.9 + i * 1.7) * 20;
      c.save(); c.globalAlpha = 0.4; drawFish(c, speciesById(s.species[i % s.species.length]), fx, fy, 44, Math.cos(G.t * 0.7 + i) > 0 ? 1 : -1, G.t + i); c.restore(); }
  }
  drawTree(c, 90, 640, 1.15, G.t); drawTree(c, 1190, 630, 1.25, G.t + 3, '#5d8f4e'); drawTree(c, 700, 650, 0.95, G.t + 5);
  // spot detail card
  const s = G.spot;
  panel(330, 540, 620, 164);
  text(`${s.name}   ·   ${s.weather} · ${s.temp} · flow ${Math.round(s.flow * 100)}%`, 356, 566, 19, '#ffd76a');
  text(s.blurb, 356, 592, 15.5, '#dff2fa', 'left', 600);
  s.species.forEach((id, i) => { const sp = speciesById(id), x = 410 + i * 112;
    drawFish(c, sp, x, 632, id === 'boss' ? 96 : 76, 1, G.t + i);
    text(sp.name.replace(' — Boss Catfish', ''), x, 664, 12.5, G.journal[id] ? '#9fe8a8' : '#cfe8f2', 'center', 700);
    if (G.journal[id]) text(`✓ ${G.journal[id].toFixed(1)}kg`, x, 684, 11.5, '#9fe8a8', 'center', 700); });
  button(972, 566, 262, 62, '🎣  GO FISHING →', goFishing, { size: 21, active: true });
  button(972, 640, 126, 44, '📖 Journal', () => { G.panel = 'journal'; }, { size: 15 });
  button(1108, 640, 126, 44, '🏪 Shop', () => { G.panel = 'shop'; }, { size: 15 });
  lureRow(36, 548, true);
}
function lureRow(x, y, vertical = false) {
  panel(x - 12, y - 34, vertical ? 262 : 560, vertical ? 168 : 86);
  text('LURE  (Q/E depth in the water)', x + 4, y - 14, 14, '#ffd76a');
  LURES.forEach((l, i) => {
    const bx = vertical ? x + (i % 3) * 82 : x + i * 90, by = vertical ? y + 8 + Math.floor(i / 3) * 62 : y + 8;
    const owned = G.ownedLures.has(l.id);
    button(bx, by, vertical ? 76 : 84, 44, `${l.icon}`, () => { if (owned) { G.lure = l.id; sfx.ui(); } else G.panel = 'shop'; },
      { size: 21, active: G.lure === l.id, disabled: false });
    text(owned ? l.name.split(' ').pop() : `${l.price}🪙`, bx + (vertical ? 38 : 42), by + 54, 11.5, '#dff2fa', 'center', 700);
  });
}

// ---------- fishing screen ----------
function drawFishing() {
  skyAndHills();
  // bank + angler
  c.fillStyle = '#7fae56'; c.beginPath(); c.moveTo(0, SURF - 4); c.quadraticCurveTo(200, SURF - 16, 350, SURF + 22);
  c.lineTo(350, H); c.lineTo(0, H); c.fill();
  c.fillStyle = '#c9b458'; c.beginPath(); c.ellipse(286, SURF + 10, 64, 13, 0, 0, 7); c.fill(); // sandy lip
  for (let i = 0; i < 40; i++) { const x = (i * 61) % 320, y = SURF + 20 + ((i * 83) % 360);
    c.strokeStyle = 'rgba(60,110,50,.6)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(G.t * 2.4 + i) * 4, y - 13); c.stroke(); }
  drawTree(c, 70, SURF - 6, 1.2, G.t); drawTree(c, 150, SURF - 2, 0.85, G.t + 2, '#5d8f4e');
  // tackle box + bucket with the day's catch count
  c.fillStyle = '#c6531f'; rr2(96, SURF - 34, 66, 36, 7); c.fill(); c.fillStyle = '#8a3a12'; c.fillRect(96, SURF - 34, 66, 9);
  c.fillStyle = '#5a7684'; c.beginPath(); c.moveTo(238, SURF - 36); c.lineTo(286, SURF - 36); c.lineTo(278, SURF + 2); c.lineTo(246, SURF + 2); c.fill();
  text(`🐟×${G.caught}`, 262, SURF - 52, 16, '#173d2a', 'center', 900);
  const bend = G.phase === 'duel' ? clamp(G.duel.tension / 110, 0, 1) : G.phase === 'bite' ? 0.45 : 0.08;
  const cast = G.phase === 'castfly' && G.castAnim ? G.castAnim.t : 0;
  const tip = drawAngler(c, 205, SURF + 2, G.t, bend, cast);
  // water body
  const wg = c.createLinearGradient(0, SURF, 0, H);
  wg.addColorStop(0, G.spot.hue); wg.addColorStop(0.35, '#14708f'); wg.addColorStop(1, '#083a56');
  c.fillStyle = wg; c.beginPath(); c.moveTo(320, SURF + 14);
  for (let x = 320; x <= W; x += 40) c.lineTo(x, SURF + 8 + Math.sin(x * 0.02 + G.t * 2.6) * 4);
  c.lineTo(W, H); c.lineTo(320, H); c.fill();
  // soft curved bank overlapping the water's left edge
  c.fillStyle = '#8a6f45'; c.beginPath(); c.moveTo(282, SURF + 4);
  c.quadraticCurveTo(368, SURF + 130, 348, SURF + 270); c.quadraticCurveTo(340, H - 60, 338, H);
  c.lineTo(272, H); c.quadraticCurveTo(282, SURF + 210, 282, SURF + 4); c.fill();
  c.fillStyle = '#7fae56'; c.beginPath(); c.moveTo(262, SURF + 2);
  c.quadraticCurveTo(344, SURF + 120, 324, SURF + 260); c.quadraticCurveTo(318, H - 70, 316, H);
  c.lineTo(252, H); c.quadraticCurveTo(262, SURF + 200, 262, SURF + 2); c.fill();
  // light rays + depth bands + weeds + rocks
  c.save(); c.globalAlpha = 0.13; c.fillStyle = '#fff8d0';
  for (let i = 0; i < 5; i++) { const x = 480 + i * 190 + Math.sin(G.t * 0.6 + i) * 22;
    c.beginPath(); c.moveTo(x, SURF); c.lineTo(x + 56, SURF); c.lineTo(x + 130, H); c.lineTo(x + 30, H); c.fill(); }
  c.restore();
  for (const [fy, lab] of [[0.33, 'shallow'], [0.66, 'mid'], [0.97, 'deep']]) {
    const y = SURF + 26 + fy * (BOT - SURF - 60);
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.setLineDash([7, 9]); c.beginPath(); c.moveTo(345, y); c.lineTo(1264, y); c.stroke(); c.setLineDash([]);
    text(lab, 1258, y - 10, 12, 'rgba(255,255,255,.65)', 'right', 600);
  }
  for (let i = 0; i < 12; i++) { const x = 390 + i * 78 + (i % 3) * 18;
    c.strokeStyle = i % 2 ? '#2e7d5b' : '#3f9e6e'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + Math.sin(G.t * 1.6 + i) * 13, H - 62, x + Math.sin(G.t * 1.6 + i + 1) * 20, H - 108 - (i % 4) * 17); c.stroke(); }
  c.fillStyle = '#5d6b66'; for (const [x, r] of [[520, 44], [880, 58], [1160, 40]]) { c.beginPath(); c.ellipse(x, H - 8, r, r * 0.42, 0, 0, 7); c.fill(); }
  if (G.spot.id === 'falls') { c.fillStyle = 'rgba(230,248,255,.8)'; c.fillRect(1216, 120, 52, SURF - 110);
    for (let i = 0; i < 8; i++) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3;
      c.beginPath(); const x = 1224 + i * 6; c.moveTo(x, 130); c.lineTo(x, SURF - 6 - ((G.t * 160 + i * 37) % 40)); c.stroke(); } }
  if (G.spot.id === 'marsh') for (let i = 0; i < 7; i++) { const x = 430 + i * 128, y = SURF + 12 + Math.sin(G.t + i) * 3;
    c.fillStyle = '#4c9e5a'; c.beginPath(); c.ellipse(x, y, 34, 9, 0, 0, 7); c.fill();
    if (i % 3 === 0) { c.fillStyle = '#f2a8c8'; c.beginPath(); c.arc(x + 12, y - 7, 7, 0, 7); c.fill(); } }
  // fish under water (hooked one last, biggest)
  const sorted = [...G.fish].sort((a, b) => (a === G.hooked) - (b === G.hooked));
  for (const f of sorted) {
    const len = fishLen(f);
    drawFish(c, f.sp, f.x, f.y, len, f.dir, G.t, { phase: f.phase, shadow: true, mouth: f.mood === 'chase' || f.mood === 'bite' ? 1 : 0.15 });
    if (f.mood === 'chase' && G.phase === 'wait') text('!', f.x, f.y - len * 0.42, 26, '#ffd76a', 'center', 900);
    if (f.sp.id === 'boss') text('👑 OLD LANTERN', f.x, f.y - len * 0.4, 15, '#ffd76a', 'center', 900);
  }
  // surface sparkle + ripples
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2;
  for (const r of G.ripples) { c.globalAlpha = 1 - r.r / r.max; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 7); c.stroke(); }
  c.globalAlpha = 1;
  // aim guide / cast flight / lure + line
  if (G.phase === 'aim') {
    const tx = clamp(G.mouse.x, 380, 1240), ty = clamp(G.mouse.y, SURF + 26, BOT - 30);
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.setLineDash([4, 9]); c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(tip.tipX, tip.tipY);
    c.quadraticCurveTo((tip.tipX + tx) / 2, Math.min(tip.tipY, ty) - 130, tx, SURF + 8); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#ffb52e'; c.lineWidth = 3; c.beginPath(); c.arc(tx, SURF + 8, 17 + Math.sin(G.t * 5) * 3, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(tx - 24, SURF + 8); c.lineTo(tx + 24, SURF + 8); c.stroke();
    const dy = SURF + 30 + G.depth * (BOT - SURF - 70);
    c.strokeStyle = 'rgba(255,215,106,.8)'; c.setLineDash([3, 7]); c.beginPath(); c.moveTo(tx, SURF + 10); c.lineTo(tx, dy); c.stroke(); c.setLineDash([]);
    drawLure(tx, dy, 0.8);
    text('click to cast here', tx, SURF - 26, 15, '#173d2a', 'center', 800);
  }
  let lineTo = null;
  if (G.phase === 'castfly' && G.castAnim) {
    const a = G.castAnim, x = lerp(tip.tipX, a.tx, a.t), y = lerp(tip.tipY, SURF + 8, a.t) - Math.sin(a.t * Math.PI) * 120;
    lineTo = { x, y }; drawLure(x, y, 1);
  } else if (G.lurePos && G.phase !== 'duel' && G.phase !== 'caught') lineTo = G.lurePos;
  else if (G.hooked && (G.phase === 'duel' || G.phase === 'bite')) lineTo = { x: G.hooked.x + G.hooked.dir * fishLen(G.hooked) * 0.48, y: G.hooked.y };
  if (lineTo) {
    c.strokeStyle = G.phase === 'duel' && G.duel.tension > 88 ? '#ff5a4e' : 'rgba(255,255,255,.9)';
    c.lineWidth = G.phase === 'duel' ? 2.6 : 1.8;
    c.beginPath(); c.moveTo(tip.tipX, tip.tipY);
    const sag = G.phase === 'duel' ? 6 : 44;
    c.quadraticCurveTo((tip.tipX + lineTo.x) / 2, (tip.tipY + lineTo.y) / 2 + sag, lineTo.x, lineTo.y); c.stroke();
    if (G.lurePos && G.phase === 'wait') drawLure(G.lurePos.x, G.lurePos.y, 1);
  }
  for (const p of G.particles) { c.fillStyle = p.col; c.globalAlpha = clamp(p.life * 1.6, 0, 1); c.beginPath(); c.arc(p.x, p.y, 3.2, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  drawFishHud(tip);
  if (G.phase === 'bite') { panel(490, 96, 300, 64, 'rgba(198,53,31,.94)'); text('💥 BITE! STRIKE! 💥', 640, 129, 30, '#fff', 'center', 900); }
  if (G.phase === 'caught' && G.lastCatch) drawCatchCard();
}
function drawLure(x, y, s) {
  const l = lureById(G.lure); c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(255,215,106,.35)'; c.beginPath(); c.arc(0, 0, 17 + Math.sin(G.t * 6) * 3, 0, 7); c.fill();
  text(l.icon, 0, 1, 24, '#fff', 'center');
  c.restore();
}
function drawFishHud() {
  const hy = 446; // bottom-left over the grass bank, never over the angler
  panel(14, hy, 292, 206);
  text(G.spot.name, 30, hy + 24, 16.5, '#ffd76a');
  text(`${G.spot.weather} · ${G.spot.temp}`, 30, hy + 48, 14, '#bfe6f2', 'left', 600);
  text(`Lure: ${lureById(G.lure).icon} ${lureById(G.lure).name}`, 30, hy + 74, 15.5, '#fff');
  text(`Rod: ${RODS.find((r) => r.id === G.rod).name}`, 30, hy + 98, 15.5, '#fff');
  text('Depth', 30, hy + 126, 14, '#bfe6f2'); bar(92, hy + 120, 140, 12, G.depth, '#43b7d8');
  text(G.depth < 0.33 ? 'shallow' : G.depth < 0.66 ? 'mid' : 'deep', 242, hy + 126, 13, '#ffd76a');
  text('Drag', 30, hy + 152, 14, '#bfe6f2'); bar(92, hy + 146, 140, 12, G.drag, '#ffb52e');
  text(`${Math.round(G.drag * 100)}%`, 242, hy + 152, 13, '#ffd76a');
  button(28, hy + 168, 82, 26, 'Q ▲', () => { G.depth = clamp(G.depth - 0.15, 0, 1); }, { size: 13 });
  button(116, hy + 168, 82, 26, 'E ▼', () => { G.depth = clamp(G.depth + 0.15, 0, 1); }, { size: 13 });
  button(204, hy + 168, 88, 26, '🗺 Map', () => { G.screen = 'map'; G.phase = 'aim'; G.hooked = null; G.lurePos = null; }, { size: 13 });
  if (G.phase === 'duel' && G.duel && G.hooked) {
    const d = G.duel, f = G.hooked;
    panel(430, 78, 560, 122);
    text(`${f.sp.name} · ${f.kg.toFixed(2)} kg`, 452, 98, 18, '#ffd76a');
    const runLab = { left: '⬅ RUNNING LEFT — lean D!', right: 'RUNNING RIGHT ➡ — lean A!', deep: '⬇ DIVING DEEP — ease off!', rest: '😮‍💨 Resting — REEL NOW!' }[d.runKind];
    text(runLab, 452, 122, 16, d.runKind === 'rest' ? '#9fe8a8' : '#ffb0a0', 'left', 900);
    text('Tension', 452, 146, 14, '#bfe6f2');
    bar(530, 139, 330, 15, d.tension / 112, d.tension > 88 ? '#ff5a4e' : d.tension > 34 ? '#7dd87d' : '#43b7d8');
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(530 + 330 * 88 / 112, 136, 2.5, 21);
    text(d.tension > 88 ? 'DANGER!' : d.tension > 34 ? 'green zone ✓' : 'too slack', 876, 146, 14, d.tension > 88 ? '#ff8a7d' : '#9fe8a8');
    text('Stamina', 452, 170, 14, '#bfe6f2'); bar(530, 163, 330, 13, d.stamina, '#c89ae8');
    text('Distance', 452, 188, 12, '#bfe6f2');
    bar(530, 184, 330, 9, d.dist, '#ffd76a');
    text('near', 876, 170, 12, '#bfe6f2'); text('far', 876, 188, 12, '#bfe6f2');
  }
  // bottom hint + message
  panel(14, 668, 1252, 40, 'rgba(8,42,56,.88)');
  const hint = G.phase === 'aim' ? 'Mouse aim · click cast · Q/E depth · 1-6 lure · J journal · B shop · L log · H help'
    : G.phase === 'wait' ? 'A/D twitch the lure · match the fish depth + favourite lure · wait for BITE'
    : G.phase === 'duel' ? 'Hold SPACE / mouse = reel · A/D lean against the run · W/S drag · red tension = snap!'
    : 'RIVER ATLAS — every spot, lure and depth changes who bites.';
  text(G.msgT > 0 ? G.msg : hint, 640, 689, 16.5, G.msgT > 0 ? '#ffe9a8' : '#dff2fa', 'center', 700);
}
function drawCatchCard() {
  const f = G.lastCatch;
  panel(360, 120, 560, 420, 'rgba(10,40,52,.96)');
  text(f.sp.id === 'boss' ? '👑 BOSS LANDED! 👑' : '🎉 CATCH!', 640, 158, 34, '#ffd76a', 'center', 900);
  drawFish(c, f.sp, 640, 258, clamp(fishLen(f) * 1.7, 190, 360), 1, G.t, { mouth: 0.4 });
  text(f.sp.name, 640, 356, 27, '#fff', 'center', 900);
  text(`${f.kg.toFixed(2)} kg   ·   ${'★'.repeat(f.sp.rare)}${'☆'.repeat(5 - f.sp.rare)}   ·   worth ${f.value} 🪙`, 640, 392, 19, '#ffe9a8', 'center', 800);
  text(`Journal: ${Object.keys(G.journal).length}/16 species · Day total ${G.log.filter((l) => l.day === G.day).reduce((a, l) => a + l.value, 0)} 🪙`, 640, 424, 16, '#bfe6f2', 'center', 700);
  button(420, 456, 200, 56, `Sell +${f.value} 🪙`, sellCatch, { size: 19, active: true });
  button(660, 456, 200, 56, 'Release +40⭐', releaseCatch, { size: 19 });
}

// ---------- panels: journal / shop / day log / help ----------
function drawPanel() {
  if (!G.panel) return;
  c.fillStyle = 'rgba(4,24,34,.55)'; c.fillRect(0, 0, W, H);
  panel(150, 92, 980, 548, 'rgba(9,38,50,.97)');
  button(1046, 108, 58, 40, '✕', () => { G.panel = null; }, { size: 19 });
  if (G.panel === 'journal') {
    text(`📖 Species Journal — ${Object.keys(G.journal).length}/16 discovered`, 190, 130, 27, '#ffd76a', 'left', 900);
    SPECIES.forEach((sp, i) => {
      const x = 196 + (i % 4) * 238, y = 176 + Math.floor(i / 4) * 112, got = G.journal[sp.id];
      panel(x, y, 224, 100, got ? 'rgba(24,84,74,.9)' : 'rgba(255,255,255,.07)');
      c.save(); if (!got) c.globalAlpha = 0.28;
      drawFish(c, sp, x + 112, y + 36, sp.id === 'boss' ? 150 : 118, 1, G.t + i); c.restore();
      text(got ? sp.name : '??? undiscovered', x + 112, y + 74, 14.5, got ? '#fff' : '#8fb6c4', 'center', 800);
      text(got ? `best ${got.toFixed(2)} kg · loves ${lureById(sp.lure).name}` : `hint: ${lureById(sp.lure).icon} · ${sp.depth < 0.4 ? 'shallow' : sp.depth < 0.75 ? 'mid-depth' : 'deep'}`, x + 112, y + 92, 12, '#bfe6f2', 'center', 600);
    });
  } else if (G.panel === 'shop') {
    text(`🏪 River Shop — you have ${G.coins} 🪙`, 190, 130, 27, '#ffd76a', 'left', 900);
    button(716, 110, 140, 42, '🎣 Lures', () => { G.shopTab = 'lures'; }, { active: G.shopTab === 'lures' });
    button(864, 110, 140, 42, '🪵 Rods', () => { G.shopTab = 'rods'; }, { active: G.shopTab === 'rods' });
    const items = G.shopTab === 'lures' ? LURES : RODS;
    items.forEach((it, i) => {
      const x = 196 + (i % 3) * 312, y = 186 + Math.floor(i / 3) * 196;
      const owned = (G.shopTab === 'lures' ? G.ownedLures : G.ownedRods).has(it.id);
      const equipped = (G.shopTab === 'lures' ? G.lure : G.rod) === it.id;
      panel(x, y, 296, 178, equipped ? 'rgba(122,84,10,.92)' : 'rgba(255,255,255,.08)');
      text(it.icon || '🪵', x + 44, y + 46, 40, '#fff', 'center');
      text(it.name, x + 82, y + 40, 19, '#fff', 'left', 900);
      text(it.note, x + 20, y + 86, 14, '#dff2fa', 'left', 600);
      if (G.shopTab === 'rods') text(`power ×${it.power} · line ×${it.line}`, x + 20, y + 110, 13.5, '#ffd76a', 'left', 700);
      else text(`sink ${Math.round(it.sink * 100)}% · wiggle ${Math.round(it.wiggle * 100)}%`, x + 20, y + 110, 13.5, '#ffd76a', 'left', 700);
      button(x + 20, y + 126, 256, 40, owned ? (equipped ? '✓ Equipped' : 'Equip') : `Buy · ${it.price} 🪙`, () => {
        if (owned) { if (G.shopTab === 'lures') G.lure = it.id; else G.rod = it.id; sfx.ui(); }
        else if (G.coins >= it.price) { G.coins -= it.price; (G.shopTab === 'lures' ? G.ownedLures : G.ownedRods).add(it.id);
          if (G.shopTab === 'lures') G.lure = it.id; else G.rod = it.id; sfx.coin(); say(`Bought the ${it.name}!`); }
        else say('Not enough coins — sell some fish first.');
        save();
      }, { active: equipped, disabled: !owned && G.coins < it.price });
    });
    text('Sell catches to fund better gear. The Lantern Jig + Lantern Hunter rod are how you beat OLD LANTERN.', 640, 612, 15.5, '#bfe6f2', 'center', 700);
  } else if (G.panel === 'log') {
    const today = G.log.filter((l) => l.day === G.day);
    const totKg = today.reduce((a, l) => a + l.kg, 0), totVal = today.reduce((a, l) => a + l.value, 0);
    text(`🧾 Day ${G.day} Log — what the day was worth`, 190, 130, 27, '#ffd76a', 'left', 900);
    panel(190, 162, 430, 118, 'rgba(24,84,74,.9)');
    text(`${today.length} fish · ${totKg.toFixed(2)} kg`, 216, 196, 24, '#fff', 'left', 900);
    text(`catch value ${totVal} 🪙 · earned ${G.earned} 🪙`, 216, 232, 17, '#ffe9a8');
    text(`biggest ${G.biggest.toFixed(2)} kg · score ${G.score} ⭐`, 216, 258, 17, '#bfe6f2');
    text('Daily quests', 660, 182, 20, '#ffd76a', 'left', 900);
    QUESTS.forEach((q, i) => { const done = G.questsDone.has(q.id);
      text(`${done ? '✅' : '⬜'} ${q.text}  (+${q.reward}🪙)`, 660, 214 + i * 30, 16, done ? '#9fe8a8' : '#fff'); });
    text('Recent catches', 190, 316, 20, '#ffd76a', 'left', 900);
    if (!G.log.length) text('Nothing yet — the river is waiting.', 190, 350, 16, '#bfe6f2');
    G.log.slice(0, 9).forEach((l, i) => {
      const y = 350 + i * 31;
      text(`Day ${l.day}`, 190, y, 15, '#8fb6c4');
      text(l.name, 262, y, 16, '#fff', 'left', 800);
      text(`${l.kg.toFixed(2)} kg`, 620, y, 15, '#dff2fa');
      text(l.spot, 740, y, 15, '#bfe6f2');
      text(`${l.value} 🪙`, 1060, y, 16, '#ffe9a8', 'right', 800);
    });
  } else if (G.panel === 'help') {
    text('🎣 How to play RIVER ATLAS', 190, 130, 27, '#ffd76a', 'left', 900);
    const lines = [
      '1 · MAP — click one of 5 spots. Each has its own species, weather and flow.',
      '2 · GEAR — pick a lure (keys 1-6). Every species has a favourite; the journal hints it.',
      '3 · CAST — mouse aims at a visible fish, click casts. Q/E sets lure depth.',
      '4 · CHASE — fish follow a lure at their depth. Twitch with A/D to tempt them.',
      '5 · STRIKE — on BITE, press SPACE or click inside the window.',
      '6 · DUEL — hold SPACE to reel. Fish run left / right / deep: lean A/D against',
      '      the run, ease off in the red, W/S adjusts drag. Green tension tires it out.',
      '7 · SELL or RELEASE, fill the 16-species journal, finish quests, buy gear.',
      '8 · BOSS — OLD LANTERN lurks deep in the Pool and River Mouth. Lantern Jig,',
      '      deep depth, strong rod… and patience. He is worth 400 coins a kilo.',
      '',
      'Keys: J journal · B shop · L day log · H help · M mute · P pause · Esc close',
    ];
    lines.forEach((l, i) => text(l, 210, 182 + i * 36, 18, '#eaf6fb', 'left', 650));
  }
}

// ---------- input ----------
function toGame(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener('pointermove', (e) => { const p = toGame(e); G.mouse.x = p.x; G.mouse.y = p.y; });
cv.addEventListener('pointerdown', (e) => {
  audioInit(); const p = toGame(e); G.mouse.x = p.x; G.mouse.y = p.y; G.mouse.down = true;
  for (let i = G.buttons.length - 1; i >= 0; i--) { const b = G.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; } }
  if (G.panel || G.paused) return;
  if (G.screen === 'fish' && G.phase === 'aim') castTo(p.x, p.y);
  else if (G.screen === 'fish' && G.phase === 'bite') strike();
});
addEventListener('pointerup', () => { G.mouse.down = false; });
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(); G.keys[k] = true; audioInit();
  if (k === ' ') { e.preventDefault(); if (G.phase === 'bite') strike(); }
  if (k >= '1' && k <= '6') { const l = LURES[Number(k) - 1]; if (G.ownedLures.has(l.id)) { G.lure = l.id; say(`Lure: ${l.name}`); } else { G.panel = 'shop'; } }
  if (k === 'q') G.depth = clamp(G.depth - 0.15, 0, 1);
  if (k === 'e') G.depth = clamp(G.depth + 0.15, 0, 1);
  if (k === 'j') G.panel = G.panel === 'journal' ? null : 'journal';
  if (k === 'b') G.panel = G.panel === 'shop' ? null : 'shop';
  if (k === 'l') G.panel = G.panel === 'log' ? null : 'log';
  if (k === 'h') G.panel = G.panel === 'help' ? null : 'help';
  if (k === 'm') toggleMute();
  if (k === 'p') G.paused = !G.paused;
  if (k === 'escape') { G.panel = null; G.paused = false; }
  if (k === 'enter' && G.screen === 'map') goFishing();
});
addEventListener('keyup', (e) => { G.keys[e.key.toLowerCase()] = false; });
cv.addEventListener('wheel', (e) => { G.depth = clamp(G.depth + Math.sign(e.deltaY) * 0.08, 0, 1); }, { passive: true });

// ---------- screenshot presets (real game states, seeded) ----------
function preset(name) {
  G.coins = 860; G.caught = 11; G.score = 1240; G.earned = 940; G.biggest = 6.4;
  G.ownedLures = new Set(LURES.map((l) => l.id)); G.ownedRods = new Set(['bamboo', 'river', 'atlas']);
  G.journal = { rainbow: 1.8, perch: 1.1, carp: 6.4, bass: 2.6, bluegill: 0.5, salmon: 4.2, pike: 3.1, catfish: 5.0 };
  G.log = [
    { name: 'Golden Carp', kg: 6.4, value: 576, spot: 'Lantern Deep Pool', day: 1 },
    { name: 'Ember Salmon', kg: 4.2, value: 798, spot: 'Veil Falls', day: 1 },
    { name: 'Whisker Catfish', kg: 5.0, value: 800, spot: 'Amber River Mouth', day: 1 },
    { name: 'Rainbow Trout', kg: 1.8, value: 198, spot: 'Kite Rapids', day: 1 },
    { name: 'Marsh Bass', kg: 2.6, value: 338, spot: 'Firefly Marsh', day: 1 },
  ];
  if (name === 'map') { G.screen = 'map'; G.spot = spotById('pool'); G.lure = 'jig'; say('Lantern Deep Pool — OLD LANTERN cruises the bottom ledge…'); }
  if (name === 'chase') {
    G.spot = spotById('pool'); G.lure = 'jig'; G.rod = 'atlas'; G.depth = 0.9; goFishing();
    const spread = [[520, 430], [700, 380], [1080, 420], [560, 600], [760, 640], [1120, 620], [470, 520], [980, 350], [640, 500]];
    G.fish.forEach((f, i) => { if (spread[i]) { f.x = spread[i][0]; f.y = spread[i][1]; f.homeY = f.y; } });
    G.phase = 'duel'; G.hooked = G.fish[G.fish.length - 1]; G.hooked.x = 880; G.hooked.y = 545; G.hooked.dir = 1;
    G.duel = { dist: 0.62, stamina: 0.55, tension: 71, run: 1, runT: 9, runKind: 'right', reelClick: 0 };
    G.msg = 'OLD LANTERN runs right — lean A, keep tension in the green!'; G.msgT = 99;
  }
  if (name === 'catch') {
    G.spot = spotById('falls'); G.lure = 'spinner'; goFishing();
    const sp = speciesById('salmon');
    G.phase = 'caught'; G.lastCatch = { sp, kg: 4.2, value: 798 };
    G.hooked = G.fish[0];
  }
  if (name === 'shop') { G.screen = 'map'; G.panel = 'shop'; G.shopTab = 'lures'; }
  if (name === 'log') { G.screen = 'map'; G.panel = 'log'; }
}
if (params.get('shot')) preset(params.get('shot'));
else say('Welcome to RIVER ATLAS — pick a spot on the river.');

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  update(dt);
  G.buttons = [];
  c.save();
  if (G.shake > 0) c.translate(rr(-G.shake, G.shake), rr(-G.shake, G.shake));
  if (G.screen === 'map') drawMap(); else drawFishing();
  c.restore();
  topBar(); drawPanel();
  if (G.paused) { c.fillStyle = 'rgba(4,24,34,.6)'; c.fillRect(0, 0, W, H);
    panel(440, 270, 400, 180); text('⏸ PAUSED', 640, 330, 40, '#ffd76a', 'center', 900);
    button(540, 380, 200, 50, '▶ Resume', () => { G.paused = false; }, { size: 19, active: true }); }
  document.getElementById('status').textContent = G.msg;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
