# 효과음 교체와 재생

[효과음 보관함](http://localhost:5173/sfx-preview.html)에서 이름과 파일명을 검색하거나 분류별로 연속 재생한다. 클라이언트 개발 서버가 필요하다. 이 화면은 개발 전용이며 실제 게임 설정을 바꾸지 않는다. [보관함 화면](assets/sfx/board.jpg) · [게임 설정 화면](assets/sfx/settings.jpg)

## 기존 소리 바꾸기

1. 보관함에서 바꿀 소리를 찾는다. 예를 들어 광장 메뉴는 `menu.mp3`, 일반 버튼은 `click.mp3`, 글자 입력은 `key1.mp3`부터 `key3.mp3`까지다.
2. [효과음 폴더](../apps/client/public/assets/audio/sfx/)에서 같은 이름의 MP3를 교체한다. 앞의 무음은 잘라내고 끝에는 짧은 페이드를 둔다. 현재 파일은 모노 24 kHz, 80 kbps이다. 공개 저장소에 올릴 수 있는 음원만 포함한다.
3. 보관함과 게임을 새로고침한다. 이전 소리가 계속 나면 브라우저에서 강력 새로고침한다. 플레이 중 디코딩한 소리는 탭에 캐시한다.
4. [sounds.ts](../apps/client/src/game/sounds.ts)에서 음량을 맞춘다. `menu: ['메뉴 열기', .36, 80, .03]`은 표시 이름, 상대 음량 36%, 같은 소리의 최소 간격 80 ms, 재생 속도 무작위 변화 ±3%를 뜻한다. 게임에서는 사용자가 설정한 효과음 음량과 동작별 세기를 추가로 곱한다.
5. 저장소 루트에서 `npm --workspace=apps/client test`와 `npm --workspace=apps/client run build`를 실행한다. 보관함에서 실제 재생을 확인한 뒤 게임에서도 여러 번 반복해서 들어본다.

## 어떤 동작이 어떤 소리를 쓰나

| 분류 | 효과음 ID | 연결한 동작 |
| --- | --- | --- |
| 메뉴 | click, menu, close, page | 기본 버튼, 광장 메뉴, 창 닫기, 상점·장부·레시피 탭 |
| 입력과 대화 | key1, key2, key3, erase, talk, send, notify | 문자 입력, 삭제, NPC 대사, 채팅·편지 전송, 알림 |
| 서류 | letter, stamp | 받은 편지 열기, 의뢰 보상 인장 |
| 거래와 장비 | coin, equip, forge, reject, reward | 거래와 골드, 장착·해제, 강화·제작, 실패, 보상과 요리 완성 |
| 전투 | slash, hit, magic, heal, bell | 검격, 피격, 마법, 치유, 일몰·레이드 종소리 |
| 채집과 농장 | pick, stone, axe, timber, plant, harvest | 채광과 파괴, 벌목과 나무 쓰러짐, 심기와 수확 |
| 목장과 낚시 | pet, feed, cast, bite, splash | 쓰다듬기, 먹이, 투척, 입질, 물 튀기기 |
| 주방 | knife, knead, pour, stir, boil, oven, thud, bowl | 칼질, 반죽, 우유 붓기, 젓기, 끓이기, 화덕, 도마와 그릇 착지 |

## 새 효과음 추가

- MP3를 넣고 파일명에서 확장자를 뺀 ID를 `sounds.ts`의 같은 분류 안에 추가한다. 보관함은 [sfx-preview.html](../apps/client/sfx-preview.html)의 `groups`에 적힌 각 분류의 첫 ID부터 다음 분류 직전까지 자동으로 읽는다.
- 실제 동작이 확정될 때 `audioManager.play('knife')`처럼 호출한다. 두 번째 인수는 세기, 세 번째는 재생 속도이며 기본값은 모두 1이다. 프레임마다 호출하지 않는다. 공통 클릭음이 겹치는 버튼에는 `data-silent`를 붙인다.
- [uiSounds.ts](../apps/client/src/game/uiSounds.ts)에서 메뉴와 입력 이벤트를 처리한다. 타건은 입력 문자열을 읽거나 기록하지 않는다. 한글 조합 중 중복 입력은 54 ms 간격으로 제한한다. 비밀번호, 일회용 코드, 초대·복구 코드 칸은 제외한다.
- [audioManager.ts](../apps/client/src/game/audioManager.ts)는 첫 조작 때 자주 쓰는 6개를 미리 준비한다. 나머지는 처음 필요할 때 불러온다. 450 ms 넘게 늦은 소리는 건너뛰고, 동시 재생은 12개로 제한한다. 탭이 숨겨지거나 음소거·음량 0을 선택하면 대기 중인 소리와 재생 중인 소리를 취소한다.
- 효과음 기본값은 65다. 켜짐 상태와 음량은 브라우저에 저장하며 BGM의 음원과 음량 설정은 별도다. 효과음은 클라이언트에서만 재생한다.
