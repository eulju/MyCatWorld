// 조절값(ScriptableObject) — 웹판 shared/tuning.js와 같은 값
using UnityEngine;

namespace Miryong
{
    [CreateAssetMenu(fileName = "MiryongTuning", menuName = "Miryong/Tuning")]
    public class MiryongTuning : ScriptableObject
    {
        [Header("시간")] public float secPerHour = 80f; public float napSpeed = 10f;
        [Header("움직임")] public float walkSpeed = 1.35f; public float runMul = 2f; public float jumpTime = 0.4f; public int jumpLevels = 1; public float jumpReach = 1.5f; public float cameraPerLevel = 0.25f;
        [Header("기운")] public float energyStart = 80f; public float energyDecayPerHour = 3f; public float jumpEnergy = 2f; public float runEnergyPerSec = 0.35f; public float swatEnergy = 1f;
        public float mealEnergy = 20f; public float snackEnergy = 10f; public float sleepyAt = 25f; public float sleepySpeedMul = 0.7f;
        public float napAllowedAt = 70f; public float napRecoverPerHour = 20f; public float bonusSoft = 0.5f, bonusSun = 0.5f, bonusButler = 0.5f;
        public float passoutMinutes = 60f, passoutRecover = 30f;
        [Header("집사 반응")] public float rubCooldownSec = 10f, meowCooldownSec = 30f, hideFindMinutes = 15f, observeMinutes = 10f, inspectSec = 2f, lieHoldSec = 1f;
        [Header("하루")] public float dayStart = 420f, dayEnd = 1440f, bedtimeFrom = 1320f;

        public static MiryongTuning Default() => CreateInstance<MiryongTuning>();
    }
}
