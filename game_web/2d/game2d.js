// 미룡이의 하루 — 2D(옆모습 단면)
import { MiryongDay, fmtTime } from '../shared/engine.js';
import { TUNING } from '../shared/tuning.js';
import { SUNBEAMS_2D, DROP_ITEMS, WISHES, LINES } from '../shared/data.js';
import { HUD } from '../shared/hud.js';
import { Sound } from '../shared/sound.js';
import { SCENES, DOORS, FRONT_DOOR, FURNITURE, PROPS, SPOTS, ZONES, ITEMS, TOYS, YARD, BUTLER_SPOTS, LOC_ROOMS, START } from './layout2d.js';
const NUDGE = 0.18;   // E 한 번에 물건을 미는 거리(m)

const SPR = '../assets/sprites/';
const cv = document.getElementById('game');
const g = cv.getContext('2d');
const hud = new HUD();
const snd = new Sound();
let W = 0, H = 0, DPR = 1;
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * DPR; cv.height = H * DPR; g.setTransform(DPR, 0, 0, DPR, 0, 0); }
window.addEventListener('resize', resize);

// ---------------------------------------------------------------- 그림 불러오기
const IMG = {};
let META = null;
function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
async function loadAll() {
  META = await fetch(SPR + 'sprites.json').then(r => r.json());
  const jobs = [];
  for (const [name, v] of Object.entries(META.cat)) v.frames.forEach((f, i) => jobs.push(loadImg(SPR + f).then(im => { (IMG['cat_' + name] = IMG['cat_' + name] || [])[i] = im; })));
  for (const [name, v] of Object.entries(META.furniture)) jobs.push(loadImg(SPR + v.file).then(im => { IMG['f_' + name] = im; }));
  await Promise.all(jobs);
  makeMarble();
}

// 대리석 · 타일 바닥 무늬(한 번 만들어 두고 반복해서 그림)
let MARBLE = null, TILE = null;
function makeMarble() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#f4f1ec'); gr.addColorStop(1, '#e4dfd6'); x.fillStyle = gr; x.fillRect(0, 0, 512, 128);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 14; k++) {          // 결(얇은 회색 줄)
    x.strokeStyle = `rgba(150,145,140,${0.12 + rnd() * 0.18})`; x.lineWidth = 0.6 + rnd() * 1.4;
    x.beginPath(); let px = rnd() * 512, py = rnd() * 128; x.moveTo(px, py);
    for (let s = 0; s < 8; s++) { px += 20 + rnd() * 50; py += (rnd() - 0.5) * 30; x.lineTo(px, py); }
    x.stroke();
  }
  x.strokeStyle = 'rgba(190,182,170,.55)'; x.lineWidth = 1;
  for (let i = 0; i <= 512; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); }
  MARBLE = c;
  const t = document.createElement('canvas'); t.width = 128; t.height = 64; const y = t.getContext('2d');
  y.fillStyle = '#d9d3c8'; y.fillRect(0, 0, 128, 64); y.strokeStyle = '#c4bcae';
  for (let i = 0; i <= 128; i += 32) { y.beginPath(); y.moveTo(i, 0); y.lineTo(i, 64); y.stroke(); }
  y.beginPath(); y.moveTo(0, 32); y.lineTo(128, 32); y.stroke();
  TILE = t;
  const gc = document.createElement('canvas'); gc.width = 256; gc.height = 64; const z = gc.getContext('2d');
  const gg = z.createLinearGradient(0, 0, 0, 64); gg.addColorStop(0, '#8fbf6a'); gg.addColorStop(1, '#6f9f52'); z.fillStyle = gg; z.fillRect(0, 0, 256, 64);
  let s2 = 11; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 220; k++) { z.strokeStyle = r2() < 0.5 ? 'rgba(60,110,45,.5)' : 'rgba(170,210,120,.55)'; z.lineWidth = 1; const px = r2() * 256, py = r2() * 64; z.beginPath(); z.moveTo(px, py); z.lineTo(px + (r2() - 0.5) * 4, py - 4 - r2() * 5); z.stroke(); }
  GRASS = gc;
}
let GRASS = null;

// ---------------------------------------------------------------- 상태
const spotById = Object.fromEntries(SPOTS.map(s => [s.id, Object.assign(s, { tags: new Set(s.tags || []) })]));
let game, cat, butler, cam, items, yarn, toys, butterfly, fx, bubbles, input, timeScaleDebug = 1;

function newDay() {
  game = new MiryongDay({ sunbeams: SUNBEAMS_2D, locRooms: LOC_ROOMS, entranceRoom: 'entrance' });
  cat = { scene: START.scene, x: START.x, y: spotById[START.spot].y, spot: START.spot, face: 1, anim: 'idle', at: 0, once: null,
    jump: null, hidden: null, sniff: 0, moving: false, running: false, idleT: 0, targets: [], tIdx: 0 };
  butler = { scene: 'bedroom', x: 2.4, path: [], target: null, pose: 'lie', walkT: 0, hand: null, visible: true, home: true };
  cam = { x: cat.x, view: 2.6, scene: cat.scene, fade: 0 };
  items = ITEMS.map(it => ({ ...it, scene: spotById[it.spot].scene, y: spotById[it.spot].y, state: 'up', vy: 0, vx: 0, alpha: 1, nudges: 0 }));
  yarn = { scene: 'main', x: 6.5, y: 0, vx: 0, rot: 0 };
  toys = TOYS.map(t => ({ ...t, y: 0, spot: floorOf(t.scene).id, state: 'floor', vx: 0, vy: 0, rot: 0 }));
  butterfly = { x: 6, y: 0.7, tx: 7, ty: 0.8, flee: 0, cool: 0 };
  fx = []; bubbles = [];
  hud.setWishes(game.wishList());
  applyButlerSchedule(true);
}

// ---------------------------------------------------------------- 입력
const keys = {}; const pressed = new Set();
window.addEventListener('keydown', e => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!keys[e.code]) pressed.add(e.code);
  keys[e.code] = true;
  if (!keys._t) keys._t = {};
  if (e.code === 'KeyZ' && !keys._zDown) keys._zDown = performance.now();
});
window.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'KeyZ' && keys._zDown) { const held = (performance.now() - keys._zDown) / 1000; keys._zDown = 0; if (held < TUNING.lieHoldSec) pressed.add('Z_TAP'); }
});
let padPrev = {};
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = pads && [...pads].find(Boolean); if (!p) return { x: 0 };
  const b = i => p.buttons[i] && p.buttons[i].pressed;
  const map = { Space: b(0), KeyE: b(2), KeyQ: b(3), KeyZ: b(1), Tab: b(9), ShiftLeft: b(5), KeyW: p.axes[1] < -0.6, KeyS: p.axes[1] > 0.6 };
  for (const [k, v] of Object.entries(map)) { if (v && !padPrev[k]) pressed.add(k); if (k === 'KeyZ') { if (v && !padPrev[k]) keys._zDown = performance.now(); if (!v && padPrev[k]) { const h = (performance.now() - keys._zDown) / 1000; keys._zDown = 0; if (h < TUNING.lieHoldSec) pressed.add('Z_TAP'); } } keys['pad_' + k] = v; }
  padPrev = map;
  return { x: Math.abs(p.axes[0]) > 0.3 ? p.axes[0] : 0 };
}
const down = c => keys[c] || keys['pad_' + c];
const hit = c => pressed.has(c);

// ---------------------------------------------------------------- 도움 함수
const curSpot = () => spotById[cat.spot];
const floorOf = scene => SPOTS.find(s => s.scene === scene && s.level === 0);
const carried = () => toys.find(t => t.state === 'carried');
const destName = to => roomAt(to.scene, to.x).name;   // 문 너머 장소 이름
const roomAt = (scene, x) => SCENES[scene].rooms.find(r => x >= r.x0 && x < r.x1) || SCENES[scene].rooms[0];
const zonesHere = () => ZONES.filter(z => z.scene === cat.scene && cat.x >= z.x0 && cat.x <= z.x1);
function sunKeyHere() {
  const sp = curSpot();
  for (const t of sp.tags) if (t.startsWith('sun:')) return t.slice(4);
  if (sp.level === 0) { const z = zonesHere().find(z => z.kind === 'sun'); if (z) return z.key; }
  return null;
}
function softHere() { const sp = curSpot(); return sp.tags.has('soft') || (sp.level === 0 && zonesHere().some(z => z.soft)); }
function nearButler() { return butler.visible && butler.scene === cat.scene && Math.abs(butler.x - cat.x) < 0.95; }
function say(who, text, sec = 2.5, delay = 0) { bubbles.push({ who, text, t: -delay, sec }); }

function jumpTargets() {
  const cs = curSpot(); const out = [];
  for (const s of SPOTS) {
    if (s.scene !== cat.scene || s.id === cat.spot || s.level === 0) continue;
    if (s.level > cs.level + TUNING.jumpLevels) continue;
    const gap = Math.max(0, s.x0 - cat.x, cat.x - s.x1);
    if (gap > TUNING.jumpReach) continue;
    if (Math.abs(s.y - cs.y) < 0.03 && gap < 0.05) continue;
    const dir = Math.sign(((s.x0 + s.x1) / 2) - cat.x) || cat.face;
    const ok = game.canClimbTo(s.level) || s.level <= cs.level;
    out.push({ s, gap, ok, score: (dir === cat.face ? 0 : 20) - s.level * 3 + gap });
  }
  out.sort((a, b) => a.score - b.score);
  return out;
}
function landingX(s) { return Math.min(s.x1 - 0.1, Math.max(s.x0 + 0.1, cat.x + cat.face * 0.2)); }
function spotBelow() {
  const cs = curSpot(); let best = null;
  for (const s of SPOTS) {
    if (s.scene !== cat.scene || s.y >= cs.y - 0.04) continue;
    if (cat.x < s.x0 - 0.05 || cat.x > s.x1 + 0.05) continue;
    if (!best || s.y > best.y) best = s;
  }
  return best || SPOTS.find(s => s.scene === cat.scene && s.level === 0);
}
function startJump(to, lx, down = false) {
  cat.jump = { from: { x: cat.x, y: cat.y }, to: { x: lx, y: to.y }, spot: to.id, t: 0, dur: down ? 0.3 : TUNING.jumpTime, down };
  cat.face = lx >= cat.x ? 1 : -1;
  if (!down) game.jumped(); else snd.play('land');
}
function nearItem() {
  return items.find(it => it.state === 'up' && it.scene === cat.scene && it.spot === cat.spot && Math.abs(it.x - cat.x) < 0.45);
}
function nearDoor() {
  if (curSpot().level !== 0) return null;
  for (const d of DOORS) {
    if (d.a.scene === cat.scene && Math.abs(d.a.x - cat.x) < 0.45) return { d, to: d.b };
    if (d.b.scene === cat.scene && Math.abs(d.b.x - cat.x) < 0.45) return { d, to: d.a };
  }
  return null;
}
function inspectHere() {
  const sp = curSpot();
  for (const t of sp.tags) if (t.startsWith('inspect:')) { const id = t.slice(8); if (!game.found.has(id)) return id; }
  if (sp.level === 0) for (const z of zonesHere()) { if (z.kind === 'inspect' && !game.found.has(z.id)) return z.id; if (z.inspect && !game.found.has(z.inspect)) return z.inspect; }
  return null;
}
function hideZoneHere() {
  const sp = curSpot();
  return zonesHere().find(z => z.kind === 'hide' && ((z.onSpot && z.onSpot === sp.id) || (!z.onSpot && sp.level === 0)));
}

