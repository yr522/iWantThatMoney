# 마우스 포인터 2차 시안 — 코덱스 요청과 결과 (2026-12-15)

> 결정(2026-12-15): 유저가 2차 3종 대신 1차 8종 세트(../cursors/)를 쓰기로 했다. 이 폴더는 기록용.

1차 상태별 포인터 세트(../cursors/)는 유저가 별로라고 해서, 기본 포인터부터 컨셉 3개로 다시 뽑았다. 모두 "벡터 아이콘처럼" 그려 달라고 했다. board.png: 큰 그림과 실제 크기(32px), 종이·어두운 화면 비교.

## A 밀랍 인장 화살표 — A-seal-arrow.png

### 요청

```text
웹 RPG의 마우스 포인터 시안을 imagegen으로 하나 그려 주세요.

[컨셉 A — 밀랍 인장 화살표]
키워드: 미니멀, 각진 모던 화살표, 서명·도장, 계약 체결.
모양: 윈도우 기본 화살표보다 날렵하고 각진 잉크색 화살표. 꼬리 끝(오른쪽 아래)에 작고 동그란 붉은 밀랍 인장이 찍혀 있는 느낌(인장 안 무늬는 단순한 점이나 짧은 선 하나). 고급 문구 브랜드 로고처럼 절제된 느낌.
저장: docs/assets/theme-2027/cursors-r2/A-seal-arrow.png (폴더 없으면 만들기)

[공통 — 꼭 지킬 것]
- 화풍: **벡터 아이콘처럼.** SVG로 그린 것 같은 평평한 단색 면, 칼같이 또렷한 가장자리, 일정한 굵기의 외곽선. 그라데이션·질감·노이즈·광택·그림자·빛번짐·붓 자국·종이 질감 전부 금지. 색은 3~4개만. 도트(픽셀)풍 금지.
- 게임 테마 "계약 장부": 종이 #F4F1EA, 잉크 #1E1E1E, 붉은 밀랍 #B3262E(진한 쪽 #8A1C23), 밝은 종이색 #FBF5EE.
- 32x32 픽셀로 줄여도 한눈에 알아봐야 함: 큰 실루엣, 굵은 면, 내부 디테일 1~2개까지만. 얇은 선 금지.
- 밝은 종이 위와 어두운 게임 화면 위 둘 다에서 보이도록 바깥 테두리 두 겹: 맨 바깥 잉크 #1E1E1E, 그 안쪽 종이색 #FBF5EE.
- 클릭 지점(뾰족한 끝)은 반드시 왼쪽 위를 향하게(윈도우 기본 화살표와 같은 방향, 약 45도 기울어진 느낌의 실루엣).
- 캔버스 1024x512, 가로 2칸(칸마다 512x512), 칸 사이 선·글자·번호 없음.
  왼쪽 칸: 기본 포인터. 오른쪽 칸: 같은 모양의 "누를 수 있는 곳" 버전(주된 면을 붉은 밀랍 #B3262E로).
  두 칸 모두 뾰족한 끝을 칸 기준 좌표 (40,40)에 두고, 포인터가 칸의 75~85%를 채우게 크게.
- 배경: 진짜 투명 PNG. 안 되면 완전히 평평한 순수 마젠타 #FF00FF.
- 다른 파일은 절대 수정·삭제하지 마세요(특히 assets/user-temp/, temp_download/). git 커밋 금지. 서버를 띄우지 마세요. 마음에 안 들면 최대 2번까지만 다시 생성.
- 끝나면 파일 경로·해상도·배경(투명/마젠타)과, imagegen에 실제로 넣은 프롬프트 전문을 보고하세요.
```

### 코덱스 보고(imagegen 프롬프트 포함)

[A-seal-arrow.png](C:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/assets/theme-2027/cursors-r2/A-seal-arrow.png)에 저장했습니다. **1024×512 PNG, 실제 알파 투명 배경**입니다. 왼쪽은 잉크색 기본 포인터, 오른쪽은 밀랍색 클릭 가능 포인터입니다.

생성본을 지정한 네 가지 색으로 보정하고, 각 칸에서 클릭 지점을 `(40, 40)`에 맞췄습니다. 칸별로 32×32까지 축소해 밝은 종이색과 어두운 배경에서 화살표와 이중 테두리를 확인했습니다.

**imagegen에 입력한 프롬프트 전문**

