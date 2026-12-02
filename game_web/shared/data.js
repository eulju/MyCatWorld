// 미룡이의 하루 — 게임 속 글 · 표 (기획서 2-7 ~ 2-10, 4절)
// 글은 모두 여기 모아 둔다(나중에 영어판을 만들 때 이 파일만 바꾸면 된다).

// 오늘의 소원 8개 — 세 묶음(쉼 · 놀이 · 집사)에서 하나씩 뽑는다
export const WISHES = {
  w1: { group: 'rest', text: '따뜻한 데서 자고 싶어', hintA: '햇볕 자리에서 낮잠 30분 이어서', hintB: '집사 곁에서 낮잠 20분', icon: '☀' },
  w2: { group: 'rest', text: '꼭꼭 숨고 싶어', hintA: '숨을 자리에 30분 머물기', hintB: '집사가 있을 때 숨어서 찾아다니게 하기', icon: '📦' },
  w3: { group: 'play', text: '높은 데서 내려다볼래', hintA: '서로 다른 가장 높은 자리 2곳 오르기', hintB: '가장 높은 곳에서 같은 방 집사를 10분 내려다보기', icon: '⛰' },
  w4: { group: 'play', text: '뭔가 떨어뜨리고 싶어', hintA: '서로 다른 물건 3개 떨어뜨리기', hintB: '집사가 보는 앞에서 1개 떨어뜨리기', icon: '✋' },
  w5: { group: 'play', text: '사냥 놀이 하고 싶어', hintA: '털실 공을 5번 쳐서 굴리기', hintB: '창가에서 새 구경 30분', icon: '🧶' },
  w6: { group: 'butler', text: '집사 마중할래', hintA: '18:00~18:30에 현관에서 기다리기', hintB: '08:30~08:40에 현관에서 배웅', icon: '🚪' },
  w7: { group: 'butler', text: '집사 일 방해할래', hintA: '노트북 하는 집사의 노트북 위에 눕기', hintB: '집사가 앉기 전에 그 자리에 먼저 눕기', icon: '💻' },
  w8: { group: 'butler', text: '쓰다듬 받고 싶어', hintA: '비벼서 쓰다듬 3번 받기', hintB: '야옹으로 집사를 부르고, 오면 발라당', icon: '🤚' },
  w9: { group: 'play', text: '바깥 구경 갈래', hintA: '마당 나무 꼭대기에 오르기', hintB: '마당에서 나비 3번 쫓기', icon: '🌳' },
  w10: { group: 'play', text: '장난감 갖고 놀래', hintA: '쥐 인형을 물어다 집사에게 주기(집사가 던져 줌)', hintB: '굴러가는 털실 공을 쫓아가 3번 덮치기', icon: '🐭' },
};
export const WISH_GROUPS = { rest: ['w1', 'w2'], play: ['w3', 'w4', 'w5', 'w9', 'w10'], butler: ['w6', 'w7', 'w8'] };

