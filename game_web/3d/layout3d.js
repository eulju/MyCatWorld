// 2판(3D) 집 배치 — 단위 m. 바닥 = y 0, 평면 = x(동쪽 +) · z(북쪽 +)
// 놀이 공간 5곳: 거실 · 부엌 · 안방 · 작은방 · 현관(복도). 화장실은 지도에 '없는 곳'(집사만 복도 끝으로 사라짐)
// 모델의 정면은 +z. yaw(라디안)로 돌린다: 0 = +z(북) 보기, π = -z(남), π/2 = +x(동), -π/2 = -x(서)
const P = Math.PI;

export const ROOMS = [
  { id: 'living', name: '거실', x0: 0, x1: 6.5, z0: 0, z1: 4.5, wall: '#f3e8d6' },
  { id: 'kitchen', name: '부엌', x0: 6.5, x1: 12, z0: 0, z1: 4.5, wall: '#e8ecdd' },
  { id: 'entrance', name: '현관 · 복도', x0: 4.6, x1: 12, z0: 4.5, z1: 6.5, wall: '#efe5d6' },
  { id: 'bedroom', name: '안방', x0: 0, x1: 4.6, z0: 4.5, z1: 9, wall: '#f4e5df' },
  { id: 'smallroom', name: '작은방', x0: 4.6, x1: 9, z0: 6.5, z1: 9, wall: '#e3eaf0' },
];
export const WALL_H = 2.4;
// 벽: [x0,z0,x1,z1] 선분, gaps = 뚫린 곳(문 · 통로) [시작, 끝](선분 따라 거리)
export const WALLS = [
  { a: [0, 0], b: [12, 0], window: [0.9, 5.5] },              // 남쪽(거실 큰 창 · 부엌)
  { a: [0, 0], b: [0, 9] },                                   // 서쪽
  { a: [12, 0], b: [12, 9], door: [5.0, 6.0] },               // 동쪽(현관문)
  { a: [0, 9], b: [12, 9], window2: [1.2, 2.6] },             // 북쪽
  { a: [0, 4.5], b: [4.6, 4.5], gaps: [[3.4, 4.35]] },        // 거실 | 안방 (안방 문)
  { a: [6.5, 4.5], b: [12, 4.5], gaps: [[0.7, 2.2]] },        // 부엌 | 복도
  { a: [4.6, 4.5], b: [4.6, 9] },                             // 안방 | 복도 · 작은방
  { a: [4.6, 6.5], b: [12, 6.5], gaps: [[0.6, 1.5]] },        // 복도 | 작은방 · 화장실 (작은방 문)
  { a: [9, 6.5], b: [9, 9] },                                 // 작은방 | 화장실
  { a: [6.5, 0], b: [6.5, 0.9] },                             // 거실 | 부엌 짧은 칸막이(아일랜드처럼)
];
export const BATH_DOOR = { x: 9.55, z: 6.45 };              // 집사만 들어가는 곳(닫혀 보임)
export const FRONT_DOOR = { x: 11.85, z: 5.5 };

// 걸을 수 있는 바닥 = 방 직사각형 + 문 구멍
export const FLOORS = [
  ...ROOMS.map(r => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, room: r.id })),
  { x0: 3.4, x1: 4.35, z0: 4.3, z1: 4.7, room: 'bedroom', door: true },
  { x0: 7.2, x1: 8.7, z0: 4.3, z1: 4.7, room: 'entrance', door: true },
  { x0: 5.2, x1: 6.1, z0: 6.3, z1: 6.7, room: 'smallroom', door: true },
];

