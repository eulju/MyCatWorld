// 미룡이의 하루 — 규칙 엔진 (화면 방식과 상관없음: 2D판 · 3D판 · Unity가 같은 규칙을 쓴다)
// 화면 쪽은 매 프레임 update(dt, ctx)를 부르고, 행동이 생기면 swat()/meow() 같은 함수를 부른다.
// 엔진은 events 배열에 '보여 줄 일'(풍선 · 소리 · 발도장 · 집사 행동)을 쌓고, 화면이 꺼내 쓴다.
import { TUNING } from './tuning.js';
import { WISHES, WISH_GROUPS, DISCOVERIES, DROP_ITEMS, BUTLER_SCHEDULE, BIRD_HOURS, NEIGHBOR_HOURS, BUTTERFLY_HOURS, LINES, BUTLER_LINES } from './data.js';

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length) % arr.length];
const inRange = (t, a, b) => t >= a && t < b;

export function fmtTime(min) {
  const h = Math.floor(min / 60) % 24, m = Math.floor(min % 60);
  const ap = h < 12 ? '오전' : '오후';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${ap} ${hh}:${String(m).padStart(2, '0')}`;
}
export function partOfDay(min) {
  if (min < 9 * 60) return { key: 'morning', name: '아침' };
  if (min < 18 * 60 + 30) return { key: 'day', name: '낮' };
  if (min < 22 * 60) return { key: 'evening', name: '저녁' };
  return { key: 'night', name: '밤' };
}

export class MiryongDay {
  /**
   * @param {object} o
   * @param {Array} o.sunbeams  햇볕 표(SUNBEAMS_2D/3D)
   * @param {object} o.locRooms 집사 자리 이름 → 방 이름(없으면 null = 화면 밖)
   * @param {string} o.entranceRoom 현관 방 이름
   */
  constructor(o) {
    this.T = Object.assign({}, TUNING, o.tuning || {});
    this.rng = o.rng || Math.random;
    this.sunbeams = o.sunbeams;
    this.locRooms = o.locRooms;
    this.entranceRoom = o.entranceRoom || 'entrance';
    const d = o.date || new Date();
    this.dateLabel = `${d.getMonth() + 1}월 ${d.getDate()}일`;
    this.reset();
  }

  reset() {
    const T = this.T;
    this.t = T.dayStart;
    this.real = 0;
    this.energy = T.energyStart;
    this.ended = false;
    this.paused = false;
    this.asking = false;
    this.events = [];
    // 오늘의 소원 3개(묶음마다 하나)
    this.wishes = ['rest', 'play', 'butler'].map(g => ({ id: pick(WISH_GROUPS[g], this.rng), a: false, b: false, done: false }));
    this.found = new Set();
    this.dropped = new Set();         // 바닥에 떨어진 물건
    this.pickedUp = new Set();        // 집사가 주워 간 물건(오늘 끝)
    this.cat = { asleep: false, lying: false, hidden: false, passout: 0, roomPrev: null, spotPrev: null };
    this.c = { sunNap: 0, butlerNap: 0, hideRun: 0, lookDown: 0, bird: 0, yarn: 0, pets: 0, top: new Set(), obs: {}, hideSearch: 0, searched: 0, sofaHide: 0, butterfly: 0, pounce: 0 };
    this.wentOut = false;             // 오늘 마당에 나가 봤나
    this.cool = { rub: -99, meow: -99 };
    this.come = null;                 // 야옹으로 부른 집사가 오는 중 {until}
    this.bowlFull = false;
    this.snackGiven = false;
    this.lastEntry = -1;
    this.sleepySaid = false;
    this.soonSaid = false;
    this.seatEvt = {};
    this.lastSpotName = '';
    this.ctx = { room: null, spot: null };
    this.emit({ type: 'wishes', wishes: this.wishList() });
    this.emit({ type: 'bubble', who: 'cat', text: LINES.morning, sec: 3 });
    this.emit({ type: 'anim', name: 'stretch' });
  }

  emit(e) { this.events.push(e); }
  drain() { const e = this.events; this.events = []; return e; }

  // ---------- 상태 읽기
  wishList() {
    return this.wishes.map(w => Object.assign({ id: w.id }, WISHES[w.id], { a: w.a, b: w.b, done: w.done }));
  }
  wishActive(id) { const w = this.wishes.find(x => x.id === id); return w && !w.done ? w : null; }
  hasWish(id) { return this.wishes.some(x => x.id === id); }

  butler() {
    let e = BUTLER_SCHEDULE[0];
    for (const s of BUTLER_SCHEDULE) if (this.t >= s.t) e = s;
    const home = e.loc !== 'away';
    const awake = e.act !== 'sleep';
    let room = this.locRooms[e.loc] ?? null;
    let loc = e.loc;
    if (this.come && this.real < this.come.until && home && awake) { room = this.ctx.room; loc = 'cat'; }
    return { loc, act: e.act, home, awake, room, seat: e.seat || null, entry: e };
  }
  butlerSees() {
    const b = this.butler();
    return b.home && b.awake && b.room && b.room === this.ctx.room;
  }
  sleepy() { return this.energy <= this.T.sleepyAt; }
  speedMul() { return this.sleepy() ? this.T.sleepySpeedMul : 1; }
  canClimbTo(level) { return !(this.sleepy() && level >= 2); }
  activeSun() { return this.sunbeams.filter(s => inRange(this.t, s.from, s.to)).map(s => s.key); }
  birdsNow() { return BIRD_HOURS.some(([a, b]) => inRange(this.t, a, b)); }
  neighborNow() { return inRange(this.t, NEIGHBOR_HOURS[0], NEIGHBOR_HOURS[1]); }
  butterfliesNow() { return inRange(this.t, BUTTERFLY_HOURS[0], BUTTERFLY_HOURS[1]); }
  timeLabel() { return fmtTime(this.t); }
  part() { return partOfDay(this.t); }

  // ---------- 매 프레임
  /** ctx: { room, spot:{id,name,level,tags:Set}, sunKey, soft, nearButler, moving, running } */
  update(dt, ctx) {
    if (this.ended || !(dt > 0)) return;
    this.ctx = ctx;
    this.real += dt;
    if (this.paused || this.asking) return;
    const T = this.T, cat = this.cat;
    const fast = cat.asleep || cat.passout > 0;
    const dMin = dt * (60 / T.secPerHour) * (fast ? T.napSpeed : 1);
    const t0 = this.t;
    this.t = Math.min(T.dayEnd, this.t + dMin);
    this.crossSchedule(t0, this.t);

    // 기운
    if (cat.passout > 0) {
      cat.passout -= dMin;
      if (cat.passout <= 0) { cat.passout = 0; this.energy = Math.min(100, this.energy + T.passoutRecover); cat.asleep = false; cat.lying = false; this.emit({ type: 'wake' }); }
    } else if (cat.asleep) {
      const bonus = this.napBonus(ctx);
      this.energy = Math.min(100, this.energy + T.napRecoverPerHour * (1 + bonus.sum) * dMin / 60);
      if (this.energy >= 100) this.wake('full');
    } else {
      this.energy -= T.energyDecayPerHour * dMin / 60;
      if (ctx.running && ctx.moving) this.energy -= T.runEnergyPerSec * dt;
      if (cat.lying && this.energy <= T.napAllowedAt) this.fallAsleep(ctx);
      if (this.energy <= 0) {
        this.energy = 0; cat.passout = T.passoutMinutes; cat.asleep = true; cat.lying = true; cat.hidden = false;
        this.emit({ type: 'passout' }); this.emit({ type: 'bubble', who: 'cat', text: LINES.passout, sec: 2 });
      }
    }
    this.energy = Math.max(0, Math.min(100, this.energy));
    if (this.sleepy() && !this.sleepySaid && !cat.asleep) { this.sleepySaid = true; this.emit({ type: 'bubble', who: 'cat', text: LINES.sleepy, sec: 2 }); this.emit({ type: 'sfx', name: 'yawn' }); }
    if (!this.sleepy()) this.sleepySaid = false;

    this.trackWishes(ctx, dMin);
    if (ctx.spot) this.lastSpotName = ctx.spot.name || this.lastSpotName;
    if (this.t >= T.dayEnd) this.endDay('midnight');
  }

  napBonus(ctx) {
    const T = this.T; const b = this.butler();
    const sun = ctx.sunKey && this.activeSun().includes(ctx.sunKey);
    const soft = !!ctx.soft;
    const near = !!ctx.nearButler && b.home && (b.seat || b.act === 'sleep');
    return { sun, soft, near, sum: (soft ? T.bonusSoft : 0) + (sun ? T.bonusSun : 0) + (near ? T.bonusButler : 0) };
  }

  crossSchedule(t0, t1) {
    for (let i = 0; i < BUTLER_SCHEDULE.length; i++) {
      const e = BUTLER_SCHEDULE[i];
      if (e.t > t0 && e.t <= t1 || (i === 0 && this.lastEntry < 0)) {
        this.lastEntry = i;
        if (e.say) this.emit({ type: 'bubble', who: 'butler', text: e.say, sec: 3 });
        this.emit({ type: 'butlerMove', loc: e.loc, act: e.act });
        if (e.feed) { this.bowlFull = true; this.emit({ type: 'bowl', full: true }); }
        if (e.act === 'leave') this.onLeave();
        if (e.act === 'return') this.onReturn();
        if (e.seat) this.onSeatStart(e);
      }
    }
    // 17:50 마중 알림
    if (!this.soonSaid && t0 < 17 * 60 + 50 && t1 >= 17 * 60 + 50 && this.wishActive('w6')) {
      this.soonSaid = true; this.emit({ type: 'bubble', who: 'cat', text: LINES.butlerSoon, sec: 3 });
    }
  }

  onLeave() {
    if (this.ctx.room === this.entranceRoom && !this.cat.asleep) {
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.farewell, sec: 3 });
      this.emit({ type: 'butlerAct', act: 'pet' }); this.emit({ type: 'sfx', name: 'purr' });
      this.completeWish('w6', 'b');
    }
    this.emit({ type: 'sfx', name: 'door' });
    this.emit({ type: 'bubble', who: 'cat', text: LINES.dayStart, sec: 3, delay: 2.5 });
  }
  onReturn() {
    this.emit({ type: 'sfx', name: 'door' });
    if (this.cat.asleep && this.cat.passout <= 0) {
      this.wake('door'); // "다녀왔어" 소리에 깸 → 마중은 실패지만 집사가 와서 쓰다듬어 준다
      this.come = { until: this.real + 20 };
      this.emit({ type: 'butlerAct', act: 'come' }); this.emit({ type: 'butlerAct', act: 'pet', delay: 3 });
      return;
    }
    if (this.ctx.room === 'yard') {
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.outside, sec: 3, delay: 2 });
      return;
    }
    if (this.ctx.room === this.entranceRoom) {
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.greet, sec: 3 });
      this.emit({ type: 'butlerAct', act: 'pet' }); this.emit({ type: 'sfx', name: 'trill' });
      this.completeWish('w6', 'a');
    }
  }
  onSeatStart(e) {
    const sp = this.ctx.spot;
    if (sp && this.cat.lying && sp.tags && sp.tags.has('seat:' + e.seat)) {
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.scoot, sec: 3 });
      this.emit({ type: 'butlerAct', act: 'sitBeside' });
      this.completeWish('w7', 'b');
    }
  }

  trackWishes(ctx, dMin) {
    const c = this.c, cat = this.cat, b = this.butler();
    const sp = ctx.spot; const tags = (sp && sp.tags) || new Set();
    const inSun = ctx.sunKey && this.activeSun().includes(ctx.sunKey);
    // ① 햇볕 낮잠 30분(이어서) / 집사 곁 낮잠 20분
    if (cat.asleep && cat.passout <= 0 && inSun) c.sunNap += dMin; else c.sunNap = 0;
    if (c.sunNap >= 30) this.completeWish('w1', 'a');
    const bn = this.napBonus(ctx);
    if (cat.asleep && cat.passout <= 0 && bn.near) c.butlerNap += dMin;
    if (c.butlerNap >= 20) this.completeWish('w1', 'b');
    // ② 숨기 30분(이어서) / 집사가 찾아다님
    if (cat.hidden) {
      c.hideRun += dMin;
      if (c.hideRun >= 30) this.completeWish('w2', 'a');
      if (tags.has('hide:sofa')) { c.sofaHide += dMin; if (c.sofaHide >= 1) this.discover('mouse_toy'); }
      if (b.home && b.awake && b.room && c.searched < 2) {
        c.hideSearch += dMin;
        if (c.hideSearch >= this.T.hideFindMinutes && !this.searching) {
          this.searching = true; c.searched++;
          this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.search, sec: 3 });
          this.emit({ type: 'butlerAct', act: 'search' });
          this.searchFoundAt = this.real + 6;
        }
      }
    } else { c.hideRun = 0; c.hideSearch = 0; c.sofaHide = 0; }
    if (this.searching && this.real >= this.searchFoundAt) {
      this.searching = false;
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.found, sec: 3 });
      this.emit({ type: 'butlerAct', act: 'found' });
      this.come = { until: this.real + 8 };
      this.completeWish('w2', 'b');
      if (cat.hidden) { cat.hidden = false; this.emit({ type: 'unhide' }); this.emit({ type: 'anim', name: 'shake' }); this.emit({ type: 'sfx', name: 'shake' }); }
    }
    // ③ 높이 3
    if (sp && sp.level === 3) {
      c.top.add(sp.id);
      if (c.top.size >= 2) this.completeWish('w3', 'a');
      if (this.butlerSees() && !cat.hidden) { c.lookDown += dMin; if (c.lookDown >= 10) this.completeWish('w3', 'b'); }
    }
    // ⑤ 새 구경
    if (tags.has('window') && this.birdsNow() && !cat.asleep) { c.bird += dMin; if (c.bird >= 30) this.completeWish('w5', 'b'); }
    // ⑨ 바깥 구경: 처음 나간 순간 한마디, 나무 꼭대기
    if (ctx.room === 'yard' && !this.wentOut) { this.wentOut = true; this.emit({ type: 'bubble', who: 'cat', text: LINES.outside, sec: 2.5 }); }
    if (tags.has('treetop')) this.completeWish('w9', 'a');
    // ⑦ 노트북 위에 눕기
    if (cat.lying && tags.has('laptop') && b.act === 'laptop' && b.home) {
      if (!this.seatEvt.laptop) { this.seatEvt.laptop = true; this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.laptop, sec: 3 }); }
      this.completeWish('w7', 'a');
    }
    // 집사 자리 차지 → 옆에 앉기(한 번)
    if (cat.lying && b.seat && tags.has('seat:' + b.seat) && b.home && !this.seatEvt[b.entry.t]) {
      this.seatEvt[b.entry.t] = true;
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.sitBeside, sec: 2 });
    }
    // 집사 관찰 4가지
    const e = b.entry;
    if (e.observe && this.t < e.until && b.home && ctx.room === this.locRooms[e.loc] && !cat.asleep && !cat.hidden) {
      c.obs[e.observe] = (c.obs[e.observe] || 0) + dMin;
      if (c.obs[e.observe] >= this.T.observeMinutes) this.discover(e.observe);
    }
  }

  completeWish(id, which) {
    const w = this.wishes.find(x => x.id === id);
    if (!w) return;
    if (w[which]) return;
    w[which] = true;
    if (!w.done) {
      w.done = true;
      this.emit({ type: 'stamp', id, which, text: WISHES[id].text });
      this.emit({ type: 'sfx', name: 'stamp' });
      if (this.wishes.every(x => x.done)) this.emit({ type: 'perfect' });
    } else {
      this.emit({ type: 'secret', id, which });   // 두 번째 풀이도 찾음
    }
  }
  discover(id) {
    if (this.found.has(id)) return false;
    this.found.add(id);
    this.emit({ type: 'discover', id, name: DISCOVERIES[id].name });
    this.emit({ type: 'bubble', who: 'cat', text: DISCOVERIES[id].line, sec: 3 });
    this.emit({ type: 'sfx', name: 'sparkle' });
    return true;
  }

  // ---------- 행동
  jumped() { this.energy -= this.T.jumpEnergy; this.emit({ type: 'sfx', name: 'land' }); }
  swat(itemId) {
    if (this.cat.asleep || this.cat.hidden) return null;
    if (this.dropped.has(itemId) || this.pickedUp.has(itemId)) { this.emit({ type: 'bubble', who: 'cat', text: LINES.alreadyDown, sec: 2 }); return null; }
    this.energy -= this.T.swatEnergy;
    this.dropped.add(itemId);
    const seen = this.butlerSees();
    this.emit({ type: 'sfx', name: DROP_ITEMS[itemId] ? DROP_ITEMS[itemId].sound : 'tok' });
    if (seen) {
      this.pickedUp.add(itemId);
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.pickup, sec: 3 });
      this.emit({ type: 'butlerAct', act: 'pickup', item: itemId });
      this.completeWish('w4', 'b');
    }
    if (this.dropped.size >= 3) this.completeWish('w4', 'a');
    return { item: itemId, pickedUp: seen };
  }
  swatYarn() {
    if (this.cat.asleep || this.cat.hidden) return;
    this.energy -= this.T.swatEnergy;
    this.c.yarn++;
    this.emit({ type: 'sfx', name: 'roll' });
    if (this.c.yarn >= 5) this.completeWish('w5', 'a');
  }
  /** 장난감: 굴러가는 털실 공 덮치기 */
  pounceYarn() {
    if (this.cat.asleep || this.cat.hidden) return;
    this.energy -= this.T.jumpEnergy;
    this.c.pounce++;
    this.emit({ type: 'bubble', who: 'cat', text: LINES.pounce, sec: 1.5 });
    this.emit({ type: 'sfx', name: 'land' });
    if (this.c.pounce >= 3) this.completeWish('w10', 'b');
  }
  /** 장난감: 쥐 인형을 집사에게 갖다주기 → 집사가 던져 준다. 집사가 없으면 false */
  giveToy() {
    const b = this.butler();
    if (this.cat.asleep || !(b.home && b.awake) || !this.ctx.nearButler) return false;
    this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.fetch, sec: 2.5 });
    this.emit({ type: 'butlerAct', act: 'throw' });
    this.emit({ type: 'heart' });
    this.completeWish('w10', 'a');
    return true;
  }
  /** 마당: 나비 쫓기(잡지는 못함) */
  chaseButterfly() {
    if (this.cat.asleep || this.cat.hidden) return;
    this.energy -= this.T.jumpEnergy;
    this.c.butterfly++;
    this.emit({ type: 'bubble', who: 'cat', text: LINES.butterflyMiss, sec: 1.6, delay: 0.5 });
    if (this.c.butterfly >= 3) this.completeWish('w9', 'b');
  }
  inspect(id) {
    if (id === 'bird' && !this.birdsNow()) { this.emit({ type: 'bubble', who: 'cat', text: '새가 없네… 나중에 다시 와 볼까?', sec: 2 }); return false; }
    if (id === 'neighbor' && !this.neighborNow()) { this.emit({ type: 'bubble', who: 'cat', text: LINES.noNeighbor, sec: 2.5 }); return false; }
    this.emit({ type: 'sfx', name: 'sniff' });
    return this.discover(id);
  }
  rub(target) {
    if (this.cat.asleep) return;
    if (target === 'butler') {
      const b = this.butler();
      if (!(b.home && b.awake)) return;
      if (this.real - this.cool.rub < this.T.rubCooldownSec) { this.emit({ type: 'sfx', name: 'purr' }); return; }
      this.cool.rub = this.real;
      this.c.pets++;
      this.emit({ type: 'butlerAct', act: 'pet' });
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.pet, sec: 2 });
      this.emit({ type: 'heart' }); this.emit({ type: 'sfx', name: 'purr' });
      if (this.c.pets >= 3) this.completeWish('w8', 'a');
    } else {
      this.emit({ type: 'sfx', name: 'purr' });
    }
  }
  meow() {
    if (this.cat.asleep) return;
    this.emit({ type: 'sfx', name: 'meow' });
    const b = this.butler();
    if (!b.home || !b.awake) { this.emit({ type: 'bubble', who: 'cat', text: LINES.noEcho, sec: 2 }); return; }
    if (this.real - this.cool.meow < this.T.meowCooldownSec) return;
    this.cool.meow = this.real;
    this.come = { until: this.real + 25, at: this.real };
    this.emit({ type: 'butlerAct', act: 'come' });
    this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.come, sec: 2 });
    const meals = [7 * 60 + 30, 18 * 60 + 40];
    if (!this.snackGiven && meals.some(m => inRange(this.t, m - 30, m))) {
      this.snackGiven = true; this.energy = Math.min(100, this.energy + this.T.snackEnergy);
      this.emit({ type: 'bubble', who: 'butler', text: BUTLER_LINES.snack, sec: 3, delay: 2 });
      this.emit({ type: 'sfx', name: 'eat', delay: 2 });
    }
  }
  /** Z 꾹: 그 자리에 눕기. 22시 이후면 '여기서 잘까?' */
  lie() {
    const cat = this.cat;
    if (cat.asleep || cat.hidden) return;
    cat.lying = true;
    this.emit({ type: 'anim', name: 'liedown' });
    if (this.t >= this.T.bedtimeFrom) { this.asking = true; this.emit({ type: 'askBed', text: LINES.bedtimeAsk }); return; }
    if (this.energy <= this.T.napAllowedAt) this.fallAsleep(this.ctx);
  }
  fallAsleep(ctx) {
    const cat = this.cat;
    cat.asleep = true; cat.lying = true;
    const bn = this.napBonus(ctx);
    this.emit({ type: 'sleep', bonus: bn });
    if (bn.sun) this.emit({ type: 'bubble', who: 'cat', text: LINES.napBonusSun, sec: 2 });
    else if (bn.near) this.emit({ type: 'bubble', who: 'cat', text: LINES.napBonusButler, sec: 2 });
    else if (bn.soft) this.emit({ type: 'bubble', who: 'cat', text: LINES.napBonusSoft, sec: 2 });
    this.emit({ type: 'sfx', name: 'purr' });
  }
  answerBed(yes) {
    this.asking = false;
    if (yes) this.endDay('bed');
  }
  /** Z 짧게: 발라당 */
  roll() {
    if (this.cat.asleep || this.cat.hidden) return;
    this.emit({ type: 'anim', name: 'roll' });
    if (this.come && this.real < this.come.until && this.ctx.nearButler) {
      this.emit({ type: 'butlerAct', act: 'pet' }); this.emit({ type: 'heart' }); this.emit({ type: 'sfx', name: 'purr' });
      this.completeWish('w8', 'b');
    }
  }
  wake(why) {
    const cat = this.cat;
    if (cat.passout > 0) return false;
    if (!cat.asleep && !cat.lying) return false;
    cat.asleep = false; cat.lying = false;
    this.emit({ type: 'wake', why });
    return true;
  }
  hide(spot) {
    if (this.cat.asleep) return;
    this.cat.hidden = true; this.cat.lying = false;
    this.emit({ type: 'hide', spot: spot && spot.id });
  }
  unhide() {
    if (!this.cat.hidden) return;
    this.cat.hidden = false;
    this.emit({ type: 'unhide' }); this.emit({ type: 'anim', name: 'shake' }); this.emit({ type: 'sfx', name: 'shake' });
  }
  eat() {
    if (!this.bowlFull) { this.emit({ type: 'bubble', who: 'cat', text: LINES.bowlEmpty, sec: 2 }); return false; }
    this.bowlFull = false;
    this.energy = Math.min(100, this.energy + this.T.mealEnergy);
    this.emit({ type: 'bowl', full: false });
    this.emit({ type: 'sfx', name: 'eat' });
    this.emit({ type: 'bubble', who: 'cat', text: LINES.ate, sec: 2 });
    return true;
  }

  endDay(why) {
    if (this.ended) return;
    this.ended = true;
    this.emit({ type: 'dayEnd', why, diary: this.diary() });
  }
  diary() {
    const n = this.wishes.filter(w => w.done).length;
    return {
      date: this.dateLabel,
      wishes: this.wishList(),
      found: [...this.found],
      all: Object.keys(DISCOVERIES).map(id => ({ id, name: DISCOVERIES[id].name, where: DISCOVERIES[id].where, got: this.found.has(id) })),
      scene: this.lastSpotName,
      line: LINES.diaryEnd[n],
      perfect: n === 3,
      count: n,
    };
  }
}
