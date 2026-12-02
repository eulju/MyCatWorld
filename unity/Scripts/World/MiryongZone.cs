// 집 안의 '자리' · 구역 · 물건 표시용 컴포넌트
// - MiryongSpot   : 오를 자리(윗면). BoxCollider 윗면 = 고양이가 서는 곳. level 0~3, tags(soft, sun:키, seat:sofa, laptop, window, inspect:id)
// - MiryongZone   : 바닥 구역(햇볕 · 숨기 · 살펴보기 · 밥그릇). 트리거 BoxCollider
// - MiryongDropItem : 툭 치면 떨어지는 물건(Rigidbody)
using System.Collections.Generic;
using UnityEngine;

namespace Miryong
{
    public enum ZoneKind { Sun, Hide, Inspect, Bowl }

    [RequireComponent(typeof(BoxCollider))]
    public class MiryongZone : MonoBehaviour
    {
        public ZoneKind kind;
        public string key = "";          // Sun: rug/window, Hide: box/sofa/curtain/blanket/basket, Inspect: shoes/parcel
        public string displayName = "";
        public bool soft;
        public string onSpotId = "";     // 침대 위 '이불 속'처럼 특정 자리 위에서만
        public static readonly List<MiryongZone> All = new List<MiryongZone>();
        void OnEnable() { All.Add(this); GetComponent<BoxCollider>().isTrigger = true; }
        void OnDisable() { All.Remove(this); }
        public bool Contains(Vector3 p) { var b = GetComponent<BoxCollider>().bounds; return p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z; }
    }
}