// E 한 키 = 지금 할 수 있는 행동 하나
function contextAction() {
  if (game.cat.asleep) return null;
  if (cat.hidden) return { id: 'unhide', text: '나오기', run: () => { game.unhide(); cat.hidden = null; } };
  const sp = curSpot();
  // 쥐 인형을 물고 있으면: 집사에게 주기 / 내려놓기
  const ct = carried();
  if (ct) {
    const b = game.butler();
    if (nearButler() && b.home && b.awake) return { id: 'give', text: '집사에게 쥐 인형 주기', run: () => giveToy(ct) };
    return { id: 'droptoy', text: '쥐 인형 내려놓기', run: () => dropToy(ct, true) };
  }
  if (sp.level === 0 && zonesHere().some(z => z.kind === 'bowl') && game.bowlFull) return { id: 'eat', text: '밥 먹기', run: () => { game.eat(); playOnce('stand'); } };
  // 나비(마당, 낮)
  if (cat.scene === 'yard' && game.butterfliesNow() && butterfly.cool <= 0 && Math.abs(butterfly.x - cat.x) < 0.9 && butterfly.y - cat.y < 1.1 && butterfly.y > cat.y - 0.2) return { id: 'butterfly', text: '나비 쫓기', run: () => chaseButterfly() };
  const it = nearItem();
  if (it) { const n = nudgePlan(it); return { id: 'swat', text: `${DROP_ITEMS[it.id].name} ${n.falls ? '떨어뜨리기' : '톡 밀기'}`, run: () => nudgeItem(it) }; }
  if (sp.level === 0 && yarn.scene === cat.scene && Math.abs(yarn.vx) > 0.3 && Math.abs(yarn.x - cat.x) < 0.9) return { id: 'pounce', text: '털실 공 덮치기!', run: () => pounceYarn() };
  if (sp.level === 0 && yarn.scene === cat.scene && Math.abs(yarn.x - cat.x) < 0.45) return { id: 'yarn', text: '털실 공 툭', run: () => swatYarn() };
  const toy = toys.find(t => t.state === 'floor' && t.scene === cat.scene && t.spot === cat.spot && Math.abs(t.x - cat.x) < 0.4);
  if (toy) return { id: 'picktoy', text: '쥐 인형 물기', run: () => pickToy(toy) };
  const ins = inspectHere();
  if (ins) return { id: 'inspect', text: '킁킁 살펴보기', run: () => { cat.sniff = TUNING.inspectSec; cat.sniffId = ins; say('cat', '킁킁…', 1.6); } };
  if (nearButler() && game.butler().home && game.butler().awake) return { id: 'rub', text: '집사 다리에 비비기', run: () => { game.rub('butler'); playOnce('shake', 0.5); } };
  const hz = hideZoneHere();
  if (hz) return { id: 'hide', text: `${hz.name}에 숨기`, run: () => { cat.hidden = hz; game.hide(sp); } };
  return null;
}
// 물건은 가까운 가장자리 쪽으로 톡톡 민다 → 가장자리를 넘으면 떨어진다
function nudgePlan(it) {
  const sp = spotById[it.spot];
  const dir = (it.x - sp.x0) < (sp.x1 - it.x) ? -1 : 1;
  const nx = it.x + dir * NUDGE;
  return { dir, nx, falls: nx < sp.x0 || nx > sp.x1 };
}
function nudgeItem(it) {
  const n = nudgePlan(it);
  cat.face = n.dir;
  playOnce('stretch', 0.35);
  if (!n.falls) {
    it.x = n.nx; it.wob = 0.3;
    snd.play('step');
    say('cat', LINES.nudge[Math.min(it.nudges, LINES.nudge.length - 1)], 1.3);
    it.nudges++;
    return;
  }
  const r = game.swat(it.id);
  if (!r) return;
  it.x = n.nx; it.state = 'fall'; it.vx = n.dir * 0.6; it.vy = 0.5; it.picked = r.pickedUp;
  fx.push({ kind: 'text', text: '툭!', t: 0, x: it.x, y: it.y + 0.15, scene: it.scene });
}
function swatYarn() {
  game.swatYarn(); playOnce('stretch', 0.35);
  yarn.vx = cat.face * (1.6 + Math.random() * 0.8);
}
// 굴러가는 털실 공 위로 폴짝 덮치기
function pounceYarn() {
  const tx = Math.max(curSpot().x0, Math.min(curSpot().x1, yarn.x + yarn.vx * 0.25));
  cat.jump = { from: { x: cat.x, y: cat.y }, to: { x: tx, y: cat.y }, spot: cat.spot, t: 0, dur: 0.35, down: false, pounce: true };
  cat.face = tx >= cat.x ? 1 : -1;
  game.pounceYarn();
}
// 쥐 인형
function pickToy(t) { t.state = 'carried'; snd.play('soft'); say('cat', LINES.pickToy, 1.5); }
function dropToy(t, talk) {
  t.state = 'floor'; t.scene = cat.scene; t.spot = cat.spot; t.y = cat.y; t.x = Math.max(curSpot().x0, Math.min(curSpot().x1, cat.x + cat.face * 0.22));
  if (talk) { snd.play('soft'); say('cat', LINES.dropToy, 1.2); }
}
function giveToy(t) {
  if (!game.giveToy()) { dropToy(t, true); return; }
  t.state = 'butler';   // 집사 손으로(던지기는 butlerAct 'throw'에서)
}
// 나비: 다가가 폴짝 → 나비는 휙 날아감(잡지는 못함)
function chaseButterfly() {
  const sp = curSpot();
  const tx = Math.max(sp.x0, Math.min(sp.x1, butterfly.x));
  cat.jump = { from: { x: cat.x, y: cat.y }, to: { x: tx, y: cat.y }, spot: cat.spot, t: 0, dur: 0.4, down: false, leap: true };
  cat.face = tx >= cat.x ? 1 : -1;
  butterfly.flee = 1.2; butterfly.cool = 1.4;
  const B = YARD.butterfly;
  butterfly.tx = Math.max(B.x0, Math.min(B.x1, butterfly.x + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2)));
  butterfly.ty = B.y1 + 0.3;
  game.chaseButterfly();
}
function playOnce(name, sec) {
  const fr = IMG['cat_' + name]; if (!fr) return;
  cat.once = { name, t: 0, dur: sec || fr.length / 12 };
}

// ---------------------------------------------------------------- 집사(다리와 손만)
function applyButlerSchedule(instant) {
  const b = game.butler();
  const tgt = b.loc === 'cat' ? { scene: cat.scene, x: cat.x + 0.55 * (cat.x < 1 ? 1 : -1) } : BUTLER_SPOTS[b.loc];
  setButlerTarget(tgt, b.act, instant);
}
function setButlerTarget(tgt, act, instant) {
  butler.act = act;
  if (!tgt || !tgt.scene) { // 외출
    butler.target = { scene: FRONT_DOOR.scene, x: FRONT_DOOR.x, vanish: true };
  } else butler.target = { scene: tgt.scene, x: tgt.x };
  if (instant) {
    if (butler.target.vanish) { butler.visible = false; butler.scene = null; }
    else { butler.scene = butler.target.scene; butler.x = butler.target.x; butler.visible = true; }
  }
  if (!butler.visible && !butler.target.vanish) { butler.visible = true; butler.scene = FRONT_DOOR.scene; butler.x = FRONT_DOOR.x; }
}
function doorFor(sceneName) { return DOORS.find(d => d.b.scene === sceneName); }
function updateButler(dt) {
  const T = butler.target; if (!T || !butler.visible) return;
  let goalX;
  if (butler.scene !== T.scene) {
    if (butler.scene !== 'main') { const d = doorFor(butler.scene); goalX = d.b.x; if (Math.abs(butler.x - goalX) < 0.05) { butler.scene = 'main'; butler.x = d.a.x; return; } }
    else { const d = doorFor(T.scene); goalX = d.a.x; if (Math.abs(butler.x - goalX) < 0.05) { butler.scene = T.scene; butler.x = d.b.x; return; } }
  } else goalX = T.x;
  const dx = goalX - butler.x; const sp = 1.15 * dt;
  if (Math.abs(dx) > 0.02) {
    // 고양이가 길에 있으면 멈췄다가 비켜 간다(절대 밟지 않음)
    const blocked = butler.scene === cat.scene && curSpot().level === 0 && !cat.hidden && Math.sign(cat.x - butler.x) === Math.sign(dx) && Math.abs(cat.x - butler.x) < 0.5 && Math.abs(goalX - cat.x) > 0.3;
    if (blocked) { butler.wait = (butler.wait || 0) + dt; if (butler.wait < 1.2) { butler.walking = false; return; } }
    else butler.wait = 0;
    butler.x += Math.sign(dx) * Math.min(Math.abs(dx), sp); butler.walking = true; butler.dir = Math.sign(dx);
    butler.walkT += dt;
    if (butler.scene === cat.scene && Math.floor(butler.walkT * 3) !== Math.floor((butler.walkT - dt) * 3)) snd.play('step');
  } else {
    butler.walking = false;
    if (T.vanish) { butler.visible = false; butler.scene = null; butler.target = null; }
  }
}

// ---------------------------------------------------------------- 엔진 사건 처리
function handleEvents() {
  for (const e of game.drain()) {
    if (window.__dbg) console.warn('EVT', e.type, e.text || '', game.real.toFixed(3), game.t.toFixed(2));
    switch (e.type) {
      case 'bubble': say(e.who, e.text, e.sec || 2.5, e.delay || 0); break;
      case 'sfx': if (e.delay) setTimeout(() => snd.play(e.name), e.delay * 1000); else snd.play(e.name); break;
      case 'anim': if (e.name === 'roll') playOnce('stretch'); else if (e.name !== 'liedown') playOnce(e.name); break;
      case 'stamp': hud.stamp(e.id); hud.toast(`🐾 소원 이룸: ${e.text}`); fx.push({ kind: 'stamp', t: 0, x: cat.x, y: cat.y + 0.5, scene: cat.scene }); break;
      case 'secret': hud.toast('숨은 두 번째 풀이도 찾았어! (일기장)'); break;
      case 'perfect': setTimeout(() => hud.toast('🐾 완벽한 하루! 소원 세 개를 다 이뤘어', 3.5), 1500); break;
      case 'discover': hud.toast(`✨ 발견: ${e.name}`); fx.push({ kind: 'spark', t: 0, x: cat.x, y: cat.y + 0.35, scene: cat.scene });
        if (e.id === 'mouse_toy') items.push({ id: 'mouse_toy_found', scene: 'main', x: 9.7, y: 0, state: 'toy', alpha: 1 }); break;
      case 'heart': fx.push({ kind: 'heart', t: 0, x: cat.x, y: cat.y + 0.35, scene: cat.scene }); break;
      case 'butlerMove': applyButlerSchedule(false); break;
      case 'butlerAct':
        if (e.act === 'come' || e.act === 'found') setButlerTarget({ scene: cat.scene, x: Math.max(0.4, cat.x - 0.55) }, butler.act);
        if (e.act === 'pet') setTimeout(() => { butler.hand = { kind: 'pet', t: 0 }; }, (e.delay || 0) * 1000);
        if (e.act === 'pickup') { const it = items.find(i => i.id === e.item); setTimeout(() => { butler.hand = { kind: 'pick', t: 0, item: it }; }, 900); }
        if (e.act === 'throw') { const t = toys.find(x => x.state === 'butler'); if (t) butler.hand = { kind: 'throw', t: 0, item: t }; }
        if (e.act === 'search') butler.searching = 6;
        break;
      case 'wake': cat.once = null; break;
      case 'hide': break;
      case 'unhide': cat.hidden = null; break;
      case 'askBed': hud.ask(e.text, yes => game.answerBed(yes)); break;
      case 'dayEnd': onDayEnd(e.diary); break;
      default: break;
    }
  }
}

