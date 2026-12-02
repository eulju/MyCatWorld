// 미룡이의 하루 — 2판(3D 고양이 눈높이 3인칭)
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from '../lib/addons/environments/RoomEnvironment.js';
import { MiryongDay } from '../shared/engine.js';
import { TUNING } from '../shared/tuning.js';
import { SUNBEAMS_3D, DROP_ITEMS } from '../shared/data.js';
import { HUD } from '../shared/hud.js';
import { Sound } from '../shared/sound.js';
import * as LAY from './layout3d.js';

const MODELS = '../assets/models/';
const hud = new HUD();
const snd = new Sound();
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.03, 60);
function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
window.addEventListener('resize', resize);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.25;

// ---------------------------------------------------------------- 자리 · 충돌 자료
const SURF = {};        // id → {id,name,x0,x1,z0,z1,y,level,tags:Set}
const OBST = [];        // 바닥에서 부딪히는 직사각형
function rotRect(f, r) {   // 모델 기준 직사각형 → 세계 직사각형(90° 단위 회전)
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  const pts = [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]]].map(([x, z]) => [f.x + x * c + z * s, f.z - x * s + z * c]);
  return { x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), z0: Math.min(...pts.map(p => p[1])), z1: Math.max(...pts.map(p => p[1])) };
}
for (const f of LAY.FURNITURE) {
  if (f.obstacle) OBST.push(Object.assign(rotRect(f, [-f.obstacle[0], f.obstacle[0], -f.obstacle[1], f.obstacle[1]]), { f }));
  for (const s of f.surf || []) SURF[s.id] = Object.assign({ id: s.id, name: s.name, y: s.y, level: s.level, tags: new Set(s.tags || []), f }, rotRect(f, s.r));
}
for (const s of LAY.EXTRA_SURF) SURF[s.id] = Object.assign({}, s, { tags: new Set(s.tags || []) });
SURF.floor = { id: 'floor', name: '바닥', y: 0, level: 0, tags: new Set(), x0: 0, x1: 12, z0: 0, z1: 9 };
const R_CAT = 0.13;
const inRect = (r, x, z, m = 0) => x >= r.x0 + m && x <= r.x1 - m && z >= r.z0 + m && z <= r.z1 - m;
function roomAt(x, z) { const fl = LAY.FLOORS.find(f => inRect(f, x, z)); const id = fl ? fl.room : 'living'; return LAY.ROOMS.find(r => r.id === id); }
function walkable(x, z) {
  const ok = LAY.FLOORS.some(f => (f.door ? inRect(f, x, z) : inRect(f, x, z, R_CAT)));
  if (!ok) return false;
  return !OBST.some(o => x > o.x0 - R_CAT && x < o.x1 + R_CAT && z > o.z0 - R_CAT && z < o.z1 + R_CAT);
}
function floorNear(x, z) {
  if (walkable(x, z)) return [x, z];
  for (let r = 0.1; r < 2.5; r += 0.08) for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (walkable(px, pz)) return [px, pz]; }
  return [x, z];
}
const distToRect = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));

// ---------------------------------------------------------------- 재질 · 텍스처
function marbleTexture(base = '#f3f0ea', vein = 'rgba(140,135,128,', tile = 0.6) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1024, 1024); gr.addColorStop(0, base); gr.addColorStop(1, '#e7e2d9'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 40; k++) {
    g.strokeStyle = vein + (0.06 + rnd() * 0.16) + ')'; g.lineWidth = 0.6 + rnd() * 2.2;
    g.beginPath(); let x = rnd() * 1024, y = rnd() * 1024; g.moveTo(x, y);
    for (let s = 0; s < 10; s++) { x += (rnd() - 0.3) * 120; y += (rnd() - 0.5) * 90; g.lineTo(x, y); }
    g.stroke();
  }
  g.strokeStyle = 'rgba(175,165,150,.6)'; g.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 512) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.tile = tile;
  return t;
}
const MARBLE = marbleTexture('#e9e5de');
const MARBLE_WARM = marbleTexture('#e8e0d4', 'rgba(150,130,110,');
function matFloor(tex, rx, rz) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx / 1.2, rz / 1.2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.32, metalness: 0.0, envMapIntensity: 0.6 }); }

