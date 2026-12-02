// 집 안의 '자리' · 구역 · 물건 표시용 컴포넌트
// - MiryongSpot   : 오를 자리(윗면). BoxCollider 윗면 = 고양이가 서는 곳. level 0~3, tags(soft, sun:키, seat:sofa, laptop, window, inspect:id)
// - MiryongZone   : 바닥 구역(햇볕 · 숨기 · 살펴보기 · 밥그릇). 트리거 BoxCollider
// - MiryongDropItem : 툭 치면 떨어지는 물건(Rigidbody)
using System.Collections.Generic;
using UnityEngine;

namespace Miryong
{
    public class MiryongSunPatch : MonoBehaviour
    {
        public string key = "rug";
        public Renderer patch;
        public void SetOn(bool on, float k) { if (!patch) return; var c = patch.material.color; c.a = Mathf.Lerp(c.a, on ? 0.28f : 0f, k); patch.material.color = c; }
    }
}
