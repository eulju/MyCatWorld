// 집사 — 다리와 손만 보인다. 일과표(MiryongTables.Schedule)대로 NavMesh로 움직이고, 고양이를 절대 밟지 않는다.
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.AI;

namespace Miryong
{
    [System.Serializable]
    public class ButlerSpot { public string loc; public Transform point; public bool vanish; public string pose = "stand"; }

    [RequireComponent(typeof(NavMeshAgent))]
    public class MiryongButler : MonoBehaviour
    {
        public List<ButlerSpot> spots = new List<ButlerSpot>();   // bed, bath, kitchen, dress, door, away, sofa, desk
        public Transform frontDoor, bathDoor;
        public Animator legs;                                   // Walk(bool), Sit(bool), Lie(bool)
        public Transform hand;                                  // 쓰다듬기 · 줍기용 손
        public MiryongCat cat;
        NavMeshAgent agent; ButlerSpot target; float handT = -1; Vector3 handTarget;
        public bool Visible { get; private set; } = true;

        void Awake() { agent = GetComponent<NavMeshAgent>(); agent.speed = 1.1f; agent.stoppingDistance = 0.05f; }

        public void GoTo(string loc)
        {
            if (loc == "cat" && cat) { var p = cat.transform.position + cat.transform.forward * 0.5f; Show(true); agent.SetDestination(p); target = null; return; }
            target = spots.Find(s => s.loc == loc);
            if (target == null) return;
            if (!Visible && !target.vanish) { transform.position = (loc == "door" && frontDoor ? frontDoor : bathDoor ? bathDoor : transform).position; agent.Warp(transform.position); Show(true); }
            agent.SetDestination(target.point.position);
        }
        void Show(bool v) { Visible = v; foreach (var r in GetComponentsInChildren<Renderer>()) r.enabled = v; }

        public void Pet(Vector3 at) { handT = 0; handTarget = at; }

        public void Tick(float dt)
        {
            // 고양이가 바로 앞 길에 있으면 잠시 멈춤(밟지 않음)
            if (cat && cat.CurrentSpot == null)
            {
                Vector3 d = cat.transform.position - transform.position; d.y = 0;
                agent.isStopped = d.magnitude < 0.5f && Vector3.Dot(d.normalized, agent.velocity.normalized) > 0.5f;
            }
            bool arrived = !agent.pathPending && agent.remainingDistance <= agent.stoppingDistance + 0.02f;
            if (arrived && target != null)
            {
                if (target.vanish) Show(false);
                transform.rotation = Quaternion.Slerp(transform.rotation, target.point.rotation, dt * 5f);
            }
            if (legs)
            {
                legs.SetBool("Walk", agent.velocity.sqrMagnitude > 0.01f);
                legs.SetBool("Sit", arrived && target != null && target.pose == "sit");
                legs.SetBool("Lie", arrived && target != null && target.pose == "lie");
            }
            if (hand && handT >= 0)
            {
                handT += dt; float k = Mathf.Sin(Mathf.Clamp01(handT / 1.6f) * Mathf.PI);
                hand.gameObject.SetActive(true);
                hand.position = Vector3.Lerp(transform.position + Vector3.up * 1.15f, handTarget, k);
                if (handT > 1.6f) { handT = -1; hand.gameObject.SetActive(false); }
            }
        }
    }
}