```text
웹 RPG “계약 장부”용 2프레임 마우스 커서 시안 한 장을 생성한다. 1024×512 투명 PNG, 가로로 나란한 512×512 칸 두 개. 칸 경계는 가상의 기준이며 실제 구분선, 글자, 숫자, 배경, 장식은 없다.

두 칸에 동일한 모양과 크기의 커서를 하나씩 배치한다. 왼쪽 위로 약 45도 향하는 윈도우 기본 커서 방향을 유지하면서 더 날렵하고 각진 모던 화살표. 오른쪽 아래를 향해 내려오는 짧고 굵은 꼬리 끝에 작고 동그란 붉은 밀랍 인장이 붙어 있고, 인장 안에는 점이나 짧고 굵은 선 하나만 있다. 서명과 도장을 연상시키는 절제된 고급 문구 브랜드 로고 느낌. 클릭 지점인 맨 바깥 뾰족한 끝은 각 칸의 (40,40), 전체 이미지의 (40,40)과 (552,40)에 맞춘다. 각 포인터의 외곽 폭과 높이는 칸의 75~85%로 크게 잡는다.

왼쪽은 기본 상태로 화살표 주 면을 잉크 #1E1E1E로 채운다. 오른쪽은 클릭 가능 상태로 동일한 화살표 주 면만 붉은 밀랍 #B3262E로 바꾼다. 두 상태 모두 화살표 실루엣의 맨 바깥은 일정하게 굵은 잉크 #1E1E1E 테두리, 바로 안쪽에는 일정하게 굵은 밝은 종이색 #FBF5EE 테두리를 둔다. 두 테두리 모두 32×32로 줄였을 때 밝은 종이 #F4F1EA와 어두운 게임 화면 양쪽에서 읽힐 만큼 또렷해야 한다. 인장은 두 칸 모두 #B3262E로 채우고 필요한 경우 음영 없이 단일 각인에만 #8A1C23을 쓴다. 불투명 색은 최대 4개.

SVG로 그린 벡터 아이콘처럼 평평한 단색 면, 칼같이 또렷한 모서리, 일정한 테두리 두께, 큰 실루엣과 굵은 면. 32×32에서도 형태가 즉시 읽혀야 한다. 얇은 선, 도트풍, 그라데이션, 질감, 노이즈, 광택, 그림자, 빛번짐, 붓 자국, 종이 질감, 입체 표현은 전부 금지. 아이콘 밖은 실제 알파가 있는 완전 투명. 실제 투명 출력이 불가능할 때만 배경을 균일한 순수 마젠타 #FF00FF로 채운다.
```

## B 깃펜 — B-quill.png

### 요청

```text
웹 RPG의 마우스 포인터 시안을 imagegen으로 하나 그려 주세요.

[컨셉 B — 깃펜]
키워드: 깃털 펜(quill), 고전 계약서 서명, 우아함, 중세 서기관.
모양: 깃펜 하나가 통째로 포인터. 펜촉 끝이 왼쪽 위를 향하고, 깃털은 오른쪽 아래로 뻗음. 깃털은 큰 덩어리 실루엣 2~3갈래로 단순화(가는 깃털 결 표현 금지). 펜촉 부분은 잉크색, 깃털은 종이색 면 + 잉크 외곽선.
"누를 수 있는 곳" 버전은 깃털을 붉은 밀랍색으로.
저장: docs/assets/theme-2027/cursors-r2/B-quill.png (폴더 없으면 만들기)

[공통 — 꼭 지킬 것]
- 화풍: **벡터 아이콘처럼.** SVG로 그린 것 같은 평평한 단색 면, 칼같이 또렷한 가장자리, 일정한 굵기의 외곽선. 그라데이션·질감·노이즈·광택·그림자·빛번짐·붓 자국·종이 질감 전부 금지. 색은 3~4개만. 도트(픽셀)풍 금지.
- 게임 테마 "계약 장부": 종이 #F4F1EA, 잉크 #1E1E1E, 붉은 밀랍 #B3262E(진한 쪽 #8A1C23), 밝은 종이색 #FBF5EE.
- 32x32 픽셀로 줄여도 한눈에 알아봐야 함: 큰 실루엣, 굵은 면, 내부 디테일 1~2개까지만. 얇은 선 금지.
- 밝은 종이 위와 어두운 게임 화면 위 둘 다에서 보이도록 바깥 테두리 두 겹: 맨 바깥 잉크 #1E1E1E, 그 안쪽 종이색 #FBF5EE.
- 클릭 지점(뾰족한 끝)은 반드시 왼쪽 위를 향하게(윈도우 기본 화살표와 같은 방향, 약 45도 기울어진 느낌의 실루엣).
- 캔버스 1024x512, 가로 2칸(칸마다 512x512), 칸 사이 선·글자·번호 없음.
  왼쪽 칸: 기본 포인터. 오른쪽 칸: 같은 모양의 "누를 수 있는 곳" 버전(주된 면을 붉은 밀랍 #B3262E로).
  두 칸 모두 뾰족한 끝을 칸 기준 좌표 (40,40)에 두고, 포인터가 칸의 75~85%를 채우게 크게.
- 배경: 진짜 투명 PNG. 안 되면 완전히 평평한 순수 마젠타 #FF00FF.
- 다른 파일은 절대 수정·삭제하지 마세요(특히 assets/user-temp/, temp_download/). git 커밋 금지. 서버를 띄우지 마세요. 마음에 안 들면 최대 2번까지만 다시 생성.
- 끝나면 파일 경로·해상도·배경(투명/마젠타)과, imagegen에 실제로 넣은 프롬프트 전문을 보고하세요.
```