// ---------------------------------------------------------------- 집 짓기
const house = new THREE.Group(); scene.add(house);
const occluders = [];   // 카메라를 가리면 비쳐 보이게 할 것
function buildHouse() {
  for (const r of LAY.ROOMS) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matFloor(r.id === 'kitchen' || r.id === 'entrance' ? MARBLE_WARM : MARBLE, w, d));
    fl.rotation.x = -Math.PI / 2; fl.position.set(r.x0 + w / 2, 0, r.z0 + d / 2); fl.receiveShadow = true; house.add(fl);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#f6efe3', roughness: 1 }));
    ce.rotation.x = Math.PI / 2; ce.position.set(r.x0 + w / 2, LAY.WALL_H, r.z0 + d / 2); house.add(ce);
  }
  // 문 구멍 바닥
  for (const f of LAY.FLOORS.filter(f => f.door)) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(f.x1 - f.x0, f.z1 - f.z0), new THREE.MeshStandardMaterial({ color: '#d8c4a6', roughness: 0.6 }));
    m.rotation.x = -Math.PI / 2; m.position.set((f.x0 + f.x1) / 2, 0.001, (f.z0 + f.z1) / 2); house.add(m);
  }
  const wallMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, transparent: true, opacity: 1 });
  const base = new THREE.MeshStandardMaterial({ color: '#c9ab88', roughness: 0.7 });
  const T = 0.1;
  for (const w of LAY.WALLS) {
    const [ax, az] = w.a, [bx, bz] = w.b; const len = Math.hypot(bx - ax, bz - az); const ux = (bx - ax) / len, uz = (bz - az) / len;
    const mid = (ax + bx) / 2, midz = (az + bz) / 2;
    const room = roomAt(mid + uz * 0.3 + 0.001, midz - ux * 0.3 + 0.001) || LAY.ROOMS[0];
    const mat = wallMat(room.wall);
    // 구간: 뚫린 곳 · 창 · 문을 빼고 벽을 세운다
    const holes = [];
    (w.gaps || []).forEach(g => holes.push({ a: g[0], b: g[1], kind: 'gap' }));
    if (w.window) holes.push({ a: w.window[0], b: w.window[1], kind: 'window', y0: 0.9, y1: 2.2 });
    if (w.window2) holes.push({ a: w.window2[0], b: w.window2[1], kind: 'window', y0: 1.0, y1: 2.0 });
    if (w.door) holes.push({ a: w.door[0], b: w.door[1], kind: 'door' });
    holes.sort((p, q) => p.a - q.a);
    let s = 0; const segs = [];
    for (const h of holes) { if (h.a > s) segs.push([s, h.a, 0, LAY.WALL_H]); if (h.kind === 'window') { segs.push([h.a, h.b, 0, h.y0]); segs.push([h.a, h.b, h.y1, LAY.WALL_H]); } if (h.kind === 'gap') segs.push([h.a, h.b, 2.05, LAY.WALL_H]); if (h.kind === 'door') { segs.push([h.a, h.b, 2.1, LAY.WALL_H]); } s = h.b; }
    if (s < len) segs.push([s, len, 0, LAY.WALL_H]);
    for (const [s0, s1, y0, y1] of segs) {
      const L = s1 - s0, cx = ax + ux * (s0 + L / 2), cz = az + uz * (s0 + L / 2);
      const m = new THREE.Mesh(new THREE.BoxGeometry(L, y1 - y0, T), mat);
      m.position.set(cx, (y0 + y1) / 2, cz); m.rotation.y = -Math.atan2(uz, ux); m.castShadow = true; m.receiveShadow = true; house.add(m); occluders.push(m);
      if (y0 === 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, T + 0.03), base); b.position.set(cx, 0.04, cz); b.rotation.y = m.rotation.y; house.add(b); }
    }
    for (const h of holes) {
      const L = h.b - h.a, cx = ax + ux * (h.a + L / 2), cz = az + uz * (h.a + L / 2), ry = -Math.atan2(uz, ux);
      if (h.kind === 'window') {
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(L, h.y1 - h.y0), skyMat);
        glass.position.set(cx - uz * 0.01, (h.y0 + h.y1) / 2, cz + ux * 0.01); glass.rotation.y = ry; house.add(glass);
        const frameM = new THREE.MeshStandardMaterial({ color: '#fbf7f0', roughness: 0.6 });
        for (const [fw, fh, fx, fy] of [[L, 0.06, 0, h.y0], [L, 0.06, 0, h.y1], [0.06, h.y1 - h.y0, -L / 2, (h.y0 + h.y1) / 2], [0.06, h.y1 - h.y0, L / 2, (h.y0 + h.y1) / 2], [0.05, h.y1 - h.y0, 0, (h.y0 + h.y1) / 2]]) {
          const fr = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.12), frameM); fr.position.set(cx + ux * fx, fy, cz + uz * fx); fr.rotation.y = ry; house.add(fr);
        }
      }
      if (h.kind === 'door') {
        const d = new THREE.Mesh(new THREE.BoxGeometry(L, 2.1, 0.06), new THREE.MeshStandardMaterial({ color: '#9a9ea3', roughness: 0.5, metalness: 0.2 }));
        d.position.set(cx, 1.05, cz); d.rotation.y = ry; house.add(d);
      }
    }
  }
  // 화장실 문(닫힘) · 현관 매트
  const bd = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.05, 0.05), new THREE.MeshStandardMaterial({ color: '#d9c2a3', roughness: 0.7 }));
  bd.position.set(LAY.BATH_DOOR.x, 1.025, 6.43); house.add(bd);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.015, 0.9), new THREE.MeshStandardMaterial({ color: '#b9c9b4', roughness: 1 })); mat.position.set(11.55, 0.008, 5.5); mat.receiveShadow = true; house.add(mat);
  // 러그
  const rugC = document.createElement('canvas'); rugC.width = 256; rugC.height = 256; const rg = rugC.getContext('2d');
  rg.fillStyle = '#dccbab'; rg.fillRect(0, 0, 256, 256); rg.strokeStyle = '#c8b18c'; rg.lineWidth = 6; rg.strokeRect(14, 14, 228, 228); rg.fillStyle = 'rgba(157,181,154,.5)'; for (let i = 0; i < 6; i++) { rg.beginPath(); rg.arc(64 + (i % 3) * 64, 96 + Math.floor(i / 3) * 64, 14, 0, 7); rg.fill(); }
  const rugT = new THREE.CanvasTexture(rugC); rugT.colorSpace = THREE.SRGBColorSpace;
  const rug = new THREE.Mesh(new THREE.BoxGeometry(LAY.RUG.x1 - LAY.RUG.x0, 0.012, LAY.RUG.z1 - LAY.RUG.z0), new THREE.MeshStandardMaterial({ map: rugT, roughness: 1 }));
  rug.position.set((LAY.RUG.x0 + LAY.RUG.x1) / 2, 0.006, (LAY.RUG.z0 + LAY.RUG.z1) / 2); rug.receiveShadow = true; house.add(rug);
  // 창틀 · 벽 선반 · 신발 받침
  const wood = new THREE.MeshStandardMaterial({ color: '#d4b08a', roughness: 0.6 });
  for (const s of LAY.EXTRA_SURF) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(s.x1 - s.x0, s.kind === 'rack' ? 0.04 : 0.05, s.z1 - s.z0), s.kind === 'sill' ? new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.4 }) : wood);
    box.position.set((s.x0 + s.x1) / 2, s.y - 0.025, (s.z0 + s.z1) / 2); box.castShadow = box.receiveShadow = true; house.add(box);
    if (s.kind === 'rack') for (const dx of [-0.2, 0.2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, s.y, s.z1 - s.z0), wood); l.position.set((s.x0 + s.x1) / 2 + dx, s.y / 2, (s.z0 + s.z1) / 2); house.add(l); }
  }
  // 커튼
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.25, 12, 1), new THREE.MeshStandardMaterial({ color: '#ead8c6', roughness: 1, side: THREE.DoubleSide }));
  const pos = cur.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 40) * 0.035); cur.geometry.computeVertexNormals();
  cur.position.set(5.72, 1.14, 0.18); cur.castShadow = true; house.add(cur);
}

// 창밖 하늘(시간에 따라 다시 그림)
const skyC = document.createElement('canvas'); skyC.width = 64; skyC.height = 128;
const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false });
let skyKey = '';
function updateSky(t) {
  const k = t < 9 * 60 ? 0 : t < 15 * 60 ? 1 : t < 18 * 60 ? 2 : t < 19 * 60 + 30 ? 3 : 4; const key = k + (game && game.birdsNow() ? 'b' : '');
  if (key === skyKey) return; skyKey = key;
  const cols = [['#cfe4f5', '#fff1cf'], ['#8fc3ea', '#d9eefb'], ['#f5b36d', '#ffe3b3'], ['#6c5a8e', '#f39b6b'], ['#1d2348', '#3a3f6e']][k];
  const g = skyC.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  g.fillStyle = k === 4 ? 'rgba(60,70,110,.9)' : 'rgba(150,165,175,.6)'; g.fillRect(4, 70, 18, 58); g.fillRect(36, 60, 22, 68);
  if (k === 4) { g.fillStyle = '#ffe9b0'; for (let i = 0; i < 10; i++) g.fillRect((i * 13) % 60, 74 + (i * 7) % 50, 2, 2); }
  skyTex.needsUpdate = true;
}

