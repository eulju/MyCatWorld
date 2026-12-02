// 고양이 눈높이 3인칭 카메라 — 높이 = 시야(오를수록 뒤 · 위로 물러남), 벽에 막히면 위로 올림, 가리는 가구는 비쳐 보이게
using System.Collections.Generic;
using UnityEngine;

namespace Miryong
{
    public class MiryongCamera : MonoBehaviour
    {
        public MiryongCat cat;
        public Camera cam;
        public float baseDistance = 1.05f, baseHeight = 0.34f, heightPerLevel = 0.22f, ceiling = 2.28f;
        public LayerMask wallMask = ~0;
        public float fadeAlpha = 0.28f;
        float yaw;
        readonly HashSet<Renderer> faded = new HashSet<Renderer>();

        void Start() { if (!cam) cam = GetComponentInChildren<Camera>(); if (cat) yaw = cat.transform.eulerAngles.y; }

        void LateUpdate()
        {
            if (!cat) return;
            if (Input.GetMouseButton(0)) yaw += Input.GetAxis("Mouse X") * 3f;
            if (Input.GetKey(KeyCode.LeftArrow)) yaw -= 100f * Time.deltaTime;
            if (Input.GetKey(KeyCode.RightArrow)) yaw += 100f * Time.deltaTime;
            float k = 1f + cat.Level * (cat.tuning ? cat.tuning.cameraPerLevel : 0.25f);
            Vector3 head = cat.transform.position + Vector3.up * 0.26f;
            Quaternion rot = Quaternion.Euler(0, yaw, 0);
            Vector3 want = head - rot * Vector3.forward * baseDistance * k + Vector3.up * (baseHeight + cat.Level * heightPerLevel - 0.26f);
            if (Physics.Linecast(head, want, out var hit, wallMask, QueryTriggerInteraction.Ignore))
            {
                Vector3 lift = want; lift.y = Mathf.Min(ceiling, lift.y + (Vector3.Distance(head, want) - hit.distance) * 0.9f);
                want = Physics.Linecast(head, lift, out var h2, wallMask, QueryTriggerInteraction.Ignore) ? head + (lift - head).normalized * Mathf.Max(0.3f, h2.distance - 0.12f) : lift;
            }
            want.y = Mathf.Min(want.y, ceiling);
            transform.position = Vector3.Lerp(transform.position, want, Time.deltaTime * 6f);
            transform.rotation = Quaternion.LookRotation((head + Vector3.up * 0.05f) - transform.position);

            // 가리는 가구 비치게(재질이 Transparent/Fade 모드여야 함)
            foreach (var r in faded) if (r) SetAlpha(r, 1f);
            faded.Clear();
            foreach (var h in Physics.RaycastAll(transform.position, head - transform.position, Vector3.Distance(transform.position, head) - 0.15f, ~0, QueryTriggerInteraction.Ignore))
            {
                if (h.collider.GetComponentInParent<MiryongCat>()) continue;
                foreach (var r in h.collider.GetComponentsInChildren<Renderer>()) { SetAlpha(r, fadeAlpha); faded.Add(r); }
            }
        }
        static void SetAlpha(Renderer r, float a) { foreach (var m in r.materials) if (m.HasProperty("_BaseColor")) { var c = m.GetColor("_BaseColor"); c.a = a; m.SetColor("_BaseColor", c); } }
    }
}