### 코덱스 보고(imagegen 프롬프트 포함)

깃펜 포인터 시안을 [docs/assets/theme-2027/cursors-r2/B-quill.png](C:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/assets/theme-2027/cursors-r2/B-quill.png)에 저장했습니다. 왼쪽은 종이색 기본 포인터, 오른쪽은 붉은 밀랍색 클릭 가능 포인터입니다.

- **해상도 및 배경** 1024×512, 알파 채널이 있는 투명 PNG
- **클릭 지점** 두 칸 모두 칸 기준 `(40, 40)`
- **확인** 각 칸을 32×32로 줄여 밝은 배경과 어두운 배경에서 실루엣을 확인했습니다.
- **내보내기 보정** imagegen 원본을 축소하고 펜촉 위치를 맞췄습니다. 생성된 두 깃펜의 윤곽과 색 면에는 미세한 차이가 있습니다.

**imagegen에 입력한 프롬프트 전문**

```text
Use case: ui-mockup
Create a production-ready transparent PNG cursor sprite sheet for a medieval fantasy web RPG’s “Contract Ledger” theme. Canvas: exactly 1024×512 pixels, two equal 512×512 cells side by side. Draw one elegant medieval scribe’s quill used to sign a contract. The entire quill is the pointer. Its sharp ink nib is the hotspot, pointing toward the upper left at about 45°, just like a standard mouse arrow. The feather extends diagonally toward the lower right. Put the very tip at local pixel (40,40) in each cell, i.e. global (40,40) and (552,40). Each quill’s silhouette should span 75–85% of its cell.
Draw the same quill twice with identical contours, positioning within each cell, scale, and details. Left cell: paper #F4F1EA feather fill. Right cell: red sealing wax #B3262E feather fill. Both cells: ink #1E1E1E nib, uniform double outline with ink #1E1E1E on the outside and light paper #FBF5EE directly inside it, visible on both light and dark game backgrounds.
Make the feather silhouette from two or three large, bold lobes with at most one or two bold internal details. The silhouette and the sharp nib must read immediately when each cell is reduced to 32×32 pixels. Style: flat SVG-like vector icon with hard, clean edges, constant-width outlines and only the four specified solid colors. No fine barbs, fine lines, pixel art, gradients, texture, noise, gloss, shadows, glow, brush marks, paper grain, divider, labels, numbers, watermarks or other objects. True transparent alpha background throughout both cells.
```

## C 시곗바늘 — C-clock-hand.png

### 요청

