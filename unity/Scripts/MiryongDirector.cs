// 하루 진행 · 화면 글(OnGUI) · 행동(E/Q) · 빛 · 집사 연결. 씬에 하나만 둔다.
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Miryong
{
    public class MiryongDirector : MonoBehaviour
    {
        public MiryongTuning tuning;
        public MiryongCat cat;
        public MiryongButler butler;
        public Light sun;
        public Light[] lamps;
        public MiryongSunPatch[] sunPatches;
        public AudioSource audioSource;
        public AudioClip meow, purr, stamp, tok, door;     // VARCO Sound로 만든 소리를 넣는다

        public MiryongDay Game { get; private set; }
        readonly List<(string who, string text, float until)> bubbles = new List<(string, string, float)>();
        string toast; float toastUntil; bool diary, ask;
        static readonly Dictionary<string, string> LocRooms = new Dictionary<string, string> {
            {"bed","bedroom"},{"bath",null},{"kitchen","kitchen"},{"dress","bedroom"},{"door","entrance"},{"away",null},{"sofa","living"},{"desk","smallroom"},
        };

        void Start() { NewDay(); }
        public void NewDay()
        {
            Game = new MiryongDay(tuning, LocRooms, "entrance");
            cat.Game = Game; cat.tuning = Game.T; cat.Say = (w, t, s) => Say(w, t, s);
        }
        void Say(string who, string text, float sec) => bubbles.Add((who, text, Time.time + sec));

        void Update()
        {
            if (Game == null) return;
            if (Input.GetKeyDown(KeyCode.Tab)) { diary = !diary; Game.paused = diary; }
            if (Game.ended || Game.paused || Game.asking) { Drain(); return; }
            float dt = Time.deltaTime;
            cat.Tick(dt);
            if (butler) butler.Tick(dt);

            // 행동 키
            if (Input.GetKeyDown(KeyCode.Q)) { Game.Meow(); Say("cat", "야옹!", 1.2f); }
            if (Input.GetKeyDown(KeyCode.E)) DoAction();

            var room = MiryongRoom.At(cat.transform.position);
            var spot = cat.SpotInfoNow();
            var zones = MiryongZone.All.Where(z => z.Contains(cat.transform.position)).ToList();
            string sunKey = spot.tags.FirstOrDefault(t => t.StartsWith("sun:"))?.Substring(4) ?? (spot.level == 0 ? zones.FirstOrDefault(z => z.kind == ZoneKind.Sun)?.key : null);
            if (Game.hidden && hideKey != null) spot.tags.Add("hide:" + hideKey);
            Game.Update(dt, new CatContext {
                room = room ? room.roomId : "living", spot = spot, sunKey = Game.hidden ? null : sunKey,
                soft = spot.tags.Contains("soft") || zones.Any(z => z.soft) || Game.hidden,
                nearButler = butler && butler.Visible && Vector3.Distance(butler.transform.position, cat.transform.position) < 0.95f,
                moving = cat.Moving, running = cat.Running });
            Drain();
            UpdateLight();
        }
        string hideKey; bool comeWas;

        void DoAction()
        {
            if (Game.asleep) return;
            if (Game.hidden) { Game.Unhide(); return; }
            var p = cat.transform.position; var spot = cat.SpotInfoNow();
            var zones = MiryongZone.All.Where(z => z.Contains(p)).ToList();
            if (spot.level == 0 && zones.Any(z => z.kind == ZoneKind.Bowl) && Game.bowlFull) { Game.Eat(); return; }
            var item = MiryongDropItem.All.FirstOrDefault(i => !i.down && i.restingOn == cat.CurrentSpot && Vector3.Distance(i.transform.position, p) < 0.45f);
            if (item) { if (Game.Swat(item.itemId, out _)) item.Knock(cat.transform.forward); return; }
            string ins = spot.tags.Where(t => t.StartsWith("inspect:")).Select(t => t.Substring(8)).FirstOrDefault(id => !Game.found.Contains(id))
                         ?? zones.Where(z => z.kind == ZoneKind.Inspect && !Game.found.Contains(z.key)).Select(z => z.key).FirstOrDefault();
            if (ins != null) { cat.StartSniff(ins); return; }
            if (butler && butler.Visible && Vector3.Distance(butler.transform.position, p) < 0.95f) { Game.Rub(true); return; }
            var hz = zones.FirstOrDefault(z => z.kind == ZoneKind.Hide && (string.IsNullOrEmpty(z.onSpotId) ? spot.level == 0 : z.onSpotId == spot.id));
            if (hz) { hideKey = hz.key; Game.Hide(); }
        }

        void Drain()
        {
            foreach (var e in Game.Drain())
            {
                switch (e.type)
                {
                    case "bubble": bubbles.Add((e.who, e.text, Time.time + e.delay + e.sec)); break;
                    case "stamp": toast = "🐾 소원 이룸: " + e.text; toastUntil = Time.time + 2.5f; Play(stamp); break;
                    case "discover": toast = "✨ 발견: " + e.name; toastUntil = Time.time + 2.5f; break;
                    case "butlerMove": if (butler) butler.GoTo(Game.Butler().loc); break;
                    case "butlerAct":
                        if (butler && (e.act == "come" || e.act == "found")) butler.GoTo("cat");
                        if (butler && e.act == "pet") butler.Pet(cat.transform.position + Vector3.up * 0.33f);
                        break;
                    case "sfx": Play(e.name == "meow" ? meow : e.name == "purr" ? purr : e.name == "door" ? door : e.name == "tok" ? tok : null); break;
                    case "askBed": ask = true; break;
                    case "dayEnd": diary = true; break;
                }
            }
            // 야옹으로 부른 집사가 볼일이 끝나면 일과 자리로 돌아감
            if (butler && comeWas && !Game.ButlerComing) butler.GoTo(Game.Butler().loc);
            comeWas = Game.ButlerComing;
        }
        void Play(AudioClip c) { if (c && audioSource) audioSource.PlayOneShot(c); }

        void UpdateLight()
        {
            float t = Game.t; bool evening = t >= 1110, night = t >= 1320;
            if (sun)
            {
                float k = Mathf.Clamp01((t - 420) / 720f);
                sun.transform.rotation = Quaternion.Euler(Mathf.Lerp(25, 45, Mathf.Sin(k * Mathf.PI)), Mathf.Lerp(-60, 60, k) + 180, 0);
                sun.color = t < 540 ? new Color(1f, .94f, .81f) : t < 900 ? new Color(1f, .98f, .94f) : new Color(1f, .79f, .54f);
                sun.intensity = evening ? 0 : 1.3f;
            }
            if (lamps != null) foreach (var l in lamps) if (l) l.intensity = evening ? (night ? 1.2f : 1.8f) : 0;
            var act = Game.ActiveSun();
            if (sunPatches != null) foreach (var p in sunPatches) if (p) p.SetOn(act.Contains(p.key), Time.deltaTime * 2f);
        }

        // ---- 화면 글(간단한 IMGUI — 나중에 UGUI/UI Toolkit으로 바꿔도 된다)
        void OnGUI()
        {
            if (Game == null) return;
            var big = new GUIStyle(GUI.skin.label) { fontSize = 20, fontStyle = FontStyle.Bold };
            GUI.Box(new Rect(12, 12, 230, 70), "");
            GUI.Label(new Rect(22, 16, 220, 30), $"{(t6() ? "☀" : "☾")} {Game.TimeLabel()}  {Game.PartName()}", big);
            GUI.HorizontalScrollbar(new Rect(22, 50, 200, 14), 0, Game.energy, 0, 100);
            GUI.Label(new Rect(22, 62, 200, 20), $"기운 {Mathf.RoundToInt(Game.energy)}{(Game.Sleepy ? " · 졸려" : "")}");
            for (int i = 0; i < Game.wishes.Count; i++)
            {
                var w = Game.wishes[i]; var d = MiryongTables.Wish(w.id);
                GUI.Box(new Rect(Screen.width - 262, 12 + i * 36, 250, 30), $"{d.text} {(w.done ? "🐾" : "")}");
            }
            float y = Screen.height - 50;
            var tg = cat.CurrentTarget; if (tg) GUI.Label(new Rect(Screen.width / 2 - 200, y, 400, 24), $"[Space] {tg.displayName}(으)로 뛰기   [R] 바꾸기   [C] 내려가기");
            bubbles.RemoveAll(b => Time.time > b.until);
            var cam = Camera.main; int ci = 0, bi = 0;
            foreach (var b in bubbles)
            {
                Vector3 wp = b.who == "cat" ? cat.transform.position + Vector3.up * 0.45f : (butler ? butler.transform.position + Vector3.up * 1.25f : cat.transform.position);
                Vector3 sp = cam ? cam.WorldToScreenPoint(wp) : new Vector3(Screen.width / 2, Screen.height / 2, 1);
                if (sp.z < 0) continue;
                int k = b.who == "cat" ? ci++ : bi++;
                GUI.Box(new Rect(sp.x - 110, Screen.height - sp.y - 34 - k * 34, 220, 30), b.text);
            }
            if (Time.time < toastUntil) GUI.Box(new Rect(Screen.width / 2 - 160, 90, 320, 32), toast);
            if (ask)
            {
                GUI.Box(new Rect(Screen.width / 2 - 140, Screen.height / 2 - 50, 280, 100), "여기서 잘까?");
                if (GUI.Button(new Rect(Screen.width / 2 - 120, Screen.height / 2, 110, 34), "응")) { ask = false; Game.AnswerBed(true); }
                if (GUI.Button(new Rect(Screen.width / 2 + 10, Screen.height / 2, 110, 34), "아니")) { ask = false; Game.AnswerBed(false); }
            }
            if (diary) DrawDiary();
        }
        bool t6() => Game.t >= 360 && Game.t < 1110;
        void DrawDiary()
        {
            var r = new Rect(Screen.width / 2 - 360, Screen.height / 2 - 220, 720, 440);
            GUI.Box(r, $"{Game.DateLabel} 미룡이 일기");
            float y = r.y + 34;
            foreach (var w in Game.wishes)
            {
                var d = MiryongTables.Wish(w.id);
                GUI.Label(new Rect(r.x + 20, y, 340, 22), $"{(w.done ? "🐾" : "◌")} {d.text}"); y += 22;
                GUI.Label(new Rect(r.x + 36, y, 330, 20), "· " + d.hintA); y += 20;
                GUI.Label(new Rect(r.x + 36, y, 330, 20), "· " + (w.b ? d.hintB : "???")); y += 28;
            }
            int i = 0;
            foreach (var d in MiryongTables.Discoveries)
            {
                GUI.Box(new Rect(r.x + 380 + (i % 4) * 82, r.y + 40 + (i / 4) * 52, 78, 46), Game.found.Contains(d.id) ? d.name : "?"); i++;
            }
            if (Game.ended)
            {
                GUI.Label(new Rect(r.x + 20, r.y + 330, 680, 30), $"\"{Game.DiaryLine}\"  — 오늘의 한 장면: {Game.lastSpotName}");
                if (GUI.Button(new Rect(r.x + 20, r.y + 380, 140, 40), "다시 하기")) { diary = false; NewDay(); }
                if (GUI.Button(new Rect(r.x + 170, r.y + 380, 140, 40), "끝내기")) Application.Quit();
            }
            else if (GUI.Button(new Rect(r.x + 20, r.y + 380, 140, 40), "닫기 (Tab)")) { diary = false; Game.paused = false; }
        }
    }
}
