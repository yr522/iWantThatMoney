# 34. 뽑기(가챠) 연출 프로토타입

> 상태: 프로토타입. 게임에 연결되지 않았고 배포되지 않았다. 브랜치 `work/gacha-prototype`.

## 흐름 (유저 구상)
1. 어두운 반투명 배경 위로 빛의 구슬이 내려온다.
2. 구슬을 끌거나 눌러서 기계 꼭대기의 홈에 넣는다.
3. 판을 조금만 돌리면(12도) 알아서 빠르게 돈다. 돌린 방향을 따른다.
4. 판이 한 칸씩 딸깍 넘어가며 꼭대기에 온 칸이 등급 색으로 켜진다(10칸).
5. 빛이 가운데로 모이고 마지막 큰 칸이 켜진다. 이 칸만 확률이 보정된다.
6. 결과 화면. 언제든 건너뛸 수 있다.

## 구조
- `apps/client/src/gacha/gachaRules.ts`: 칸 수, 확률, 굴림. **확률은 임시값**(10칸: 일반 56 / 고급 30 / 희귀 12 / 영웅 2, 가운데: 희귀 85 / 영웅 15). 실제로 붙일 때는 서버가 굴리고 화면은 결과만 보여 준다.
- `gachaWheel.ts`: 회전과 딸깍임 계산. 테스트 `test/gachaWheel.test.ts`.
- `gachaStage.ts`: 그리기와 손 조작. WebGL이 아닌 2D 캔버스라서 게임 화면 위에 얹어도 폰의 WebGL 개수를 늘리지 않는다.
- `preview.ts`, `preview.css`, `gacha-preview.html`: 시험 페이지. 게임 빌드에는 들어가지 않는다.

## 그림
- 원본: `assets/gacha-drafts/<sun|moon|window|garden|seal>.png` (코덱스, 프롬프트는 `codex-prompts-log.txt`).
- `node scripts/gacha-layers.mjs [이름]`: 배경을 지우고 고정된 틀과 도는 판으로 나눈다. 칸 간격이 정확히 36도가 되게 판을 다듬는다.

## 보는 법
- 개발 서버: `npm run dev -w @moratorium/client` 후 `/gacha-preview.html`.
- 파일 하나로 묶기: `node scripts/gacha-preview.mjs <만들 파일.html>`.

## 정해야 할 것
- 기계 테마, 무엇을 뽑는지, 재화와 가격, 확률과 천장.
- 기획서(GDD-v2/01)의 수익 모델은 "뽑기/가챠 없음"이다. 유료로 할지 게임 재화로만 할지 정해지면 기획서도 고친다.
- 소리(유저가 무료 에셋으로 준비하기로 함).
