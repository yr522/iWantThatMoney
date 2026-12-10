# UI 리메이크 현황 (Dusk Plum)

> 기준: 2026-12-10, 커밋 `de2c0d4`. 다음 UI 작업은 이 문서에서 이어서 시작한다.
> 전체 비교 보드: [assets/ui-remake/index.html](assets/ui-remake/index.html)

## 1. 결정 사항
- 테마는 1차 시안의 **T4 Dusk Plum**으로 확정. 2차 컬러 시안 4종은 채택하지 않고 보관.
- 색은 [theme.css](../apps/client/src/styles/theme.css)의 `EDIT THESE` HEX 값만 고치면 교체된다.
- 이번 범위는 **마을 화면과 인벤토리**까지. 나머지는 유저 지시로 "나중에".

## 2. 적용 완료
- 마을 HUD 재배치(PC·폰 가로), 폰 세로는 배치 유지 + 색 교체
- 가방·강화 창, `DraggableModalShell`의 `tone="theme"` / `variant="wide"`
- 던전 선택창 (2026-12-11, 유저 시안 기반 v6): [화면](assets/dungeon-select/08-live-pc.jpg)
- 스킬 창이 열려도 광장 입력이 동작하던 버그 수정, Codex QA 8건 반영
- main 푸시 · gh-pages 배포 완료. 세부 변경은 [UPDATE-NOTES.md](UPDATE-NOTES.md)

| 화면 | 이전 | 실제 구현 |
|---|---|---|
| 마을(광장) HUD | <img src="assets/ui-remake/before/01-lobby-plaza.png" width="420"> | <img src="assets/ui-remake/after/01-lobby-plaza.png" width="420"> |
| 가방 | <img src="assets/ui-remake/before/02-inventory.png" width="420"> | <img src="assets/ui-remake/after/02-inventory.png" width="420"> |
| 강화 | <img src="assets/ui-remake/before/06-enhance.png" width="420"> | <img src="assets/ui-remake/after/06-enhance.png" width="420"> |
| 마을 · 폰 가로 | <img src="assets/ui-remake/before/23-lobby-mobile-landscape.png" width="420"> | <img src="assets/ui-remake/after/23-lobby-mobile-landscape.png" width="420"> |

폰 세로:

<img src="assets/ui-remake/after/24-lobby-mobile-portrait.png" width="240">

## 3. 일부만 반영

| 화면 | 이전 | 시안 | 상태 |
|---|---|---|---|
| 메뉴 펼침 | <img src="assets/ui-remake/before/13-menu.png" width="420"> | <img src="assets/ui-remake/mockups/13-menu.png" width="420"> | PC는 새 HUD의 메뉴 팝오버로 바뀜. 시안 배치 그대로는 아님 |
| 감정표현 | <img src="assets/ui-remake/before/17-emote.png" width="420"> | <img src="assets/ui-remake/mockups/17-emote.png" width="420"> | PC는 퀵슬롯(1~4)으로 바뀜. 시안의 별도 패널은 미적용 |

## 4. 보유 중 (시안만 있고 미적용)
시안은 Codex가 만든 이미지라 글자·수치·아이콘이 실제 게임과 다를 수 있다. 배치와 색의 참고용으로 쓴다.