// ---------------------------------------------------------------- 한 프레임
let last = 0, running = false, ended = false, comeWas = false;
function frame(now) {
  if (!running) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) * timeScaleDebug; last = now;
  const pad = pollPad();
  if (!ended) step(dt, pad);
  draw();
  pressed.clear();
  requestAnimationFrame(frame);
}

function step(dt, pad) {
  // 일기
  if (hit('Tab')) {
    if (hud.diaryOpen()) { hud.hideDiary(); game.paused = false; }
    else { game.paused = true; hud.showDiary(game.diary(), { onClose: () => { game.paused = false; } }); }
  }
  if (game.paused || game.asking) { handleEvents(); return; }

  const sleeping = game.cat.asleep;
  const anyKey = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyS', 'KeyW', 'KeyE', 'KeyQ', 'ArrowDown', 'ArrowUp', 'Z_TAP'].some(hit) || pad.x !== 0;
  if (game.cat.lying && anyKey && !(hit('KeyZ'))) { if (game.wake('key')) { cat.once = null; } }

  // Z: 짧게 = 발라당, 꾹 = 눕기
  if (keys._zDown && !game.cat.lying && !cat.hidden && !cat.jump && (performance.now() - keys._zDown) / 1000 >= TUNING.lieHoldSec) {
    keys._zDown = 0; game.lie(); hud.used('lie'); cat.once = { name: 'liedown', t: 0, dur: 0.7, hold: true };
  }
  if (hit('Z_TAP') && !game.cat.lying) { game.roll(); hud.used('roll'); }

  const busy = game.cat.lying || cat.jump || cat.sniff > 0 || game.cat.passout > 0;
  let mv = 0;
  if (!busy && !cat.hidden) {
    if (down('KeyA') || down('ArrowLeft')) mv -= 1;
    if (down('KeyD') || down('ArrowRight')) mv += 1;
    if (pad.x) mv = Math.sign(pad.x);
  }
  cat.running = !!(down('ShiftLeft') || down('ShiftRight'));
  cat.moving = mv !== 0;
  if (mv) {
    cat.face = mv;
    const sp = curSpot();
    const speed = TUNING.walkSpeed * (cat.running ? TUNING.runMul : 1) * game.speedMul();
    cat.x = Math.min(sp.x1, Math.max(sp.x0, cat.x + mv * speed * dt));   // 가장자리에서 멈춤(떨어지지 않음)
    cat.idleT = 0;
  } else cat.idleT += dt;

  // 뛰기 대상
  cat.targets = (!busy && !cat.hidden) ? jumpTargets() : [];
  if (cat.targets.length && hit('ArrowUp')) cat.tIdx = (cat.tIdx + 1) % cat.targets.length;
  if (cat.tIdx >= cat.targets.length) cat.tIdx = 0;
  const tg = cat.targets[cat.tIdx];
  if (hit('Space') && tg && !busy && !cat.hidden) {
    if (!tg.ok) say('cat', '너무 졸려서 못 올라가…', 2);
    else { startJump(tg.s, landingX(tg.s)); hud.used('jump'); }
  }
  if ((hit('KeyS') || hit('ArrowDown')) && !busy && !cat.hidden && curSpot().level > 0) { const b = spotBelow(); startJump(b, cat.x, true); hud.used('down'); }
  // 문
  const nd = nearDoor();
  if ((hit('KeyW') || (hit('ArrowUp') && !cat.targets.length)) && nd && !busy && !cat.hidden) {
    cam.fade = 1; cat.scene = nd.to.scene; cat.x = nd.to.x; cat.spot = floorOf(cat.scene).id; cat.y = 0; cam.x = cat.x; hud.used('door');
    if (nd.d.kind === 'petdoor') snd.play('door');
  }
  // E · Q
  const act = contextAction();
  if (hit('KeyE') && act && !cat.jump) { act.run(); hud.used(act.id); }
  if (hit('KeyQ') && !game.cat.asleep) { game.meow(); hud.used('meow'); say('cat', '야옹!', 1.2); }

  // 킁킁
  if (cat.sniff > 0) { cat.sniff -= dt; if (cat.sniff <= 0) game.inspect(cat.sniffId); }
  // 점프 진행
  if (cat.jump) {
    const j = cat.jump; j.t += dt / j.dur; const k = Math.min(1, j.t);
    cat.x = j.from.x + (j.to.x - j.from.x) * k;
    const arc = j.down ? 0.12 : Math.max(0.25, (j.to.y - j.from.y) * 0.45 + 0.25);
    cat.y = j.from.y + (j.to.y - j.from.y) * k + Math.sin(Math.PI * k) * arc;
    if (k >= 1) {
      cat.y = j.to.y; cat.spot = j.spot; cat.jump = null; snd.play('land'); fx.push({ kind: 'dust', t: 0, x: cat.x, y: cat.y, scene: cat.scene });
      if (j.pounce) { yarn.vx *= 0.1; yarn.x = cat.x + cat.face * 0.12; fx.push({ kind: 'text', text: '덥석!', t: 0, x: cat.x, y: cat.y + 0.4, scene: cat.scene }); }
    }
  }
  // 쥐 인형: 물고 있을 때 눕거나 숨으면 내려놓는다
  const ct = carried();
  if (ct && (game.cat.lying || cat.hidden)) dropToy(ct, false);
  for (const t of toys) {
    if (t.state === 'carried' || t.state === 'butler') { t.scene = cat.scene; t.x = cat.x + cat.face * 0.17; t.y = cat.y + 0.075; }
    if (t.state === 'fall') {
      const fl = floorOf(t.scene);
      t.vy -= 9.8 * dt; t.y += t.vy * dt; t.x += t.vx * dt; t.rot += t.vx * dt * 6;
      if (t.x < fl.x0 || t.x > fl.x1) { t.vx = -t.vx * 0.6; t.x = Math.max(fl.x0, Math.min(fl.x1, t.x)); }
      if (t.y <= 0) { t.y = 0; if (Math.abs(t.vy) > 1.2) { t.vy = -t.vy * 0.35; t.vx *= 0.7; snd.play('soft'); } else { t.vy = 0; t.vx = 0; t.state = 'floor'; t.spot = fl.id; } }
    }
  }
  // 나비(마당 · 낮)
  if (game.butterfliesNow()) {
    const B = YARD.butterfly, bf = butterfly;
    bf.cool = Math.max(0, bf.cool - dt); bf.flee = Math.max(0, bf.flee - dt);
    if (Math.hypot(bf.tx - bf.x, bf.ty - bf.y) < 0.15 && bf.flee <= 0) { bf.tx = B.x0 + Math.random() * (B.x1 - B.x0) * 0.999; bf.ty = B.y0 + Math.random() * (B.y1 - B.y0); }
    const spd = bf.flee > 0 ? 2.2 : 0.45;
    const d = Math.hypot(bf.tx - bf.x, bf.ty - bf.y) || 1;
    bf.x += (bf.tx - bf.x) / d * Math.min(d, spd * dt); bf.y += (bf.ty - bf.y) / d * Math.min(d, spd * dt);
    if (bf.flee <= 0 && bf.y > B.y1) bf.ty = B.y0 + Math.random() * (B.y1 - B.y0);
  }

  // 엔진
  const room = roomAt(cat.scene, cat.x);
  const sp = curSpot();
  game.update(dt, { room: room.id, spot: Object.assign({}, sp, { name: cat.hidden ? cat.hidden.name : (sp.level === 0 ? room.name + ' 바닥' : sp.name), tags: cat.hidden ? new Set([...sp.tags, 'hide:' + cat.hidden.key]) : sp.tags }),
    sunKey: cat.hidden ? null : sunKeyHere(), soft: softHere() || !!cat.hidden, nearButler: nearButler(), moving: cat.moving, running: cat.running });
  handleEvents();
  // 부른 집사가 돌아가기
  const comeNow = game.come && game.real < game.come.until;
  if (comeWas && !comeNow) applyButlerSchedule(false);
  comeWas = comeNow;
  if (butler.searching > 0) { butler.searching -= dt; }
  updateButler(dt);
  if (butler.hand) {
    butler.hand.t += dt;
    if (butler.hand.kind === 'pick' && butler.hand.t > 0.8 && butler.hand.item) butler.hand.item.state = 'gone';
    const ti = butler.hand.kind === 'throw' && butler.hand.item;
    if (ti && ti.state === 'butler' && butler.hand.t > 0.8) {   // 집사가 쥐 인형을 휙 던진다
      const fl = floorOf(cat.scene);
      let dir = cat.x >= butler.x ? 1 : -1;
      if ((dir > 0 ? fl.x1 - cat.x : cat.x - fl.x0) < 2) dir = -dir;
      Object.assign(ti, { state: 'fall', scene: cat.scene, x: cat.x, y: cat.y + 0.4, vx: dir * 2.6, vy: 2.4 });
      say('cat', '!', 1);
    }
    if (butler.hand.t > 1.6) butler.hand = null;
  }

  // 떨어지는 물건 · 털실
  for (const it of items) {
    if (it.state === 'fall') {
      it.vy -= 9.8 * dt; it.y += it.vy * dt; it.x += it.vx * dt;
      if (it.y <= 0) { it.y = 0; if (Math.abs(it.vy) > 1.2) { it.vy = -it.vy * 0.3; } else { it.vy = 0; it.state = 'floor'; } }
    }
    if (it.state === 'floor' && DROP_ITEMS[it.id] && DROP_ITEMS[it.id].sound === 'roll') { it.x += it.vx * dt; it.vx *= 0.96; }
    if (it.state === 'gone') it.alpha = Math.max(0, it.alpha - dt * 2);
  }
  if (Math.abs(yarn.vx) > 0.01) { yarn.x += yarn.vx * dt; yarn.rot += yarn.vx * dt / 0.06; yarn.vx *= 0.97; if (yarn.x < 3.2 || yarn.x > 11.8) { yarn.vx = -yarn.vx; yarn.x = Math.max(3.2, Math.min(11.8, yarn.x)); } }

  // 카메라(높이 = 시야)
  const lvl = cat.jump ? Math.max(curSpot().level, spotById[cat.jump.spot].level) : curSpot().level;
  const viewTarget = 2.6 * (1 + lvl * TUNING.cameraPerLevel);
  cam.view += (viewTarget - cam.view) * Math.min(1, dt * 2.5);
  cam.x += (cat.x - cam.x) * Math.min(1, dt * 4);
  cam.scene = cat.scene; cam.fade = Math.max(0, cam.fade - dt * 3);

  // 화면 글
  hud.setClock(game.timeLabel(), game.part().name, game.t >= 6 * 60 && game.t < 18 * 60 + 30);
  hud.setEnergy(game.energy, TUNING.sleepyAt);
  hud.setRoom(roomAt(cat.scene, cat.x).name + (game.cat.asleep ? ' · 쿨쿨' : ''));
  const hints = [];
  if (!game.cat.lying) {
    if (tg && !busy) hints.push({ key: 'Space', text: tg.ok ? `${tg.s.name}(으)로 뛰기` + (cat.targets.length > 1 ? '  ↑ 바꾸기' : '') : '졸려서 못 올라가', id: 'jump' });
    if (act) hints.push({ key: 'E', text: act.text, id: act.id });
    if (nd && !busy) hints.push({ key: 'W', text: destName(nd.to) + '(으)로' + (nd.d.kind === 'petdoor' ? ' (고양이 문)' : ''), id: nd.d.kind === 'petdoor' ? 'petdoor' : 'door' });
    if (curSpot().level > 0 && !busy) hints.push({ key: 'S', text: '내려가기', id: 'down' });
    if (game.t < 7 * 60 + 15) hints.push({ key: 'A / D', text: '걷기', id: 'walk' });
    if (game.energy <= TUNING.napAllowedAt && sunKeyHere() && game.activeSun().includes(sunKeyHere())) hints.push({ key: 'Z 꾹', text: '햇볕에서 낮잠', id: 'lie' });
  } else if (game.cat.asleep) hints.push({ key: '아무 키', text: '일어나기', id: 'wakeup' });
  else hints.push({ key: '아무 키', text: '일어나기', id: 'wakeup2' });
  hud.setHints(hints);
  snd.setMood(game.part().key);

  // 애니메이션 고르기
  cat.at += dt;
  if (cat.once) { cat.once.t += dt; if (cat.once.t >= cat.once.dur && !cat.once.hold) cat.once = null; }
  if (cat.once && cat.once.hold && !game.cat.lying) cat.once = null;
}

