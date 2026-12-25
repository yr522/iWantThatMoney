# quest-ledger (퀘스트 장부 전용 소재)

`components/QuestModal.tsx` 와 `styles/quest-ledger.css` 만 쓴다. 다른 화면에서 쓰게 되면 `../shared/` 로 옮긴다.

| 파일 | 용도 |
|---|---|
| `cover.webp` | 닫힌 책 표지 |
| `spread.webp` | 펼친 책 양면 (좌우 반씩 잘라 씀) |
| `paper.webp` | 종이 한 장 (양쪽 페이지, 넘어가는 장) |
| `clasp.webp` | 잠금쇠 앞면 |
| `inside.webp` | 잠금쇠 뒷면 |
| `wax.webp` | 수령 인장 |
| `ribbon.webp` | 닫기 책갈피 |
| `pen.woff2` | 서명 손글씨 (나눔손글씨 펜, SIL OFL 1.1 — `OFL-NanumPen.txt`) |

출처: LedgerKit8 (유저 제작 시안). 폰트는 앱 번들이 아니라 이 폴더에서 `FontFace`로 불러온다 (`QuestPen`).
