// layout3d.js(웹 3D판 배치)를 Unity C# 표로 바꿔 쓴다 → 두 판의 집 배치가 늘 같게
import * as L from './web/3d/layout3d.js';
import fs from 'fs';
const f = n => (Math.round(n * 1000) / 1000).toFixed(3) + 'f';
const str = s => s == null ? 'null' : JSON.stringify(s);
let out = `// 자동 생성 파일 — tools_gen_unity_layout.mjs가 web/3d/layout3d.js에서 만든다. 손으로 고치지 말 것.
namespace Miryong
{
    public static class MiryongLayout
    {
        public const float WallH = ${f(L.WALL_H)};
        public static readonly (string id, string name, float x0, float x1, float z0, float z1, string wall)[] Rooms = {
${L.ROOMS.map(r => `            (${str(r.id)}, ${str(r.name)}, ${f(r.x0)}, ${f(r.x1)}, ${f(r.z0)}, ${f(r.z1)}, ${str(r.wall)}),`).join('\n')}
        };
        // 벽 선분 a→b, 구멍 목록(시작, 끝, 종류 0=통로 1=창(0.9~2.2) 2=문 3=작은 창(1.0~2.0))
        public static readonly (float ax, float az, float bx, float bz, float[] holes)[] Walls = {
${L.WALLS.map(w => { const h = []; (w.gaps || []).forEach(g => h.push(g[0], g[1], 0)); if (w.window) h.push(w.window[0], w.window[1], 1); if (w.door) h.push(w.door[0], w.door[1], 2); if (w.window2) h.push(w.window2[0], w.window2[1], 3); return `            (${f(w.a[0])}, ${f(w.a[1])}, ${f(w.b[0])}, ${f(w.b[1])}, new float[] { ${h.map(f).join(', ')} }),`; }).join('\n')}
        };
        public class Surf { public string id, name; public float[] r; public float y; public int level; public string[] tags; }
        public class Furn { public string model; public float x, z, yaw; public float[] obstacle; public Surf[] surf; public string hideKey, hideName, hideOnSurf, hideInspect; public bool lamp, bowl; }
        public static readonly Furn[] Furniture = {
${L.FURNITURE.map(o => `            new Furn { model = ${str(o.model)}, x = ${f(o.x)}, z = ${f(o.z)}, yaw = ${f(o.yaw)}, obstacle = ${o.obstacle ? `new float[] { ${o.obstacle.map(f).join(', ')} }` : 'null'}, lamp = ${!!o.lamp}, bowl = ${!!o.bowl},
                hideKey = ${str(o.hide && o.hide.key)}, hideName = ${str(o.hide && o.hide.name)}, hideOnSurf = ${str(o.hide && o.hide.onSurf)}, hideInspect = ${str(o.hide && o.hide.inspect)},
                surf = new Surf[] { ${(o.surf || []).map(s => `new Surf { id = ${str(s.id)}, name = ${str(s.name)}, r = new float[] { ${s.r.map(f).join(', ')} }, y = ${f(s.y)}, level = ${s.level}, tags = new string[] { ${(s.tags || []).map(str).join(', ')} } }`).join(', ')} } },`).join('\n')}
        };
        public static readonly (string id, string name, float x0, float x1, float z0, float z1, float y, int level, string[] tags, string kind)[] ExtraSurf = {
${L.EXTRA_SURF.map(s => `            (${str(s.id)}, ${str(s.name)}, ${f(s.x0)}, ${f(s.x1)}, ${f(s.z0)}, ${f(s.z1)}, ${f(s.y)}, ${s.level}, new string[] { ${(s.tags || []).map(str).join(', ')} }, ${str(s.kind)}),`).join('\n')}
        };
        public static readonly (string kind, string key, string name, float x0, float x1, float z0, float z1, bool soft)[] Zones = {
${L.ZONES.map(z => `            (${str(z.kind)}, ${str(z.key || z.id || '')}, ${str(z.name || '')}, ${f(z.x0)}, ${f(z.x1)}, ${f(z.z0)}, ${f(z.z1)}, ${!!z.soft}),`).join('\n')}
        };
        public static readonly (string id, string surf, float ax, float az)[] Items = {
${L.ITEMS.map(i => `            (${str(i.id)}, ${str(i.surf)}, ${f(i.at[0])}, ${f(i.at[1])}),`).join('\n')}
        };
        public static readonly (string loc, float x, float z, float yaw, string pose, bool vanish)[] ButlerSpots = {
${Object.entries(L.BUTLER_SPOTS).map(([k, v]) => `            (${str(k)}, ${f(v.x)}, ${f(v.z)}, ${f(v.yaw || 0)}, ${str(v.pose || 'stand')}, ${!!v.vanish}),`).join('\n')}
        };
        public const float RugX0 = ${f(L.RUG.x0)}, RugX1 = ${f(L.RUG.x1)}, RugZ0 = ${f(L.RUG.z0)}, RugZ1 = ${f(L.RUG.z1)};
        public const float StartX = ${f(L.START.x)}, StartZ = ${f(L.START.z)}, StartYaw = ${f(L.START.yaw)};
        public const string StartSurf = ${str(L.START.surf)};
        public const float FrontDoorX = ${f(L.FRONT_DOOR.x)}, FrontDoorZ = ${f(L.FRONT_DOOR.z)}, BathDoorX = ${f(L.BATH_DOOR.x)}, BathDoorZ = ${f(L.BATH_DOOR.z)};
    }
}
`;
fs.mkdirSync('unity/Scripts/Generated', { recursive: true });
fs.writeFileSync('unity/Scripts/Generated/MiryongLayout.cs', out);
console.log('ok', out.length);