| 화면 | 현재 | 시안 |
|---|---|---|
| 옷장 | <img src="assets/ui-remake/before/03-wardrobe.png" width="420"> | <img src="assets/ui-remake/mockups/03-wardrobe.png" width="420"> |
| 스킬 | <img src="assets/ui-remake/before/04-skill.png" width="420"> | <img src="assets/ui-remake/mockups/04-skill.png" width="420"> |
| 프로필 | <img src="assets/ui-remake/before/05-profile.png" width="420"> | <img src="assets/ui-remake/mockups/05-profile.png" width="420"> |
| 상점 | <img src="assets/ui-remake/before/07-shop.png" width="420"> | <img src="assets/ui-remake/mockups/07-shop.png" width="420"> |
| 제작 | <img src="assets/ui-remake/before/08-craft.png" width="420"> | <img src="assets/ui-remake/mockups/08-craft.png" width="420"> |
| 거래소 | <img src="assets/ui-remake/before/09-market.png" width="420"> | <img src="assets/ui-remake/mockups/09-market.png" width="420"> |
| 퀘스트 | <img src="assets/ui-remake/before/10-quest.png" width="420"> | <img src="assets/ui-remake/mockups/10-quest.png" width="420"> |
| 우편 | <img src="assets/ui-remake/before/11-mail.png" width="420"> | <img src="assets/ui-remake/mockups/11-mail.png" width="420"> |
| 보상 | <img src="assets/ui-remake/before/12-reward.png" width="420"> | <img src="assets/ui-remake/mockups/12-reward.png" width="420"> |
| 설정 | <img src="assets/ui-remake/before/14-settings.png" width="420"> | <img src="assets/ui-remake/mockups/14-settings.png" width="420"> |
| 서버 전환 | <img src="assets/ui-remake/before/15-server.png" width="420"> | <img src="assets/ui-remake/mockups/15-server.png" width="420"> |
| 보스 로비 | <img src="assets/ui-remake/before/18-boss-lobby.png" width="420"> | <img src="assets/ui-remake/mockups/18-boss-lobby.png" width="420"> |
| 던전 선택 | <img src="assets/ui-remake/before/19-dungeon-select.png" width="420"> | <img src="assets/ui-remake/mockups/19-dungeon-select.png" width="420"> |
| 던전 HUD | <img src="assets/ui-remake/before/20-dungeon-hud.png" width="420"> | <img src="assets/ui-remake/mockups/20-dungeon-hud.png" width="420"> |
| 던전 나가기 확인 | <img src="assets/ui-remake/before/21-dungeon-exit-confirm.png" width="420"> | <img src="assets/ui-remake/mockups/21-dungeon-exit-confirm.png" width="420"> |
| 보스 레이드 HUD | <img src="assets/ui-remake/before/22-boss-raid-hud.png" width="420"> | <img src="assets/ui-remake/mockups/22-boss-raid-hud.png" width="420"> |

## 5. 보관 중인 테마 시안

1차 (T4 채택):

| T1 Midnight Ink | T2 Ivory Paper | T3 Graphite Mint | **T4 Dusk Plum** |
|---|---|---|---|
| <img src="assets/ui-remake/themes/T1-midnight-ink.png" width="240"> | <img src="assets/ui-remake/themes/T2-ivory-paper.png" width="240"> | <img src="assets/ui-remake/themes/T3-graphite-mint.png" width="240"> | <img src="assets/ui-remake/themes/T4-dusk-plum.png" width="240"> |

2차 컬러 시안 (미채택):

| Carbon Lime | Mauve Electric | Petrol Ice | Orchid Ink |
|---|---|---|---|
| <img src="assets/ui-remake/themes/round2/R2-1-carbon-lime.png" width="240"> | <img src="assets/ui-remake/themes/round2/R2-2-mauve-electric.png" width="240"> | <img src="assets/ui-remake/themes/round2/R2-3-petrol-ice.png" width="240"> | <img src="assets/ui-remake/themes/round2/R2-4-orchid-ink.png" width="240"> |

## 6. 이어서 작업할 때
1. 창 틀은 `DraggableModalShell`에 `tone="theme"`을 주면 바뀐다. 창 안쪽 내용은 창마다 따로 다시 칠해야 한다.
2. 색은 `bg-ui-panel`, `text-ui-text-2`, `border-ui-line` 같은 토큰만 쓰고 HEX를 직접 쓰지 않는다.
3. 던전·레이드 HUD는 창이 아니라서 별도 작업이다.
4. 적용 후 이 문서의 표를 갱신한다.

## 7. UI 외 보류
- 경제 리밸런스: 유저 지시로 보류.