// ---------------------------------------------------------------- 그리기
let S = 100, GY = 0;
const wx = x => (x - cam.x) * S + W / 2;
const wy = y => GY - y * S;

function lightAt(t) {
  // 시간대 빛: [시각, 색, 세기]
  const K = [[7 * 60, [255, 244, 214], 0.18], [9 * 60, [255, 255, 250], 0.04], [15 * 60, [255, 250, 240], 0.05], [17 * 60, [255, 196, 120], 0.22],
    [18 * 60 + 30, [255, 170, 90], 0.25], [19 * 60 + 30, [255, 205, 130], 0.28], [22 * 60, [70, 80, 140], 0.42], [24 * 60, [40, 48, 100], 0.55]];
  let a = K[0], b = K[K.length - 1];
  for (let i = 0; i < K.length - 1; i++) if (t >= K[i][0] && t <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; }
  const k = (t - a[0]) / Math.max(1, b[0] - a[0]);
  return { c: a[1].map((v, i) => Math.round(v + (b[1][i] - v) * k)), s: a[2] + (b[2] - a[2]) * k };
}
function skyAt(t) {
  if (t < 9 * 60) return ['#cfe4f5', '#fff1cf'];
  if (t < 15 * 60) return ['#8fc3ea', '#d9eefb'];
  if (t < 18 * 60) return ['#f5b36d', '#ffe3b3'];
  if (t < 19 * 60 + 30) return ['#6c5a8e', '#f39b6b'];
  return ['#1d2348', '#3a3f6e'];
}
const WALL = { veranda: '#e8edf0', living: '#f3e8d6', kitchen: '#e8ecdd', entrance: '#efe5d6', bedroom: '#f4e5df', smallroom: '#e3eaf0', bathroom: '#edf3f4' };

// ---------------------------------------------------------------- 마당(집 밖)
function drawYard(sc) {
  const t = game.t, sky = skyAt(t), now = performance.now() / 1000;
  { const gr = g.createLinearGradient(0, 0, 0, GY); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  if (t >= 19 * 60 + 30) { g.fillStyle = 'rgba(255,245,210,.85)'; for (let i = 0; i < 40; i++) g.fillRect((i * 97.3) % W, (i * 41.7) % (GY * 0.7), 2, 2); }
  else { // 구름(천천히 흐름)
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 4; i++) { const cx = wx(i * 4.2 + 1 + (t % 600) * 0.004), cy = wy(3.0 + (i % 2) * 0.4); for (const [dx, r] of [[0, 0.35], [0.35, 0.28], [-0.35, 0.25]]) { g.beginPath(); g.arc(cx + dx * S, cy, r * S, 0, 7); g.fill(); } }
  }
  // 먼 동네 지붕들
  g.fillStyle = 'rgba(150,130,120,.35)';
  for (let x = -2; x < sc.width + 2; x += 2.3) { const h = 1.6 + ((x * 7) % 3) * 0.25; g.fillRect(wx(x), wy(h), 1.9 * S, h * S); g.beginPath(); g.moveTo(wx(x - 0.15), wy(h)); g.lineTo(wx(x + 0.95), wy(h + 0.5)); g.lineTo(wx(x + 2.05), wy(h)); g.fill(); }
  // 뒤쪽 나무 울타리(마당 전체)
  g.fillStyle = '#c9a67a'; g.fillRect(wx(0), wy(0.75), sc.width * S, 0.07 * S); g.fillRect(wx(0), wy(0.35), sc.width * S, 0.07 * S);
  g.fillStyle = '#d8b88c'; for (let x = 0.1; x < sc.width; x += 0.28) { g.beginPath(); g.moveTo(wx(x), wy(0)); g.lineTo(wx(x), wy(0.9)); g.lineTo(wx(x + 0.09), wy(0.97)); g.lineTo(wx(x + 0.18), wy(0.9)); g.lineTo(wx(x + 0.18), wy(0)); g.fill(); }
  // 돌담(올라가는 곳)
  const SW = YARD.stonewall;
  g.fillStyle = '#b7ad9f'; g.fillRect(wx(SW.x0), wy(SW.y), (SW.x1 - SW.x0) * S, SW.y * S);
  g.strokeStyle = 'rgba(120,110,100,.45)'; g.lineWidth = 1;
  for (let y = 0, row = 0; y < SW.y; y += 0.22, row++) for (let x = SW.x0 + (row % 2 ? 0.2 : 0); x < SW.x1; x += 0.4) { roundRect(wx(x), wy(y + 0.2), Math.min(0.38, SW.x1 - x) * S, 0.2 * S, 4); g.stroke(); }
  g.fillStyle = '#9d9386'; g.fillRect(wx(SW.x0 - 0.05), wy(SW.y + 0.04), (SW.x1 - SW.x0 + 0.1) * S, 0.06 * S);
  // 이웃 고양이(오후)
  if (game.neighborNow()) drawNeighbor(YARD.neighborX, SW.y + 0.02, now);
  // 집 바깥벽 + 현관문 + 고양이 문
  const HX = YARD.house.x1;
  g.fillStyle = '#efe4d2'; g.fillRect(wx(-3), wy(3.2), (HX + 3) * S, 3.2 * S);
  g.fillStyle = '#9a6b4f'; g.beginPath(); g.moveTo(wx(-3), wy(3.2)); g.lineTo(wx(HX + 0.4), wy(3.2)); g.lineTo(wx(HX + 0.4), wy(3.35)); g.lineTo(wx(-3), wy(3.35)); g.fill();
  g.fillStyle = '#c9ab88'; g.fillRect(wx(HX - 0.06), wy(3.2), 0.06 * S, 3.2 * S);
  drawFrontDoor(0.9, true);
  // 화단
  const FB = YARD.flowerbed;
  g.fillStyle = '#8a6a4f'; roundRect(wx(FB.x0), wy(0.16), (FB.x1 - FB.x0) * S, 0.16 * S + 4, 5); g.fill();
  const fc = ['#e46a6a', '#f2c94c', '#f5f0e6', '#c58ad8', '#ef9a6c'];
  for (let i = 0; i < 9; i++) { const x = FB.x0 + 0.12 + i * (FB.x1 - FB.x0 - 0.24) / 8, h = 0.3 + (i % 3) * 0.08, sw = Math.sin(now * 1.5 + i) * 0.015;
    g.strokeStyle = '#5f8f45'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx(x), wy(0.14)); g.lineTo(wx(x + sw), wy(h)); g.stroke();
    g.fillStyle = '#6fa052'; g.beginPath(); g.ellipse(wx(x + 0.04), wy(h * 0.55), 0.04 * S, 0.015 * S, -0.5, 0, 7); g.fill();
    g.fillStyle = fc[i % fc.length]; for (let p = 0; p < 5; p++) { const a = p / 5 * 6.28; g.beginPath(); g.arc(wx(x + sw) + Math.cos(a) * 0.025 * S, wy(h) + Math.sin(a) * 0.025 * S, 0.022 * S, 0, 7); g.fill(); }
    g.fillStyle = '#f7d774'; g.beginPath(); g.arc(wx(x + sw), wy(h), 0.016 * S, 0, 7); g.fill(); }
  // 나무(줄기 · 가지 · 잎)
  const TX = YARD.tree.x;
  g.fillStyle = '#7a5a40'; g.beginPath(); g.moveTo(wx(TX - 0.2), wy(0)); g.lineTo(wx(TX - 0.12), wy(2.3)); g.lineTo(wx(TX + 0.12), wy(2.3)); g.lineTo(wx(TX + 0.22), wy(0)); g.fill();
  g.lineCap = 'round'; g.strokeStyle = '#7a5a40';
  g.lineWidth = 0.1 * S; g.beginPath(); g.moveTo(wx(TX), wy(1.03)); g.lineTo(wx(9.7), wy(1.1)); g.stroke();
  g.lineWidth = 0.09 * S; g.beginPath(); g.moveTo(wx(TX), wy(1.75)); g.lineTo(wx(11.5), wy(1.92)); g.stroke();
  g.lineCap = 'butt';
  for (const [dx, dy, r, c] of [[-0.6, 2.55, 0.65, '#6f9f52'], [0.6, 2.6, 0.7, '#5f8f45'], [0, 3.0, 0.75, '#77a85a'], [1.0, 2.25, 0.45, '#6f9f52'], [-0.9, 2.15, 0.4, '#5f8f45']]) { g.fillStyle = c; g.beginPath(); g.arc(wx(TX + dx), wy(dy), r * S, 0, 7); g.fill(); }
  // 둥지(꼭대기 가지 끝)
  g.fillStyle = '#9b7a55'; g.beginPath(); g.ellipse(wx(11.3), wy(1.99), 0.13 * S, 0.06 * S, 0, 0, Math.PI); g.fill();
  g.strokeStyle = '#7d5f40'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(wx(11.18 + i * 0.05), wy(2.0)); g.lineTo(wx(11.22 + i * 0.05), wy(1.95)); g.stroke(); }
  // 그루터기 · 벤치
  const ST = YARD.stump; g.fillStyle = '#8a6a4f'; g.fillRect(wx(ST.x0), wy(ST.y), (ST.x1 - ST.x0) * S, ST.y * S); g.fillStyle = '#c9a982'; g.beginPath(); g.ellipse(wx((ST.x0 + ST.x1) / 2), wy(ST.y), (ST.x1 - ST.x0) / 2 * S, 0.035 * S, 0, 0, 7); g.fill();
  const BN = YARD.bench; g.fillStyle = '#a77f55';
  g.fillRect(wx(BN.x0 + 0.08), wy(BN.y), 0.07 * S, BN.y * S); g.fillRect(wx(BN.x1 - 0.15), wy(BN.y), 0.07 * S, BN.y * S);
  g.fillStyle = '#c99e6f'; roundRect(wx(BN.x0), wy(BN.y + 0.03), (BN.x1 - BN.x0) * S, 0.07 * S, 4); g.fill();
  g.fillRect(wx(BN.x0 + 0.05), wy(BN.y + 0.45), (BN.x1 - BN.x0 - 0.1) * S, 0.06 * S); g.fillRect(wx(BN.x0 + 0.1), wy(BN.y + 0.45), 0.05 * S, 0.45 * S); g.fillRect(wx(BN.x1 - 0.15), wy(BN.y + 0.45), 0.05 * S, 0.45 * S);
  // 잔디 바닥
  const pat = g.createPattern(GRASS, 'repeat'); const m = new DOMMatrix(); const sc2 = S / 200;
  pat.setTransform(m.translate(wx(0), GY).scale(sc2, sc2)); g.fillStyle = pat; g.fillRect(0, GY, W, H - GY);
  const sh = g.createLinearGradient(0, GY, 0, H); sh.addColorStop(0, 'rgba(255,255,220,.15)'); sh.addColorStop(1, 'rgba(40,60,20,.2)'); g.fillStyle = sh; g.fillRect(0, GY, W, H - GY);
  // 오른쪽 끝 산울타리
  g.fillStyle = '#4f7d3c'; g.fillRect(wx(sc.width - 0.3), wy(1.6), 3.3 * S, 1.6 * S + (H - GY));
  for (let y = 0.2; y < 1.7; y += 0.3) { g.beginPath(); g.arc(wx(sc.width - 0.3), wy(y), 0.18 * S, 0, 7); g.fill(); }
  // 문 이름(가까이 갔을 때)
  if (cat.scene === cam.scene && Math.abs(cat.x - 0.9) < 1.2) doorLabel('집 안', 0.9, 0.55);
}
function drawNeighbor(x, y, now) {   // 담장 위에 앉은 노란 고양이(옆모습, 왼쪽을 봄)
  const u = S, c = '#e5a54b', d = '#c7832f';
  g.save(); g.translate(wx(x), wy(y));
  const sw = Math.sin(now * 1.3) * 0.04;
  g.strokeStyle = c; g.lineWidth = 0.035 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.08 * u, -0.03 * u); g.quadraticCurveTo(0.22 * u, 0.02 * u, (0.2 + sw) * u, -0.14 * u); g.stroke();
  g.fillStyle = c; g.beginPath(); g.ellipse(0.02 * u, -0.12 * u, 0.1 * u, 0.12 * u, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(-0.06 * u, -0.27 * u, 0.065 * u, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-0.11 * u, -0.31 * u); g.lineTo(-0.1 * u, -0.37 * u); g.lineTo(-0.06 * u, -0.33 * u); g.fill();
  g.beginPath(); g.moveTo(-0.04 * u, -0.33 * u); g.lineTo(-0.02 * u, -0.38 * u); g.lineTo(0.0 * u, -0.32 * u); g.fill();
  g.strokeStyle = d; g.lineWidth = 0.012 * u; for (const yy of [-0.16, -0.1, -0.04]) { g.beginPath(); g.moveTo(0.04 * u, yy * u); g.lineTo(0.1 * u, (yy + 0.01) * u); g.stroke(); }
  g.fillStyle = '#3b3030'; g.beginPath(); g.arc(-0.09 * u, -0.28 * u, 0.008 * u, 0, 7); g.fill();
  g.restore(); g.lineCap = 'butt';
}
function drawFrontDoor(x, outside) {   // 현관문 + 아래쪽 고양이 문(펄럭)
  g.fillStyle = outside ? '#7d8084' : '#8c8f93'; g.fillRect(wx(x - 0.5), wy(2.1), 1.0 * S, 2.1 * S);
  g.fillStyle = '#a6a9ad'; g.fillRect(wx(x - 0.42), wy(2.02), 0.84 * S, 1.94 * S);
  g.fillStyle = '#d9c38a'; g.beginPath(); g.arc(wx(x - 0.3), wy(1.0), 0.04 * S, 0, 7); g.fill();
  const near = cat.scene === cam.scene && Math.abs(cat.x - x) < 0.5;
  const flap = near ? Math.sin(performance.now() / 160) * 0.03 : 0;
  g.fillStyle = '#5d6064'; roundRect(wx(x - 0.15), wy(0.3), 0.3 * S, 0.27 * S, 5); g.fill();
  g.fillStyle = 'rgba(210,225,235,.85)'; roundRect(wx(x - 0.12 + flap), wy(0.27), 0.24 * S, 0.22 * S, 4); g.fill();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `${0.08 * S}px sans-serif`; g.textAlign = 'center'; g.fillText('🐾', wx(x + flap), wy(0.12));
}
function doorLabel(text, x, y) {
  g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `600 ${Math.max(11, 0.11 * S)}px sans-serif`; g.textAlign = 'center'; g.fillText(text, wx(x), wy(y));
}