// ---------------------------------------------------------------- 빛
const hemi = new THREE.HemisphereLight('#fff6e6', '#b8a690', 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -8; sun.shadow.camera.right = 8; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.045;
scene.add(sun); scene.add(sun.target);
const lamps = [];
function updateLight(t) {
  // 해: 아침 동쪽 → 낮 남쪽 → 오후 서쪽. 창은 남쪽(z=0)
  const k = Math.max(0, Math.min(1, (t - 7 * 60) / (12 * 60)));
  const ang = -0.9 + k * 1.8;
  sun.position.set(6 + Math.sin(ang) * 8, 4.2 - Math.abs(ang) * 1.2, -7);
  sun.target.position.set(4, 0, 3);
  const evening = t >= 18 * 60 + 30, night = t >= 22 * 60;
  const sunCol = t < 9 * 60 ? '#fff0cf' : t < 15 * 60 ? '#fffaf0' : t < 18 * 60 ? '#ffc98a' : '#ff9e60';
  sun.color.set(sunCol);
  sun.intensity = evening ? 0 : t < 9 * 60 ? 1.8 : t < 15 * 60 ? 2.6 : 2.0;
  hemi.color.set(evening ? (night ? '#7f8ac2' : '#ffd9a8') : '#fff6e6');
  hemi.groundColor.set(night ? '#2a2a40' : '#b8a690');
  hemi.intensity = night ? 0.35 : evening ? 0.6 : 0.95;
  for (const l of lamps) l.intensity = evening ? (night ? 2.2 : 3.2) : 0;
  scene.background = new THREE.Color(night ? '#141830' : '#2b2622');
  renderer.toneMappingExposure = night ? 0.95 : 1.05;
}

// ---------------------------------------------------------------- 모델 불러오기
const loader = new GLTFLoader();
// 모델은 glTF(JSON) 파일. 버퍼(base64)를 직접 풀어 GLB로 묶은 뒤 parse — data: 주소를 따로 불러오지 않게
let loadedBytes = 0;
async function loadGLB(name) {
  const js = await fetch(MODELS + name + '.gltf.json').then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); });
  const uri = js.buffers[0].uri; delete js.buffers[0].uri;
  const b64 = uri.slice(uri.indexOf(',') + 1); const bin = atob(b64);
  const binLen = (bin.length + 3) & ~3; const bytes = new Uint8Array(binLen); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  js.buffers[0].byteLength = bin.length;
  let jsonBytes = new TextEncoder().encode(JSON.stringify(js)); const jl = (jsonBytes.length + 3) & ~3;
  const glb = new ArrayBuffer(12 + 8 + jl + 8 + binLen); const dv = new DataView(glb); const u8 = new Uint8Array(glb);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.byteLength, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); u8.fill(0x20, 20, 20 + jl); u8.set(jsonBytes, 20);
  dv.setUint32(20 + jl, binLen, true); dv.setUint32(24 + jl, 0x004E4942, true); u8.set(bytes, 28 + jl);
  loadedBytes += glb.byteLength; hud.loading(true, `집을 꾸미는 중… VARCO 3D 가구 불러오기 ${(loadedBytes / 1e6).toFixed(1)} MB`);
  return new Promise((res, rej) => loader.parse(glb, '', res, rej));
}
const MODEL_CACHE = {};
const furnMeshes = [];
const camBoxes = [];
async function placeFurniture() {
  const names = [...new Set(LAY.FURNITURE.map(f => f.model)), 'yarn_ball', 'toy_mouse'];
  await Promise.all(names.map(n => loadGLB(n).then(g => { MODEL_CACHE[n] = g.scene; })));
  for (const f of LAY.FURNITURE) {
    const o = MODEL_CACHE[f.model].clone(true);
    o.position.set(f.x, 0, f.z); o.rotation.y = f.yaw;
    o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = m.material.clone(); } });
    house.add(o); f.obj = o;
    o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o); if (bb.max.y > 0.4 && f.obstacle) camBoxes.push(bb);
    if (['bookshelf', 'wardrobe', 'fridge', 'cat_tower', 'floor_lamp', 'plant', 'desk', 'kitchen_counter', 'sofa', 'tv_cabinet', 'shoe_cabinet', 'bed', 'vanity'].includes(f.model)) furnMeshes.push(o);
    if (f.lamp) { const l = new THREE.PointLight('#ffc983', 0, 6, 1.6); l.position.set(f.x, 1.45, f.z); house.add(l); lamps.push(l); }
    if (f.bowl) bowlCover = makeBowlCover(f);
  }
}
let bowlCover = null;
function makeBowlCover(f) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.004, 24), new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.6 }));
  m.position.set(f.x, 0.072, f.z); house.add(m); return m;
}

// ---------------------------------------------------------------- 미룡이
const cat = { x: 0, z: 0, y: 0, yaw: 0, surf: 'bed', moving: false, running: false, jump: null, hidden: null, sniff: 0, idleT: 0, targets: [], tIdx: 0 };
let catObj, mixer, ACT = {}, curAct = null, tailTip;
async function loadCat() {
  const g = await loadGLB('miryong');
  catObj = g.scene; scene.add(catObj);
  catObj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.name.startsWith('Icosphere')) m.visible = false; } });
  mixer = new THREE.AnimationMixer(catObj);
  for (const clip of g.animations) { const a = mixer.clipAction(clip); ACT[clip.name] = a; }
  for (const n of ['stretch', 'liedown', 'sit', 'shake']) if (ACT[n]) { ACT[n].setLoop(THREE.LoopOnce); ACT[n].clampWhenFinished = true; }
  play('idle', 0);
  // 숨었을 때 보이는 꼬리 끝
  tailTip = new THREE.Group();
  const tm = new THREE.MeshStandardMaterial({ color: '#6d655c', roughness: 0.9 });
  const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.14, 4, 8), tm); seg.position.y = 0.07; tailTip.add(seg);
  for (const y of [0.05, 0.11]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.006, 6, 12), new THREE.MeshStandardMaterial({ color: '#3d3732' })); r.rotation.x = Math.PI / 2; r.position.y = y; tailTip.add(r); }
  tailTip.visible = false; scene.add(tailTip);
}
function play(name, fade = 0.25, speed = 1) {
  const a = ACT[name]; if (!a || curAct === a) { if (a) a.timeScale = speed; return; }
  a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1); a.play();
  if (curAct) curAct.crossFadeTo(a, fade, false);
  curAct = a; curAct._name = name;
}
let onceAnim = null;
function playOnce(name, sec) { if (!ACT[name]) return; onceAnim = { name, t: 0, dur: sec || ACT[name].getClip().duration }; const a = ACT[name]; a.reset(); if (curAct && curAct !== a) curAct.crossFadeTo(a, 0.15, false); a.play(); curAct = a; curAct._name = name; }

