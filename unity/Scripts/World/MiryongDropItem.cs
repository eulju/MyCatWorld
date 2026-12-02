// 집 안의 '자리' · 구역 · 물건 표시용 컴포넌트
// - MiryongSpot   : 오를 자리(윗면). BoxCollider 윗면 = 고양이가 서는 곳. level 0~3, tags(soft, sun:키, seat:sofa, laptop, window, inspect:id)
// - MiryongZone   : 바닥 구역(햇볕 · 숨기 · 살펴보기 · 밥그릇). 트리거 BoxCollider
// - MiryongDropItem : 툭 치면 떨어지는 물건(Rigidbody)
using System.Collections.Generic;
using UnityEngine;

namespace Miryong
{
    public class MiryongDropItem : MonoBehaviour
    {
        public string itemId = "remote";
        public MiryongSpot restingOn;
        public bool down;
        public static readonly List<MiryongDropItem> All = new List<MiryongDropItem>();
        void OnEnable() { All.Add(this); }
        void OnDisable() { All.Remove(this); }
        public void Knock(Vector3 dir)
        {
            down = true;
            var rb = GetComponent<Rigidbody>(); if (!rb) rb = gameObject.AddComponent<Rigidbody>();
            rb.mass = 0.1f; rb.AddForce((dir.normalized * 0.6f + Vector3.up * 0.6f) * 0.12f, ForceMode.Impulse);
            if (!GetComponent<Collider>()) gameObject.AddComponent<SphereCollider>().radius = 0.03f;
        }
    }

    // 햇볕 칸 그림(시간대에 켜고 끔)
}