// 살펴볼 것 15개 = 집 안 물건 8 + 마당 3 + 집사 관찰 4
export const DISCOVERIES = {
  mouse_toy: { name: '잃어버린 장난감 쥐', where: '소파 밑(숨어 있을 때만)', line: '찾았다! 내 쥐돌이.' },
  dust:      { name: '먼지 뭉치', where: '냉장고 위', line: '에취. 여긴 아무도 안 닦았네.' },
  oldbox:    { name: '옛날 상자', where: '옷장 위', line: '오래된 냄새… 집사 어릴 때 건가?' },
  photo:     { name: '액자 속 사진', where: '책장 꼭대기', line: '이건… 아기 때 나잖아?' },
  parcel:    { name: '택배 상자 냄새', where: '거실', line: '바깥 세상 냄새가 나.' },
  bird:      { name: '창밖 새', where: '창가(10~11시 · 15~16시)', line: '짹짹이다! 깍깍깍…' },
  shoes:     { name: '집사 신발 냄새', where: '현관', line: '집사 발 냄새. 흥, 싫지 않아.' },
  mirror:    { name: '거울 속 고양이', where: '화장대', line: '누구냐 넌. …아, 나구나.' },
  flowers:   { name: '화단 꽃 냄새', where: '마당 화단', line: '킁… 간질간질한 냄새. 에취!' },
  nest:      { name: '나무 위 새 둥지', where: '마당 나무 꼭대기', line: '비었네. 다음엔 꼭 누가 살았으면.' },
  neighbor:  { name: '담장 위 이웃 고양이', where: '마당 담장(13~17시)', line: '노란 녀석… 여긴 내 마당이야!' },
  obs_breakfast: { name: '아침밥 먹는 집사', where: '부엌 07:30~08:00', line: '집사 밥은 왜 내 밥이랑 달라?' },
  obs_dress:     { name: '옷 입는 집사', where: '안방 08:00~08:40', line: '그 옷 말고 털옷을 입어.' },
  obs_cook:      { name: '요리하는 집사', where: '부엌 18:40~19:30', line: '냄새는 좋은데 나눠 줄 생각은 없구나.' },
  obs_laptop:    { name: '노트북 하는 집사', where: '작은방 20:30~21:30', line: '그 네모가 나보다 좋아?' },
};

// 떨어뜨릴 물건(깨지지 않는 것만) — E로 톡톡 밀어서 가장자리 밖으로
export const DROP_ITEMS = {
  remote:   { name: '리모컨', sound: 'tok' },
  tissue:   { name: '휴지 곽', sound: 'tok' },
  cap:      { name: '병뚜껑', sound: 'roll' },
  lipbalm:  { name: '립밤', sound: 'roll' },
  hairtie:  { name: '머리끈', sound: 'tok' },
  socks:    { name: '양말', sound: 'soft' },
  pen:      { name: '볼펜', sound: 'roll' },
  keyring:  { name: '열쇠고리', sound: 'tok' },
  book:     { name: '수첩', sound: 'soft' },
  cup:      { name: '플라스틱 컵', sound: 'tok' },
  toothbrush: { name: '칫솔', sound: 'tok' },
  pinecone: { name: '솔방울', sound: 'roll' },
};

// 집사 일과표(2-7). loc = 집사가 있는 '자리 이름'(배치 파일에서 위치로 바꾼다)
export const BUTLER_SCHEDULE = [
  { t: 7 * 60,        loc: 'bed',      act: 'wake',      say: '으음… 미룡아 잘 잤어?' },
  { t: 7 * 60 + 10,   loc: 'bath',     act: 'wash' },
  { t: 7 * 60 + 30,   loc: 'kitchen',  act: 'breakfast', feed: true, say: '미룡이 밥 먹자~', observe: 'obs_breakfast', until: 8 * 60 },
  { t: 8 * 60,        loc: 'dress',    act: 'dress',     observe: 'obs_dress', until: 8 * 60 + 40 },
  { t: 8 * 60 + 40,   loc: 'door',     act: 'leave',     say: '다녀올게, 미룡아!' },
  { t: 8 * 60 + 41,   loc: 'away',     act: 'away' },
  { t: 18 * 60 + 30,  loc: 'door',     act: 'return',    say: '다녀왔어, 미룡아!' },
  { t: 18 * 60 + 40,  loc: 'kitchen',  act: 'cook',      feed: true, say: '저녁 먹자~', observe: 'obs_cook', until: 19 * 60 + 30 },
  { t: 19 * 60 + 30,  loc: 'sofa',     act: 'rest',      seat: 'sofa' },
  { t: 20 * 60 + 30,  loc: 'desk',     act: 'laptop',    seat: 'desk', observe: 'obs_laptop', until: 21 * 60 + 30 },
  { t: 21 * 60 + 30,  loc: 'bath',     act: 'wash' },
  { t: 22 * 60,       loc: 'bed',      act: 'phone',     seat: 'bed' },
  { t: 23 * 60,       loc: 'bed',      act: 'sleep',     seat: 'bed', say: '잘 자, 미룡아…' },
];