// ---------------------------------------------------------------- 집사(다리와 손만)
const butler = { x: 2.05, z: 6.75, yaw: Math.PI, visible: true, path: [], target: null, pose: 'sitBed', walkT: 0, hand: null, act: 'wake', wait: 0 };
let bObj, bLegs = [], bHand;
function makeButler() {
  bObj = new THREE.Group(); scene.add(bObj);
  const pants = new THREE.MeshStandardMaterial({ color: '#6f8fb3', roughness: 0.9 });
  const slip = new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: 1 });
  // 윗부분은 점점 투명하게(얼굴 · 몸은 안 보임)
  const gc = document.createElement('canvas'); gc.width = 4; gc.height = 64; const gx = gc.getContext('2d'); const gg = gx.createLinearGradient(0, 0, 0, 64); gg.addColorStop(0, '#000'); gg.addColorStop(1, '#fff'); gx.fillStyle = gg; gx.fillRect(0, 0, 4, 64);
  const fadeMat = new THREE.MeshStandardMaterial({ color: '#e8dccb', roughness: 1, transparent: true, alphaMap: new THREE.CanvasTexture(gc), depthWrite: false, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(side * 0.1, 0.95, 0); bObj.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 4, 10), pants); thigh.position.y = -0.24; thigh.castShadow = true; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.47; hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.36, 4, 10), pants); shin.position.y = -0.22; shin.castShadow = true; knee.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.26), slip); foot.position.set(0, -0.44, 0.06); foot.castShadow = true; knee.add(foot);
    bLegs.push({ hip, knee });
  }
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.3, 16, 1, true), fadeMat); hem.position.y = 1.06; bObj.add(hem); bObj.userData.hem = hem;
  // 손
  bHand = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#f1d2bb', roughness: 0.8 });
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), skin); palm.scale.set(1, 0.55, 1.4); bHand.add(palm);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 10), new THREE.MeshStandardMaterial({ color: '#efe4d2', transparent: true, opacity: 0.8 })); sleeve.position.y = 0.28; bHand.add(sleeve);
  bHand.visible = false; scene.add(bHand);
  // 누워 잘 때 이불 밑 다리
  const lump = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.8, 4, 12), new THREE.MeshStandardMaterial({ color: '#e9c3c3', roughness: 1 }));
  lump.rotation.x = Math.PI / 2; lump.position.set(2.05, 0.78, 7.4); lump.visible = false; scene.add(lump); bObj.userData.lump = lump;
}
function poseButler(dt) {
  const p = butler.pose; const t = butler.walkT;
  bObj.visible = butler.visible && p !== 'lie'; bObj.userData.lump.visible = butler.visible && p === 'lie';
  bObj.position.set(butler.x, 0, butler.z); bObj.rotation.y = butler.yaw;
  bLegs.forEach((L, i) => {
    const s = i ? 1 : -1;
    if (p === 'walk') { L.hip.position.y = 0.95; L.hip.rotation.x = Math.sin(t * 7) * 0.4 * s; L.knee.rotation.x = Math.max(0, -Math.sin(t * 7 + 1) * 0.6 * s); }
    else if (p === 'sit' || p === 'sitBed') { const sy = (p === 'sitBed' ? 0.72 : butler.seatY || 0.5) + 0.06; L.hip.position.y = sy; L.hip.rotation.x = -Math.PI / 2; L.knee.rotation.x = Math.PI / 2; }
    else { L.hip.position.y = 0.95; L.hip.rotation.x = 0; L.knee.rotation.x = 0; }
  });
  const hem = bObj.userData.hem; hem.position.y = (p === 'sit' || p === 'sitBed') ? (p === 'sitBed' ? 0.85 : (butler.seatY || 0.5) + 0.12) : 1.02;
  // 손
  if (butler.hand) {
    butler.hand.t += dt; const k = Math.sin(Math.min(1, butler.hand.t / 1.6) * Math.PI);
    const tgt = butler.hand.kind === 'pick' && butler.hand.item ? butler.hand.item.mesh.position : new THREE.Vector3(cat.x, cat.y + 0.33, cat.z);
    const from = new THREE.Vector3(butler.x, 1.15, butler.z);
    bHand.position.lerpVectors(from, tgt, k); bHand.position.y += butler.hand.kind === 'pet' ? Math.sin(butler.hand.t * 12) * 0.015 : 0;
    bHand.lookAt(from); bHand.rotateX(-Math.PI / 2);
    bHand.visible = true;
    if (butler.hand.kind === 'pick' && butler.hand.t > 0.8 && butler.hand.item) butler.hand.item.state = 'gone';
    if (butler.hand.t > 1.6) { butler.hand = null; bHand.visible = false; }
  }
}
function navPath(fromX, fromZ, toX, toZ) {
  const N = LAY.NAV; const near = (x, z) => Object.entries(N).reduce((b, [k, p]) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < b.d ? { k, d } : b; }, { k: null, d: 1e9 }).k;
  const a = near(fromX, fromZ), b = near(toX, toZ);
  const adj = {}; for (const [p, q] of LAY.NAV_EDGES) { (adj[p] = adj[p] || []).push(q); (adj[q] = adj[q] || []).push(p); }
  const prev = { [a]: null }; const Q = [a];
  while (Q.length) { const c = Q.shift(); if (c === b) break; for (const n of adj[c] || []) if (!(n in prev)) { prev[n] = c; Q.push(n); } }
  const path = []; let c = b; while (c) { path.unshift(N[c]); c = prev[c]; }
  path.push([toX, toZ]);
  return path;
}
function applyButlerSchedule(instant) {
  const b = game.butler();
  let tgt;
  if (b.loc === 'cat') { const [fx, fz] = floorNear(cat.x + Math.sin(cat.yaw) * 0.5, cat.z + Math.cos(cat.yaw) * 0.5); tgt = { x: fx, z: fz, pose: 'stand', yaw: Math.atan2(cat.x - fx, cat.z - fz) }; }
  else tgt = LAY.BUTLER_SPOTS[b.loc];
  butler.act = b.act;
  butler.target = Object.assign({}, tgt);
  if (!butler.visible && !tgt.vanish) { butler.visible = true; butler.x = LAY.FRONT_DOOR.x - 0.3; butler.z = LAY.FRONT_DOOR.z; if (b.act !== 'return') { const bt = LAY.BATH_DOOR; butler.x = bt.x; butler.z = bt.z - 0.2; } }
  if (instant) { butler.x = tgt.x; butler.z = tgt.z; butler.path = []; butler.visible = !tgt.vanish; arrive(); return; }
  butler.path = navPath(butler.x, butler.z, tgt.x, tgt.z);
  butler.pose = 'walk';
}
function arrive() {
  const T = butler.target; if (!T) return;
  if (T.vanish) { butler.visible = false; return; }
  butler.pose = butler.act === 'sleep' ? 'lie' : (T.pose || 'stand'); butler.seatY = T.seatY; if (T.yaw !== undefined) butler.yaw = T.yaw;
}
function updateButler(dt) {
  if (!butler.visible || !butler.path.length) return;
  const [px, pz] = butler.path[0]; const dx = px - butler.x, dz = pz - butler.z; const d = Math.hypot(dx, dz);
  // 고양이가 길에 있으면 멈췄다가 비켜 간다(절대 밟지 않음)
  const cd = Math.hypot(cat.x - butler.x, cat.z - butler.z);
  const ahead = (cat.x - butler.x) * dx + (cat.z - butler.z) * dz > 0;
  if (cd < 0.5 && ahead && cat.y < 0.05 && !cat.hidden && Math.hypot(LAY.BUTLER_SPOTS.kitchen.x - cat.x, 0) >= 0) { butler.wait += dt; if (butler.wait < 1.2) { butler.pose = 'stand'; return; } butler.x += -dz / d * 0.4 * dt; butler.z += dx / d * 0.4 * dt; }
  else butler.wait = 0;
  butler.pose = 'walk'; butler.walkT += dt;
  if (Math.floor(butler.walkT * 3) !== Math.floor((butler.walkT - dt) * 3) && Math.hypot(cat.x - butler.x, cat.z - butler.z) < 5) snd.play('step');
  butler.yaw = Math.atan2(dx, dz);
  const sp = 1.1 * dt;
  if (d <= sp) { butler.x = px; butler.z = pz; butler.path.shift(); if (!butler.path.length) arrive(); }
  else { butler.x += dx / d * sp; butler.z += dz / d * sp; }
}

// ---------------------------------------------------------------- 물건 · 털실 · 햇볕
const items = [];
function makeItems() {
  const M = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const shapes = {
    remote: () => new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.16), M('#3b3b40')),
    tissue: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.12), M('#9fbfd6')); b.position.y = 0.045; g.add(b); const t = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M('#ffffff', 1)); t.position.y = 0.1; g.add(t); return g; },
    cap: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 16), M('#d0473a')); m.position.y = 0.006; return m; },
    lipbalm: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 12), M('#e9a7a7')); m.rotation.z = Math.PI / 2; m.position.y = 0.01; return m; },
    hairtie: () => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 16), M('#3b3030')); m.rotation.x = Math.PI / 2; m.position.y = 0.006; return m; },
    socks: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.07), M('#f4f0e8', 1)); m.position.y = 0.012; return m; },
    pen: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8), M('#4a6fa5')); m.rotation.z = Math.PI / 2; m.position.y = 0.006; return m; },
    keyring: () => { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 16), M('#c9a84a', 0.3)); r.rotation.x = Math.PI / 2; g.add(r); const k = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.012), M('#c9a84a', 0.3)); k.position.x = 0.04; g.add(k); g.position.y = 0.004; return g; },
  };
  for (const it of LAY.ITEMS) {
    const s = SURF[it.surf]; const f = s.f;
    const c = Math.cos(f.yaw), sn = Math.sin(f.yaw);
    const wx = f.x + it.at[0] * c + it.at[1] * sn, wz = f.z - it.at[0] * sn + it.at[1] * c;
    const g = new THREE.Group(); g.add(shapes[it.id]()); g.position.set(wx, s.y, wz); g.rotation.y = Math.random() * 3;
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    scene.add(g);
    items.push({ id: it.id, surf: it.surf, mesh: g, state: 'up', v: new THREE.Vector3(), alpha: 1 });
  }
}
const yarn = { mesh: null, x: LAY.YARN.x, z: LAY.YARN.z, vx: 0, vz: 0 };
const sunPatches = [];
function makeSunPatches() {
  const mk = (x0, x1, z0, z1, y, key) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y + 0.012, (z0 + z1) / 2); scene.add(m); sunPatches.push({ m, key });
  };
  for (const z of LAY.ZONES.filter(z => z.kind === 'sun')) mk(z.x0, z.x1, z.z0, z.z1, 0, z.key);
  for (const s of Object.values(SURF)) for (const t of s.tags) if (t.startsWith('sun:') && !LAY.ZONES.some(z => z.kind === 'sun' && z.key === t.slice(4))) mk(s.x0 + 0.05, s.x1 - 0.05, s.z0 + 0.05, s.z1 - 0.05, s.y, t.slice(4));
}