// 가구(VARCO 모델). surf = 오를 자리(모델 기준 좌표: x 가로, z 깊이(+앞), y 높이)
// obstacle: 바닥에서 부딪히는 발자국 크기(모델 기준 반폭 · 반깊이)
export const FURNITURE = [
  // 거실
  { model: 'tv_cabinet', x: 0.32, z: 2.2, yaw: P / 2, obstacle: [0.8, 0.26],
    surf: [{ id: 'tv_left', name: 'TV장 왼쪽', r: [-0.78, -0.42, -0.22, 0.22], y: 0.47, level: 1 }, { id: 'tv_right', name: 'TV장 오른쪽', r: [0.42, 0.78, -0.22, 0.22], y: 0.47, level: 1 }] },
  { model: 'sofa', x: 3.95, z: 2.2, yaw: -P / 2, obstacle: [0.95, 0.43],
    surf: [{ id: 'sofa_seat', name: '소파', r: [-0.8, 0.8, -0.12, 0.38], y: 0.49, level: 1, tags: ['soft', 'sun:sofa', 'seat:sofa'] },
           { id: 'sofa_back', name: '소파 등받이', r: [-0.75, 0.75, -0.43, -0.26], y: 0.93, level: 2, tags: ['soft'] }] },
  { model: 'bookshelf', x: 1.0, z: 4.2, yaw: P, obstacle: [0.48, 0.25],
    surf: [{ id: 'shelf_top', name: '책장 꼭대기', r: [-0.46, 0.46, -0.24, 0.24], y: 1.8, level: 3, tags: ['inspect:photo'] }] },
  { model: 'cat_tower', x: 2.3, z: 3.95, yaw: P, obstacle: [0.4, 0.4],
    surf: [{ id: 'tower_base', name: '캣타워 집 지붕', r: [-0.22, 0.25, -0.22, 0.25], y: 0.46, level: 1, tags: ['soft'] },
           { id: 'tower_right', name: '캣타워 오른쪽 판', r: [0.12, 0.55, -0.22, 0.22], y: 0.79, level: 2, tags: ['soft'] },
           { id: 'tower_left', name: '캣타워 왼쪽 판', r: [-0.56, -0.14, -0.22, 0.22], y: 1.07, level: 2, tags: ['soft'] },
           { id: 'tower_top', name: '캣타워 꼭대기', r: [-0.26, 0.2, -0.22, 0.2], y: 1.49, level: 3, tags: ['soft'] }] },
  { model: 'floor_cushion', x: 3.0, z: 1.05, yaw: 0, surf: [{ id: 'cushion', name: '분홍 쿠션', r: [-0.27, 0.27, -0.27, 0.27], y: 0.23, level: 1, tags: ['soft', 'sun:window'] }] },
  { model: 'cardboard_box', x: 5.55, z: 3.7, yaw: -0.4, obstacle: [0.25, 0.26], hide: { key: 'box', name: '택배 상자 속', inspect: 'parcel' } },
  { model: 'floor_lamp', x: 0.35, z: 0.4, yaw: 0, obstacle: [0.15, 0.15], lamp: true },
  { model: 'plant', x: 6.05, z: 0.45, yaw: 0, obstacle: [0.25, 0.25] },
  // 부엌
  { model: 'kitchen_counter', x: 8.4, z: 0.42, yaw: 0, obstacle: [1.0, 0.42], surf: [{ id: 'counter', name: '조리대', r: [-0.98, 0.98, -0.38, 0.38], y: 0.82, level: 2 }] },
  { model: 'fridge', x: 10.4, z: 0.42, yaw: 0, obstacle: [0.5, 0.4], surf: [{ id: 'fridge_top', name: '냉장고 위', r: [-0.48, 0.48, -0.36, 0.36], y: 1.8, level: 3, tags: ['inspect:dust'] }] },
  { model: 'dining_table', x: 9.0, z: 2.75, yaw: 0, obstacle: [0.66, 0.5], surf: [{ id: 'table', name: '식탁', r: [-0.68, 0.68, -0.5, 0.5], y: 0.79, level: 2 }] },
  { model: 'dining_chair', x: 8.6, z: 3.55, yaw: P, obstacle: [0.24, 0.25], surf: [{ id: 'chair1', name: '식탁 의자', r: [-0.22, 0.22, -0.1, 0.25], y: 0.52, level: 1, tags: ['soft'] }] },
  { model: 'dining_chair', x: 9.4, z: 1.95, yaw: 0, obstacle: [0.24, 0.25], surf: [{ id: 'chair2', name: '식탁 의자', r: [-0.22, 0.22, -0.1, 0.25], y: 0.52, level: 1, tags: ['soft'] }] },
  { model: 'food_bowl', x: 7.0, z: 1.1, yaw: 0, bowl: true },
  { model: 'plant', x: 11.55, z: 4.0, yaw: 0, obstacle: [0.25, 0.25] },
  // 현관 · 복도
  { model: 'shoe_cabinet', x: 11.0, z: 6.2, yaw: P, obstacle: [0.5, 0.28], surf: [{ id: 'shoe_top', name: '신발장 위', r: [-0.48, 0.48, -0.27, 0.27], y: 0.92, level: 2 }] },
  // 안방
  { model: 'bed', x: 2.05, z: 7.95, yaw: P, obstacle: [1.0, 1.02],
    surf: [{ id: 'bed', name: '침대', r: [-0.95, 0.95, -0.7, 0.98], y: 0.70, level: 1, tags: ['soft', 'sun:bed', 'seat:bed'] }], hide: { key: 'blanket', name: '이불 속', onSurf: 'bed' } },
  { model: 'vanity', x: 0.32, z: 6.4, yaw: P / 2, obstacle: [0.4, 0.27], surf: [{ id: 'vanity', name: '화장대', r: [-0.38, 0.38, -0.22, 0.24], y: 0.63, level: 2, tags: ['inspect:mirror'] }] },
  { model: 'wardrobe', x: 0.4, z: 5.15, yaw: P / 2, obstacle: [0.53, 0.38], surf: [{ id: 'wardrobe', name: '옷장 위', r: [-0.5, 0.5, -0.35, 0.35], y: 1.95, level: 3, tags: ['inspect:oldbox'] }] },
  { model: 'laundry_basket', x: 4.15, z: 5.0, yaw: 0, obstacle: [0.22, 0.22], surf: [{ id: 'basket', name: '빨래 바구니 뚜껑', r: [-0.18, 0.18, -0.18, 0.18], y: 0.43, level: 1 }], hide: { key: 'basket', name: '빨래 바구니 속' } },
  { model: 'cat_bed', x: 3.0, z: 5.25, yaw: 0, surf: [{ id: 'catbed', name: '고양이 방석', r: [-0.25, 0.25, -0.25, 0.25], y: 0.14, level: 1, tags: ['soft'] }] },
  { model: 'floor_lamp', x: 4.25, z: 8.6, yaw: 0, obstacle: [0.15, 0.15], lamp: true },
  // 작은방
  { model: 'desk', x: 6.8, z: 8.55, yaw: P, obstacle: [0.6, 0.43], surf: [{ id: 'desk', name: '책상', r: [-0.58, 0.58, -0.4, 0.4], y: 0.77, level: 2, tags: ['sun:desk', 'laptop'] }] },
  { model: 'desk_chair', x: 6.8, z: 7.75, yaw: 0, obstacle: [0.3, 0.3], surf: [{ id: 'deskchair', name: '책상 의자', r: [-0.22, 0.22, -0.2, 0.22], y: 0.52, level: 1, tags: ['soft', 'seat:desk'] }] },
  { model: 'plant', x: 5.05, z: 8.55, yaw: 0, obstacle: [0.25, 0.25] },
  { model: 'floor_lamp', x: 8.6, z: 6.9, yaw: 0, obstacle: [0.15, 0.15], lamp: true },
];

