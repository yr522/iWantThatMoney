# 음식 비주얼 가이드

레스토랑 음식을 새로 만들거나 고치기 전에 읽는다. 우유빵·당근 스튜 개편(2026-12-30)에서 유저가 만족한 방식을 정리했다. 질감의 기준은 유저가 가장 리얼하고 예쁘다고 한 **생선구이**다. 레시피와 조작은 [37. 광장 레스토랑](37-restaurant.md)을 본다.

> 한 줄 요약: 사진의 특징 3~4개만 골라 매끈하게 표현하고, 익는 동안 색과 모양이 함께 변하게 한 다음, 게임 화면에서 생선구이와 비교한다.

## 원칙

1. **특징을 먼저 글로 적는다.** 코드를 만지기 전에 참고 사진에서 그 음식을 그 음식답게 만드는 것 3~4개를 뽑는다. 사진이 없거나 유저의 말과 사진이 다르면 추측하지 않고 묻는다.
   - 당근 스튜: 뽀얀 국물, 무늬 없는 주황색 당근, 둥근 모서리
   - 우유빵: 껍질과 속살의 색 차이, 은은한 윤기, 칼집 속 크림색
2. **더하기보다 뺀다.** 점 무리, 덩어리, 거품, 구멍, 번지는 얼룩을 넣지 않는다. 부드러운 색 변화와 윤기로 표현한다. 소금 알갱이나 허브 잎처럼 실제로 따로 놓이는 재료는 하나씩 떨어뜨려 놓는다.
3. **조리 과정이 이어져 보이게 한다.** 완성 그림으로 갑자기 바꾸지 않는다. 익은 정도 값 하나(0~1)로 색, 무늬, 모양을 함께 움직인다.
4. **색만 바꾸지 않고 모양도 바꾼다.** 익은 재료는 모서리가 둥글어지고 살짝 줄어든다. 유저가 썬 개수와 모양은 완성 화면까지 알아볼 수 있어야 한다.
5. **양과 배치도 비주얼이다.** 재료가 화면을 다 덮지 않게 하고, 조각끼리 겹치거나 파묻히지 않게 놓는다.
6. **게임 화면에서 판단한다.** 게임의 조명과 카메라로 첫 단계부터 완성까지 직접 조리해 본다. 그림 파일이나 완성 장면만 보고 끝내지 않는다.
7. **딸린 것까지 맞춘다.** 가방 아이콘, 문서 사진, 테스트, 설명 글이 새 모습과 같아야 한다.

재료 수, 가격, 효과는 유저가 정한다. 바꿔야 할 것 같으면 먼저 묻고, 재료를 새로 지어내지 않는다.

## 참고할 코드

| 하고 싶은 것 | 볼 곳 |
|---|---|
| 기준이 되는 질감 | [kitchenFish.ts](../apps/client/src/game/kitchenFish.ts) |
| 구워지고 타는 색, 윤기, 칼집 | [kitchenBread.ts](../apps/client/src/game/kitchenBread.ts) |
| 국물 표면, 허브, 익으며 무늬가 사라지는 셰이더 | [kitchenSoup.ts](../apps/client/src/game/kitchenSoup.ts)의 `paintSoup`, `herbs`, `carrotSkin` |
| 썬 조각을 둥글게, 겹치지 않게 | [kitchenCuts.ts](../apps/client/src/game/kitchenCuts.ts)의 `softPiece`, `floating` |
| 새 요리의 공통 재질(`foodSkin`), 바른 자리 기록(`Field`), 흩뿌리기(`Scatter`) | [mealKit.ts](../apps/client/src/game/mealKit.ts) |
| 도구와 준비 단계(반죽, 그릇, 썰기, 절구) | [mealTools.ts](../apps/client/src/game/mealTools.ts), [mealPrep.ts](../apps/client/src/game/mealPrep.ts), [mealSolids.ts](../apps/client/src/game/mealSolids.ts) |
| 면과 크림, 접히는 달걀, 녹는 치즈, 크림 결과 단면, 겹친 조각 | `mealPasta`, `mealOmelet`, `mealPizza`, `mealCake`, `mealGratin` |
| 새 요리를 단계에 맞게 꺼내 보여 주기 | [feastTable.ts](../apps/client/src/game/feastTable.ts) |
| 조리 단계와 입력 | [restaurantGame.ts](../apps/client/src/game/restaurantGame.ts) |
| 장면에 배치, 단계별 움직임 | [restaurantScene.ts](../apps/client/src/game/restaurantScene.ts) |
| 재료와 효과 | [food.ts](../packages/shared/src/food.ts)의 `RESTAURANT_RECIPES` |
| 가방 아이콘 | [draw-item-icons.mjs](../scripts/draw-item-icons.mjs) |

- 음식은 빛을 받는 PBR 재질로 만든다. 빛을 받지 않는 그림을 입히면 생선구이 옆에서 떠 보인다.
- 모양 계산은 `kitchenCuts.ts`처럼 화면 코드와 분리한다. `kitchenScene.ts`를 불러오는 파일은 Node 테스트에서 열리지 않는다.
- `npm run images`는 관계없는 webp까지 다시 쓸 수 있다. 커밋 전에 `git status`로 확인하고 내 작업이 아닌 파일은 되돌린다.

## 끝내기 전 확인

- [ ] 연습 주방(`/restaurant-preview.html`)에서 처음부터 완성까지 조리했다. 확인 중에 `src`를 고치면 페이지가 새로고침되므로 처음부터 다시 한다.
- [ ] 덜 익음, 알맞음, 탐(있는 요리만)을 모두 봤다.
- [ ] 크게 썬 것과 잘게 썬 것을 모두 봤다.
- [ ] 생선구이와 나란히 비교했다.
- [ ] 휴대폰 크기 화면에서도 봤다.
- [ ] `npm run build`, `npm run test:food`, `npm run test:private`를 통과했다.
- [ ] 임의로 정한 것과 확인하지 못한 것을 따로 적어 보고했다.
