# MYCATWORLD — 미룡이의 하루 (Claude 작업 인계 메모)

이 파일은 Claude가 새 세션에서 이어서 작업할 수 있도록 남긴 인계 메모입니다.
사용자는 비전공자이며 한국어로 대화합니다. 설명은 짧게, 결론부터 말합니다.

## 게임 개요
- 우리집 고양이 **미룡이**(회색 고등어 태비, 통통한 몸, 흰 얼굴·가슴·배·발)가 되어 집사가 출근한 하루를 보내는 웹 게임.
- **2D**(옆모습 단면, Canvas)와 **3D**(three.js, 고양이 눈높이 3인칭) 두 가지. 예전 이름 "1판/2판"은 "2D/3D"로 바꿈.
- 집: 평범한 집 구조 + 대리석 바닥. 가구·장난감 23종은 VARCO 3D로 만들고 Blender로 다듬음.
- 기획서: 2D 기획서(조절값 3절 → `game_web/shared/tuning.js`), 3D 컨셉 기획서.

## 폴더
| 폴더 | 내용 |
|---|---|
| `game_web/` | 웹 게임. `2d/`, `3d/`, `shared/`(규칙 엔진 `engine.js`, 데이터 `data.js`, 화면 `hud.js`, 소리 `sound.js`, 조절값 `tuning.js`), `assets/models/*.gltf.json`(3D 모델, base64 내장), `assets/sprites/`(2D용 PNG), `lib/`(three.js r170) |
| `game_web/start_game.bat` | 로컬 실행 (serve.ps1 → http://localhost:8765) |
| `models/glb/`, `models/blend/` | 다듬은 모델 원본(GLB), Blender 파일 |
| `unity/` | Unity용 C# 스크립트(엔진 포팅, 집 짓기 에디터 메뉴), FBX, `README_Unity.md`. 문법 검사만 했고 Unity에서 컴파일 확인은 안 함 |
| `blender/` | 고양이·가구 처리, 텍스처 수정, 스프라이트 렌더 스크립트 (Blender 5.x bpy) |
| `tools/` | `tools_gen_unity_layout.mjs` (3D 배치 → Unity 레이아웃 C# 생성) |
| `varco_raw/` | VARCO에서 받은 원본(해시 이름). `파일목록.md`에 이름표. git에서 제외 |

## 핵심 기술 메모
- 규칙 엔진 `MiryongDay`는 2D·3D·Unity(C# 포팅) 공용. dt ≤ 0이면 무시.
- 3D 모델은 아티팩트 호스팅 때문에 `.gltf.json`(버퍼 base64)으로 두고, JS에서 메모리상 GLB로 만들어 `GLTFLoader.parse`.
- 고양이: VARCO 리깅(사족 보행) + 무료 애니메이션 10종(walk, idle, stand, trot, run, gallop, stretch, liedown, sit, shake)을 NLA 트랙으로 합침. 키 0.31m. 30k 삼각형. 등의 흰 줄 얼룩·이마 얼룩은 UV 텍스처 직접 수정.
- 게임에선 달리기에 trot 사용(VARCO run은 척추가 180° 뒤집혀 있었음).
- 집사는 다리·손만 코드로 그림.
- 웹 게시본(아티팩트): https://claude.ai/artifact/EbbHhdpugzLhYdo25YGjTh
- VARCO 사용 포인트 누계: 약 6,050 (2026-12-02 기준, 남은 포인트 56,390).

## 진행 중 / 남은 일 (2026-12-02)
1. **미룡이 3D 다시 만들기** — 사용자 요청: "미룡이의 3D 모션이 이상하다". 원인: 몸이 너무 둥글고 다리가 짧게 몸에 붙어 있어 리깅 모션이 뭉개짐, 꼬리가 바닥에 닿음.
   - 원래 미룡이 원본 이미지: VARCO 내 에셋 "Gray Striped Cat"(통통, 흰 얼굴·큰 초록 눈·굵은 줄무늬)의 첫 썸네일.
   - 시도 1: 새 이미지 → 3D "Grey Tabby Cat" 생성. 너무 날씬해서 원래 미룡이와 안 닮음 → 쓰지 않기로.
   - 다음 할 일: 원본 이미지를 VARCO "이미지 편집"으로 고쳐 **생김새는 그대로(통통·흰 얼굴), 옆모습, 네 다리가 몸에서 분리되어 보이게, 꼬리는 바닥·몸에서 떨어지게** → 3D 생성(200P) → 애니메이션 스튜디오 리깅·모션 → `blender/process_cat.py`, `fix_cat_texture.py`로 처리 → 스프라이트 재렌더 → 2D·3D·Unity 교체.
   - 크레딧(포인트)을 쓰는 VARCO 동작은 사용자가 시킨 범위에서만.
2. **앉기(sit) 동작 자연스럽게** — 현재 sit은 곰처럼 꼿꼿이 선 느낌. 새 리그의 sit이 어색하면 Blender에서 직접 앉기 포즈/전환 동작을 만든다(엉덩이 내리고 앞발 모으고 꼬리 감기).
3. 반영 후 아티팩트 재게시, PC 폴더(`C:\Users\mbc\Desktop\game\MYCATWORLD`)에 저장.

## 사용자 선호
- 한국어, 짧게, 결론부터.
- 강의 자료는 비전공 성인 눈높이.
- VARCO 원본은 `varco_raw/`에 두고, 그 외 파일은 새 폴더로 정리.
