// 미룡이의 하루 — 조절값 (1판 기획서 3절 그대로)
// 모든 수치는 여기서만 바꾼다. 코드 안에 숫자를 박지 않는다.
export const TUNING = {
  secPerHour: 80,          // 시간당_실제초 (깨어 있을 때 게임 1시간 = 실제 80초)
  napSpeed: 10,            // 낮잠_배속
  walkSpeed: 1.35,         // 걷기_속도 m/s (몸길이 0.45m × 3)
  runMul: 2.0,             // 달리기_배수
  jumpTime: 0.4,           // 점프_시간(초)
  jumpLevels: 1,           // 점프_높이단계
  cameraPerLevel: 0.25,    // 카메라_높이당
  jumpReach: 1.5,          // 뛸 수 있는 가로 거리(m)
  energyStart: 80,         // 기운_시작
  energyDecayPerHour: 3,   // 기운_시간감소
  jumpEnergy: 2,           // 점프_기운
  runEnergyPerSec: 0.35,   // 달리기_기운 (실제초당)
  swatEnergy: 1,           // 툭치기_기운
  mealEnergy: 20,          // 밥_기운
  snackEnergy: 10,         // 간식_기운
  sleepyAt: 25,            // 졸림_기준
  sleepySpeedMul: 0.7,     // 졸림_속도배수
  napAllowedAt: 70,        // 낮잠_가능_기운
  napRecoverPerHour: 20,   // 낮잠_기본회복
  bonusSoft: 0.5, bonusSun: 0.5, bonusButler: 0.5,
  passoutMinutes: 60, passoutRecover: 30,   // 꾸벅잠
  rubCooldownSec: 10, meowCooldownSec: 30,  // 집사_반응_간격(실제초)
  hideFindMinutes: 15,     // 숨기_찾기시작(게임분)
  greetWindow: [18 * 60, 18 * 60 + 30],     // 마중 판정창
  farewellWindow: [8 * 60 + 30, 8 * 60 + 40], // 배웅 판정창
  inspectSec: 2,           // 킁킁 시간(실제초)
  observeMinutes: 10,      // 집사 관찰(게임분)
  lieHoldSec: 1.0,         // Z 꾹 (짧게 = 발라당)
  dayStart: 7 * 60, dayEnd: 24 * 60, bedtimeFrom: 22 * 60,
};