// 직접 만드는 자리(모델 없음)
export const EXTRA_SURF = [
  { id: 'sill', name: '거실 창틀', x0: 1.0, x1: 5.4, z0: 0.02, z1: 0.32, y: 0.9, level: 2, tags: ['window', 'inspect:bird'], kind: 'sill' },
  { id: 'wallshelf', name: '벽 선반', x0: 7.55, x1: 8.65, z0: 8.68, z1: 8.98, y: 1.55, level: 3, kind: 'shelf' },
  { id: 'shoerack', name: '신발장 아랫단', x0: 10.0, x1: 10.45, z0: 5.95, z1: 6.45, y: 0.3, level: 1, kind: 'rack' },
];
// 바닥 구역
export const ZONES = [
  { kind: 'sun', key: 'window', x0: 1.0, x1: 5.4, z0: 0.35, z1: 1.45 },
  { kind: 'sun', key: 'rug', x0: 1.4, x1: 3.0, z0: 1.6, z1: 2.9, soft: true },
  { kind: 'hide', key: 'curtain', name: '커튼 뒤', x0: 5.45, x1: 5.95, z0: 0.0, z1: 0.45 },
  { kind: 'hide', key: 'sofa', name: '소파 밑', x0: 3.3, x1: 3.6, z0: 1.4, z1: 3.0 },
  { kind: 'bowl', x0: 6.75, x1: 7.25, z0: 0.8, z1: 1.4 },
  { kind: 'inspect', id: 'shoes', x0: 11.2, x1: 11.95, z0: 4.9, z1: 6.0 },
];
export const RUG = { x0: 1.3, x1: 3.1, z0: 1.5, z1: 3.0 };
export const ITEMS = [
  { id: 'remote', surf: 'tv_right', at: [0.62, 0.05] },
  { id: 'tissue', surf: 'table', at: [0.4, 0.2] },
  { id: 'cap', surf: 'counter', at: [-0.6, 0.15] },
  { id: 'lipbalm', surf: 'vanity', at: [-0.25, 0.1] },
  { id: 'hairtie', surf: 'vanity', at: [0.25, 0.12] },
  { id: 'socks', surf: 'bed', at: [0.5, 0.7] },
  { id: 'pen', surf: 'desk', at: [0.35, 0.2] },
  { id: 'keyring', surf: 'shoe_top', at: [0.3, 0.1] },
];
export const YARN = { x: 2.7, z: 2.0 };

