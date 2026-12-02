// 미룡이 조작 — 정해진 자리 사이를 뛴다(뛸 곳 표시 → 그 자리에 정확히 착지 · 빗나감/떨어짐 없음)
// 키: WASD 걷기 · Shift 달리기 · Space 오르기(R 자리 바꾸기) · C 내려가기 · E 행동 · Q 야옹 · Z 꾹 눕기/짧게 발라당
// 필요: CharacterController(바닥 걷기용), Animator(파라미터는 아래 AnimatorParams 참고) 또는 Animation 없이도 동작
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Miryong
{
    [RequireComponent(typeof(CharacterController))]
    public class MiryongCat : MonoBehaviour
    {
        public MiryongTuning tuning;
        public Transform cameraRig;          // MiryongCamera가 붙은 물체(이동 기준 방향)
        public Animator animator;            // Speed(float), Run(bool), Jump(trigger), Lie(bool), Sleep(bool), Shake(trigger), Stretch(trigger)
        public Transform pawMarker;          // 뛸 곳 표시(발자국 모양 물체)
        public GameObject tailTip;           // 숨었을 때 보이는 꼬리 끝
        public Renderer[] bodyRenderers;

        public MiryongSpot CurrentSpot { get; private set; }  // null = 바닥
        public bool Moving { get; private set; }
        public bool Running { get; private set; }
        public bool Busy => jumping || sniffT > 0 || Game.lying;
        public int Level => CurrentSpot ? CurrentSpot.level : 0;
        public MiryongDay Game { get; set; }

        CharacterController cc;
        bool jumping; Vector3 jFrom, jTo; float jT, jDur; MiryongSpot jSpot;
        float sniffT; string sniffId; float zDown = -1;
        readonly List<MiryongSpot> targets = new List<MiryongSpot>(); int tIdx;
        public System.Action<string, string, float> Say;    // (누가, 글, 초)

        void Awake() { cc = GetComponent<CharacterController>(); if (!tuning) tuning = MiryongTuning.Default(); }

        public SpotInfo SpotInfoNow()
        {
            if (CurrentSpot) return CurrentSpot.Info();
            return new SpotInfo { id = "floor", name = "바닥", level = 0 };
        }

        public void Tick(float dt)
        {
            if (Game == null) return;
            // 눕기 · 발라당
            if (Input.GetKeyDown(KeyCode.Z)) zDown = Time.time;
            if (zDown > 0 && !Game.lying && !jumping && Time.time - zDown >= tuning.lieHoldSec) { zDown = -1; Game.Lie(); }
            if (Input.GetKeyUp(KeyCode.Z) && zDown > 0) { if (!Game.lying) Game.Roll(); zDown = -1; }
            if (Game.lying && (Input.GetKeyDown(KeyCode.W) || Input.GetKeyDown(KeyCode.A) || Input.GetKeyDown(KeyCode.S) || Input.GetKeyDown(KeyCode.D) || Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown(KeyCode.E))) Game.Wake("key");

            // 걷기
            Vector2 inp = Vector2.zero;
            if (!Busy && !Game.hidden) inp = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
            Running = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
            Moving = inp.sqrMagnitude > 0.01f;
            if (Moving)
            {
                Vector3 fwd = cameraRig ? Vector3.ProjectOnPlane(cameraRig.forward, Vector3.up).normalized : Vector3.forward;
                Vector3 right = Vector3.Cross(Vector3.up, fwd);
                Vector3 dir = (fwd * inp.y + right * inp.x).normalized;
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), dt * 10f);
                float speed = tuning.walkSpeed * 0.75f * (Running ? tuning.runMul : 1f) * Game.SpeedMul;
                if (CurrentSpot == null) cc.Move(dir * speed * dt + Vector3.down * 2f * dt);
                else { cc.enabled = false; transform.position = CurrentSpot.ClampOnTop(transform.position + dir * speed * dt, 0.06f); cc.enabled = true; }  // 가장자리에서 멈춤
            }

            // 뛸 곳
            targets.Clear();
            if (!Busy && !Game.hidden) targets.AddRange(FindTargets());
            if (Input.GetKeyDown(KeyCode.R) && targets.Count > 0) tIdx = (tIdx + 1) % targets.Count;
            if (tIdx >= targets.Count) tIdx = 0;
            var tg = targets.Count > 0 ? targets[tIdx] : null;
            if (pawMarker) { pawMarker.gameObject.SetActive(tg); if (tg) pawMarker.position = Landing(tg) + Vector3.up * 0.015f; }
            if (Input.GetKeyDown(KeyCode.Space) && tg)
            {
                if (!Game.CanClimbTo(tg.level) && tg.level > Level) Say?.Invoke("cat", "너무 졸려서 못 올라가…", 2f);
                else StartJump(tg, Landing(tg), false);
            }
            if (Input.GetKeyDown(KeyCode.C) && !Busy && CurrentSpot) JumpDown();

            // 진행
            if (jumping)
            {
                jT += dt / jDur; float k = Mathf.Clamp01(jT);
                Vector3 p = Vector3.Lerp(jFrom, jTo, k); p.y += Mathf.Sin(Mathf.PI * k) * Mathf.Max(0.18f, (jTo.y - jFrom.y) * 0.35f + 0.18f);
                cc.enabled = false; transform.position = p; cc.enabled = true;
                if (k >= 1) { jumping = false; CurrentSpot = jSpot; cc.enabled = CurrentSpot == null; }
            }
            if (sniffT > 0) { sniffT -= dt; if (sniffT <= 0) Game.Inspect(sniffId); }

            // 숨기 · 모습
            if (tailTip) tailTip.SetActive(Game.hidden);
            if (bodyRenderers != null) foreach (var r in bodyRenderers) if (r) r.enabled = !Game.hidden;
            if (animator)
            {
                animator.SetFloat("Speed", Moving ? (Running ? 2f : 1f) : 0f);
                animator.SetBool("Lie", Game.lying); animator.SetBool("Sleep", Game.asleep);
            }
        }

        IEnumerable<MiryongSpot> FindTargets()
        {
            Vector3 p = transform.position, f = transform.forward;
            return MiryongSpot.All.Where(s => s != CurrentSpot && s.level > 0 && s.level <= Level + tuning.jumpLevels && s.HorizontalDistance(p) <= tuning.jumpReach)
                .Where(s => { Vector3 c = s.WorldBounds.center - p; c.y = 0; return Vector3.Dot(c.normalized, f) > -0.2f || s.HorizontalDistance(p) < 0.15f; })
                .OrderBy(s => { Vector3 c = s.WorldBounds.center - p; c.y = 0; return -Vector3.Dot(c.normalized, f) * 3f - s.level * 0.8f + s.HorizontalDistance(p); });
        }
        Vector3 Landing(MiryongSpot s) => s.ClampOnTop(transform.position + transform.forward * 0.3f, 0.12f);

        void StartJump(MiryongSpot s, Vector3 to, bool down)
        {
            jumping = true; jFrom = transform.position; jTo = to; jT = 0; jDur = down ? 0.35f : tuning.jumpTime; jSpot = s;
            Vector3 d = to - jFrom; d.y = 0; if (d.sqrMagnitude > 0.003f) transform.rotation = Quaternion.LookRotation(d);
            if (!down) Game.Jumped();
            if (animator) animator.SetTrigger("Jump");
        }
        void JumpDown()
        {
            Vector3 p = transform.position;
            var below = MiryongSpot.All.Where(s => s.TopY < p.y - 0.04f && s.level > 0 && s.Contains(p, -0.05f)).OrderByDescending(s => s.TopY).FirstOrDefault();
            if (below) { StartJump(below, below.ClampOnTop(p, 0.1f), true); return; }
            // 바닥: 앞쪽에서 비어 있는 곳 찾기(언제나 바닥까지 내려가는 길이 있다)
            Vector3 f = transform.forward;
            for (float r = 0.35f; r < 2.5f; r += 0.1f)
                for (int i = 0; i < 16; i++)
                {
                    float a = i * Mathf.PI / 8f; Vector3 q = p + (f * r) + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * (i == 0 ? 0 : r * 0.5f); q.y = 0;
                    if (!Physics.CheckSphere(q + Vector3.up * 0.15f, 0.12f, ~0, QueryTriggerInteraction.Ignore)) { StartJump(null, q, true); return; }
                }
        }

        public void StartSniff(string id) { sniffT = tuning.inspectSec; sniffId = id; Say?.Invoke("cat", "킁킁…", 1.6f); }
        public MiryongSpot CurrentTarget => targets.Count > 0 ? targets[tIdx] : null;
    }
}