// ---------------------------------------------------------------- 표시(발자국 · 풍선 · 효과)
const marker = new THREE.Group();
{
  const pm = new THREE.MeshBasicMaterial({ color: '#e8a93a', transparent: true, opacity: 0.95, depthTest: false });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), pm); pad.rotation.x = -Math.PI / 2; pad.scale.set(1.3, 1, 1); marker.add(pad);
  [[-0.055, -0.05], [-0.02, -0.075], [0.02, -0.075], [0.055, -0.05]].forEach(([x, z]) => { const t = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), pm); t.rotation.x = -Math.PI / 2; t.position.set(x, 0, z); marker.add(t); });
  marker.renderOrder = 10; scene.add(marker);
}
const bubbleLayer = document.createElement('div'); bubbleLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4'; document.body.appendChild(bubbleLayer);
let bubbles = [];
function say(who, text, sec = 2.5, delay = 0) {
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;transform:translate(-50%,-100%);background:${who === 'cat' ? 'rgba(255,255,255,.95)' : 'rgba(255,246,226,.97)'};border-radius:18px;padding:7px 13px;font-weight:700;font-size:15px;color:#4a3f35;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.18);opacity:0;transition:opacity .2s`;
  el.textContent = text; bubbleLayer.appendChild(el);
  bubbles.push({ who, el, t: -delay, sec });
}
const fx = [];
function spawnFx(kind) {
  const el = document.createElement('div'); el.textContent = { heart: '♥', spark: '✦ ✧', stamp: '🐾', z: 'z' }[kind];
  el.style.cssText = `position:absolute;transform:translate(-50%,-50%);font-size:${kind === 'stamp' ? 34 : 24}px;color:${kind === 'heart' ? '#e46a6a' : kind === 'z' ? '#6a5fa8' : '#e8a93a'};font-weight:900`;
  bubbleLayer.appendChild(el); fx.push({ el, t: 0, kind, x: cat.x, y: cat.y + 0.4, z: cat.z });
}
function toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight, vis: v.z < 1 }; }

// ---------------------------------------------------------------- 게임 상태 · 입력
let game, ended = false, comeWas = false;
const camState = { yaw: Math.PI, dist: 1.0, h: 0.42 };
const keys = {}; const pressed = new Set();
window.addEventListener('keydown', e => { if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!keys[e.code]) pressed.add(e.code); keys[e.code] = true; if (e.code === 'KeyZ' && !keys._z) keys._z = performance.now(); });
window.addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyZ' && keys._z) { if ((performance.now() - keys._z) / 1000 < TUNING.lieHoldSec) pressed.add('Z_TAP'); keys._z = 0; } });
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (drag) { camState.yaw -= (e.clientX - drag.x) * 0.006; drag.x = e.clientX; camState.manualT = 0; } });
canvas.addEventListener('pointerup', () => { drag = null; });
const down = c => keys[c];
const hit = c => pressed.has(c);

function newDay() {
  game = new MiryongDay({ sunbeams: SUNBEAMS_3D, locRooms: LAY.LOC_ROOMS, entranceRoom: 'entrance' });
  const s = LAY.START; cat.surf = s.surf; cat.x = s.x; cat.z = s.z; cat.y = SURF[s.surf].y; cat.yaw = s.yaw; cat.jump = null; cat.hidden = null;
  camState.yaw = cat.yaw;
  for (const it of items) { const L = LAY.ITEMS.find(i => i.id === it.id); const sf = SURF[L.surf]; it.state = 'up'; it.alpha = 1; it.mesh.visible = true; const f = sf.f, c = Math.cos(f.yaw), sn = Math.sin(f.yaw); it.mesh.position.set(f.x + L.at[0] * c + L.at[1] * sn, sf.y, f.z - L.at[0] * sn + L.at[1] * c); }
  if (toyMouse) toyMouse.visible = false;
  bubbles.forEach(b => b.el.remove()); bubbles = [];
  hud.setWishes(game.wishList());
  butler.visible = true; applyButlerSchedule(true);
  ended = false;
}
const curSurf = () => SURF[cat.surf];
function zonesHere() { return LAY.ZONES.filter(z => inRect(z, cat.x, cat.z)); }
function sunKeyHere() { const s = curSurf(); for (const t of s.tags) if (t.startsWith('sun:')) return t.slice(4); if (s.level === 0) { const z = zonesHere().find(z => z.kind === 'sun'); if (z) return z.key; } return null; }
function softHere() { const s = curSurf(); return s.tags.has('soft') || (s.level === 0 && zonesHere().some(z => z.soft)); }
function nearButler() { return butler.visible && Math.hypot(butler.x - cat.x, butler.z - cat.z) < 0.95; }
function facing() { return [Math.sin(cat.yaw), Math.cos(cat.yaw)]; }
function jumpTargets() {
  const cs = curSurf(); const out = []; const [fx, fz] = facing();
  for (const s of Object.values(SURF)) {
    if (s.id === cat.surf || s.level === 0) continue;
    if (s.level > cs.level + TUNING.jumpLevels) continue;
    const d = distToRect(s, cat.x, cat.z); if (d > TUNING.jumpReach) continue;
    if (Math.abs(s.y - cat.y) > 1.25 && s.y > cat.y) continue;
    const cx = (s.x0 + s.x1) / 2 - cat.x, cz = (s.z0 + s.z1) / 2 - cat.z; const cl = Math.hypot(cx, cz) || 1;
    const dot = (cx * fx + cz * fz) / cl;
    if (dot < -0.2 && d > 0.15) continue;
    const ok = game.canClimbTo(s.level) || s.level <= cs.level;
    out.push({ s, ok, score: -dot * 3 - s.level * 0.8 + d });
  }
  out.sort((a, b) => a.score - b.score);
  return out;
}
function landing(s) {
  const [fx, fz] = facing(); const m = 0.12;
  const px = Math.min(s.x1 - m, Math.max(s.x0 + m, cat.x + fx * 0.3)), pz = Math.min(s.z1 - m, Math.max(s.z0 + m, cat.z + fz * 0.3));
  return [px, pz];
}
function startJump(s, lx, lz, downJump = false) {
  cat.jump = { from: [cat.x, cat.y, cat.z], to: [lx, s.y, lz], surf: s.id, t: 0, dur: downJump ? 0.35 : TUNING.jumpTime, down: downJump };
  if (Math.hypot(lx - cat.x, lz - cat.z) > 0.05) cat.yaw = Math.atan2(lx - cat.x, lz - cat.z);
  if (!downJump) game.jumped();
  play('gallop', 0.08, 1.4);
}
function jumpDown() {
  let best = null;
  for (const s of Object.values(SURF)) { if (s.level === 0 || s.y >= cat.y - 0.04) continue; if (!inRect(s, cat.x, cat.z, -0.05)) continue; if (!best || s.y > best.y) best = s; }
  if (best) { startJump(best, Math.min(best.x1 - 0.1, Math.max(best.x0 + 0.1, cat.x)), Math.min(best.z1 - 0.1, Math.max(best.z0 + 0.1, cat.z)), true); return; }
  const [fx, fz] = facing(); const [x, z] = floorNear(cat.x + fx * 0.35, cat.z + fz * 0.35);
  startJump(SURF.floor, x, z, true);
}
function nearItem() { return items.find(it => it.state === 'up' && it.surf === cat.surf && Math.hypot(it.mesh.position.x - cat.x, it.mesh.position.z - cat.z) < 0.45); }
function inspectHere() {
  const s = curSurf();
  for (const t of s.tags) if (t.startsWith('inspect:')) { const id = t.slice(8); if (!game.found.has(id)) return id; }
  if (s.level === 0) {
    for (const z of zonesHere()) if (z.kind === 'inspect' && !game.found.has(z.id)) return z.id;
    const box = LAY.FURNITURE.find(f => f.hide && f.hide.inspect && Math.hypot(f.x - cat.x, f.z - cat.z) < 0.65);
    if (box && !game.found.has(box.hide.inspect)) return box.hide.inspect;
  }
  return null;
}
function hideHere() {
  const s = curSurf();
  if (s.level === 0) {
    const z = zonesHere().find(z => z.kind === 'hide'); if (z) return { key: z.key, name: z.name, x: cat.x, z: cat.z };
    const f = LAY.FURNITURE.find(f => f.hide && !f.hide.onSurf && Math.hypot(f.x - cat.x, f.z - cat.z) < 0.6);
    if (f) return { key: f.hide.key, name: f.hide.name, x: f.x, z: f.z, y: 0.25 };
  } else {
    const f = LAY.FURNITURE.find(f => f.hide && f.hide.onSurf === s.id); if (f) return { key: f.hide.key, name: f.hide.name, x: cat.x, z: cat.z, y: s.y };
  }
  return null;
}
function contextAction() {
  if (game.cat.asleep) return null;
  if (cat.hidden) return { id: 'unhide', text: '나오기', run: () => { game.unhide(); } };
  const s = curSurf();
  if (s.level === 0 && zonesHere().some(z => z.kind === 'bowl') && game.bowlFull) return { id: 'eat', text: '밥 먹기', run: () => { game.eat(); } };
  const it = nearItem(); if (it) return { id: 'swat', text: `${DROP_ITEMS[it.id].name} 툭 치기`, run: () => swatItem(it) };
  if (s.level === 0 && Math.hypot(yarn.x - cat.x, yarn.z - cat.z) < 0.45) return { id: 'yarn', text: '털실 공 툭', run: () => { game.swatYarn(); playOnce('stretch', 0.4); const [fx, fz] = facing(); yarn.vx = fx * 1.6; yarn.vz = fz * 1.6; } };
  const ins = inspectHere(); if (ins) return { id: 'inspect', text: '킁킁 살펴보기', run: () => { cat.sniff = TUNING.inspectSec; cat.sniffId = ins; say('cat', '킁킁…', 1.6); } };
  if (nearButler() && game.butler().home && game.butler().awake) return { id: 'rub', text: '집사 다리에 비비기', run: () => { game.rub('butler'); playOnce('shake', 0.6); } };
  const h = hideHere(); if (h) return { id: 'hide', text: `${h.name}에 숨기`, run: () => { cat.hidden = h; game.hide(s); } };
  return null;
}
function swatItem(it) {
  const r = game.swat(it.id); playOnce('stretch', 0.4); if (!r) return;
  const [fx, fz] = facing(); it.state = 'fall'; it.v.set(fx * 0.6, 0.6, fz * 0.6); it.picked = r.pickedUp;
}
let toyMouse = null;

