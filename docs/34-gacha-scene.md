# 34. 뽑기(가챠) 연출 프로토타입

> 상태: 프로토타입. 게임에 연결되지 않았고 배포되지 않았다. 브랜치 `work/gacha-prototype`.

## 흐름 (유저 구상)
1. 어두운 반투명 배경 위로 빛의 구슬이 내려온다.
2. 구슬을 끌거나 눌러서 기계 꼭대기의 홈에 넣는다.
3. 판을 조금만 돌리면(12도) 알아서 빠르게 돌고, 터치할 때까지 계속 돈다(초당 1170도). 돌린 방향을 따른다.
4. 터치하면 느려지기 시작한다(약 1초). 판이 다 멈추기 전, 느려지는 도중(초당 420도, `REVEAL_SPEED`)에 바로 첫 딸깍이 시작된다. 그다음부터는 **터치 한 번에 한 칸**이다. 멈추는 동안의 터치는 무시하고, 칸이 켜진 뒤의 터치는 하나까지 이어 받는다. 판이 한 칸씩 딸깍 넘어가며 꼭대기에 온 칸이 등급 색으로 켜진다(10칸). 희귀와 영웅은 그 칸에서 빛의 고리와 별 조각이 터진 뒤 계속 반짝이고, 영웅은 켜지기 전에 깜빡인다.
5. 열 칸이 다 켜지면 기다렸다가, 터치하면 빛이 가운데로 모이고 마지막 큰 칸이 켜진다. 이 칸만 확률이 보정된다.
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

## 버전 (유저 결정 2026-12-26: 클로드 버전 + 코덱스의 광선 마감)
- **채택**: 이 브랜치 `work/gacha-prototype`. 굵기, 퍼지는 크기, 박자는 클로드 버전 그대로. 원과 직선의 마감과 투명도 흐름만 코덱스 버전에서 가져왔다.
  - 퍼지는 원: 흰 심 대신 등급 색, 처음에 확 밝고 끝에 길게 옅어진다.
  - 뻗는 광선: 터질 때 가장 밝고 잔잔하게 가라앉는다. 터지는 순간 흰 십자 빛이 겹친다. 가운데 칸은 광선이 구슬 위에 그려진다.
  - 가운데로 모이는 빛(유저 피드백으로 다시 그림): 두꺼운 줄기 5개와 아주 가는 줄기 5개가 길게 소용돌이치며 들어간다. 중간 굵기는 두지 않는다. 자잘한 빛 알갱이는 모으는 동안 나오지 않는다.
  - 구슬 조명: 코덱스 방식. 구슬을 잡으면 빛기둥이 좁아지고, 홈에 가까울수록 홈이 밝아지며 둘레의 원이 조여든다.
  - 구슬을 넣은 뒤 판을 타고 내려가는 빛도 꼬리가 따라오며 사라진다.
- 섞기 전 클로드 버전: 태그 `gacha-claude-v1`. 코덱스 버전: 브랜치 `work/gacha-codex`.

## 보는 법
- 개발 서버: `npm run dev -w @moratorium/client` 후 `/gacha-preview.html`.
- 파일 하나로 묶기: `node scripts/gacha-preview.mjs <만들 파일.html>`.

## 정해야 할 것
- 무엇을 뽑는지, 뽑기마다 어떤 기계를 쓸지, 재화와 가격, 확률과 천장.
- 기획서(GDD-v2/01)의 수익 모델은 "뽑기/가챠 없음"이다. 유료로 할지 게임 재화로만 할지 정해지면 기획서도 고친다.
- 소리(유저가 무료 에셋으로 준비하기로 함).