// 햇볕 자리(2-6) — 시각(분) 범위. 2D판은 베란다, 3D판은 거실 창가
export const SUNBEAMS_2D = [
  { key: 'bed',      from: 7 * 60,  to: 10 * 60 },
  { key: 'veranda',  from: 9 * 60,  to: 15 * 60 },
  { key: 'rug',      from: 10 * 60, to: 13 * 60 },
  { key: 'sofa',     from: 13 * 60, to: 16 * 60 },
  { key: 'desk',     from: 15 * 60, to: 18 * 60 },
  { key: 'yard',     from: 8 * 60,  to: 17 * 60 },
];
export const SUNBEAMS_3D = [
  { key: 'bed',      from: 7 * 60,  to: 10 * 60 },
  { key: 'window',   from: 9 * 60,  to: 15 * 60 },
  { key: 'rug',      from: 10 * 60, to: 13 * 60 },
  { key: 'sofa',     from: 13 * 60, to: 16 * 60 },
  { key: 'desk',     from: 15 * 60, to: 18 * 60 },
];
export const BIRD_HOURS = [[10 * 60, 11 * 60], [15 * 60, 16 * 60]];
export const NEIGHBOR_HOURS = [13 * 60, 17 * 60];   // 이웃 고양이가 담장에 앉아 있는 때
export const BUTTERFLY_HOURS = [9 * 60, 17 * 60];   // 마당에 나비가 나오는 때

// 미룡이 한마디 · 상황 풍선 (말투: 장난스럽고 새침한 어린 고양이 — 최종 글은 '미룡세상' 말투로 다듬을 것)
export const LINES = {
  morning: '오늘은 뭘 하고 놀까…',
  dayStart: '이제 이 집은 내 거야.',
  sleepy: '하암…',
  napBonusSun: '따끈따끈…',
  napBonusSoft: '푹신푹신…',
  napBonusButler: '집사 냄새…',
  butlerSoon: '곧 집사 올 시간!',
  noEcho: '야옹…(아무도 없네)',
  tooHigh: '너무 졸려서 못 올라가…',
  bedtimeAsk: '여기서 잘까?',
  passout: 'ZZZ…(꾸벅)',
  alreadyDown: '이건 이미 바닥에 있어.',
  bowlEmpty: '밥그릇이 비었어.',
  ate: '냠냠… 배부르다.',
  outside: '바깥 공기다! 킁킁.',
  noNeighbor: '아무도 없네… 노란 녀석은 오후에 오던데.',
  nudge: ['톡.', '톡톡.', '…(집사 쪽을 슬쩍 본다)'],
  pickToy: '앙! 내 쥐돌이.',
  dropToy: '퉤.',
  pounce: '잡았다!',
  butterflyMiss: '앗, 날아갔다…',
  diaryEnd: { 0: '흥, 오늘은 좀 게을렀어. 내일은 더 해 줄게.', 1: '흥, 오늘은 좀 게을렀어. 내일은 더 해 줄게.', 2: '나쁘지 않은 하루였어. 집사도 나쁘지 않았고.', 3: '완벽한 하루! 흥, 오늘도 내가 이겼어.' },
};
export const BUTLER_LINES = {
  pet: '미룡이 착하다~',
  pickup: '미룡아~! (웃으며 주워 제자리에)',
  come: '응? 왜 불렀어~',
  snack: '배고파? 간식 하나만이다~',
  search: '미룡아, 어디 있어?',
  found: '여기 있었네!',
  sitBeside: '(옆에 살짝 앉는다)',
  scoot: '비켜 줄래? …아니야, 그냥 있어.',
  greet: '마중 나왔어? 다녀왔어, 미룡아!',
  farewell: '배웅해 주는 거야? 다녀올게!',
  laptop: '미룡아… 거긴 일하는 데야. (웃음)',
  asleep: '(쿨쿨…) 손만 꼼지락',
  fetch: '갖다 준 거야? 자, 간다~!',
  outside: '미룡아, 마당에 나가 있었어?',
};