// ---------------------------------------------------------------- 엔진 사건
function handleEvents() {
  for (const e of game.drain()) {
    switch (e.type) {
      case 'bubble': say(e.who, e.text, e.sec || 2.5, e.delay || 0); break;
      case 'sfx': if (e.delay) setTimeout(() => snd.play(e.name), e.delay * 1000); else snd.play(e.name); break;
      case 'anim': if (e.name === 'roll') playOnce('stretch'); else if (e.name === 'stretch' || e.name === 'shake') playOnce(e.name); break;
      case 'stamp': hud.stamp(e.id); hud.toast(`🐾 소원 이룸: ${e.text}`); spawnFx('stamp'); break;
      case 'secret': hud.toast('숨은 두 번째 풀이도 찾았어! (일기장)'); break;
      case 'perfect': setTimeout(() => hud.toast('🐾 완벽한 하루! 소원 세 개를 다 이뤘어', 3.5), 1500); break;
      case 'discover': hud.toast(`✨ 발견: ${e.name}`); spawnFx('spark'); if (e.id === 'mouse_toy' && toyMouse) toyMouse.visible = true; break;
      case 'heart': spawnFx('heart'); break;
      case 'butlerMove': applyButlerSchedule(false); break;
      case 'butlerAct':
        if (e.act === 'come' || e.act === 'found') applyButlerSchedule(false);
        if (e.act === 'pet') setTimeout(() => { butler.hand = { kind: 'pet', t: 0 }; }, (e.delay || 0) * 1000);
        if (e.act === 'pickup') { const it = items.find(i => i.id === e.item); setTimeout(() => { butler.hand = { kind: 'pick', t: 0, item: it }; }, 900); }
        break;
      case 'unhide': cat.hidden = null; break;
      case 'askBed': hud.ask(e.text, yes => game.answerBed(yes)); break;
      case 'dayEnd': onDayEnd(e.diary); break;
      default: break;
    }
  }
}

