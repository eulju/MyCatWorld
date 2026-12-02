// 메뉴: Tools > 미룡이 > 집 짓기 (3D 배치)
// web 3D판과 같은 배치(MiryongLayout.cs)로 집 · 가구 · 오를 자리 · 구역 · 물건 · 미룡이 · 집사 · 빛을 한 번에 만든다.
// 준비: Assets/Miryong/Models/ 에 가구 FBX(이름.fbx)와 miryong.fbx를 넣는다(MYCATWORLD/unity/Models 폴더 그대로 복사).
#if UNITY_EDITOR
using System;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace Miryong.EditorTools
{
    public class MiryongHouseBuilder : EditorWindow
    {
        string modelFolder = "Assets/Miryong/Models";
        float furnitureYawOffset = 0f;   // 가구가 벽 쪽을 보고 있으면 180
        bool addCat = true, addButler = true, bakeNavMesh = true;

        [MenuItem("Tools/미룡이/집 짓기 (3D 배치)")]
        static void Open() => GetWindow<MiryongHouseBuilder>("미룡이 집 짓기");

        void OnGUI()
        {
            EditorGUILayout.LabelField("VARCO 3D 가구로 미룡이 집을 짓습니다", EditorStyles.boldLabel);
            modelFolder = EditorGUILayout.TextField("모델 폴더", modelFolder);
            furnitureYawOffset = EditorGUILayout.FloatField(new GUIContent("가구 방향 보정(도)", "가구 정면이 벽을 보면 180"), furnitureYawOffset);
            addCat = EditorGUILayout.Toggle("미룡이 넣기", addCat);
            addButler = EditorGUILayout.Toggle("집사(다리) 넣기", addButler);
            bakeNavMesh = EditorGUILayout.Toggle(new GUIContent("NavMesh 굽기", "AI Navigation 패키지가 있으면 NavMeshSurface를 붙여 굽는다"), bakeNavMesh);
            if (GUILayout.Button("집 짓기", GUILayout.Height(36))) Build();
        }

        static Material Mat(string hex, float smooth = 0.2f)
        {
            var sh = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            var m = new Material(sh); ColorUtility.TryParseHtmlString(hex, out var c); m.color = c;
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smooth);
            return m;
        }
        static GameObject Box(string name, Transform parent, Vector3 center, Vector3 size, Material m, bool collider = true)
        {
            var g = GameObject.CreatePrimitive(PrimitiveType.Cube); g.name = name; g.transform.SetParent(parent, false);
            g.transform.position = center; g.transform.localScale = size; g.GetComponent<Renderer>().sharedMaterial = m;
            if (!collider) DestroyImmediate(g.GetComponent<Collider>());
            return g;
        }
        static (float x0, float x1, float z0, float z1) RotRect(float fx, float fz, float yaw, float[] r)
        {
            float c = Mathf.Cos(yaw), s = Mathf.Sin(yaw);
            var pts = new[] { (r[0], r[2]), (r[1], r[2]), (r[0], r[3]), (r[1], r[3]) }.Select(p => (fx + p.Item1 * c + p.Item2 * s, fz - p.Item1 * s + p.Item2 * c)).ToArray();
            return (pts.Min(p => p.Item1), pts.Max(p => p.Item1), pts.Min(p => p.Item2), pts.Max(p => p.Item2));
        }
        static GameObject SpotObj(Transform parent, string id, string name, (float x0, float x1, float z0, float z1) R, float y, int level, string[] tags)
        {
            var g = new GameObject("Spot_" + id); g.transform.SetParent(parent, false);
            g.transform.position = new Vector3((R.x0 + R.x1) / 2, y - 0.02f, (R.z0 + R.z1) / 2);
            var bc = g.AddComponent<BoxCollider>(); bc.size = new Vector3(R.x1 - R.x0, 0.04f, R.z1 - R.z0);
            var sp = g.AddComponent<MiryongSpot>(); sp.id = id; sp.displayName = name; sp.level = level; sp.tags = tags.ToList();
            return g;
        }

        void Build()
        {
            var root = new GameObject("MiryongHouse");
            Undo.RegisterCreatedObjectUndo(root, "미룡이 집 짓기");
            var marble = Mat("#ECE8E1", 0.75f); var warm = Mat("#E8E0D4", 0.7f);
            // 바닥 · 방
            foreach (var r in MiryongLayout.Rooms)
            {
                Box("Floor_" + r.id, root.transform, new Vector3((r.x0 + r.x1) / 2, -0.01f, (r.z0 + r.z1) / 2), new Vector3(r.x1 - r.x0, 0.02f, r.z1 - r.z0), r.id == "kitchen" || r.id == "entrance" ? warm : marble);
                var room = new GameObject("Room_" + r.id); room.transform.SetParent(root.transform, false);
                room.transform.position = new Vector3((r.x0 + r.x1) / 2, MiryongLayout.WallH / 2, (r.z0 + r.z1) / 2);
                room.AddComponent<BoxCollider>().size = new Vector3(r.x1 - r.x0, MiryongLayout.WallH, r.z1 - r.z0);
                var mr = room.AddComponent<MiryongRoom>(); mr.roomId = r.id; mr.displayName = r.name;
            }
            // 벽
            var wallM = Mat("#F1E7D7", 0.05f);
            foreach (var w in MiryongLayout.Walls)
            {
                var a = new Vector3(w.ax, 0, w.az); var b = new Vector3(w.bx, 0, w.bz); float len = Vector3.Distance(a, b); var u = (b - a) / len;
                var segs = new System.Collections.Generic.List<(float s0, float s1, float y0, float y1)>(); float s = 0;
                for (int i = 0; i + 2 < w.holes.Length; i += 3)
                {
                    float h0 = w.holes[i], h1 = w.holes[i + 1]; int kind = (int)w.holes[i + 2];
                    if (h0 > s) segs.Add((s, h0, 0, MiryongLayout.WallH));
                    if (kind == 1) { segs.Add((h0, h1, 0, 0.9f)); segs.Add((h0, h1, 2.2f, MiryongLayout.WallH)); }
                    else if (kind == 3) { segs.Add((h0, h1, 0, 1.0f)); segs.Add((h0, h1, 2.0f, MiryongLayout.WallH)); }
                    else segs.Add((h0, h1, kind == 2 ? 2.1f : 2.05f, MiryongLayout.WallH));
                    s = h1;
                }
                if (s < len) segs.Add((s, len, 0, MiryongLayout.WallH));
                foreach (var g in segs)
                {
                    var c = a + u * ((g.s0 + g.s1) / 2) + Vector3.up * ((g.y0 + g.y1) / 2);
                    var go = Box("Wall", root.transform, c, new Vector3(g.s1 - g.s0, g.y1 - g.y0, 0.1f), wallM);
                    go.transform.rotation = Quaternion.LookRotation(Vector3.Cross(u, Vector3.up));
                }
            }
            // 러그
            Box("Rug", root.transform, new Vector3((MiryongLayout.RugX0 + MiryongLayout.RugX1) / 2, 0.006f, (MiryongLayout.RugZ0 + MiryongLayout.RugZ1) / 2), new Vector3(MiryongLayout.RugX1 - MiryongLayout.RugX0, 0.012f, MiryongLayout.RugZ1 - MiryongLayout.RugZ0), Mat("#DCCBAB", 0.05f), false);
            // 가구 · 자리
            var furnRoot = new GameObject("Furniture"); furnRoot.transform.SetParent(root.transform, false);
            var spotRoot = new GameObject("Spots"); spotRoot.transform.SetParent(root.transform, false);
            var lamps = new System.Collections.Generic.List<Light>();
            foreach (var f in MiryongLayout.Furniture)
            {
                var prefab = AssetDatabase.LoadAssetAtPath<GameObject>($"{modelFolder}/{f.model}.fbx");
                GameObject o = prefab ? (GameObject)PrefabUtility.InstantiatePrefab(prefab) : GameObject.CreatePrimitive(PrimitiveType.Cube);
                o.name = f.model; o.transform.SetParent(furnRoot.transform, false);
                o.transform.position = new Vector3(f.x, 0, f.z); o.transform.rotation = Quaternion.Euler(0, f.yaw * Mathf.Rad2Deg + furnitureYawOffset, 0);
                if (f.obstacle != null)
                {
                    var R = RotRect(f.x, f.z, f.yaw, new[] { -f.obstacle[0], f.obstacle[0], -f.obstacle[1], f.obstacle[1] });
                    float top = f.surf != null && f.surf.Length > 0 ? f.surf.Max(q => q.y) : 1.0f;
                    var ob = new GameObject("Obstacle_" + f.model); ob.transform.SetParent(o.transform, true);
                    ob.transform.position = new Vector3((R.x0 + R.x1) / 2, top / 2, (R.z0 + R.z1) / 2); ob.transform.rotation = Quaternion.identity;
                    var bc = ob.AddComponent<BoxCollider>(); bc.size = new Vector3(R.x1 - R.x0, top, R.z1 - R.z0);
                    GameObjectUtility.SetStaticEditorFlags(ob, StaticEditorFlags.NavigationStatic);
                }
                foreach (var sf in f.surf ?? new MiryongLayout.Surf[0]) SpotObj(spotRoot.transform, sf.id, sf.name, RotRect(f.x, f.z, f.yaw, sf.r), sf.y, sf.level, sf.tags);
                if (f.hideKey != null)
                {
                    var z = new GameObject("Hide_" + f.hideKey); z.transform.SetParent(spotRoot.transform, false); z.transform.position = new Vector3(f.x, 0.3f, f.z);
                    z.AddComponent<BoxCollider>().size = new Vector3(1.0f, 0.6f, 1.0f);
                    var mz = z.AddComponent<MiryongZone>(); mz.kind = ZoneKind.Hide; mz.key = f.hideKey; mz.displayName = f.hideName; mz.onSpotId = f.hideOnSurf ?? "";
                    if (f.hideInspect != null) { var iz = new GameObject("Inspect_" + f.hideInspect); iz.transform.SetParent(spotRoot.transform, false); iz.transform.position = z.transform.position; iz.AddComponent<BoxCollider>().size = new Vector3(1.2f, 0.6f, 1.2f); var mi = iz.AddComponent<MiryongZone>(); mi.kind = ZoneKind.Inspect; mi.key = f.hideInspect; }
                }
                if (f.lamp) { var l = new GameObject("LampLight").AddComponent<Light>(); l.type = LightType.Point; l.color = new Color(1f, .79f, .51f); l.range = 6; l.intensity = 0; l.transform.SetParent(o.transform, false); l.transform.position = new Vector3(f.x, 1.45f, f.z); lamps.Add(l); }
            }
            foreach (var s in MiryongLayout.ExtraSurf)
            {
                Box("Prop_" + s.id, root.transform, new Vector3((s.x0 + s.x1) / 2, s.y - 0.025f, (s.z0 + s.z1) / 2), new Vector3(s.x1 - s.x0, 0.05f, s.z1 - s.z0), Mat("#D4B08A", 0.3f), false);
                SpotObj(spotRoot.transform, s.id, s.name, (s.x0, s.x1, s.z0, s.z1), s.y, s.level, s.tags);
            }
            var patches = new System.Collections.Generic.List<MiryongSunPatch>();
            foreach (var z in MiryongLayout.Zones)
            {
                var g = new GameObject($"Zone_{z.kind}_{z.key}"); g.transform.SetParent(spotRoot.transform, false);
                g.transform.position = new Vector3((z.x0 + z.x1) / 2, 0.3f, (z.z0 + z.z1) / 2); g.AddComponent<BoxCollider>().size = new Vector3(z.x1 - z.x0, 0.6f, z.z1 - z.z0);
                var mz = g.AddComponent<MiryongZone>(); mz.key = z.key; mz.displayName = z.name; mz.soft = z.soft;
                mz.kind = z.kind == "sun" ? ZoneKind.Sun : z.kind == "hide" ? ZoneKind.Hide : z.kind == "bowl" ? ZoneKind.Bowl : ZoneKind.Inspect;
                if (z.kind == "sun")
                {
                    var q = GameObject.CreatePrimitive(PrimitiveType.Quad); DestroyImmediate(q.GetComponent<Collider>()); q.name = "SunPatch"; q.transform.SetParent(g.transform, false);
                    q.transform.position = new Vector3(g.transform.position.x, 0.012f, g.transform.position.z); q.transform.rotation = Quaternion.Euler(90, 0, 0); q.transform.localScale = new Vector3(z.x1 - z.x0, z.z1 - z.z0, 1);
                    var pm = Mat("#FFD98A00"); pm.SetFloat("_Surface", 1); pm.renderQueue = 3000; q.GetComponent<Renderer>().sharedMaterial = pm;
                    var sp = g.AddComponent<MiryongSunPatch>(); sp.key = z.key; sp.patch = q.GetComponent<Renderer>(); patches.Add(sp);
                }
            }
            // 떨어뜨릴 물건(작은 상자 — 나중에 모델로 바꿔도 됨)
            var spots = spotRoot.GetComponentsInChildren<MiryongSpot>();
            foreach (var it in MiryongLayout.Items)
            {
                var sp = spots.FirstOrDefault(s => s.id == it.surf); if (!sp) continue;
                var f = MiryongLayout.Furniture.First(ff => ff.surf != null && ff.surf.Any(q => q.id == it.surf));
                float c = Mathf.Cos(f.yaw), sn = Mathf.Sin(f.yaw);
                var pos = new Vector3(f.x + it.ax * c + it.az * sn, f.surf.First(q => q.id == it.surf).y + 0.02f, f.z - it.ax * sn + it.az * c);
                var g = Box("Item_" + it.id, root.transform, pos, new Vector3(0.12f, 0.04f, 0.06f), Mat("#9FBFD6"), true);
                var di = g.AddComponent<MiryongDropItem>(); di.itemId = it.id; di.restingOn = sp;
            }
            // 빛
            var sunGo = new GameObject("Sun"); sunGo.transform.SetParent(root.transform, false); var sun = sunGo.AddComponent<Light>(); sun.type = LightType.Directional; sun.shadows = LightShadows.Soft; sun.intensity = 1.3f;
            // 미룡이
            MiryongCat cat = null;
            if (addCat)
            {
                var catPrefab = AssetDatabase.LoadAssetAtPath<GameObject>($"{modelFolder}/miryong.fbx");
                var cg = catPrefab ? (GameObject)PrefabUtility.InstantiatePrefab(catPrefab) : GameObject.CreatePrimitive(PrimitiveType.Capsule);
                cg.name = "Miryong"; cg.transform.SetParent(root.transform, false);
                var startSpot = spots.FirstOrDefault(s => s.id == MiryongLayout.StartSurf);
                cg.transform.position = new Vector3(MiryongLayout.StartX, startSpot ? startSpot.TopY : 0, MiryongLayout.StartZ);
                cg.transform.rotation = Quaternion.Euler(0, MiryongLayout.StartYaw * Mathf.Rad2Deg, 0);
                var cc = cg.AddComponent<CharacterController>(); cc.height = 0.3f; cc.radius = 0.12f; cc.center = new Vector3(0, 0.16f, 0); cc.stepOffset = 0.05f;
                cat = cg.AddComponent<MiryongCat>(); cat.animator = cg.GetComponentInChildren<Animator>(); cat.bodyRenderers = cg.GetComponentsInChildren<Renderer>();
                var rig = new GameObject("CameraRig"); rig.transform.SetParent(root.transform, false);
                var cam = Camera.main ? Camera.main : new GameObject("Main Camera", typeof(Camera)).GetComponent<Camera>(); cam.tag = "MainCamera"; cam.transform.SetParent(rig.transform, false); cam.nearClipPlane = 0.03f; cam.fieldOfView = 62;
                var mc = rig.AddComponent<MiryongCamera>(); mc.cat = cat; mc.cam = cam; cat.cameraRig = rig.transform;
                var paw = GameObject.CreatePrimitive(PrimitiveType.Cylinder); DestroyImmediate(paw.GetComponent<Collider>()); paw.name = "PawMarker"; paw.transform.localScale = new Vector3(0.1f, 0.003f, 0.1f); paw.GetComponent<Renderer>().sharedMaterial = Mat("#E8A93A"); paw.transform.SetParent(root.transform, false); cat.pawMarker = paw.transform;
            }
            // 집사(다리만): 캡슐 두 개
            MiryongButler butler = null;
            if (addButler)
            {
                var bg = new GameObject("Butler_Legs"); bg.transform.SetParent(root.transform, false);
                foreach (var x in new[] { -0.1f, 0.1f }) { var leg = GameObject.CreatePrimitive(PrimitiveType.Capsule); DestroyImmediate(leg.GetComponent<Collider>()); leg.transform.SetParent(bg.transform, false); leg.transform.localPosition = new Vector3(x, 0.5f, 0); leg.transform.localScale = new Vector3(0.14f, 0.5f, 0.14f); leg.GetComponent<Renderer>().sharedMaterial = Mat("#6F8FB3", 0.1f); }
                bg.AddComponent<UnityEngine.AI.NavMeshAgent>().radius = 0.25f;
                butler = bg.AddComponent<MiryongButler>(); butler.cat = cat;
                foreach (var bs in MiryongLayout.ButlerSpots)
                {
                    var p = new GameObject("ButlerSpot_" + bs.loc); p.transform.SetParent(root.transform, false); p.transform.position = new Vector3(bs.x, 0, bs.z); p.transform.rotation = Quaternion.Euler(0, bs.yaw * Mathf.Rad2Deg, 0);
                    butler.spots.Add(new ButlerSpot { loc = bs.loc, point = p.transform, vanish = bs.vanish, pose = bs.pose.StartsWith("sit") ? "sit" : "stand" });
                    if (bs.loc == "away") butler.frontDoor = p.transform; if (bs.loc == "bath") butler.bathDoor = p.transform;
                }
                bg.transform.position = butler.spots[0].point.position;
            }
            var dir = new GameObject("Director").AddComponent<MiryongDirector>(); dir.transform.SetParent(root.transform, false);
            dir.cat = cat; dir.butler = butler; dir.sun = sun; dir.lamps = lamps.ToArray(); dir.sunPatches = patches.ToArray(); dir.audioSource = dir.gameObject.AddComponent<AudioSource>();
            // NavMesh (AI Navigation 패키지가 있으면)
            if (bakeNavMesh)
            {
                var t = Type.GetType("Unity.AI.Navigation.NavMeshSurface, Unity.AI.Navigation");
                if (t != null) { var surf = root.AddComponent(t); t.GetMethod("BuildNavMesh")?.Invoke(surf, null); }
                else Debug.LogWarning("[미룡이] AI Navigation 패키지(com.unity.ai.navigation)가 없어 NavMesh를 굽지 못했어요. Package Manager에서 설치 후 MiryongHouse에 NavMeshSurface를 붙이고 Bake 하세요.");
            }
            Selection.activeGameObject = root;
            Debug.Log("[미룡이] 집 짓기 완료: 가구 " + MiryongLayout.Furniture.Length + "개, 자리 " + spots.Length + "곳");
        }
    }
}
#endif