```text
웹 RPG의 마우스 포인터 시안을 imagegen으로 하나 그려 주세요.

[컨셉 C — 시곗바늘]
키워드: 빌린 시간, 갚아야 할 낮, 앤티크 회중시계 바늘, 장식적인 바늘 끝.
게임 배경: 탐욕의 신에게 "낮"을 빚진 도시. 시간이 곧 빚이라는 느낌.
모양: 앤티크 시계의 시침/분침을 포인터로. 끝은 창끝(스페이드)처럼 뾰족하게 왼쪽 위를 향하고, 바늘 중간에 뚫린 고리(둥근 구멍 하나), 반대쪽 끝은 짧은 꼬리. 바늘은 잉크색 면.
"누를 수 있는 곳" 버전은 바늘을 붉은 밀랍색으로.
저장: docs/assets/theme-2027/cursors-r2/C-clock-hand.png (폴더 없으면 만들기)

[공통 — 꼭 지킬 것]
- 화풍: **벡터 아이콘처럼.** SVG로 그린 것 같은 평평한 단색 면, 칼같이 또렷한 가장자리, 일정한 굵기의 외곽선. 그라데이션·질감·노이즈·광택·그림자·빛번짐·붓 자국·종이 질감 전부 금지. 색은 3~4개만. 도트(픽셀)풍 금지.
- 게임 테마 "계약 장부": 종이 #F4F1EA, 잉크 #1E1E1E, 붉은 밀랍 #B3262E(진한 쪽 #8A1C23), 밝은 종이색 #FBF5EE.
- 32x32 픽셀로 줄여도 한눈에 알아봐야 함: 큰 실루엣, 굵은 면, 내부 디테일 1~2개까지만. 얇은 선 금지.
- 밝은 종이 위와 어두운 게임 화면 위 둘 다에서 보이도록 바깥 테두리 두 겹: 맨 바깥 잉크 #1E1E1E, 그 안쪽 종이색 #FBF5EE.
- 클릭 지점(뾰족한 끝)은 반드시 왼쪽 위를 향하게(윈도우 기본 화살표와 같은 방향, 약 45도 기울어진 느낌의 실루엣).
- 캔버스 1024x512, 가로 2칸(칸마다 512x512), 칸 사이 선·글자·번호 없음.
  왼쪽 칸: 기본 포인터. 오른쪽 칸: 같은 모양의 "누를 수 있는 곳" 버전(주된 면을 붉은 밀랍 #B3262E로).
  두 칸 모두 뾰족한 끝을 칸 기준 좌표 (40,40)에 두고, 포인터가 칸의 75~85%를 채우게 크게.
- 배경: 진짜 투명 PNG. 안 되면 완전히 평평한 순수 마젠타 #FF00FF.
- 다른 파일은 절대 수정·삭제하지 마세요(특히 assets/user-temp/, temp_download/). git 커밋 금지. 서버를 띄우지 마세요. 마음에 안 들면 최대 2번까지만 다시 생성.
- 끝나면 파일 경로·해상도·배경(투명/마젠타)과, imagegen에 실제로 넣은 프롬프트 전문을 보고하세요.
```

### 코덱스 보고(imagegen 프롬프트 포함)

[C-clock-hand.png](<C:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/assets/theme-2027/cursors-r2/C-clock-hand.png>)를 저장했습니다. 왼쪽은 잉크색 기본 포인터, 오른쪽은 붉은 밀랍색 클릭 가능 포인터입니다.

- **해상도** 1024×512 PNG, 각 칸 512×512
- **배경** 알파 투명. 두 포인터의 고리 안쪽도 투명합니다.
- **클릭 지점** 두 칸 모두 칸 기준 (40, 40). 밝은 종이색과 어두운 배경 위에서 각각 32×32로 축소해 실루엣과 고리를 확인했습니다.
- **내보내기 조정** 내장 imagegen으로 한 번 생성했습니다. 두 상태의 모양을 정확히 맞추기 위해 생성본의 오른쪽 실루엣을 공통으로 사용하고, 지정된 세 가지 HEX 색상으로 정리했습니다. 각 실루엣은 396×410 픽셀입니다.

**imagegen에 입력한 프롬프트 전문**

```text
Create one PNG sprite sheet for a web RPG mouse cursor, Concept C — Clock Hand. The setting is a city that owes its daylight to the god of greed: borrowed time, daylight to repay. Express that theme solely through the antique pocket-watch hand silhouette.

Use a wide 2:1 canvas, exactly 1024×512 pixels if possible. Treat it as two adjacent 512×512 cells with no divider. Draw exactly one cursor per cell. The two cursors must match in shape, scale, orientation, outline thickness, circular hole, and placement. Their sharp click tips are at (40, 40) in their respective cells, or (40, 40) and (552, 40) in the full image. Each silhouette spans roughly 75–85% of the cell width and height toward the lower right. The central axis runs at 45 degrees from upper left to lower right.

Silhouette: one antique pocket-watch hand with a broad ornamental spade-shaped spearhead pointing upper left, a simple substantial stem, one round open pivot hole through the middle, and a short tail extending toward the lower right. The hole is genuinely transparent. Keep the silhouette bold and the hole large enough to read when each cell is downscaled to 32×32. No clock face, extra holes, extra ornaments, or other objects.

Use perfectly flat SVG-style filled shapes, clean hard edges, and thick consistent outline bands. On both icons, the outermost outline is ink #1E1E1E and the inner outline is light parchment #FBF5EE, so they read on bright parchment and dark game scenes. The left body fill is ink #1E1E1E. In the right cell change only the body fill to red sealing wax #B3262E. Use those three colors only. No gradient, texture, noise, gloss, shadow, glow, brush marks, paper grain, pixel art, or thin lines. No text, numbers, labels, watermark, borders, or center line.

Use genuine PNG alpha transparency across all empty space, including the pivot holes. Do not draw any checkerboard or backdrop. If transparency is impossible, use uniform pure magenta #FF00FF throughout the background and both holes.
```

