// 2D(옆모습 단면) 집 배치 — 단위 m, x = 가로, y = 높이(바닥 0)
// 장소 7곳: 베란다 · 거실 · 부엌 · 현관(복도) = 한 줄로 이어진 큰 공간 / 안방 · 작은방 · 화장실 = 문(W)으로 들어가는 방
// 가구는 VARCO 3D로 만든 모델을 정면에서 찍은 그림을 쓴다(sprites.json의 크기 그대로).

export const SCENES = {
  main: {
    width: 23.0,
    rooms: [
      { id: 'veranda', name: '베란다', x0: 0, x1: 3.0, floor: 'tile' },
      { id: 'living', name: '거실', x0: 3.0, x1: 12.0, floor: 'marble' },
      { id: 'kitchen', name: '부엌', x0: 12.0, x1: 18.5, floor: 'marble' },
      { id: 'entrance', name: '현관', x0: 18.5, x1: 23.0, floor: 'marble' },
    ],
    // 벽 장식: 창문 · 칸막이(문 없는 넓은 통로)
    windows: [{ x0: 0.3, x1: 2.7, y0: 0.9, y1: 2.3, kind: 'veranda' }, { x0: 5.2, x1: 7.0, y0: 1.0, y1: 2.0 }, { x0: 13.2, x1: 14.6, y0: 1.2, y1: 2.0 }],
    partitions: [{ x: 3.0, kind: 'glassdoor' }, { x: 12.0, kind: 'arch' }, { x: 18.5, kind: 'arch' }],
  },
  bedroom: { width: 7.0, rooms: [{ id: 'bedroom', name: '안방', x0: 0, x1: 7.0, floor: 'marble' }], windows: [{ x0: 1.6, x1: 3.2, y0: 1.1, y1: 2.0 }], partitions: [] },
  smallroom: { width: 5.6, rooms: [{ id: 'smallroom', name: '작은방', x0: 0, x1: 5.6, floor: 'marble' }], windows: [{ x0: 2.0, x1: 3.2, y0: 1.2, y1: 2.0 }], partitions: [] },
  bathroom: { width: 3.4, rooms: [{ id: 'bathroom', name: '화장실', x0: 0, x1: 3.4, floor: 'tile' }], windows: [], partitions: [] },
  // 집 밖: 담장으로 둘러싸인 마당(현관 고양이 문으로 나간다). 왼쪽 끝은 집 바깥벽.
  yard: { width: 14.0, outdoor: true, rooms: [{ id: 'yard', name: '마당', x0: 0, x1: 14.0, floor: 'grass' }], windows: [], partitions: [] },
};
// 마당 그림 요소(코드로 그림)
export const YARD = {
  house: { x1: 1.8 },                       // 집 바깥벽(왼쪽 끝 ~ x1)
  flowerbed: { x0: 2.2, x1: 3.6 },
  bench: { x0: 4.3, x1: 5.5, y: 0.45 },
  stonewall: { x0: 5.6, x1: 8.8, y: 1.3 },  // 올라가 걸을 수 있는 돌담
  stump: { x0: 9.3, x1: 9.7, y: 0.4 },
  tree: { x: 10.55 },
  neighborX: 5.95,                         // 이웃 고양이 앉는 자리(돌담 위)
  butterfly: { x0: 2.0, x1: 13.2, y0: 0.3, y1: 1.0 },
};

// 문: W로 오간다. from 장면의 x ↔ to 장면의 x
export const DOORS = [
  { id: 'd_bed', a: { scene: 'main', x: 11.75 }, b: { scene: 'bedroom', x: 0.6 }, name: '안방 문' },
  { id: 'd_small', a: { scene: 'main', x: 19.1 }, b: { scene: 'smallroom', x: 0.6 }, name: '작은방 문' },
  { id: 'd_bath', a: { scene: 'main', x: 20.1 }, b: { scene: 'bathroom', x: 0.6 }, name: '화장실 문' },
  { id: 'd_yard', kind: 'petdoor', a: { scene: 'main', x: 22.6 }, b: { scene: 'yard', x: 0.9 }, name: '고양이 문' },
];
export const FRONT_DOOR = { scene: 'main', x: 22.6 };