// 집사 자리 → 위치 · 자세 · 방
export const BUTLER_SPOTS = {
  bed: { x: 2.05, z: 6.75, room: 'bedroom', pose: 'sitBed', yaw: P },
  bath: { x: BATH_DOOR.x, z: BATH_DOOR.z, room: null, vanish: true },
  kitchen: { x: 8.4, z: 1.15, room: 'kitchen', pose: 'stand', yaw: P },
  dress: { x: 1.05, z: 5.2, room: 'bedroom', pose: 'stand', yaw: -P / 2 },
  door: { x: 11.3, z: 5.5, room: 'entrance', pose: 'stand', yaw: -P / 2 },
  away: { x: FRONT_DOOR.x, z: FRONT_DOOR.z, room: null, vanish: true },
  sofa: { x: 3.7, z: 2.35, room: 'living', pose: 'sit', seatY: 0.49, yaw: -P / 2 },
  desk: { x: 6.8, z: 7.7, room: 'smallroom', pose: 'sit', seatY: 0.52, yaw: 0 },
};
export const LOC_ROOMS = Object.fromEntries(Object.entries(BUTLER_SPOTS).map(([k, v]) => [k, v.room]));
// 집사 길 찾기용 점
export const NAV = {
  L: [3.0, 3.4], L2: [5.4, 2.2], K: [8.0, 1.6], KD: [7.95, 4.5], H1: [5.4, 5.5], H2: [7.95, 5.5], H3: [10.6, 5.5], FD: [11.85, 5.5],
  BD: [3.88, 4.5], B: [2.6, 6.0], SD: [5.65, 6.5], S: [6.0, 7.4], BA: [9.55, 6.2],
};
export const NAV_EDGES = [['L', 'L2'], ['L2', 'H1'], ['L', 'BD'], ['BD', 'B'], ['L2', 'K'], ['K', 'KD'], ['KD', 'H2'], ['H1', 'H2'], ['H2', 'H3'], ['H3', 'FD'], ['H1', 'SD'], ['SD', 'S'], ['H2', 'BA'], ['H3', 'BA']];
export const START = { surf: 'bed', x: 2.0, z: 7.6, yaw: P };
