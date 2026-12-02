// 미룡이의 하루 — 규칙 엔진(웹판 shared/engine.js를 C#으로 옮긴 것)
// 화면과 상관없는 순수 C# 클래스. GameDirector가 매 프레임 Update(dt, ctx)를 부른다.
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Miryong
{
    public class SpotInfo
    {
        public string id, name; public int level; public HashSet<string> tags = new HashSet<string>();
    }
    public struct CatContext
    {
        public string room; public SpotInfo spot; public string sunKey; public bool soft, nearButler, moving, running;
    }
    public class GameEvent
    {
        public string type, who, text, id, which, act, item, name, why; public float sec = 2.5f, delay;
        public override string ToString() => $"{type} {who} {text} {id}";
    }
    public class WishState { public string id; public bool a, b, done; }
    public class ButlerState { public string loc, act, room, seat; public bool home, awake; public ScheduleEntry entry; }

    public class MiryongDay
    {
        public readonly MiryongTuning T;
        readonly System.Random rng;
        readonly Dictionary<string, string> locRooms;
        readonly string entranceRoom;
        public string DateLabel;

        public float t, real, energy;
        public bool ended, paused, asking, bowlFull;
        public List<WishState> wishes = new List<WishState>();
        public HashSet<string> found = new HashSet<string>(), dropped = new HashSet<string>(), pickedUp = new HashSet<string>();
        public bool asleep, lying, hidden; public float passout;
        readonly List<GameEvent> events = new List<GameEvent>();
        CatContext ctx;
        // 셈
        float sunNap, butlerNap, hideRun, lookDown, bird, hideSearch, sofaHide; int yarn, pets, searched;
        readonly HashSet<string> top = new HashSet<string>();
        readonly Dictionary<string, float> obs = new Dictionary<string, float>();
        float coolRub = -99, coolMeow = -99, comeUntil = -1, searchFoundAt; bool searching, snackGiven, sleepySaid, soonSaid; int lastEntry = -1;
        readonly HashSet<string> seatEvt = new HashSet<string>();
        public string lastSpotName = "";

        public MiryongDay(MiryongTuning tuning, Dictionary<string, string> locRooms, string entranceRoom = "entrance", int? seed = null)
        {
            T = tuning ? tuning : MiryongTuning.Default();
            this.locRooms = locRooms; this.entranceRoom = entranceRoom;
            rng = seed.HasValue ? new System.Random(seed.Value) : new System.Random();
            var d = DateTime.Now; DateLabel = $"{d.Month}월 {d.Day}일";
            Reset();
        }

        public void Reset()
        {
            t = T.dayStart; real = 0; energy = T.energyStart; ended = paused = asking = false;
            events.Clear(); found.Clear(); dropped.Clear(); pickedUp.Clear(); top.Clear(); obs.Clear(); seatEvt.Clear();
            asleep = lying = hidden = false; passout = 0;
            sunNap = butlerNap = hideRun = lookDown = bird = hideSearch = sofaHide = 0; yarn = pets = searched = 0;
            coolRub = coolMeow = -99; comeUntil = -1; searching = snackGiven = sleepySaid = soonSaid = false; lastEntry = -1; bowlFull = false;
            wishes = new[] { WishGroup.Rest, WishGroup.Play, WishGroup.Butler }.Select(g => {
                var opts = MiryongTables.Wishes.Where(w => w.group == g).ToArray();
                return new WishState { id = opts[rng.Next(opts.Length)].id };
            }).ToList();
            Emit(new GameEvent { type = "wishes" });
            Emit(new GameEvent { type = "bubble", who = "cat", text = "오늘은 뭘 하고 놀까…", sec = 3 });
            Emit(new GameEvent { type = "anim", name = "stretch" });
        }

        void Emit(GameEvent e) => events.Add(e);
        public List<GameEvent> Drain() { var l = new List<GameEvent>(events); events.Clear(); return l; }

        // ---- 읽기
        public ButlerState Butler()
        {
            var e = MiryongTables.Schedule[0];
            foreach (var s in MiryongTables.Schedule) if (t >= s.t) e = s;
            var b = new ButlerState { loc = e.loc, act = e.act, home = e.loc != "away", awake = e.act != "sleep", seat = e.seat, entry = e };
            locRooms.TryGetValue(e.loc, out b.room);
            if (real < comeUntil && b.home && b.awake) { b.room = ctx.room; b.loc = "cat"; }
            return b;
        }
        public bool ButlerComing => real < comeUntil;
        public bool ButlerSees() { var b = Butler(); return b.home && b.awake && b.room != null && b.room == ctx.room; }
        public bool Sleepy => energy <= T.sleepyAt;
        public float SpeedMul => Sleepy ? T.sleepySpeedMul : 1f;
        public bool CanClimbTo(int level) => !(Sleepy && level >= 2);
        public List<string> ActiveSun() => MiryongTables.Sunbeams.Where(s => t >= s.from && t < s.to).Select(s => s.key).ToList();
        public bool BirdsNow() => MiryongTables.BirdHours.Any(h => t >= h.a && t < h.b);
        public string TimeLabel() { int h = (int)(t / 60) % 24, m = (int)(t % 60); return $"{(h < 12 ? "오전" : "오후")} {(h % 12 == 0 ? 12 : h % 12)}:{m:00}"; }
        public string PartName() => t < 540 ? "아침" : t < 1110 ? "낮" : t < 1320 ? "저녁" : "밤";

        // ---- 매 프레임
        public void Update(float dt, CatContext c)
        {
            if (ended || dt <= 0) return;
            ctx = c; real += dt;
            if (paused || asking) return;
            bool fast = asleep || passout > 0;
            float dMin = dt * (60f / T.secPerHour) * (fast ? T.napSpeed : 1f);
            float t0 = t; t = Mathf.Min(T.dayEnd, t + dMin);
            CrossSchedule(t0, t);
            if (passout > 0)
            {
                passout -= dMin;
                if (passout <= 0) { passout = 0; energy = Mathf.Min(100, energy + T.passoutRecover); asleep = lying = false; Emit(new GameEvent { type = "wake" }); }
            }
            else if (asleep)
            {
                energy = Mathf.Min(100, energy + T.napRecoverPerHour * (1 + NapBonus(c, out _, out _, out _)) * dMin / 60f);
                if (energy >= 100) Wake("full");
            }
            else
            {
                energy -= T.energyDecayPerHour * dMin / 60f;
                if (c.running && c.moving) energy -= T.runEnergyPerSec * dt;
                if (lying && energy <= T.napAllowedAt) FallAsleep();
                if (energy <= 0) { energy = 0; passout = T.passoutMinutes; asleep = lying = true; hidden = false; Emit(new GameEvent { type = "passout" }); Bubble("cat", "ZZZ…(꾸벅)", 2); }
            }
            energy = Mathf.Clamp(energy, 0, 100);
            if (Sleepy && !sleepySaid && !asleep) { sleepySaid = true; Bubble("cat", "하암…", 2); Sfx("yawn"); }
            if (!Sleepy) sleepySaid = false;
            TrackWishes(c, dMin);
            if (c.spot != null) lastSpotName = c.spot.name;
            if (t >= T.dayEnd) EndDay("midnight");
        }

        float NapBonus(CatContext c, out bool sun, out bool soft, out bool near)
        {
            var b = Butler();
            sun = c.sunKey != null && ActiveSun().Contains(c.sunKey); soft = c.soft;
            near = c.nearButler && b.home && (b.seat != null || b.act == "sleep");
            return (soft ? T.bonusSoft : 0) + (sun ? T.bonusSun : 0) + (near ? T.bonusButler : 0);
        }

        void CrossSchedule(float t0, float t1)
        {
            var S = MiryongTables.Schedule;
            for (int i = 0; i < S.Length; i++)
            {
                var e = S[i];
                if ((e.t > t0 && e.t <= t1) || (i == 0 && lastEntry < 0))
                {
                    lastEntry = i;
                    if (e.say != null) Bubble("butler", e.say, 3);
                    Emit(new GameEvent { type = "butlerMove", id = e.loc, act = e.act });
                    if (e.feed) { bowlFull = true; Emit(new GameEvent { type = "bowl", which = "full" }); }
                    if (e.act == "leave") OnLeave();
                    if (e.act == "return") OnReturn();
                    if (e.seat != null) OnSeatStart(e);
                }
            }
            if (!soonSaid && t0 < 1070 && t1 >= 1070 && WishActive("w6")) { soonSaid = true; Bubble("cat", "곧 집사 올 시간!", 3); }
        }
        void OnLeave()
        {
            if (ctx.room == entranceRoom && !asleep) { Bubble("butler", "배웅해 주는 거야? 다녀올게!", 3); ButlerAct("pet"); Sfx("purr"); Complete("w6", 'b'); }
            Sfx("door"); Emit(new GameEvent { type = "bubble", who = "cat", text = "이제 이 집은 내 거야.", sec = 3, delay = 2.5f });
        }
        void OnReturn()
        {
            Sfx("door");
            if (asleep && passout <= 0) { Wake("door"); comeUntil = real + 20; ButlerAct("come"); ButlerAct("pet"); return; }
            if (ctx.room == entranceRoom) { Bubble("butler", "마중 나왔어? 다녀왔어, 미룡아!", 3); ButlerAct("pet"); Sfx("trill"); Complete("w6", 'a'); }
        }
        void OnSeatStart(ScheduleEntry e)
        {
            if (ctx.spot != null && lying && ctx.spot.tags.Contains("seat:" + e.seat)) { Bubble("butler", "비켜 줄래? …아니야, 그냥 있어.", 3); ButlerAct("sitBeside"); Complete("w7", 'b'); }
        }

        void TrackWishes(CatContext c, float dMin)
        {
            var b = Butler(); var tags = c.spot != null ? c.spot.tags : new HashSet<string>();
            bool inSun = c.sunKey != null && ActiveSun().Contains(c.sunKey);
            if (asleep && passout <= 0 && inSun) sunNap += dMin; else sunNap = 0;
            if (sunNap >= 30) Complete("w1", 'a');
            NapBonus(c, out _, out _, out bool near);
            if (asleep && passout <= 0 && near) butlerNap += dMin;
            if (butlerNap >= 20) Complete("w1", 'b');
            if (hidden)
            {
                hideRun += dMin; if (hideRun >= 30) Complete("w2", 'a');
                if (tags.Contains("hide:sofa")) { sofaHide += dMin; if (sofaHide >= 1) Discover("mouse_toy"); }
                if (b.home && b.awake && b.room != null && searched < 2)
                {
                    hideSearch += dMin;
                    if (hideSearch >= T.hideFindMinutes && !searching) { searching = true; searched++; Bubble("butler", "미룡아, 어디 있어?", 3); ButlerAct("search"); searchFoundAt = real + 6; }
                }
            }
            else { hideRun = hideSearch = sofaHide = 0; }
            if (searching && real >= searchFoundAt)
            {
                searching = false; Bubble("butler", "여기 있었네!", 3); ButlerAct("found"); comeUntil = real + 8; Complete("w2", 'b');
                if (hidden) { hidden = false; Emit(new GameEvent { type = "unhide" }); Emit(new GameEvent { type = "anim", name = "shake" }); }
            }
            if (c.spot != null && c.spot.level == 3)
            {
                top.Add(c.spot.id); if (top.Count >= 2) Complete("w3", 'a');
                if (ButlerSees() && !hidden) { lookDown += dMin; if (lookDown >= 10) Complete("w3", 'b'); }
            }
            if (tags.Contains("window") && BirdsNow() && !asleep) { bird += dMin; if (bird >= 30) Complete("w5", 'b'); }
            if (lying && tags.Contains("laptop") && b.act == "laptop" && b.home)
            {
                if (seatEvt.Add("laptop")) Bubble("butler", "미룡아… 거긴 일하는 데야. (웃음)", 3);
                Complete("w7", 'a');
            }
            if (lying && b.seat != null && tags.Contains("seat:" + b.seat) && b.home && seatEvt.Add(b.entry.t.ToString())) Bubble("butler", "(옆에 살짝 앉는다)", 2);
            var e = b.entry;
            if (e.observe != null && t < e.until && b.home && locRooms.TryGetValue(e.loc, out var r) && c.room == r && !asleep && !hidden)
            {
                obs.TryGetValue(e.observe, out float v); v += dMin; obs[e.observe] = v;
                if (v >= T.observeMinutes) Discover(e.observe);
            }
        }

        bool WishActive(string id) { var w = wishes.Find(x => x.id == id); return w != null && !w.done; }
        public void Complete(string id, char which)
        {
            var w = wishes.Find(x => x.id == id); if (w == null) return;
            if (which == 'a') { if (w.a) return; w.a = true; } else { if (w.b) return; w.b = true; }
            if (!w.done) { w.done = true; Emit(new GameEvent { type = "stamp", id = id, which = which.ToString(), text = MiryongTables.Wish(id).text }); Sfx("stamp"); if (wishes.All(x => x.done)) Emit(new GameEvent { type = "perfect" }); }
            else Emit(new GameEvent { type = "secret", id = id, which = which.ToString() });
        }
        public bool Discover(string id)
        {
            if (!found.Add(id)) return false;
            var d = MiryongTables.Discovery(id);
            Emit(new GameEvent { type = "discover", id = id, name = d.name }); Bubble("cat", d.line, 3); Sfx("sparkle");
            return true;
        }

        // ---- 행동
        public void Jumped() { energy -= T.jumpEnergy; Sfx("land"); }
        public bool Swat(string itemId, out bool pickedUpByButler)
        {
            pickedUpByButler = false;
            if (asleep || hidden) return false;
            if (dropped.Contains(itemId) || pickedUp.Contains(itemId)) { Bubble("cat", "이건 이미 바닥에 있어.", 2); return false; }
            energy -= T.swatEnergy; dropped.Add(itemId); Sfx("tok");
            if (ButlerSees()) { pickedUp.Add(itemId); pickedUpByButler = true; Bubble("butler", "미룡아~! (웃으며 주워 제자리에)", 3); Emit(new GameEvent { type = "butlerAct", act = "pickup", item = itemId }); Complete("w4", 'b'); }
            if (dropped.Count >= 3) Complete("w4", 'a');
            return true;
        }
        public void SwatYarn() { if (asleep || hidden) return; energy -= T.swatEnergy; yarn++; Sfx("roll"); if (yarn >= 5) Complete("w5", 'a'); }
        public bool Inspect(string id)
        {
            if (id == "bird" && !BirdsNow()) { Bubble("cat", "새가 없네… 나중에 다시 와 볼까?", 2); return false; }
            Sfx("sniff"); return Discover(id);
        }
        public void Rub(bool butler)
        {
            if (asleep) return;
            if (!butler) { Sfx("purr"); return; }
            var b = Butler(); if (!(b.home && b.awake)) return;
            if (real - coolRub < T.rubCooldownSec) { Sfx("purr"); return; }
            coolRub = real; pets++; ButlerAct("pet"); Bubble("butler", "미룡이 착하다~", 2); Emit(new GameEvent { type = "heart" }); Sfx("purr");
            if (pets >= 3) Complete("w8", 'a');
        }
        public void Meow()
        {
            if (asleep) return;
            Sfx("meow");
            var b = Butler();
            if (!b.home || !b.awake) { Bubble("cat", "야옹…(아무도 없네)", 2); return; }
            if (real - coolMeow < T.meowCooldownSec) return;
            coolMeow = real; comeUntil = real + 25; ButlerAct("come"); Bubble("butler", "응? 왜 불렀어~", 2);
            if (!snackGiven && ((t >= 420 && t < 450) || (t >= 1090 && t < 1120))) { snackGiven = true; energy = Mathf.Min(100, energy + T.snackEnergy); Emit(new GameEvent { type = "bubble", who = "butler", text = "배고파? 간식 하나만이다~", sec = 3, delay = 2 }); }
        }
        public void Lie()
        {
            if (asleep || hidden) return;
            lying = true; Emit(new GameEvent { type = "anim", name = "liedown" });
            if (t >= T.bedtimeFrom) { asking = true; Emit(new GameEvent { type = "askBed", text = "여기서 잘까?" }); return; }
            if (energy <= T.napAllowedAt) FallAsleep();
        }
        void FallAsleep()
        {
            asleep = lying = true;
            NapBonus(ctx, out bool sun, out bool soft, out bool near);
            Emit(new GameEvent { type = "sleep" });
            if (sun) Bubble("cat", "따끈따끈…", 2); else if (near) Bubble("cat", "집사 냄새…", 2); else if (soft) Bubble("cat", "푹신푹신…", 2);
            Sfx("purr");
        }
        public void AnswerBed(bool yes) { asking = false; if (yes) EndDay("bed"); }
        public void Roll()
        {
            if (asleep || hidden) return;
            Emit(new GameEvent { type = "anim", name = "roll" });
            if (real < comeUntil && ctx.nearButler) { ButlerAct("pet"); Emit(new GameEvent { type = "heart" }); Complete("w8", 'b'); }
        }
        public bool Wake(string why)
        {
            if (passout > 0 || (!asleep && !lying)) return false;
            asleep = lying = false; Emit(new GameEvent { type = "wake", why = why }); return true;
        }
        public void Hide() { if (asleep) return; hidden = true; lying = false; Emit(new GameEvent { type = "hide" }); }
        public void Unhide() { if (!hidden) return; hidden = false; Emit(new GameEvent { type = "unhide" }); Emit(new GameEvent { type = "anim", name = "shake" }); }
        public bool Eat()
        {
            if (!bowlFull) { Bubble("cat", "밥그릇이 비었어.", 2); return false; }
            bowlFull = false; energy = Mathf.Min(100, energy + T.mealEnergy); Emit(new GameEvent { type = "bowl", which = "empty" }); Sfx("eat"); Bubble("cat", "냠냠… 배부르다.", 2); return true;
        }
        public void EndDay(string why) { if (ended) return; ended = true; Emit(new GameEvent { type = "dayEnd", why = why }); }
        public int DoneCount => wishes.Count(w => w.done);
        public string DiaryLine => MiryongTables.DiaryLine[DoneCount];

        void Bubble(string who, string text, float sec) => Emit(new GameEvent { type = "bubble", who = who, text = text, sec = sec });
        void Sfx(string n) => Emit(new GameEvent { type = "sfx", name = n });
        void ButlerAct(string a) => Emit(new GameEvent { type = "butlerAct", act = a });
    }
}