// ---------------------------------------------------------------- 한 프레임
const clock = new THREE.Clock();
let debugSpeed = 1;
function step(dt) {
  if (hit('Tab')) {
    if (hud.diaryOpen()) { hud.hideDiary(); game.paused = false; }
    else { game.paused = true; hud.showDiary(game.diary(), { onClose: () => { game.paused = false; } }); }
  }
  if (game.paused || game.asking) { handleEvents(); return; }
  const anyKey = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'KeyQ', 'KeyC', 'Z_TAP'].some(hit);
  if (game.cat.lying && anyKey) game.wake('key');
  if (keys._z && !game.cat.lying && !cat.hidden && !cat.jump && (performance.now() - keys._z) / 1000 >= TUNING.lieHoldSec) { keys._z = 0; game.lie(); hud.used('lie'); playOnce('liedown'); }
  if (hit('Z_TAP') && !game.cat.lying) { game.roll(); hud.used('roll'); }

  // 카메라 돌리기(←/→ 또는 마우스 끌기)
  if (down('ArrowLeft')) { camState.yaw += 1.8 * dt; camState.manualT = 0; }
  if (down('ArrowRight')) { camState.yaw -= 1.8 * dt; camState.manualT = 0; }

  const busy = game.cat.lying || cat.jump || cat.sniff > 0 || game.cat.passout > 0;
  let ix = 0, iz = 0;
  if (!busy && !cat.hidden) { if (down('KeyW') || down('ArrowUp')) iz += 1; if (down('KeyS') || down('ArrowDown')) iz -= 1; if (down('KeyA')) ix += 1; if (down('KeyD')) ix -= 1; }
  cat.running = !!(down('ShiftLeft') || down('ShiftRight'));
  cat.moving = !!(ix || iz);
  if (cat.moving) {
    const cy = camState.yaw; const fx = Math.sin(cy), fz = Math.cos(cy);   // 카메라 앞
    let mx = fx * iz + fz * ix, mz = fz * iz - fx * ix; const l = Math.hypot(mx, mz); mx /= l; mz /= l;
    const targetYaw = Math.atan2(mx, mz);
    let dy = targetYaw - cat.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    cat.yaw += dy * Math.min(1, dt * 10);
    const speed = TUNING.walkSpeed * 0.75 * (cat.running ? TUNING.runMul : 1) * game.speedMul();
    const nx = cat.x + mx * speed * dt, nz = cat.z + mz * speed * dt; const s = curSurf();
    if (s.level === 0) { if (walkable(nx, nz)) { cat.x = nx; cat.z = nz; } else if (walkable(nx, cat.z)) cat.x = nx; else if (walkable(cat.x, nz)) cat.z = nz; }
    else { const m = 0.06; cat.x = Math.min(s.x1 - m, Math.max(s.x0 + m, nx)); cat.z = Math.min(s.z1 - m, Math.max(s.z0 + m, nz)); }   // 가장자리에서 멈춤
    cat.idleT = 0;
  } else cat.idleT += dt;

  cat.targets = (!busy && !cat.hidden) ? jumpTargets() : [];
  if (cat.targets.length && hit('KeyR')) cat.tIdx = (cat.tIdx + 1) % cat.targets.length;
  if (cat.tIdx >= cat.targets.length) cat.tIdx = 0;
  const tg = cat.targets[cat.tIdx];
  if (hit('Space') && tg && !busy && !cat.hidden) { if (!tg.ok) say('cat', '너무 졸려서 못 올라가…', 2); else { const [lx, lz] = landing(tg.s); startJump(tg.s, lx, lz); hud.used('jump'); } }
  if (hit('KeyC') && !busy && !cat.hidden && curSurf().level > 0) { jumpDown(); hud.used('down'); }
  const act = contextAction();
  if (hit('KeyE') && act) { act.run(); hud.used(act.id); }
  if (hit('KeyQ') && !game.cat.asleep) { game.meow(); hud.used('meow'); say('cat', '야옹!', 1.2); }
  if (cat.sniff > 0) { cat.sniff -= dt; if (cat.sniff <= 0) game.inspect(cat.sniffId); }
  if (cat.jump) {
    const j = cat.jump; j.t += dt / j.dur; const k = Math.min(1, j.t);
    cat.x = j.from[0] + (j.to[0] - j.from[0]) * k; cat.z = j.from[2] + (j.to[2] - j.from[2]) * k;
    const arc = j.down ? 0.1 : Math.max(0.18, (j.to[1] - j.from[1]) * 0.35 + 0.18);
    cat.y = j.from[1] + (j.to[1] - j.from[1]) * k + Math.sin(Math.PI * k) * arc;
    if (k >= 1) { cat.y = j.to[1]; cat.surf = j.surf; cat.jump = null; snd.play('land'); }
  }

  const room = roomAt(cat.x, cat.z); const s = curSurf();
  game.update(dt, { room: room.id, spot: Object.assign({}, s, { name: cat.hidden ? cat.hidden.name : (s.level === 0 ? room.name + ' 바닥' : s.name), tags: cat.hidden ? new Set([...s.tags, 'hide:' + cat.hidden.key]) : s.tags }),
    sunKey: cat.hidden ? null : sunKeyHere(), soft: softHere() || !!cat.hidden, nearButler: nearButler(), moving: cat.moving, running: cat.running });
  handleEvents();
  const comeNow = game.come && game.real < game.come.until; if (comeWas && !comeNow) applyButlerSchedule(false); comeWas = comeNow;
  updateButler(dt);

  // 물건 · 털실
  for (const it of items) {
    if (it.state === 'fall') { it.v.y -= 9.8 * dt; it.mesh.position.addScaledVector(it.v, dt); if (it.mesh.position.y <= 0) { it.mesh.position.y = 0; if (Math.abs(it.v.y) > 1.2) it.v.y *= -0.3; else { it.state = 'floor'; it.v.set(it.v.x * 0.5, 0, it.v.z * 0.5); } } }
    if (it.state === 'floor' && DROP_ITEMS[it.id].sound === 'roll') { it.mesh.position.x += it.v.x * dt; it.mesh.position.z += it.v.z * dt; it.v.multiplyScalar(0.96); }
    if (it.state === 'gone') { it.alpha -= dt * 2; if (it.alpha <= 0) it.mesh.visible = false; }
  }
  if (Math.hypot(yarn.vx, yarn.vz) > 0.01) {
    const nx = yarn.x + yarn.vx * dt, nz = yarn.z + yarn.vz * dt;
    if (walkable(nx, nz)) { yarn.x = nx; yarn.z = nz; } else { yarn.vx *= -0.6; yarn.vz *= -0.6; }
    yarn.mesh.rotation.x += yarn.vz * dt / 0.06; yarn.mesh.rotation.z -= yarn.vx * dt / 0.06; yarn.vx *= 0.97; yarn.vz *= 0.97;
  }
  yarn.mesh.position.set(yarn.x, 0, yarn.z);

  // 화면 글
  hud.setClock(game.timeLabel(), game.part().name, game.t >= 6 * 60 && game.t < 18 * 60 + 30);
  hud.setEnergy(game.energy, TUNING.sleepyAt);
  hud.setRoom(room.name + (game.cat.asleep ? ' · 쿨쿨' : ''));
  const hints = [];
  if (!game.cat.lying) {
    if (tg && !busy) hints.push({ key: 'Space', text: tg.ok ? `${tg.s.name}(으)로 뛰기` + (cat.targets.length > 1 ? '  R 바꾸기' : '') : '졸려서 못 올라가', id: 'jump' });
    if (act) hints.push({ key: 'E', text: act.text, id: act.id });
    if (curSurf().level > 0 && !busy) hints.push({ key: 'C', text: '내려가기', id: 'down' });
    if (game.t < 7 * 60 + 15) hints.push({ key: 'WASD', text: '걷기 · 마우스 끌기/←→ 카메라', id: 'walk' });
    const sk = sunKeyHere(); if (game.energy <= TUNING.napAllowedAt && sk && game.activeSun().includes(sk)) hints.push({ key: 'Z 꾹', text: '햇볕에서 낮잠', id: 'lie' });
  } else hints.push({ key: '아무 키', text: '일어나기', id: 'wakeup' });
  hud.setHints(hints);
  snd.setMood(game.part().key);
}

function updateCatVisual(dt) {
  // 애니메이션 고르기
  if (onceAnim) { onceAnim.t += dt; if (onceAnim.t >= onceAnim.dur && onceAnim.name !== 'liedown') onceAnim = null; }
  if (onceAnim && onceAnim.name === 'liedown' && !game.cat.lying) onceAnim = null;
  if (!onceAnim) {
    if (cat.jump) play('gallop', 0.08, 1.4);
    else if (game.cat.lying || game.cat.passout > 0) { if (!curAct || curAct._name !== 'liedown') { playOnce('liedown'); } }
    else if (cat.moving) play(cat.running ? 'trot' : 'walk', 0.2, cat.running ? 1.1 : 1.0);
    else if (cat.sniff > 0) play('stand', 0.2);
    else play(cat.idleT > 6 ? 'stand' : 'idle', 0.4);
  }
  mixer.update(dt);
  catObj.position.set(cat.x, cat.y, cat.z); catObj.rotation.y = cat.yaw;
  catObj.visible = !cat.hidden;
  tailTip.visible = !!cat.hidden;
  if (cat.hidden) { tailTip.position.set(cat.hidden.x + 0.1, (cat.hidden.y || 0), cat.hidden.z + 0.1); tailTip.rotation.z = Math.sin(performance.now() / 300) * 0.4; }
  // 햇볕 안에서 털이 살짝 밝아짐
  const sk = sunKeyHere(); const lit = sk && game.activeSun().includes(sk);
  catObj.traverse(m => { if (m.isMesh && m.material && m.material.emissive) { m.material.emissive.set(lit ? '#3a2a10' : '#000000'); } });
}