// 가구 그림 배치 (cx = 가운데 x)
export const FURNITURE = [
  // 베란다
  { scene: 'main', sprite: 'laundry_basket', cx: 0.6 },
  { scene: 'main', sprite: 'plant', cx: 2.55, scale: 0.85 },
  // 거실
  { scene: 'main', sprite: 'cat_tower', cx: 3.8 },
  { scene: 'main', sprite: 'cardboard_box', cx: 4.75 },
  { scene: 'main', sprite: 'floor_cushion', cx: 5.7 },
  { scene: 'main', sprite: 'tv_cabinet', cx: 7.7 },
  { scene: 'main', sprite: 'bookshelf', cx: 9.0 },
  { scene: 'main', sprite: 'sofa', cx: 10.6 },
  { scene: 'main', sprite: 'floor_lamp', cx: 11.75, scale: 0.95, back: true },
  // 부엌
  { scene: 'main', sprite: 'food_bowl', cx: 12.45 },
  { scene: 'main', sprite: 'dining_table', cx: 13.85 },
  { scene: 'main', sprite: 'dining_chair', cx: 13.05 },
  { scene: 'main', sprite: 'dining_chair', cx: 14.65 },
  { scene: 'main', sprite: 'kitchen_counter', cx: 15.95 },
  { scene: 'main', sprite: 'fridge', cx: 17.55 },
  // 현관
  { scene: 'main', sprite: 'shoe_cabinet', cx: 21.6 },
  // 안방
  { scene: 'bedroom', sprite: 'cat_bed', cx: 1.2 },
  { scene: 'bedroom', sprite: 'bed', cx: 2.6 },
  { scene: 'bedroom', sprite: 'floor_lamp', cx: 3.95, scale: 0.8, back: true },
  { scene: 'bedroom', sprite: 'vanity', cx: 4.65 },
  { scene: 'bedroom', sprite: 'wardrobe', cx: 6.05 },
  // 작은방
  { scene: 'smallroom', sprite: 'desk_chair', cx: 1.55 },
  { scene: 'smallroom', sprite: 'desk', cx: 2.55 },
  { scene: 'smallroom', sprite: 'plant', cx: 5.0, scale: 0.9 },
];

// 직접 그리는 소품(가구 모델이 없는 것): 선반 · 세면대 · 발판 · 낮은 신발 받침 · 커튼 · 러그
export const PROPS = [
  { scene: 'main', kind: 'curtain', x0: 2.85, x1: 3.35 },
  { scene: 'main', kind: 'rug', x0: 5.0, x1: 6.7 },
  { scene: 'main', kind: 'shoerack', x0: 20.55, x1: 21.05, y: 0.3 },
  { scene: 'main', kind: 'mat', x0: 22.0, x1: 22.95 },
  { scene: 'main', kind: 'frontdoor', x: 22.6 },
  { scene: 'smallroom', kind: 'shelf', x0: 3.45, x1: 4.45, y: 1.55 },
  { scene: 'bathroom', kind: 'stool', x0: 1.05, x1: 1.45, y: 0.32 },
  { scene: 'bathroom', kind: 'sink', x0: 1.6, x1: 2.6, y: 0.85 },
  { scene: 'bathroom', kind: 'tub', x0: 2.7, x1: 3.4 },
];

