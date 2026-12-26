# 34. 뽑기(가챠) 연출 프로토타입

> 상태: 프로토타입. 게임에 연결되지 않았고 배포되지 않았다. 브랜치 `work/gacha-prototype`.

## 흐름 (유저 구상)
1. 어두운 반투명 배경 위로 빛의 구슬이 내려온다.
2. 구슬을 끌거나 눌러서 기계 꼭대기의 홈에 넣는다.
3. 판을 조금만 돌리면(12도) 알아서 빠르게 돈다. 돌린 방향을 따른다.
4. 판이 다 멈추기 전, 느려지는 도중(초당 420도, `REVEAL_SPEED`)에 바로 첫 딸깍이 시작된다. 판이 한 칸씩 딸깍 넘어가며 꼭대기에 온 칸이 등급 색으로 켜진다(10칸). 희귀와 영웅은 그 칸에서 빛의 고리와 별 조각이 터진 뒤 계속 반짝이고, 영웅은 켜지기 전에 깜빡인다.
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

### 채택: 제국의 봉인고 (`seal`, 유저 결정 2026-12-26)
코덱스 내장 이미지 생성, 1장, 다시 뽑기 없음, 1254×1254. 원본 `assets/gacha-drafts/seal.png`. 프롬프트 전문:

```text
Hero prop illustration for a premium fantasy RPG summoning screen: one single ornate magical machine, original design, square 1:1 image. High-end hand-painted game concept art, NOT pixel art, NOT a photo; elegant, luxurious, clean readable shapes, delicate fine ornament, polished materials with crisp highlights.
STRICT GEOMETRY (the picture will be cut up and animated): seen exactly straight from the front, orthographic, zero perspective, zero tilt, all rings are mathematically perfect concentric circles centred on the middle of the image. From outside to inside: (1) a fixed ornate outer frame whose circular rim has a diameter of about 80 percent of the image width; (2) a broad flat rotating ring plate; on it EXACTLY TEN identical round empty sockets, equal in size, evenly spaced every 36 degrees, the first one precisely at 12 o'clock, each socket a shallow dark glass bowl with a thin decorated metal rim, generous even gaps between them, no socket touching either edge of the ring; (3) a thin separating trim ring; (4) in the centre ONE much larger empty round socket, about 34 percent of the image width, a deep dark glass lens with a rich double rim, clearly the most important part. At the very top of the outer frame sits a small crest with a vertical coin slot opening for inserting a glowing orb. At the bottom a compact pedestal foot joins the frame. All eleven sockets are empty, unlit and very dark, with nothing inside them. Light is soft, even and frontal so the ring still looks right when rotated.
Whole machine fully visible with a small margin. Background: one perfectly flat solid pure green #00FF00, no gradient, no shadow, no glow or particles on it, and none of that hue anywhere on the machine. No text, no letters, no numerals, no people, no hands, no guns or weapon shapes, no UI, no watermark.
THEME: "Imperial Seal Vault". Near-black blued steel and aged gold with crimson lacquer accents, the look of a royal treasury door crossed with a wax-seal press. The outer frame is a heavy yet refined vault rim with fine guilloche engraving like the borders of a treasury bond, gold corner clasps and two folded crimson lacquer ribbons at the sides. The ring plate is dark steel with sunburst guilloche lines and gold rivets; each of the ten sockets has a scalloped gold rim like the edge of a wax seal. The central lens has a wide crimson-lacquer and gold rim shaped as a great scalloped seal, still perfectly round. The crest is a small gold crown-like clasp with the slot in it, the foot is a stepped steel plinth with a gold plate left blank. Powerful, secretive, prestigious.
```

같은 틀의 새 기계는 위 프롬프트에서 `THEME:` 뒤와 배경색만 바꿔서 만든다(배경색은 기계에 없는 색). 나머지 네 장도 이렇게 만들었고 전문은 `codex-prompts-log.txt`에 있다.

### 뽑기마다 다른 기계 (유저 아이디어, 미정)
나머지 네 기계는 다른 뽑기용 후보로 남겨 둔다. 연출 코드는 이미 기계 그림만 바꿔 끼울 수 있다.

## 버전 (어느 쪽을 쓸지 유저 결정 전)
- **수정 전(클로드)**: 태그 `gacha-claude-v1`, 브랜치 `work/gacha-prototype`.
- **수정 후(코덱스)**: 브랜치 `work/gacha-codex`. 수정 전으로 되돌리려면 이 브랜치를 버리고 태그에서 이어 간다.

코덱스가 바꾼 것(그림, 확률, 흐름, 한 칸씩 딸깍이는 공개, 감속 도중 시작은 그대로):
- 구슬: 잡으면 커지고 홈에 가까울수록 빛이 모인다. 들어가는 순간 충격과 테두리를 타고 내려가는 빛.
- 판: 돌릴수록 뻑뻑해지다가 풀린다. 딸깍임은 천천히 당겨졌다 튕긴다.
- 일반·고급은 가볍게, 희귀·영웅은 켜지기 전에 실제 등급 색의 예고광(희귀 0.14초, 영웅 0.4초).
- 가운데 칸: 주변이 어두워지고 열 칸의 빛이 휘어 모여 한 점이 됐다가 열린다(1.58초).
- 결과: 작은 카드 열 장 뒤에 큰 카드. 안드로이드는 짧은 진동(최대 32ms). 파티클 상한 128개.
- 그리기 도우미를 `gachaLights.ts`로 분리.

클로드가 더한 것: 결과 카드의 CSS 그라데이션과 그림자가 첫 프레임을 약 0.5초 멈춰서, 구슬은 미리 그린 그림(`drawBead`)으로, 배경은 단색으로 바꿨다(약 0.03초).

## 보는 법
- 개발 서버: `npm run dev -w @moratorium/client` 후 `/gacha-preview.html`.
- 파일 하나로 묶기: `node scripts/gacha-preview.mjs <만들 파일.html>`.

## 정해야 할 것
- 무엇을 뽑는지, 뽑기마다 어떤 기계를 쓸지, 재화와 가격, 확률과 천장.
- 기획서(GDD-v2/01)의 수익 모델은 "뽑기/가챠 없음"이다. 유료로 할지 게임 재화로만 할지 정해지면 기획서도 고친다.
- 소리(유저가 무료 에셋으로 준비하기로 함).
