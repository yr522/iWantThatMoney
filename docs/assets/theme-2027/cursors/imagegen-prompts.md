# 마우스 포인터 시트 — 코덱스 imagegen 프롬프트 (2026-12-15)

결과: `cursor-sheet.png` (1024×512, 4×2, 투명 배경, 첫 생성본 사용). 참고 그림: `../applied/cursors.png`의 이전 버전(화살표 펜촉 SVG).

## 코덱스에게 보낸 요청

```text
우리 게임(웹 RPG) 마우스 포인터 시트를 imagegen으로 그려 주세요. 첨부 그림이 지금 쓰는 포인터 시안입니다: 윈도우 기본 화살표 모양으로 깎은 만년필 펜촉(가운데 갈라진 선 + 작은 구멍, 꼬리는 펜대). 이 시안을 토대로 더 다듬어진 완성 아트로 만들고, 같은 디자인으로 상태별 포인터를 한 장에 모아 주세요.

[테마] "계약 장부" — 종이 #F4F1EA, 잉크 #1E1E1E, 붉은 밀랍 #B3262E(진한 쪽 #8A1C23). 매끈한 고해상도 일러스트. 도트(픽셀)풍 금지.

[시트 구성] 1024x512 한 장, 가로 4칸 x 세로 2칸, 칸마다 256x256. 칸 사이 선·글자·번호 없음.
윗줄(왼→오):
 1. 기본 — 잉크색 펜촉 화살표
 2. 누를 수 있는 곳(호버) — 같은 펜촉 화살표, 붉은 밀랍색
 3. 로딩 — 1번 화살표 + 오른쪽 아래에 작은 모래시계 배지
 4. 금지 — 1번 화살표 + 오른쪽 아래에 붉은 원+사선 금지 배지
아랫줄(왼→오):
 5. 글자 입력 — 잉크색 I자 커서(위아래 끝이 펜촉처럼 살짝 갈라진 세리프), 칸 가운데
 6. 잡기 가능 — 잉크 외곽선의 펼친 손(장갑 느낌 OK), 칸 가운데
 7. 잡는 중 — 같은 손을 쥔 모양, 칸 가운데
 8. 이동 — 펜촉 모양 끝을 가진 4방향 화살표, 칸 가운데

[꼭 지킬 것]
- 32x32 픽셀로 줄여도 알아보게: 굵은 형태, 디테일 최소, 얇은 선 금지.
- 모든 포인터에 두 겹 테두리: 바깥 잉크(#1E1E1E) + 안쪽 종이색(#FBF5EE). 밝은 종이 위와 어두운 화면 위 모두에서 보여야 함.
- 화살표(1~4)의 뾰족한 끝은 칸의 왼쪽 위 모서리에서 약 16px 안쪽(칸 기준 좌표 16,16)에 정확히 두고, 화살표는 칸의 75~85%를 채울 만큼 크게. 배지는 칸 안에 다 들어오게.
- 5~8은 칸 정중앙에 두고 칸의 60~75% 크기.
- 그림자·광택 번짐·바닥 그림자 금지(잘라 쓸 때 지저분해짐).
- 배경: 가능하면 투명 배경 PNG. 투명이 안 되면 완전히 평평한 순수 마젠타 #FF00FF 배경(그라데이션·노이즈·테두리 없음)으로.

[저장]
- docs/assets/theme-2027/cursors/cursor-sheet.png (없으면 폴더 만들기)
- 결과가 마음에 안 들면 최대 2번까지만 다시 생성.
- 다른 파일은 절대 수정·삭제하지 마세요(특히 assets/user-temp/, temp_download/). git 커밋 금지. 서버를 띄우지 마세요.
- 끝나면 파일 경로·해상도·배경이 투명인지 마젠타인지와, imagegen에 실제로 넣은 프롬프트 전문을 보고하세요.
```

## 코덱스가 imagegen에 실제로 넣은 프롬프트

```text
Create one production-ready transparent PNG mouse cursor sprite sheet for a web fantasy RPG with a “Contract Ledger” UI. Use the supplied reference image for the silhouette only: classic Windows-pointer silhouette transformed into a fountain pen nib, with the point facing northwest, a bold slit leading from the point to a small round breather hole, and a short diagonal pen-barrel tail emerging underneath. Refine it into polished smooth high-resolution illustration with clean, nearly flat fills and vector-like antialiasing. Do not reproduce the reference layout, backgrounds, or captions.

Exact canvas 1024×512, aspect ratio 2:1. Exactly 4 columns and 2 rows of invisible 256×256 cells, one isolated cursor per cell. No grid lines, text, labels, numbers, watermark, or extra cursors.
Top row, left to right:
1. Ink fountain pen nib pointer.
2. Identical fountain pen nib pointer with red wax fill #B3262E and optional dark red #8A1C23 on the pen-barrel tail.
3. Identical ink pointer plus a small, bold hourglass badge in the lower right.
4. Identical ink pointer plus a small red prohibition circle-and-diagonal-slash badge in the lower right.
Bottom row, left to right:
5. Ink I-beam text cursor with slightly split, nib-like serifs on both end caps.
6. Open grab hand, with a friendly glove silhouette and ink outlines.
7. Closed grabbing fist in the same style and scale as the open hand.
8. Symmetric four-way move cursor with four unmistakable pen-nib arrowheads pointing up, down, left and right.

For cells 1–4, the sharp tip of the outlined pointer is at (16,16) measured from the top left of its own cell. The arrow body and tail occupy 75–85 percent of cell height, and the badges stay fully inside their cells. Keep the same arrow silhouette, scale, and position across all four cells. For cells 5–8, center each icon at (128,128) in its own cell and use 60–75 percent of the cell on its longest side. Keep every sprite clear of cell boundaries.
Every cursor has a continuous double outline for readability over both light ledger paper #F4F1EA and dark game scenes: the outermost outline is ink #1E1E1E, and immediately inside it is a distinct opaque warm-paper outline #FBF5EE. Keep both outlines visible at 32×32. Use large simple silhouettes, broad marks, and minimal internal detail. Use the ink and paper palette with red wax for hover and the prohibition badge.
Use genuine PNG alpha transparency throughout the entire background and gutters. If true transparency is unavailable, use one perfectly uniform pure magenta #FF00FF background. No rendered checkerboard, pixel art, thin strokes, shadows of any kind, bloom, gloss, gradients, noise, or textured background.
```

## 잘라 쓰기

`node slice.mjs cursor-sheet.png apps/client/src/assets/cursors/ledger` (sharp 필요). 칸마다 32px·64px PNG를 만든다. 화살표 4개는 같은 배율로 끝점 기준, 나머지 4개는 가운데 기준으로 자른다.