const tmpV = new THREE.Vector3();
const ray = new THREE.Raycaster();
function updateCamera(dt) {
  const lvl = cat.jump ? Math.max(curSurf().level, SURF[cat.jump.surf].level) : curSurf().level;
  const k = 1 + lvl * TUNING.cameraPerLevel;           // 높이 = 시야
  const dist = 1.05 * k, h = 0.34 + lvl * 0.22;
  const head = new THREE.Vector3(cat.x, cat.y + 0.26, cat.z);
  const want = new THREE.Vector3(cat.x - Math.sin(camState.yaw) * dist, cat.y + h, cat.z - Math.cos(camState.yaw) * dist);
  // 벽에 막히면 앞으로 당김
  const dir = want.clone().sub(head); const len = dir.length(); dir.normalize();
  ray.set(head, dir); ray.far = len;
  let hits = ray.intersectObjects(occluders, false);
  if (hits.length) {
    // 벽에 막히면: 위로 올려 내려다보는 각도로 다시 시도(높은 곳에서는 방이 넓게 보이게)
    const lift = want.clone(); lift.y = Math.min(LAY.WALL_H - 0.15, lift.y + (len - hits[0].distance) * 0.9);
    const d2 = lift.clone().sub(head); const l2 = d2.length(); d2.normalize(); ray.set(head, d2); ray.far = l2;
    const h2 = ray.intersectObjects(occluders, false);
    if (!h2.length) want.copy(lift); else want.copy(head).addScaledVector(d2, Math.max(0.3, h2[0].distance - 0.12));
  }
  want.y = Math.min(want.y, LAY.WALL_H - 0.12);
  // 가구 속으로 들어가면 가구 위로 올림
  for (const b of camBoxes) {
    if (want.x > b.min.x - 0.06 && want.x < b.max.x + 0.06 && want.z > b.min.z - 0.06 && want.z < b.max.z + 0.06 && want.y < b.max.y + 0.1) {
      if (b.max.y + 0.12 < LAY.WALL_H - 0.1) want.y = b.max.y + 0.12; else want.lerp(head, 0.5);
    }
  }
  // 많이 막혀 있고 직접 돌리지 않을 때 → 트인 쪽으로 카메라를 천천히 돌림
  const free = want.distanceTo(head);
  camState.manualT = (camState.manualT || 0) + dt;
  if (free < dist * 0.55 && camState.manualT > 1.5) {
    let best = camState.yaw, bestLen = free;
    for (const dy of [-0.6, 0.6, -1.2, 1.2, -1.8, 1.8, Math.PI]) {
      const y2 = camState.yaw + dy; const d3 = new THREE.Vector3(-Math.sin(y2), 0.25, -Math.cos(y2)).normalize();
      ray.set(head, d3); ray.far = dist; const h3 = ray.intersectObjects(occluders, false); const L3 = h3.length ? h3[0].distance : dist;
      if (L3 > bestLen + 0.15) { bestLen = L3; best = y2; }
    }
    let dd = best - camState.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2;
    camState.yaw += dd * Math.min(1, dt * 1.5);
  }
  camera.position.lerp(want, Math.min(1, dt * 6));
  camera.lookAt(head.x, head.y + 0.05, head.z);
  // 가구가 고양이를 가리면 비쳐 보이게
  const cdir = head.clone().sub(camera.position); const cl = cdir.length(); cdir.normalize();
  ray.set(camera.position, cdir); ray.far = cl - 0.15;
  const blockers = new Set(ray.intersectObjects(furnMeshes, true).map(h => h.object));
  for (const o of furnMeshes) o.traverse(m => { if (m.isMesh) { const want = blockers.has(m) ? 0.28 : 1; m.material.opacity += (want - m.material.opacity) * Math.min(1, dt * 8); if (m.material.opacity > 0.985) m.material.opacity = 1; m.material.transparent = m.material.opacity < 1; m.material.depthWrite = m.material.opacity > 0.95; } });
}

function updateOverlays(dt) {
  // 발자국 표시
  const tg = cat.targets[cat.tIdx];
  marker.visible = !!tg && !game.cat.lying;
  if (tg) { const [lx, lz] = landing(tg.s); marker.position.set(lx, tg.s.y + 0.015 + Math.abs(Math.sin(performance.now() / 250)) * 0.02, lz); marker.rotation.y = cat.yaw; marker.children.forEach(c => c.material.opacity = tg.ok ? 0.95 : 0.35); }
  // 햇볕 칸
  const act = game.activeSun(); const pulse = 0.85 + Math.sin(performance.now() / 900) * 0.1;
  for (const p of sunPatches) { const on = act.includes(p.key); p.m.material.opacity += ((on ? 0.28 * pulse : 0) - p.m.material.opacity) * Math.min(1, dt * 2); p.m.material.color.set(game.t > 15 * 60 ? '#ffb46a' : '#ffd98a'); }
  // 풍선
  let cy = 0, by = 0;
  for (const b of bubbles) {
    b.t += dt;
    let p;
    if (b.who === 'cat') { p = toScreen(cat.x, cat.y + 0.45, cat.z); p.y -= cy; cy += 42; }
    else { p = butler.visible ? toScreen(butler.x, 1.25, butler.z) : { x: canvas.clientWidth / 2, y: 120, vis: true }; if (!p.vis) p = { x: canvas.clientWidth / 2, y: 120, vis: true }; p.y -= by; by += 42; }
    b.el.style.left = p.x + 'px'; b.el.style.top = p.y + 'px';
    b.el.style.opacity = (b.t > 0 && b.t < b.sec && p.vis) ? 1 : 0;
    if (b.t > b.sec + 0.3) { b.el.remove(); b.dead = true; }
  }
  bubbles = bubbles.filter(b => !b.dead);
  // 효과
  if (game.cat.asleep && Math.random() < dt * 1.2) spawnFx('z');
  for (const f of fx) {
    f.t += dt; const p = toScreen(f.x, f.y + f.t * 0.25, f.z);
    f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; f.el.style.opacity = Math.max(0, 1 - f.t / 1.5);
    if (f.t > 1.5) { f.el.remove(); f.dead = true; }
  }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].dead) fx.splice(i, 1);
}

let running = false;
function loop() {
  if (!running) return;
  const dt = Math.min(0.05, clock.getDelta()) * debugSpeed;
  if (!ended) step(dt);
  pressed.clear();
  updateSky(game.t); updateLight(game.t);
  updateCatVisual(dt); poseButler(dt); updateCamera(dt); updateOverlays(dt);
  if (bowlCover) bowlCover.visible = !game.bowlFull;
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

function onDayEnd(d) {
  ended = true; snd.play('purr');
  let img = null;
  try {
    renderer.render(scene, camera);
    const src = renderer.domElement; const c = document.createElement('canvas'); c.width = 480; c.height = 270;
    const sw = src.width, sh = src.height; const w = sw * 0.6, h = w * 270 / 480;
    c.getContext('2d').drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, 480, 270);
    img = c.toDataURL('image/jpeg', 0.85);
  } catch (e) { }
  setTimeout(() => hud.showDiary(d, { final: true, sceneImg: img, onAgain: () => { newDay(); }, onQuit: () => { location.href = '../index.html'; } }), 1200);
}

async function boot() {
  resize();
  hud.loading(true, '집을 꾸미는 중… (VARCO 3D 가구 불러오기)');
  buildHouse();
  makeButler();
  await Promise.all([placeFurniture(), loadCat()]);
  makeItems(); makeSunPatches();
  yarn.mesh = MODEL_CACHE.yarn_ball.clone(true); yarn.mesh.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(yarn.mesh);
  toyMouse = MODEL_CACHE.toy_mouse.clone(true); toyMouse.position.set(3.25, 0, 1.6); toyMouse.rotation.y = -1; toyMouse.visible = false; scene.add(toyMouse);
  hud.loading(false);
  newDay(); game.paused = true;
  camera.position.set(cat.x, 1, cat.z - 1);
  hud.title({
    name: '미룡이의 하루', sub: '2판 · 3D 고양이 눈높이 — VARCO 3D로 만든 미룡이와 우리 집',
    img: '../assets/sprites/cat_liedown_07.png',
    keys: 'WASD 걷기 · Shift 달리기 · 마우스 끌기/←→ 카메라 · Space 오르기(R 자리 바꾸기) · C 내려가기<br>E 행동 · Q 야옹 · Z 꾹 눕기/낮잠 (짧게 = 발라당) · Tab 일기',
    onStart: v => { snd.init(); snd.setVolume(v); newDay(); clock.getDelta(); },
  });
  running = true; clock.start(); loop();
}
window.__game = {
  get state() { return { t: game.t, energy: game.energy, cat: { x: cat.x, z: cat.z, y: cat.y, surf: cat.surf, yaw: cat.yaw }, wishes: game.wishList(), found: [...game.found], butler: { x: butler.x, z: butler.z, visible: butler.visible, pose: butler.pose }, ended }; },
  setTime(m) { game.t = m; applyButlerSchedule(true); },
  teleport(surf, x, z, yaw) { const s = SURF[surf]; cat.surf = surf; cat.y = s.y; cat.x = x ?? (s.x0 + s.x1) / 2; cat.z = z ?? (s.z0 + s.z1) / 2; if (yaw !== undefined) { cat.yaw = yaw; camState.yaw = yaw; } camera.position.set(cat.x - Math.sin(cat.yaw), cat.y + 0.5, cat.z - Math.cos(cat.yaw)); },
  camYaw(y) { camState.yaw = y; },
  speed(k) { debugSpeed = k; },
  engine: () => game,
};
boot();