// 오를 자리. level: 0 바닥 · 1 낮은 곳 · 2 중간 · 3 높은 곳
// tags: soft 푹신 / sun:<키> 햇볕 칸 / seat:<sofa|desk|bed> 집사 자리 / laptop / window / hide:<키> / inspect:<발견>
export const SPOTS = [
  // 바닥(장면마다 하나 — 방은 x로 가른다)
  { id: 'floor_main', scene: 'main', x0: 0.15, x1: 22.85, y: 0, level: 0, name: '바닥' },
  { id: 'floor_bedroom', scene: 'bedroom', x0: 0.15, x1: 6.85, y: 0, level: 0, name: '안방 바닥' },
  { id: 'floor_smallroom', scene: 'smallroom', x0: 0.15, x1: 5.45, y: 0, level: 0, name: '작은방 바닥' },
  { id: 'floor_bathroom', scene: 'bathroom', x0: 0.15, x1: 2.65, y: 0, level: 0, name: '화장실 바닥' },
  { id: 'floor_yard', scene: 'yard', x0: 0.5, x1: 13.6, y: 0, level: 0, name: '마당 잔디' },
  // 마당
  { id: 'bench', scene: 'yard', x0: 4.3, x1: 5.5, y: 0.45, level: 1, name: '나무 벤치', tags: ['sun:yard'] },
  { id: 'stonewall', scene: 'yard', x0: 5.6, x1: 8.8, y: 1.3, level: 2, name: '돌담 위', tags: ['sun:yard', 'inspect:neighbor'] },
  { id: 'stump', scene: 'yard', x0: 9.3, x1: 9.7, y: 0.4, level: 1, name: '나무 그루터기' },
  { id: 'branch_low', scene: 'yard', x0: 9.75, x1: 10.4, y: 1.15, level: 2, name: '아랫가지' },
  { id: 'treetop', scene: 'yard', x0: 10.6, x1: 11.4, y: 1.95, level: 3, name: '나무 꼭대기', tags: ['treetop', 'inspect:nest'] },
  // 베란다
  { id: 'basket', scene: 'main', x0: 0.42, x1: 0.8, y: 0.43, level: 1, name: '빨래 바구니 뚜껑' },
  { id: 'sill', scene: 'main', x0: 1.0, x1: 2.2, y: 0.9, level: 2, name: '베란다 창틀', tags: ['window', 'inspect:bird'] },
  // 거실
  { id: 'tower_base', scene: 'main', x0: 3.62, x1: 4.02, y: 0.46, level: 1, name: '캣타워 집 지붕', tags: ['soft'] },
  { id: 'tower_right', scene: 'main', x0: 4.0, x1: 4.33, y: 0.79, level: 2, name: '캣타워 오른쪽 판', tags: ['soft'] },
  { id: 'tower_left', scene: 'main', x0: 3.25, x1: 3.6, y: 1.07, level: 2, name: '캣타워 왼쪽 판', tags: ['soft'] },
  { id: 'tower_top', scene: 'main', x0: 3.58, x1: 4.0, y: 1.49, level: 3, name: '캣타워 꼭대기', tags: ['soft'] },
  { id: 'cushion', scene: 'main', x0: 5.42, x1: 5.98, y: 0.23, level: 1, name: '분홍 쿠션', tags: ['soft', 'sun:rug'] },
  { id: 'tv_left', scene: 'main', x0: 6.95, x1: 7.2, y: 0.47, level: 1, name: 'TV장 왼쪽' },
  { id: 'tv_right', scene: 'main', x0: 8.2, x1: 8.45, y: 0.47, level: 1, name: 'TV장 오른쪽' },
  { id: 'shelf_mid', scene: 'main', x0: 8.62, x1: 9.38, y: 0.98, level: 2, name: '책장 가운데 칸' },
  { id: 'shelf_top', scene: 'main', x0: 8.55, x1: 9.45, y: 1.80, level: 3, name: '책장 꼭대기', tags: ['inspect:photo'] },
  { id: 'sofa_seat', scene: 'main', x0: 9.8, x1: 11.4, y: 0.49, level: 1, name: '소파', tags: ['soft', 'sun:sofa', 'seat:sofa'] },
  { id: 'sofa_back', scene: 'main', x0: 9.9, x1: 11.3, y: 0.93, level: 2, name: '소파 등받이', tags: ['soft'] },
  // 부엌
  { id: 'chair1', scene: 'main', x0: 12.85, x1: 13.25, y: 0.52, level: 1, name: '식탁 의자', tags: ['soft'] },
  { id: 'chair2', scene: 'main', x0: 14.45, x1: 14.85, y: 0.52, level: 1, name: '식탁 의자', tags: ['soft'] },
  { id: 'table', scene: 'main', x0: 13.2, x1: 14.5, y: 0.79, level: 2, name: '식탁' },
  { id: 'counter', scene: 'main', x0: 15.0, x1: 16.9, y: 0.82, level: 2, name: '조리대' },
  { id: 'fridge_top', scene: 'main', x0: 17.1, x1: 18.0, y: 1.80, level: 3, name: '냉장고 위', tags: ['inspect:dust'] },
  // 현관
  { id: 'shoerack', scene: 'main', x0: 20.55, x1: 21.05, y: 0.30, level: 1, name: '신발장 아랫단' },
  { id: 'shoe_top', scene: 'main', x0: 21.12, x1: 22.08, y: 0.92, level: 2, name: '신발장 위' },
  // 안방
  { id: 'catbed', scene: 'bedroom', x0: 0.98, x1: 1.42, y: 0.14, level: 1, name: '고양이 방석', tags: ['soft'] },
  { id: 'bed', scene: 'bedroom', x0: 1.7, x1: 3.5, y: 0.70, level: 1, name: '침대', tags: ['soft', 'sun:bed', 'seat:bed'] },
  { id: 'vanity', scene: 'bedroom', x0: 4.3, x1: 5.0, y: 0.63, level: 2, name: '화장대', tags: ['inspect:mirror'] },
  { id: 'wardrobe', scene: 'bedroom', x0: 5.55, x1: 6.55, y: 1.95, level: 3, name: '옷장 위', tags: ['inspect:oldbox'] },
  // 작은방
  { id: 'deskchair', scene: 'smallroom', x0: 1.3, x1: 1.8, y: 0.52, level: 1, name: '책상 의자', tags: ['soft', 'seat:desk'] },
  { id: 'desk', scene: 'smallroom', x0: 2.0, x1: 3.1, y: 0.77, level: 2, name: '책상', tags: ['sun:desk', 'laptop'] },
  { id: 'wallshelf', scene: 'smallroom', x0: 3.45, x1: 4.45, y: 1.55, level: 3, name: '벽 선반' },
  // 화장실
  { id: 'stool', scene: 'bathroom', x0: 1.05, x1: 1.45, y: 0.32, level: 1, name: '발판' },
  { id: 'sink', scene: 'bathroom', x0: 1.6, x1: 2.6, y: 0.85, level: 2, name: '세면대' },
];

