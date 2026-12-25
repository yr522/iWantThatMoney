# 23. 퀘스트 장부 (Quest Ledger V8)

V8 시안은 `LedgerKit8/index.html`이다. 게임에서는 `components/QuestModal.tsx`와 `styles/quest-ledger.css`를 사용한다. 공개 데모와 비공개 서버에 반영됐다.

## 구성
- 소재 폴더: `apps/client/public/assets/ui/quest-ledger/` — `cover/spread/paper/clasp/inside/wax/ribbon.webp`, `pen.woff2`, `OFL-NanumPen.txt`. 공용 소재는 `.../ui/shared/`.
- 에셋 주소는 `document.baseURI`를 기준으로 만든다. 컴포넌트는 배경 이미지를 절대 URL로 변환해 CSS 변수로 전달한다. 이미지 WebP 7장 합계는 약 1.15MB이며, 서명용 `pen.woff2`는 약 3.20MB다. `wax.webp`는 받은 편지 개봉에도 사용한다.
- 서명 폰트 `QuestPen`은 `FontFace`로 불러온다. 폰트가 없으면 cursive 폴백.

## 동작 (V8 유지)
| 단계 | 시간 |
|---|---|
| 올라옴 | 355ms |
| 잠금쇠 풀기 | 355ms |
| 표지 넘김(열기) | 465ms |
| 닫기: 표지 닫힘 440ms + 잠금쇠 485ms(60ms 늦게) → 내려감 405ms | |
| 탭 전환 페이지 넘김 | 380ms (내용은 175ms 뒤 교체) |
| 수령: 서명 510ms → 100ms 뒤 인장 175ms → 튕김 220ms | |

- 열기/닫기·수령 중에는 입력을 막는다(`busyRef`). Esc·책갈피(×)·"장부 닫기"로 닫는다.
- `prefers-reduced-motion` 이면 대기 0, 애니메이션 최소화.

## 데이터 연결
- 목록·진행도: `questsOfPeriod`, `questState.progress`. 행 오른쪽: 완료 → "수령 완료", 달성 → "수령 가능", 그 외 `현재/목표`.
- 수령: `onClaim(id): boolean`. `App.handleClaimQuest`가 보상 지급에 성공했을 때만 `true`. `true`일 때만 서명·인장 연출. 연출이 끝나기 전에는 목록/카운터를 "수령 전"으로 보여 주다가 인장이 찍힌 순간 완료로 바뀐다.
- 서명: 프로필 닉네임(없으면 "모험가"), 칸(205px)보다 길면 줄여서 맞춘다.
- 보상 칩: 골드, 별조각, 강화석, 물약, 빛. 세계의 빛 상환(`worldLight/10,000`)은 왼쪽 페이지 아래 한 줄.

## 화면 세부 사항
1. 장부·의뢰 제목, 보상 칩, 수령 버튼과 책갈피는 KoPub 바탕 Bold(`--font-kopub`)를 사용한다. 왼쪽 의뢰 목록 제목과 본문은 Pretendard다.
2. 시안 하단의 닉네임 입력·처음부터 다시 보기·효과음 버튼은 시안 전용이라 뺐다. "장부 닫기"만 남김. 장부 효과음(종이 소리)은 안 넣었다.
3. 달성 전 퀘스트의 수령 버튼은 비활성 "진행 중 현재 / 목표"로 표시.
4. 초기화까지 남은 시간 표시는 이번 장부에서 뺐다(필요하면 왼쪽 페이지에 추가).
5. 장부 색은 이 화면 전용 소재라 `theme.css` 토큰 대신 CSS에 고정.
6. 레이어 z-index 90.
