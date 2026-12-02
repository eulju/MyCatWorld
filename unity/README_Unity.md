# 미룡이의 하루 — Unity로 옮기기 (선택)

웹판과 **같은 규칙 · 같은 집 배치**를 Unity 6에서 쓸 수 있게 만든 스크립트입니다.
Unity를 쓰지 않는다면 이 폴더는 무시해도 됩니다(웹판만으로 게임이 돌아갑니다).

## 넣는 순서 (Unity 6 · URP 3D 프로젝트)
1. 새 프로젝트: Unity Hub → **Universal 3D(URP)** 템플릿. (교육에서 쓰는 6000.4.0f1, 또는 이 PC의 6000.6.x)
2. 이 폴더의 `Scripts` 폴더를 `Assets/Miryong/Scripts`로, `Models` 폴더를 `Assets/Miryong/Models`로 복사.
3. **Edit → Project Settings → Player → Active Input Handling = Both** (스크립트가 `Input.GetKey`를 씀).
4. **Window → Package Manager → AI Navigation** 설치(집사가 NavMesh로 걸음).
5. 메뉴 **Tools → 미룡이 → 집 짓기 (2판 배치)** → [집 짓기].
   - 바닥(대리석) · 벽 · VARCO 가구 23개 · 오를 자리 · 숨을 곳 · 햇볕 칸 · 떨어뜨릴 물건 8개 · 미룡이 · 집사 다리 · 빛이 한 번에 생깁니다.
   - 가구 정면이 벽을 보고 있으면 창의 **가구 방향 보정**에 180을 넣고 다시 짓습니다.
6. ▶ 재생. 키: WASD 걷기 · Shift 달리기 · Space 오르기(R 자리 바꾸기) · C 내려가기 · E 행동 · Q 야옹 · Z 꾹 눕기(짧게 발라당) · Tab 일기 · 마우스 왼쪽 끌기/←→ 카메라

## 파일
| 파일 | 하는 일 |
|---|---|
| `Core/MiryongDay.cs` | 하루 규칙(시계 · 기운 · 낮잠 · 소원 8개 · 집사 반응 6가지 · 발견 12개 · 일기) — 웹판 `shared/engine.js`와 같음 |
| `Core/MiryongData.cs` · `MiryongTuning.cs` | 소원 · 발견 · 집사 일과표 · 햇볕 표 / 조절값(ScriptableObject: Create → Miryong → Tuning) |
| `Generated/MiryongLayout.cs` | 집 배치표. 웹판 `web/3d/layout3d.js`에서 자동 생성(`node tools_gen_unity_layout.mjs`) |
| `Cat/MiryongCat.cs` | 미룡이 조작. 정해진 자리 사이 점프(빗나감 · 떨어짐 없음), 가장자리에서 멈춤 |
| `Cat/MiryongCamera.cs` | 고양이 눈높이 카메라. 오를수록 넓게, 벽에 막히면 위로, 가리는 가구는 비침 |
| `Butler/MiryongButler.cs` | 집사(다리 · 손). 일과표대로 NavMesh 이동, 고양이를 밟지 않음 |
| `MiryongDirector.cs` | 하루 진행 · E/Q 행동 · 빛 · 화면 글(간단한 OnGUI) · 일기 |
| `Editor/MiryongHouseBuilder.cs` | 집 짓기 창 |

## 미룡이 애니메이션
`Models/miryong.fbx` 안에 VARCO 애니메이션 10개가 들어 있습니다:
`idle · stand · walk · trot · run · gallop · stretch · liedown · sit · shake`
Animator Controller를 만들어 파라미터 `Speed(float)` `Lie(bool)` `Sleep(bool)` `Jump(trigger)`에 연결하세요.
(0 → idle, 1 → walk, 2 → trot / Jump → gallop / Lie → liedown 마지막 프레임 유지)

## 아직 손으로 할 것
- 소리: VARCO Sound로 만든 소리를 `MiryongDirector`의 meow · purr · stamp · tok · door 칸에 넣기
- 화면 글을 UI Toolkit/UGUI로 예쁘게 바꾸기(지금은 확인용 OnGUI)
- 커튼 · 창문 유리 · 문 같은 작은 소품은 상자로 대신 만들어져 있음