function drawScene() {
  const sc = SCENES[cam.scene];
  if (sc.outdoor) { drawYard(sc); return; }
  const ceil = 2.45;
  // 천장 위(단면)
  { const tg = g.createLinearGradient(0, 0, 0, wy(2.6)); tg.addColorStop(0, '#3f342d'); tg.addColorStop(1, '#6b594b'); g.fillStyle = tg; g.fillRect(0, 0, W, H); }
  // 방 벽
  for (const r of sc.rooms) {
    const x0 = wx(r.x0), x1 = wx(r.x1);
    const gr = g.createLinearGradient(0, wy(ceil), 0, wy(0));
    gr.addColorStop(0, shade(WALL[r.id], -8)); gr.addColorStop(1, WALL[r.id]);
    g.fillStyle = gr; g.fillRect(x0, wy(ceil), x1 - x0, wy(0) - wy(ceil));
    if (r.id === 'bathroom' || r.id === 'veranda') {    // 타일 벽
      g.strokeStyle = 'rgba(160,170,175,.25)'; g.lineWidth = 1;
      for (let y = 0; y < ceil; y += 0.25) { g.beginPath(); g.moveTo(x0, wy(y)); g.lineTo(x1, wy(y)); g.stroke(); }
    } else {                                           // 은은한 벽지 줄
      g.fillStyle = 'rgba(255,255,255,.18)';
      for (let x = r.x0 + 0.2; x < r.x1; x += 0.4) g.fillRect(wx(x), wy(ceil), Math.max(1, 0.05 * S), wy(0) - wy(ceil));
    }
  }
  // 천장 판 · 몰딩
  g.fillStyle = '#d9cbb6'; g.fillRect(wx(0), wy(ceil + 0.12), sc.width * S, 0.12 * S);
  g.fillStyle = '#efe4d2'; g.fillRect(wx(0), wy(ceil), sc.width * S, 0.04 * S);
  // 창문
  const sky = skyAt(game.t);
  for (const w of sc.windows) {
    const x0 = wx(w.x0), y0 = wy(w.y1), ww = (w.x1 - w.x0) * S, hh = (w.y1 - w.y0) * S;
    const gr = g.createLinearGradient(0, y0, 0, y0 + hh); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
    g.fillStyle = gr; g.fillRect(x0, y0, ww, hh);
    if (game.t >= 19 * 60 + 30) { g.fillStyle = 'rgba(255,240,200,.8)'; for (let i = 0; i < 6; i++) g.fillRect(x0 + ((i * 37) % ww), y0 + ((i * 23) % (hh * 0.6)), 2, 2); }
    if (w.kind === 'veranda') { // 아파트 밖 풍경 · 새
      g.fillStyle = 'rgba(120,140,150,.35)'; g.fillRect(x0 + ww * 0.1, y0 + hh * 0.55, ww * 0.25, hh * 0.45); g.fillRect(x0 + ww * 0.55, y0 + hh * 0.4, ww * 0.3, hh * 0.6);
      if (game.birdsNow()) drawBirds(x0, y0, ww, hh);
    }
    g.strokeStyle = '#fbf7f0'; g.lineWidth = Math.max(3, 0.05 * S); g.strokeRect(x0, y0, ww, hh);
    g.beginPath(); g.moveTo(x0 + ww / 2, y0); g.lineTo(x0 + ww / 2, y0 + hh); g.stroke();
    g.fillStyle = '#e9dcc8'; g.fillRect(x0 - 0.05 * S, y0 + hh, ww + 0.1 * S, 0.06 * S);
  }
  // 문(늘 열려 있음)
  for (const d of DOORS) {
    if (d.kind === 'petdoor') continue;   // 고양이 문은 현관문 그림에 붙어 있음
    const side = d.a.scene === cam.scene ? d.a : d.b.scene === cam.scene ? d.b : null; if (!side) continue;
    const other = side === d.a ? d.b : d.a;
    const x0 = wx(side.x - 0.45), ww = 0.9 * S, y0 = wy(2.05);
    g.fillStyle = '#7b6553'; g.fillRect(x0 - 0.05 * S, y0 - 0.05 * S, ww + 0.1 * S, wy(0) - y0 + 0.05 * S);
    g.fillStyle = '#3e332c'; g.fillRect(x0, y0, ww, wy(0) - y0);
    g.fillStyle = '#c9a982'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + ww * 0.28, y0 + 0.08 * S); g.lineTo(x0 + ww * 0.28, wy(0.02)); g.lineTo(x0, wy(0)); g.fill();
    if (Math.abs(cat.x - side.x) < 1.2 && cat.scene === cam.scene) doorLabel(destName(other), side.x, 2.13);
  }
  // 칸막이 · 베란다 유리문
  for (const p of sc.partitions) {
    if (p.kind === 'glassdoor') {
      g.fillStyle = 'rgba(200,225,240,.25)'; g.fillRect(wx(p.x - 0.06), wy(2.3), 0.12 * S, 2.3 * S);
      g.fillStyle = '#ece4d8'; g.fillRect(wx(p.x - 0.07), wy(2.45), 0.14 * S, 0.15 * S);
    } else {
      g.fillStyle = shade('#e7dccb', -6); g.fillRect(wx(p.x - 0.1), wy(2.45), 0.2 * S, 0.35 * S);
    }
  }
  // 바닥 띠(대리석 · 타일) — 화면 아래쪽
  for (const r of sc.rooms) {
    const pat = g.createPattern(r.floor === 'tile' ? TILE : MARBLE, 'repeat');
    const x0 = wx(r.x0), x1 = wx(r.x1);
    g.save(); g.beginPath(); g.rect(x0, GY, x1 - x0, H - GY); g.clip();
    const m = new DOMMatrix(); const sc2 = S / 200;
    pat.setTransform(m.translate(wx(0), GY).scale(sc2, sc2 * 0.8)); g.fillStyle = pat; g.fillRect(x0, GY, x1 - x0, H - GY);
    const sh = g.createLinearGradient(0, GY, 0, H); sh.addColorStop(0, 'rgba(255,255,255,.25)'); sh.addColorStop(1, 'rgba(120,100,80,.18)'); g.fillStyle = sh; g.fillRect(x0, GY, x1 - x0, H - GY);
    g.restore();
  }
  // 걸레받이
  g.fillStyle = '#c9ab88'; g.fillRect(wx(0), wy(0.08), sc.width * S, 0.08 * S);
  // 장면 양 끝 벽
  g.fillStyle = '#5b4b40'; g.fillRect(wx(-3), 0, 3 * S, H); g.fillRect(wx(sc.width), 0, 3 * S, H);
}
function shade(hex, d) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, v + d))); return `rgb(${c})`; }
function drawBirds(x0, y0, ww, hh) {
  const t = performance.now() / 1000;
  g.fillStyle = '#5a4a3a';
  for (let i = 0; i < 2; i++) {
    const bx = x0 + ww * (0.25 + i * 0.4) + Math.sin(t * 2 + i) * 4, by = y0 + hh * 0.8 - Math.abs(Math.sin(t * 5 + i * 2)) * 6;
    g.beginPath(); g.ellipse(bx, by, 7, 5, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(bx + 6, by - 4, 3.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(bx + 9, by - 4); g.lineTo(bx + 13, by - 3); g.lineTo(bx + 9, by - 2); g.fill();
  }
}
function drawSprite(name, cx, scale = 1, alpha = 1) {
  const im = IMG['f_' + name]; const m = META.furniture[name]; if (!im || !m) return;
  const w = m.w_m * S * scale, h = m.h_m * S * scale;
  g.globalAlpha = alpha; g.drawImage(im, wx(cx) - w / 2, wy(-m.pad_m * scale) - h, w, h); g.globalAlpha = 1;
}
function drawProps(front) {
  for (const p of PROPS) {
    if (p.scene !== cam.scene) continue;
    const isFront = p.kind === 'curtain';
    if (front !== isFront) continue;
    if (p.kind === 'rug') {
      g.fillStyle = '#d9c7a6'; roundRect(wx(p.x0), GY - 0.02 * S, (p.x1 - p.x0) * S, 0.14 * S, 6); g.fill();
      g.fillStyle = '#c9b08a'; for (let x = p.x0 + 0.1; x < p.x1; x += 0.2) g.fillRect(wx(x), GY, 2, 0.1 * S);
    } else if (p.kind === 'curtain') {
      const t = game.t; g.fillStyle = 'rgba(233,215,200,.92)';
      g.beginPath(); g.moveTo(wx(p.x0), wy(2.35)); for (let i = 0; i <= 6; i++) { const x = p.x0 + (p.x1 - p.x0) * i / 6; g.lineTo(wx(x + Math.sin(i * 1.7 + t * 0.01) * 0.02), wy(i % 2 ? 0.02 : 0.06)); }
      g.lineTo(wx(p.x1), wy(2.35)); g.fill();
      g.strokeStyle = 'rgba(190,165,140,.6)'; for (let i = 1; i < 5; i++) { const x = wx(p.x0 + (p.x1 - p.x0) * i / 5); g.beginPath(); g.moveTo(x, wy(2.3)); g.lineTo(x, wy(0.05)); g.stroke(); }
    } else if (p.kind === 'shelf') {
      g.fillStyle = '#c99e6f'; g.fillRect(wx(p.x0), wy(p.y), (p.x1 - p.x0) * S, 0.05 * S);
      g.fillStyle = '#a77f55'; g.fillRect(wx(p.x0 + 0.1), wy(p.y - 0.05), 0.04 * S, 0.2 * S); g.fillRect(wx(p.x1 - 0.14), wy(p.y - 0.05), 0.04 * S, 0.2 * S);
      g.fillStyle = '#9fbfd6'; g.fillRect(wx(p.x0 + 0.2), wy(p.y + 0.22), 0.06 * S, 0.22 * S); g.fillStyle = '#e9a7a7'; g.fillRect(wx(p.x0 + 0.27), wy(p.y + 0.19), 0.05 * S, 0.19 * S);
    } else if (p.kind === 'stool') {
      g.fillStyle = '#9db59a'; roundRect(wx(p.x0), wy(p.y), (p.x1 - p.x0) * S, p.y * S, 6); g.fill();
    } else if (p.kind === 'sink') {
      g.fillStyle = '#f7f7f4'; roundRect(wx(p.x0), wy(p.y), (p.x1 - p.x0) * S, 0.12 * S, 6); g.fill();
      g.fillStyle = '#d6d9d6'; g.fillRect(wx((p.x0 + p.x1) / 2 - 0.06), wy(p.y - 0.12), 0.12 * S, (p.y - 0.12) * S);
      g.fillStyle = '#bfc6c9'; g.fillRect(wx((p.x0 + p.x1) / 2 - 0.02), wy(p.y + 0.18), 0.04 * S, 0.18 * S);
      g.fillStyle = 'rgba(200,225,235,.7)'; g.fillRect(wx(p.x0 + 0.15), wy(1.75), (p.x1 - p.x0 - 0.3) * S, 0.7 * S);   // 거울
    } else if (p.kind === 'tub') {
      g.fillStyle = '#f2f4f3'; roundRect(wx(p.x0), wy(0.55), (p.x1 - p.x0) * S, 0.55 * S, 10); g.fill();
    } else if (p.kind === 'shoerack') {
      g.fillStyle = '#d9b48a'; g.fillRect(wx(p.x0), wy(p.y), (p.x1 - p.x0) * S, 0.05 * S);
      g.fillRect(wx(p.x0), wy(p.y), 0.04 * S, p.y * S); g.fillRect(wx(p.x1 - 0.04), wy(p.y), 0.04 * S, p.y * S);
      g.fillStyle = '#6a7d9a'; roundRect(wx(p.x0 + 0.06), wy(0.1), 0.18 * S, 0.08 * S, 4); g.fill(); g.fillStyle = '#e9a7a7'; roundRect(wx(p.x0 + 0.26), wy(0.1), 0.18 * S, 0.08 * S, 4); g.fill();
    } else if (p.kind === 'mat') {
      g.fillStyle = '#b9c9b4'; roundRect(wx(p.x0), GY - 0.01 * S, (p.x1 - p.x0) * S, 0.1 * S, 5); g.fill();
    } else if (p.kind === 'frontdoor') {
      drawFrontDoor(p.x, false);
      if (cat.scene === cam.scene && Math.abs(cat.x - p.x) < 1.2) doorLabel('마당', p.x, 2.2);
    }
  }
}
function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

function drawSunbeams() {
  const act = game.activeSun(); if (!act.length || SCENES[cam.scene].outdoor) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  const pulse = 0.85 + Math.sin(performance.now() / 900) * 0.08;
  const col = game.t > 15 * 60 ? '255,190,110' : '255,225,160';
  const beam = (x0, x1, y) => {
    const gr = g.createLinearGradient(0, wy(y + 0.8), 0, wy(y));
    gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${0.32 * pulse})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(wx(x0 + 0.3), wy(y + 0.8)); g.lineTo(wx(x1 + 0.3), wy(y + 0.8)); g.lineTo(wx(x1), wy(y)); g.lineTo(wx(x0), wy(y)); g.fill();
    g.fillStyle = `rgba(${col},${0.35 * pulse})`; g.fillRect(wx(x0), wy(y), (x1 - x0) * S, y === 0 ? (H - GY) * 0.6 : 0.04 * S);
  };
  for (const z of ZONES) if (z.kind === 'sun' && z.scene === cam.scene && act.includes(z.key)) beam(z.x0, z.x1, 0);
  for (const s of SPOTS) if (s.scene === cam.scene) for (const t of s.tags) if (t.startsWith('sun:') && act.includes(t.slice(4)) && !ZONES.some(z => z.kind === 'sun' && z.key === t.slice(4) && z.scene === s.scene)) beam(s.x0, s.x1, s.y);
  g.restore();
}

function drawItem(it) {
  if (it.scene !== cam.scene || it.alpha <= 0) return;
  const x = wx(it.x), y = wy(it.y), u = S / 100;
  // 미룰 수 있는 물건 위에 "!" (바로 옆에 있을 때)
  if (it.state === 'up' && nearItem() === it) {
    const by = y - 0.2 * S - Math.abs(Math.sin(performance.now() / 250)) * 0.03 * S;
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x, by, 0.045 * S, 0, 7); g.fill();
    g.fillStyle = '#e8a93a'; g.font = `900 ${0.07 * S}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x, by + 1); g.textBaseline = 'alphabetic';
  }
  g.save(); g.globalAlpha = it.alpha; g.translate(x, y);
  if (it.wob > 0) { it.wob = Math.max(0, it.wob - 0.016); g.rotate(Math.sin(it.wob * 40) * 0.15); }
  if (it.state === 'floor' || it.state === 'gone') g.rotate(0.5);
  switch (it.id) {
    case 'remote': g.fillStyle = '#3b3b40'; roundRect(-7 * u, -3 * u, 14 * u, 3 * u, 1.5 * u); g.fill(); g.fillStyle = '#d0473a'; g.fillRect(-5 * u, -2.6 * u, 1.5 * u, 1.2 * u); break;
    case 'tissue': g.fillStyle = '#9fbfd6'; g.fillRect(-7 * u, -6 * u, 14 * u, 6 * u); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -6 * u, 3 * u, 2.5 * u, 0, 0, 7); g.fill(); break;
    case 'cap': g.fillStyle = '#d0473a'; g.beginPath(); g.ellipse(0, -1.2 * u, 2.4 * u, 1.2 * u, 0, 0, 7); g.fill(); break;
    case 'lipbalm': g.fillStyle = '#e9a7a7'; roundRect(-1.2 * u, -6 * u, 2.4 * u, 6 * u, 1 * u); g.fill(); break;
    case 'hairtie': g.strokeStyle = '#3b3030'; g.lineWidth = 1.2 * u; g.beginPath(); g.ellipse(0, -1.5 * u, 3 * u, 1.4 * u, 0, 0, 7); g.stroke(); break;
    case 'socks': g.fillStyle = '#f4f0e8'; roundRect(-6 * u, -3 * u, 12 * u, 3 * u, 1.5 * u); g.fill(); g.fillStyle = '#e9a7a7'; g.fillRect(-6 * u, -3 * u, 3 * u, 3 * u); break;
    case 'pen': g.strokeStyle = '#4a6fa5'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(-6 * u, -0.8 * u); g.lineTo(6 * u, -0.8 * u); g.stroke(); break;
    case 'keyring': g.strokeStyle = '#c9a84a'; g.lineWidth = 0.9 * u; g.beginPath(); g.arc(0, -2 * u, 2 * u, 0, 7); g.stroke(); g.fillStyle = '#c9a84a'; g.fillRect(1.5 * u, -1.5 * u, 4 * u, 1.2 * u); break;
    case 'book': g.fillStyle = '#c0504d'; roundRect(-6 * u, -9 * u, 12 * u, 9 * u, 1 * u); g.fill(); g.fillStyle = '#f4efe6'; g.fillRect(-4.5 * u, -7.5 * u, 7 * u, 1.2 * u); break;
    case 'cup': g.fillStyle = '#8ec5d6'; g.beginPath(); g.moveTo(-3.5 * u, -9 * u); g.lineTo(3.5 * u, -9 * u); g.lineTo(2.6 * u, 0); g.lineTo(-2.6 * u, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-2.5 * u, -8 * u, 1 * u, 6 * u); break;
    case 'toothbrush': g.fillStyle = '#7fbf8a'; roundRect(-7 * u, -1.6 * u, 12 * u, 1.6 * u, 0.8 * u); g.fill(); g.fillStyle = '#f7f7f4'; g.fillRect(3 * u, -3.4 * u, 3 * u, 1.8 * u); break;
    case 'pinecone': g.fillStyle = '#8a5a35'; g.beginPath(); g.ellipse(0, -3 * u, 2.6 * u, 3.4 * u, 0, 0, 7); g.fill(); g.strokeStyle = '#6a4325'; g.lineWidth = 0.6 * u; for (const yy of [-5, -3, -1]) { g.beginPath(); g.moveTo(-2.2 * u, yy * u); g.lineTo(2.2 * u, (yy - 0.6) * u); g.stroke(); } break;
    case 'mouse_toy_found': g.restore(); drawSprite('toy_mouse', it.x); return;
  }
  g.restore();
}

function drawToy(t) {
  if (t.scene !== cam.scene || cat.hidden && t.state === 'carried') return;
  const im = IMG.f_toy_mouse, m = META.furniture.toy_mouse; if (!im || !m) return;
  const k = t.state === 'carried' || t.state === 'butler' ? 1.0 : 1.3;   // 잘 보이게 조금 크게
  const w = m.w_m * S * k, h = m.h_m * S * k;
  g.save(); g.translate(wx(t.x), wy(t.y));
  if (t.state === 'fall') g.rotate(t.rot);
  if ((t.state === 'carried' || t.state === 'butler') && cat.face < 0) g.scale(-1, 1);
  g.drawImage(im, -w / 2, -h, w, h);
  g.restore();
  if (t.state === 'floor' && t.scene === cat.scene && t.spot === cat.spot && Math.abs(t.x - cat.x) < 0.4 && !carried()) {
    g.fillStyle = 'rgba(232,169,58,.9)'; g.font = `${0.08 * S}px sans-serif`; g.textAlign = 'center'; g.fillText('♪', wx(t.x), wy(t.y + 0.15) - Math.abs(Math.sin(performance.now() / 250)) * 0.03 * S);
  }
}
function drawButterfly() {
  const bf = butterfly, now = performance.now() / 1000;
  const flap = Math.abs(Math.sin(now * 14)) * 0.9 + 0.1;
  const x = wx(bf.x), y = wy(bf.y + Math.sin(now * 3) * 0.04), u = S;
  g.save(); g.translate(x, y);
  g.fillStyle = '#f7e27a'; g.strokeStyle = '#8a6a3a'; g.lineWidth = 1;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.025 * u * flap, -0.015 * u, 0.03 * u * flap, 0.022 * u, s * 0.4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(s * 0.018 * u * flap, 0.012 * u, 0.02 * u * flap, 0.014 * u, -s * 0.4, 0, 7); g.fill(); }
  g.fillStyle = '#5a4a3a'; g.fillRect(-0.004 * u, -0.025 * u, 0.008 * u, 0.045 * u);
  g.restore();
}
function drawButler() {
  if (!butler.visible || butler.scene !== cam.scene) return;
  const b = game.butler(); const x = butler.x; const u = S;
  const pants = '#6f8fb3', slip = '#f3ece0', skin = '#f1d2bb';
  g.save();
  const called = game.come && game.real < game.come.until;   // 불려 와서 고양이 곁에 선 집사는 앉지 않는다
  const sitting = !butler.walking && !called && !SCENES[cam.scene].outdoor && ['rest', 'laptop', 'phone', 'wake'].includes(butler.act) && Math.abs(butler.x - butler.target.x) < 0.05;
  const lying = !butler.walking && butler.act === 'sleep';
  if (lying) {   // 이불 덮인 다리
    g.fillStyle = '#e9c3c3'; roundRect(wx(x - 0.1), wy(0.86), 1.0 * u, 0.2 * u, 0.1 * u); g.fill();
  } else if (sitting) {
    const seatY = butler.act === 'rest' ? 0.5 : (butler.act === 'phone' || butler.act === 'wake') ? 0.72 : 0.54;
    g.fillStyle = pants;
    roundRect(wx(x - 0.05), wy(seatY + 0.16), 0.5 * u, 0.16 * u, 0.06 * u); g.fill();          // 허벅지
    roundRect(wx(x + 0.33), wy(seatY + 0.12), 0.13 * u, (seatY + 0.08) * u, 0.05 * u); g.fill(); // 정강이
    g.fillStyle = slip; roundRect(wx(x + 0.3), wy(0.06), 0.24 * u, 0.06 * u, 0.03 * u); g.fill();
    // 위는 잘림(고양이 눈높이)
    const fade = g.createLinearGradient(0, wy(seatY + 0.6), 0, wy(seatY + 0.16));
    fade.addColorStop(0, 'rgba(200,170,150,0)'); fade.addColorStop(1, 'rgba(230,214,190,.9)'); g.fillStyle = fade; g.fillRect(wx(x - 0.1), wy(seatY + 0.6), 0.3 * u, 0.44 * u);
    if (butler.act === 'laptop') { g.fillStyle = skin; g.beginPath(); g.ellipse(wx(x + 0.55), wy(0.84), 0.07 * u, 0.04 * u, 0, 0, 7); g.fill(); }
  } else {
    const ph = butler.walking ? Math.sin(butler.walkT * 7) : 0;
    const top = 1.15;
    for (const [i, off] of [[0, -1], [1, 1]]) {
      const swing = ph * 0.07 * off;
      g.fillStyle = i ? pants : shade('#6f8fb3', -14);
      roundRect(wx(x - 0.13 + i * 0.13 + swing), wy(top), 0.12 * u, (top - 0.07) * u, 0.05 * u); g.fill();
      g.fillStyle = slip; roundRect(wx(x - 0.15 + i * 0.13 + swing + (butler.dir < 0 ? -0.05 : 0)), wy(0.07), 0.2 * u, 0.07 * u, 0.03 * u); g.fill();
    }
    if (!SCENES[cam.scene].outdoor) {   // 실내: 위쪽은 벽색으로 흐리게(고양이 눈높이)
      const fade = g.createLinearGradient(0, wy(top + 0.25), 0, wy(top - 0.1));
      fade.addColorStop(0, 'rgba(240,230,210,0)'); fade.addColorStop(1, 'rgba(239,228,210,.95)'); g.fillStyle = fade; g.fillRect(wx(x - 0.22), wy(top + 0.25), 0.44 * u, 0.35 * u);
    } else {                             // 마당: 다리 위쪽을 둥글게 마무리
      g.fillStyle = shade('#6f8fb3', -8); roundRect(wx(x - 0.15), wy(top + 0.08), 0.3 * u, 0.16 * u, 0.07 * u); g.fill();
    }
  }
  // 손(쓰다듬기 · 줍기)
  if (butler.hand) {
    const k = Math.sin(Math.min(1, butler.hand.t / 1.6) * Math.PI);
    const tx = butler.hand.kind === 'pick' && butler.hand.item ? butler.hand.item.x : cat.x;
    const ty = butler.hand.kind === 'pick' ? 0.05 : cat.y + 0.32;
    const hx = x + (tx - x) * k, hy = 1.1 + (ty - 1.1) * k + (butler.hand.kind === 'pet' ? Math.sin(butler.hand.t * 12) * 0.02 : 0);
    g.strokeStyle = '#e8dcc8'; g.lineWidth = 0.08 * u; g.beginPath(); g.moveTo(wx(x), wy(1.3)); g.lineTo(wx(hx), wy(hy + 0.05)); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.ellipse(wx(hx), wy(hy), 0.075 * u, 0.05 * u, 0, 0, 7); g.fill();
  }
  if (butler.searching > 0) { g.fillStyle = 'rgba(90,70,60,.8)'; g.font = `700 ${0.14 * u}px sans-serif`; g.textAlign = 'center'; g.fillText('?', wx(x), wy(1.45)); }
  g.restore();
}

function catFrame() {
  const lying = game.cat.lying || game.cat.passout > 0;
  if (cat.jump) { const fr = IMG.cat_gallop; return fr[Math.min(fr.length - 1, Math.floor(cat.jump.t * fr.length))]; }
  if (cat.once) {
    const fr = IMG['cat_' + cat.once.name]; const k = Math.min(0.999, cat.once.t / cat.once.dur);
    return fr[Math.floor(k * fr.length)];
  }
  if (lying) { const fr = IMG.cat_liedown; return fr[fr.length - 1]; }
  if (cat.sniff > 0) { const fr = IMG.cat_stand; return fr[Math.floor(cat.at * 6) % fr.length]; }
  if (cat.moving) { const fr = cat.running ? IMG.cat_trot : IMG.cat_walk; return fr[Math.floor(cat.at * (cat.running ? 16 : 13)) % fr.length]; }
  const fr = cat.idleT > 6 ? IMG.cat_stand : IMG.cat_idle; return fr[Math.floor(cat.at * 7) % fr.length];
}
function drawCat() {
  if (cat.scene !== cam.scene) return;
  const ppm = META.cat_info.ppm;
  if (cat.hidden) {   // 꼬리 끝만 보임
    const z = cat.hidden; const tx = wx(Math.min(z.x1, Math.max(z.x0, cat.x)) + 0.12), ty = wy(cat.y + 0.03);
    const wag = Math.sin(performance.now() / 300) * 0.25;
    g.save(); g.translate(tx, ty); g.rotate(-0.4 + wag); g.lineCap = 'round';
    g.strokeStyle = '#6d655c'; g.lineWidth = 0.045 * S; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.05 * S, -0.08 * S, 0.02 * S, -0.16 * S); g.stroke();
    g.strokeStyle = '#3d3732'; g.lineWidth = 0.047 * S; g.beginPath(); g.moveTo(0.04 * S, -0.06 * S); g.lineTo(0.045 * S, -0.08 * S); g.moveTo(0.03 * S, -0.13 * S); g.lineTo(0.025 * S, -0.16 * S); g.stroke();
    g.restore(); return;
  }
  const im = catFrame(); if (!im) return;
  const w = 256 / ppm * S, h = 224 / ppm * S;
  const x = wx(cat.x), yb = wy(cat.y) + 8 / ppm * S;
  // 그림자
  g.fillStyle = 'rgba(60,40,30,.18)'; g.beginPath(); g.ellipse(x, wy(cat.jump ? Math.min(cat.jump.from.y, cat.jump.to.y) : cat.y) + 2, 0.18 * S, 0.03 * S, 0, 0, 7); g.fill();
  g.save(); g.translate(x, yb); if (cat.face < 0) g.scale(-1, 1);
  // 햇볕 안에서는 털이 살짝 밝아진다
  const sk = sunKeyHere(); if (sk && game.activeSun().includes(sk)) g.filter = 'brightness(1.12) saturate(1.05)';
  g.drawImage(im, -w / 2, -h, w, h);
  g.restore();
  if (game.cat.asleep) { const t = performance.now() / 1000; g.fillStyle = 'rgba(90,80,140,.8)'; g.font = `700 ${0.09 * S}px sans-serif`; for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; g.globalAlpha = 1 - k; g.fillText('z', x + (0.1 + k * 0.15) * S * cat.face, wy(cat.y + 0.3 + k * 0.3)); } g.globalAlpha = 1; }
}

function drawMarker() {
  const tg = cat.targets[cat.tIdx]; if (!tg) return;
  const lx = landingX(tg.s), t = performance.now() / 1000;
  g.save(); g.translate(wx(lx), wy(tg.s.y) - 0.02 * S - Math.abs(Math.sin(t * 4)) * 0.04 * S);
  g.globalAlpha = tg.ok ? 0.95 : 0.4; g.fillStyle = tg.ok ? '#e8a93a' : '#9b8c80';
  const u = 0.03 * S; g.beginPath(); g.ellipse(0, 0, u * 1.3, u, 0, 0, 7); g.fill();
  [[-1.4, -1.5], [-0.5, -2.1], [0.5, -2.1], [1.4, -1.5]].forEach(([a, b]) => { g.beginPath(); g.arc(a * u, b * u, u * 0.45, 0, 7); g.fill(); });
  g.restore();
  for (const o of cat.targets) if (o !== tg) { g.fillStyle = 'rgba(232,169,58,.35)'; g.beginPath(); g.arc(wx(landingX(o.s)), wy(o.s.y) - 0.02 * S, 0.02 * S, 0, 7); g.fill(); }
}

function drawFx(dt) {
  for (const f of fx) {
    f.t += dt; if (f.scene !== cam.scene) continue;
    const x = wx(f.x), y = wy(f.y) - f.t * 0.3 * S;
    g.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    if (f.kind === 'heart') { g.fillStyle = '#e46a6a'; g.font = `${0.14 * S}px sans-serif`; g.textAlign = 'center'; g.fillText('♥', x, y); }
    if (f.kind === 'spark') { g.fillStyle = '#e8a93a'; g.font = `${0.16 * S}px sans-serif`; g.textAlign = 'center'; g.fillText('✦', x - 0.1 * S, y); g.fillText('✧', x + 0.12 * S, y - 0.08 * S); }
    if (f.kind === 'text') { g.fillStyle = '#d0473a'; g.font = `900 ${0.12 * S}px "Malgun Gothic",sans-serif`; g.textAlign = 'center'; g.fillText(f.text, x, y); }
    if (f.kind === 'stamp') { g.font = `${(0.22 + f.t * 0.1) * S}px sans-serif`; g.textAlign = 'center'; g.fillText('🐾', x, y); }
    if (f.kind === 'dust') { g.fillStyle = 'rgba(220,210,195,.8)'; g.beginPath(); g.arc(x - f.t * 0.2 * S, wy(f.y), 0.03 * S, 0, 7); g.arc(x + f.t * 0.2 * S, wy(f.y), 0.03 * S, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  fx = fx.filter(f => f.t < 1.4);
}
function drawBubbles(dt) {
  let catY = 0, bY = 0;
  for (const b of bubbles) {
    b.t += dt; if (b.t < 0) continue;
    let x, y;
    if (b.who === 'cat') { if (cat.scene !== cam.scene) continue; x = wx(cat.x); y = wy(cat.y + 0.5) - catY; catY += 0.18 * S; }
    else { if (!butler.visible || butler.scene !== cam.scene) { x = W / 2; y = 90 + bY; } else { x = wx(butler.x); y = wy(1.35) - bY; } bY += 0.18 * S; }
    const fs = Math.max(13, Math.min(18, 0.085 * S));
    g.font = `700 ${fs}px "Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
    const tw = g.measureText(b.text).width + 22, th = fs + 14;
    const a = Math.min(1, b.t * 5, (b.sec - b.t) * 3); if (a <= 0) continue;
    g.globalAlpha = a;
    g.fillStyle = b.who === 'cat' ? 'rgba(255,255,255,.95)' : 'rgba(255,246,226,.97)';
    roundRect(x - tw / 2, y - th, tw, th, th / 2); g.fill();
    if (b.who === 'cat') { g.beginPath(); g.arc(x - 8, y + 5, 5, 0, 7); g.arc(x - 13, y + 13, 3, 0, 7); g.fill(); }
    else { g.beginPath(); g.moveTo(x - 6, y - 1); g.lineTo(x, y + 9); g.lineTo(x + 6, y - 1); g.fill(); }
    g.fillStyle = '#4a3f35'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, x, y - th / 2 + 1); g.textBaseline = 'alphabetic';
    g.globalAlpha = 1;
  }
  bubbles = bubbles.filter(b => b.t < b.sec);
}

