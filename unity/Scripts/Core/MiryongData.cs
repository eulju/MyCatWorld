// 미룡이의 하루 — 조절값 · 표 (웹판 shared/tuning.js · data.js와 같은 값)
// 이 파일은 Unity 6(6000.x)에서 그대로 컴파일된다. 네임스페이스: Miryong
using System;
using System.Collections.Generic;
using UnityEngine;

namespace Miryong
{

    public enum WishGroup { Rest, Play, Butler }

    [Serializable]
    public class WishDef { public string id, text, hintA, hintB, icon; public WishGroup group; }

    [Serializable]
    public class DiscoveryDef { public string id, name, where, line; }

    [Serializable]
    public class ScheduleEntry { public float t; public string loc, act, say, observe, seat; public bool feed; public float until; }

    public static class MiryongTables
    {
        public static readonly WishDef[] Wishes = {
            new WishDef{ id="w1", group=WishGroup.Rest,   text="따뜻한 데서 자고 싶어", hintA="햇볕 자리에서 낮잠 30분 이어서", hintB="집사 곁에서 낮잠 20분", icon="☀" },
            new WishDef{ id="w2", group=WishGroup.Rest,   text="꼭꼭 숨고 싶어", hintA="숨을 자리에 30분 머물기", hintB="집사가 있을 때 숨어서 찾아다니게 하기", icon="📦" },
            new WishDef{ id="w3", group=WishGroup.Play,   text="높은 데서 내려다볼래", hintA="서로 다른 가장 높은 자리 2곳 오르기", hintB="가장 높은 곳에서 같은 방 집사를 10분 내려다보기", icon="⛰" },
            new WishDef{ id="w4", group=WishGroup.Play,   text="뭔가 떨어뜨리고 싶어", hintA="서로 다른 물건 3개 떨어뜨리기", hintB="집사가 보는 앞에서 1개 떨어뜨리기", icon="✋" },
            new WishDef{ id="w5", group=WishGroup.Play,   text="사냥 놀이 하고 싶어", hintA="털실 공을 5번 쳐서 굴리기", hintB="창가에서 새 구경 30분", icon="🧶" },
            new WishDef{ id="w6", group=WishGroup.Butler, text="집사 마중할래", hintA="18:00~18:30에 현관에서 기다리기", hintB="08:30~08:40에 현관에서 배웅", icon="🚪" },
            new WishDef{ id="w7", group=WishGroup.Butler, text="집사 일 방해할래", hintA="노트북 하는 집사의 노트북 위에 눕기", hintB="집사가 앉기 전에 그 자리에 먼저 눕기", icon="💻" },
            new WishDef{ id="w8", group=WishGroup.Butler, text="쓰다듬 받고 싶어", hintA="비벼서 쓰다듬 3번 받기", hintB="야옹으로 집사를 부르고, 오면 발라당", icon="🤚" },
        };

        public static readonly DiscoveryDef[] Discoveries = {
            new DiscoveryDef{ id="mouse_toy", name="잃어버린 장난감 쥐", where="소파 밑(숨어 있을 때만)", line="찾았다! 내 쥐돌이." },
            new DiscoveryDef{ id="dust", name="먼지 뭉치", where="냉장고 위", line="에취. 여긴 아무도 안 닦았네." },
            new DiscoveryDef{ id="oldbox", name="옛날 상자", where="옷장 위", line="오래된 냄새… 집사 어릴 때 건가?" },
            new DiscoveryDef{ id="photo", name="액자 속 사진", where="책장 꼭대기", line="이건… 아기 때 나잖아?" },
            new DiscoveryDef{ id="parcel", name="택배 상자 냄새", where="거실", line="바깥 세상 냄새가 나." },
            new DiscoveryDef{ id="bird", name="창밖 새", where="창가(10~11시 · 15~16시)", line="짹짹이다! 깍깍깍…" },
            new DiscoveryDef{ id="shoes", name="집사 신발 냄새", where="현관", line="집사 발 냄새. 흥, 싫지 않아." },
            new DiscoveryDef{ id="mirror", name="거울 속 고양이", where="화장대", line="누구냐 넌. …아, 나구나." },
            new DiscoveryDef{ id="obs_breakfast", name="아침밥 먹는 집사", where="부엌 07:30~08:00", line="집사 밥은 왜 내 밥이랑 달라?" },
            new DiscoveryDef{ id="obs_dress", name="옷 입는 집사", where="안방 08:00~08:40", line="그 옷 말고 털옷을 입어." },
            new DiscoveryDef{ id="obs_cook", name="요리하는 집사", where="부엌 18:40~19:30", line="냄새는 좋은데 나눠 줄 생각은 없구나." },
            new DiscoveryDef{ id="obs_laptop", name="노트북 하는 집사", where="작은방 20:30~21:30", line="그 네모가 나보다 좋아?" },
        };

        public static readonly ScheduleEntry[] Schedule = {
            new ScheduleEntry{ t=420,  loc="bed",     act="wake",      say="으음… 미룡아 잘 잤어?" },
            new ScheduleEntry{ t=430,  loc="bath",    act="wash" },
            new ScheduleEntry{ t=450,  loc="kitchen", act="breakfast", feed=true, say="미룡이 밥 먹자~", observe="obs_breakfast", until=480 },
            new ScheduleEntry{ t=480,  loc="dress",   act="dress", observe="obs_dress", until=520 },
            new ScheduleEntry{ t=520,  loc="door",    act="leave", say="다녀올게, 미룡아!" },
            new ScheduleEntry{ t=521,  loc="away",    act="away" },
            new ScheduleEntry{ t=1110, loc="door",    act="return", say="다녀왔어, 미룡아!" },
            new ScheduleEntry{ t=1120, loc="kitchen", act="cook", feed=true, say="저녁 먹자~", observe="obs_cook", until=1170 },
            new ScheduleEntry{ t=1170, loc="sofa",    act="rest", seat="sofa" },
            new ScheduleEntry{ t=1230, loc="desk",    act="laptop", seat="desk", observe="obs_laptop", until=1290 },
            new ScheduleEntry{ t=1290, loc="bath",    act="wash" },
            new ScheduleEntry{ t=1320, loc="bed",     act="phone", seat="bed" },
            new ScheduleEntry{ t=1380, loc="bed",     act="sleep", seat="bed", say="잘 자, 미룡아…" },
        };

        // 2판(3D): 베란다 대신 거실 창가
        public static readonly (string key, float from, float to)[] Sunbeams = {
            ("bed", 420, 600), ("window", 540, 900), ("rug", 600, 780), ("sofa", 780, 960), ("desk", 900, 1080),
        };
        public static readonly (float a, float b)[] BirdHours = { (600, 660), (900, 960) };

        public static readonly Dictionary<string, string> DropItems = new Dictionary<string, string> {
            {"remote","리모컨"},{"tissue","휴지 곽"},{"cap","병뚜껑"},{"lipbalm","립밤"},{"hairtie","머리끈"},{"socks","양말"},{"pen","볼펜"},{"keyring","열쇠고리"},
        };
        public static readonly string[] DiaryLine = {
            "흥, 오늘은 좀 게을렀어. 내일은 더 해 줄게.", "흥, 오늘은 좀 게을렀어. 내일은 더 해 줄게.",
            "나쁘지 않은 하루였어. 집사도 나쁘지 않았고.", "완벽한 하루! 흥, 오늘도 내가 이겼어.",
        };
        public static WishDef Wish(string id) => Array.Find(Wishes, w => w.id == id);
        public static DiscoveryDef Discovery(string id) => Array.Find(Discoveries, d => d.id == id);
    }
}
