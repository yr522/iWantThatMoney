# 광장 레스토랑

농장과 목장에서 얻은 재료로 한 접시씩 요리한다. 분수 오른쪽 아래, 시장 노점 왼쪽의 **빨간 지붕과 줄무늬 차양**을 찾는다. 건물이나 ‘레스토랑’ 글자를 누르면 요리 수첩이 열린다. 우유빵부터 표시하고 당근 스튜도 처음부터 고를 수 있다.

![플레이어 앞쪽에 있는 광장 레스토랑](assets/restaurant/town.jpg)

## 레시피와 손동작

레시피를 바꾸면 왼쪽 도마에 완성 예시가 놓인다. 수첩에서 재료 출처와 보유량을 확인하고 **요리 시작**을 누른다. 손 그림이 가리키는 재료를 누르거나 스페이스 키로 조작한다. 공통 주방 재료인 물, 소금, 발효종, 허브 장식은 따로 소모하지 않는다.

![레시피 선택과 보유량](assets/restaurant/menu.jpg)

### 1. 우유빵

햇밀을 수확한 **황금 밀알 2개**와 목장 소에게서 짠 **신선한 우유 1개**를 쓴다. 제분은 식당에서 바로 해 준다. 가방의 채집 재료 ‘황금 밀’은 기존 제작용이다.

1. 왼쪽 우유 단지를 눌러 밀가루 가운데에 우유를 붓는다.
2. 도마를 5번 누르면 반죽이 눌렸다 돌아오며 점점 커진다.
3. 반죽 위를 3번 그어 칼집을 낸다. 스페이스 키로는 한 번 누를 때마다 한 줄이다.
4. 화덕에서 화면이나 스페이스 키를 누른 채 기다리다 흰 표시가 금빛 칸에 닿으면 놓는다. **완성하기**를 누르면 빵이 도마로 떨어진다.

![우유 붓기](assets/restaurant/pouring.jpg)
![반죽에 칼집 두 줄을 낸 모습](assets/restaurant/score.jpg)
![화덕](assets/restaurant/bake.jpg)
![완성한 우유빵](assets/restaurant/bread.jpg)

### 2. 당근 스튜

농장 호박당근을 수확한 **호박빛 당근 2개**와 목장 유제품 작업대의 **황금 버터 1개**를 쓴다.

1. 도마의 당근을 6번 눌러 한 뿌리당 네 조각으로 썬다.
2. 오른쪽 접시의 버터를 누르면 썬 당근과 함께 솥에 들어간다.
3. 솥 안쪽을 한 방향으로 두 바퀴 젓는다. 스페이스 키로는 16번이다.
4. 불을 올리고 금빛 칸에서 손을 뗀다. **완성하기**를 누르면 파란 테두리 그릇에 담긴다.

![당근 썰기](assets/restaurant/cut.jpg)
![나무 국자로 젓기](assets/restaurant/stir.jpg)
![완성한 당근 스튜](assets/restaurant/stew.jpg)

## 가방과 저장

- 조리 도중에는 재료를 차감하지 않는다. 불 조절을 놓치면 같은 단계에서 다시 시도한다. 레시피 버튼, 닫기, Esc는 진행 중인 조리를 취소한다.
- 완성할 때 현재 재료 수량과 음식 보관 한도를 다시 확인하고 재료 차감과 음식 1개 지급을 한 번의 프로필 변경으로 처리한다. 일일·주간 요리 의뢰에 1회 반영한다. 자동사냥 중에는 기존 제작 제한을 따른다.
- 가방 → 소비에서 먹거나 편지에 첨부한다. 음식 효과는 하나만 유지된다. [수치와 책정 근거](11-season0-balance-and-economy-spec.md#restaurant-balance)를 참고한다.
- 기존 음식과 같은 캐릭터 저장 경로를 쓴다. 조리 동작과 판정은 클라이언트에서 실행되며 서버에는 결과 프로필이 저장된다. 별도의 조리 세션이나 단계별 서버 판정은 없다. 연결이 끊겼다면 최종 저장 여부를 확인한다.

![모바일 요리 수첩](assets/restaurant/mmenu.jpg)
![모바일 솥 젓기](assets/restaurant/mstir.jpg)

## 개발과 확인

- `npm --workspace=packages/shared run build` 후 `npm run dev:client`로 실행한다. [일반 게임](http://localhost:5173/)에서 광장을 방문하거나 [연습 주방](http://localhost:5173/restaurant-preview.html)에서 각 요리를 10회씩 시험한다. 연습은 메모리에서만 동작하고 새로고침하면 초기화된다. 연습 페이지는 배포 빌드에 들어가지 않는다.
- [food.ts](../packages/shared/src/food.ts)의 `RESTAURANT_RECIPES`가 재료·이름·효과·평가액의 기준이다. 상점과 즉시 제작은 기존 3종만 보인다. [restaurantGame.ts](../apps/client/src/game/restaurantGame.ts)는 단계와 입력, [restaurantScene.ts](../apps/client/src/game/restaurantScene.ts)는 도구와 음식의 움직임을 담당한다.
- [kitchenScene.ts](../apps/client/src/game/kitchenScene.ts)는 유제품 작업대와 주방이 같이 쓰는 방, 조명, 카메라, 불꽃, 손, 도구, 도마와 완성 연출을 관리한다. [RestaurantModal.tsx](../apps/client/src/components/RestaurantModal.tsx)는 메뉴와 조작을 연결한다.
- [광장 지도 v2](24-plaza-25d.md)와 서버를 함께 반영한다. 건물 위치는 (5.95, 5.95), 충돌 중심은 (595, 595)다. 원본 PNG를 바꾸면 `npm run images -- maps/town/bld-restaurant`를 실행하고 결과의 종횡비를 확인한다.
- 검증 명령은 `npm run build`, `npm run test:food`, `npm run test:post`, `npm run test:field25d`, `npm run test:private`다. 새 테스트는 입력, 취소, 재료 부족, 최대 수량, 버프 교체, 우편 평가액, 로컬 DB 저장 후 재접속을 다룬다.