let lastDraw = performance.now();
function draw() {
  const now = performance.now(); const dt = Math.min(0.05, (now - lastDraw) / 1000); lastDraw = now;
  S = (H * 0.74) / cam.view; GY = H * 0.84;
  const sc = SCENES[cam.scene];
  cam.x = Math.max(W / 2 / S - 0.3, Math.min(sc.width - W / 2 / S + 0.3, cam.x));
  if (sc.width * S < W) cam.x = sc.width / 2;
  drawScene();
  drawSunbeams();
  for (const f of FURNITURE) if (f.scene === cam.scene && f.back) drawSprite(f.sprite, f.cx, f.scale || 1);
  drawProps(false);
  for (const f of FURNITURE) if (f.scene === cam.scene && !f.back && !f.front) {
    drawSprite(f.sprite, f.cx, f.scale || 1);
    if (f.sprite === 'food_bowl' && !game.bowlFull) { g.fillStyle = '#efe6d6'; g.beginPath(); g.ellipse(wx(f.cx), wy(0.075), 0.075 * S, 0.018 * S, 0, 0, 7); g.fill(); }
  }
  if (yarn.scene === cam.scene) { const im = IMG.f_yarn_ball; const m = META.furniture.yarn_ball; g.save(); g.translate(wx(yarn.x), wy(0.06)); g.rotate(yarn.rot); g.drawImage(im, -m.w_m * S / 2, -m.h_m * S / 2, m.w_m * S, m.h_m * S); g.restore(); }
  for (const it of items) drawItem(it);
  for (const t of toys) if (t.state === 'floor' || t.state === 'fall') drawToy(t);
  drawButler();
  drawCat();
  for (const t of toys) if (t.state === 'carried' || t.state === 'butler') drawToy(t);
  if (cam.scene === 'yard' && game.butterfliesNow()) drawButterfly();
  for (const f of FURNITURE) if (f.scene === cam.scene && f.front) drawSprite(f.sprite, f.cx, f.scale || 1);
  drawProps(true);
  drawMarker();
  // 시간대 빛
  const L = lightAt(game.t);
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(${L.c},${L.s})`; g.fillRect(0, 0, W, H); g.restore();
  if (game.t >= 18 * 60 + 30) {   // 저녁 · 밤: 스탠드 불빛(무섭지 않게 늘 작은 불빛)
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const f of FURNITURE) if (f.sprite === 'floor_lamp' && f.scene === cam.scene) {
      const r = g.createRadialGradient(wx(f.cx), wy(1.4), 5, wx(f.cx), wy(1.0), 2.2 * S); r.addColorStop(0, 'rgba(255,200,120,.35)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    }
    g.restore();
  }
  drawFx(dt);
  drawBubbles(dt);
  if (cam.fade > 0) { g.fillStyle = `rgba(30,22,18,${cam.fade})`; g.fillRect(0, 0, W, H); }
  if (game.cat.asleep) { g.fillStyle = 'rgba(30,25,60,.12)'; g.fillRect(0, 0, W, H); }
}

// ---------------------------------------------------------------- 하루 끝
function onDayEnd(d) {
  ended = true;
  snd.play('purr');
  let img = null;
  try {   // 오늘의 한 장면: 잠든 자리 둘레를 잘라 그림으로
    const c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d');
    const cx = wx(cat.x) * DPR, cy = wy(cat.y + 0.2) * DPR, w = 2.6 * S * DPR, h = w * 270 / 480;
    x.drawImage(cv, cx - w / 2, cy - h * 0.6, w, h, 0, 0, 480, 270);
    x.fillStyle = 'rgba(255,240,210,.15)'; x.fillRect(0, 0, 480, 270);
    img = c.toDataURL('image/jpeg', 0.85);
  } catch (e) { }
  setTimeout(() => hud.showDiary(d, { final: true, sceneImg: img, onAgain: () => { ended = false; newDay(); }, onQuit: () => { location.href = '../index.html'; } }), 1200);
}

// ---------------------------------------------------------------- 시작
async function boot() {
  resize();
  hud.loading(true);
  await loadAll();
  hud.loading(false);
  newDay();
  game.paused = true;
  hud.title({
    name: '미룡이의 하루', sub: '집사가 출근한 하루, 진짜 고양이가 되어 보자',
    img: SPR + 'cat_liedown_07.png',
    keys: 'A/D 걷기 · Shift 달리기 · Space 오르기(↑ 자리 바꾸기) · S 내려가기 · W 문(현관 고양이 문 → 마당)<br>E 행동(물건 톡톡 밀어 떨어뜨리기 · 쥐 인형 물기 · 털실 공 덮치기 · 나비 쫓기) · Q 야옹 · Z 꾹 눕기/낮잠 (짧게 = 발라당) · Tab 일기',
    onStart: v => { snd.init(); snd.setVolume(v); newDay(); last = performance.now(); },
  });
  running = true; last = performance.now(); requestAnimationFrame(frame);
}
// 시험용(자동 확인)
window.__game = {
  get state() { return { t: game.t, energy: game.energy, cat: { ...cat, jump: !!cat.jump }, wishes: game.wishList(), found: [...game.found], butler: { scene: butler.scene, x: butler.x, visible: butler.visible }, ended,
    toys: toys.map(t => ({ state: t.state, scene: t.scene, x: +t.x.toFixed(2) })), items: items.map(i => i.id + ':' + i.state + ':' + i.x.toFixed(2)), yarn: { x: yarn.x, vx: yarn.vx }, butterfly: { ...butterfly }, hints: [...document.querySelectorAll('.hint')].map(h => h.textContent) } },
  forceWishes(ids) { game.wishes = ids.map(id => ({ id, a: false, b: false, done: false })); hud.setWishes(game.wishList()); },
  setTime(m) { game.t = m; applyButlerSchedule(true); },
  teleport(spotId, x) { const s = spotById[spotId]; cat.scene = s.scene; cat.spot = s.id; cat.y = s.y; cat.x = x ?? (s.x0 + s.x1) / 2; cam.x = cat.x; cam.scene = cat.scene; },
  speed(k) { timeScaleDebug = k; },
  press(code) { pressed.add(code); },
  hold(code, on) { keys[code] = on; },
  engine: () => game,
  bubbles: () => bubbles.map(b => b.who + ':' + b.text + ':' + b.t.toFixed(2)),
};
boot();