// 바닥 위의 특별한 구역(햇볕 · 숨기 · 살펴보기 · 밥그릇 · 털실)
export const ZONES = [
  { scene: 'main', x0: 0.2, x1: 2.9, kind: 'sun', key: 'veranda' },
  { scene: 'main', x0: 5.0, x1: 6.7, kind: 'sun', key: 'rug', soft: true },
  { scene: 'main', x0: 0.4, x1: 0.85, kind: 'hide', key: 'basket', name: '빨래 바구니 속' },
  { scene: 'main', x0: 2.9, x1: 3.35, kind: 'hide', key: 'curtain', name: '커튼 뒤' },
  { scene: 'main', x0: 4.5, x1: 5.0, kind: 'hide', key: 'box', name: '택배 상자 속', inspect: 'parcel' },
  { scene: 'main', x0: 9.9, x1: 11.3, kind: 'hide', key: 'sofa', name: '소파 밑' },
  { scene: 'main', x0: 12.3, x1: 12.65, kind: 'bowl' },
  { scene: 'main', x0: 22.0, x1: 22.9, kind: 'inspect', id: 'shoes' },
  { scene: 'main', x0: 6.3, x1: 6.7, kind: 'yarn' },
  { scene: 'bedroom', x0: 1.8, x1: 3.4, kind: 'hide', key: 'blanket', name: '이불 속', onSpot: 'bed' },
  // 마당: 낮엔 어디나 햇볕
  { scene: 'yard', x0: 0.5, x1: 13.6, kind: 'sun', key: 'yard' },
  { scene: 'yard', x0: 2.2, x1: 3.6, kind: 'hide', key: 'flowers', name: '꽃덤불 속', inspect: 'flowers' },
  { scene: 'yard', x0: 4.4, x1: 5.4, kind: 'hide', key: 'bench', name: '벤치 밑' },
];
// 장난감: 쥐 인형(물고 다니기) — 처음 놓인 자리
export const TOYS = [{ id: 'mouse', scene: 'main', x: 4.35 }];

// 떨어뜨릴 물건: 놓인 자리와 x (가장자리에 가까울수록 톡 한 번에 떨어짐)
export const ITEMS = [
  { id: 'book', spot: 'shelf_mid', x: 9.22 },
  { id: 'cup', spot: 'table', x: 13.5 },
  { id: 'toothbrush', spot: 'sink', x: 2.4 },
  { id: 'pinecone', spot: 'stonewall', x: 8.6 },
  { id: 'remote', spot: 'tv_right', x: 8.3 },
  { id: 'tissue', spot: 'table', x: 14.25 },
  { id: 'cap', spot: 'counter', x: 15.25 },
  { id: 'lipbalm', spot: 'vanity', x: 4.45 },
  { id: 'hairtie', spot: 'vanity', x: 4.85 },
  { id: 'socks', spot: 'bed', x: 3.3 },
  { id: 'pen', spot: 'desk', x: 2.95 },
  { id: 'keyring', spot: 'shoe_top', x: 21.9 },
];

// 집사 자리 이름 → 장면 · x · 방
export const BUTLER_SPOTS = {
  bed: { scene: 'bedroom', x: 2.4, room: 'bedroom' },
  bath: { scene: 'bathroom', x: 2.2, room: 'bathroom' },
  kitchen: { scene: 'main', x: 16.0, room: 'kitchen' },
  dress: { scene: 'bedroom', x: 5.4, room: 'bedroom' },
  door: { scene: 'main', x: 22.3, room: 'entrance' },
  away: { scene: null, x: 0, room: null },
  sofa: { scene: 'main', x: 10.9, room: 'living' },
  desk: { scene: 'smallroom', x: 1.55, room: 'smallroom' },
};
export const LOC_ROOMS = Object.fromEntries(Object.entries(BUTLER_SPOTS).map(([k, v]) => [k, v.room]));
export const START = { scene: 'bedroom', x: 2.0, spot: 'bed' };
