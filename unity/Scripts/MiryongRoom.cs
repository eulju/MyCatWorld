// 방 구역(거실 · 부엌 · 안방 · 작은방 · 현관). 트리거 BoxCollider 범위 안이면 그 방
using System.Collections.Generic;
using UnityEngine;

namespace Miryong
{
    [RequireComponent(typeof(BoxCollider))]
    public class MiryongRoom : MonoBehaviour
    {
        public string roomId = "living";
        public string displayName = "거실";
        public static readonly List<MiryongRoom> All = new List<MiryongRoom>();
        void OnEnable() { All.Add(this); GetComponent<BoxCollider>().isTrigger = true; }
        void OnDisable() { All.Remove(this); }
        public static MiryongRoom At(Vector3 p)
        {
            foreach (var r in All) { var b = r.GetComponent<BoxCollider>().bounds; if (p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z) return r; }
            return null;
        }
    }
}
