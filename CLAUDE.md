# MYCATWORLD — 미룡이의 하루 (Claude 작업 인계 메모)

이 파일은 Claude가 새 세션에서 이어서 작업할 수 있도록 남긴 인계 메모입니다.
사용자는 비전공자이며 한국어로 대화합니다. 설명은 짧게, 결론부터 말합니다.

## 게임 개요
- 우리집 고양이 **미룡이**(회색 고등어 태비, 통통한 몸, 흰 얼굴·가슴·배·발)가 되어 집사가 출근한 하루를 보내는 웹 게임.
- **2D만** 남김(옆모습 단면, Canvas). 2026-12-02 사용자 결정: "3D는 빼자, 2D로만". 3D판(three.js)·웹용 3D 모델은 지웠고 git `e9a37e0`에 남아 있음.
- 집: 베란다·거실·부엌·현관·안방·작은방·화장실 + **마당**(현관 고양이 문 → 밖).
- 기획서: 2D 기획서(조절값 3절 → `game_web/shared/tuning.js`).

## 폴더
| 폴더 | 내용 |
|---|---|
| `game_web/` | 웹 게임. `2d/`(`game2d.js` 화면·조작, `layout2d.js` 배치), `shared/`(규칙 엔진 `engine.js`, 데이터 `data.js`, 화면 `hud.js`, 소리 `sound.js`, 조절값 `tuning.js`), `assets/sprites/`(PNG + `sprites.json`) |
| `game_web/start_game.bat` | 로컬 실행 (serve.ps1 → http://localhost:8765) |
| `models/glb/`, `models/blend/` | 다듬은 모델 원본(2D 그림 렌더용) |
| `unity/` | 예전 3D용 Unity C#·FBX. 새 소원·마당·장난감은 반영 안 됨 |
| `blender/` | 고양이·가구 처리, 텍스처 수정, 스프라이트 렌더 스크립트 (Blender 5.x bpy) |
| `varco_raw/` | VARCO에서 받은 원본(해시 이름). `파일목록.md`에 이름표. git에서 제외 |

## 핵심 기술 메모
- 규칙 엔진 `MiryongDay`(engine.js)는 화면과 분리. 화면이 `update(dt, ctx)`를 부르고 `events`를 꺼내 씀. dt ≤ 0이면 무시.
- 2D 추가 기능(2026-12-02):
  - 마당: `SCENES.yard`(outdoor), 고양이 문 `DOORS.d_yard`(kind 'petdoor'), 그림은 `drawYard()`가 코드로 그림. 오를 곳: 벤치(1) → 돌담(2) → 그루터기(1) → 아랫가지(2) → 나무 꼭대기(3, 'treetop').
  - 물건 떨어뜨리기: E = 가까운 가장자리 쪽으로 `NUDGE`(0.18m)씩 밀기 → 넘으면 `game.swat()`. 물건 12개(`ITEMS`).
  - 장난감: 쥐 인형 `TOYS`(물기/내려놓기/집사에게 주기 → butlerAct 'throw'), 털실 공 덮치기(`pounceYarn`), 나비 쫓기(`chaseButterfly`).
  - 소원 w9 바깥 구경, w10 장난감 놀이(놀이 묶음). 발견 15개(flowers, nest, neighbor 추가).
- 브라우저 확인: `.claude/launch.json`의 `miryong-2d`(포트 8766, 스크래치 serve 스크립트) — 세션마다 스크립트 경로가 바뀌면 고쳐 쓸 것. 시험용 `window.__game`(setTime, teleport, press, hold, forceWishes, state).
- 웹 게시본(아티팩트): https://claude.ai/artifact/EbbHhdpugzLhYdo25YGjTh
- VARCO 포인트: 2026-12-02 미룡이 재생성 시도에 350 사용(이미지 편집 50 + 3D 200 + 색상 수정 100) → 남은 56,040. 3D를 빼기로 해서 그 결과물("Grey White Tabby Cat")은 쓰지 않음.

## 남은 일
- 소리는 임시 합성음(VARCO Sound 파일로 교체 가능).
- 앉기(sit) 2D 그림이 곰처럼 꼿꼿함.
- GitHub 업로드는 사용자가 직접 함.

## 사용자 선호
- 한국어, 짧게, 결론부터.
- 강의 자료는 비전공 성인 눈높이.
- VARCO 원본은 `varco_raw/`에 두고, 그 외 파일은 새 폴더로 정리.
- 크레딧(포인트)을 쓰는 VARCO 동작은 사용자가 시킨 범위에서만.
