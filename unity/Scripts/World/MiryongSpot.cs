// 집 안의 '자리' · 구역 · 물건 표시용 컴포넌트
// - MiryongSpot   : 오를 자리(윗면). BoxCollider 윗면 = 고양이가 서는 곳. level 0~3, tags(soft, sun:키, seat:sofa, laptop, window, inspect:id)
// - MiryongZone   : 바닥 구역(햇볕 · 숨기 · 살펴보기 · 밥그릇). 트리거 BoxCollider
// - MiryongDropItem : 툭 치면 떨어지는 물건(Rigidbody)
using System.Collections.Generic;
using UnityEngine;

namespace Miryong
{
    [RequireComponent(typeof(BoxCollider))]
    public class MiryongSpot : MonoBehaviour
    {
        public string id = "spot";
        public string displayName = "자리";
        [Range(0, 3)] public int level = 1;
        [Tooltip("soft, sun:rug, seat:sofa, laptop, window, inspect:photo ...")]
        public List<string> tags = new List<string>();
        public static readonly List<MiryongSpot> All = new List<MiryongSpot>();
        BoxCollider box;

        void OnEnable() { All.Add(this); box = GetComponent<BoxCollider>(); }
        void OnDisable() { All.Remove(this); }

        public float TopY => box.bounds.max.y;
        public Bounds WorldBounds => box.bounds;
        public bool Contains(Vector3 p, float margin = 0f)
        {
            var b = box.bounds; return p.x >= b.min.x + margin && p.x <= b.max.x - margin && p.z >= b.min.z + margin && p.z <= b.max.z - margin;
        }
        public Vector3 ClampOnTop(Vector3 p, float margin = 0.08f)
        {
            var b = box.bounds;
            return new Vector3(Mathf.Clamp(p.x, b.min.x + margin, b.max.x - margin), TopY, Mathf.Clamp(p.z, b.min.z + margin, b.max.z - margin));
        }
        public float HorizontalDistance(Vector3 p)
        {
            var b = box.bounds; float dx = Mathf.Max(b.min.x - p.x, 0, p.x - b.max.x), dz = Mathf.Max(b.min.z - p.z, 0, p.z - b.max.z);
            return Mathf.Sqrt(dx * dx + dz * dz);
        }
        public SpotInfo Info() => new SpotInfo { id = id, name = displayName, level = level, tags = new HashSet<string>(tags) };

        void OnDrawGizmos()
        {
            var b = GetComponent<BoxCollider>(); if (!b) return;
            Gizmos.color = new[] { Color.gray, Color.green, Color.yellow, Color.red }[Mathf.Clamp(level, 0, 3)];
            Gizmos.DrawWireCube(b.bounds.center + Vector3.up * b.bounds.extents.y, new Vector3(b.bounds.size.x, 0.01f, b.bounds.size.z));
        }
    }
}
