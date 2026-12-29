# 40. 펫 시스템 — 다람쥐 (2026-12-29, `work/pet-squirrel`)

캐릭터 하나가 펫 한 마리를 데리고 다닌다. 첫 펫은 벌목장의 **야생 다람쥐**다.

## 흐름

1. **벌목장 야생 다람쥐**: 정해진 구역 안에서 잠깐 쉬다가 0.8~3.6m씩 깡충 뛰어 옮겨 다닌다. 가까이 가거나 마우스를 올리면 `야생 다람쥐` 이름표가 보인다.
2. **붙잡기**: 다람쥐를 클릭하거나 옆에서 `Z`를 누른다(멀면 다가간 뒤 시작). 서버가 그 다람쥐를 이 플레이어 몫으로 잡아 둔다(다른 사람은 못 잡음, 28초 지나면 저절로 풀림).
3. **타이밍 바**: 채집과 같은 바가 한 번 지나간다. `좋음`·`완벽` 구간에 맞히면 다음 단계, 아니면 다람쥐가 놀라 달아나고 붙잡기가 풀린다.
4. **쓰다듬기**: 카메라가 다가오고, 화면을 좌우로 5번 문지르면(15초 안) 길들여진다. 서버가 펫을 저장하고 펫 창이 열린다.
5. 이동(WASD), 땅 클릭, `Esc`, 창 포커스 잃기는 언제든 그만두기다.

## 펫

- 길들인 펫은 리본을 달고 **모든 2.5D 필드**에서 주인을 따라다닌다. 1.85m 넘게 떨어지면 0.28초 뒤 깡충깡충 쫓아와 1.05m 뒤에서 멈춘다. 주인이 달리면 그만큼 빨라지고, 14m 넘게 벌어지면(층 이동 등) 곁에 바로 나타난다.
- 주인이 하트·환호 감정 표현을 하거나 막 길들였을 때 잠깐 웃으며 하트를 띄운다.
- 다른 플레이어에게도 보인다(광장 스냅샷의 `pet`). 이름표는 `♥ 이름`.
- **펫 창 (`F`)**: 이름 바꾸기(1~12자), 보내주기(두 번 확인, 되돌릴 수 없음). 칸은 `1/1`.

## 구조

| 위치 | 내용 |
|---|---|
| `packages/shared/src/pets.ts` | 종·색·수치, 이름 정리, 야생 다람쥐 위치 계산(`sampleWildPetPosition`), 구역 검사 |
| `packages/shared/src/fieldMaps/lumber.ts` | 1층 6곳·2층 2곳 구역 (`wildPetZones`) |
| `apps/server/src/private/wildPets.ts` | 채널·필드마다 야생 다람쥐 방: 생성·이동·붙잡기·길들이기 검사 |
| `apps/server/src/private/pets.ts` | `character_pets` 테이블 읽기·쓰기 (캐릭터당 1마리, unique) |
| `apps/server/src/private/plaza.ts` | `wild_pets_sync`, `wild_pet_spawn/move/update`, `wild_pet_hold/release/tame`, `wild_pet_tamed`, `wild_pet_tame_ok`, `wild_pet_refused` |
| `apps/server/src/private/api.ts` | `POST /api/pet/rename`, `POST /api/pet/release`; 캐릭터 응답에 `profile.pets` |
| `apps/client/src/game/wildPetController.ts` | 야생 다람쥐 표시, 타이밍 바, 쓰다듬기. 서버가 없으면(공개 데모) 같은 규칙으로 직접 돌린다 |
| `apps/client/src/game/petFollowerController.ts` | 따라다니는 펫 (나와 다른 플레이어) |
| `apps/client/src/components/PetModal.tsx` | 펫 창 |
| `scripts/draw-pets.mjs` | 다람쥐 시트 `36×34` × 4열(기본, 웃음, 리본 기본, 리본 웃음) × 3행(밤색, 크림, 회색) |

- 서버가 기준이다. 붙잡기는 2.6m(+1.2m 여유) 안에서만, 길들이기는 붙잡은 지 1.5초 뒤부터 28초 안에만 된다. 같은 사람이 다시 붙잡아도 28초는 늘지 않는다.
- 길들이기가 끝나면 다람쥐는 저장하는 동안 그 사람 몫으로 남는다(다른 사람이 못 잡고, 그 자리에 새 다람쥐도 안 생김). 저장은 캐릭터 줄을 잠그고 지금 플레이 중인 탭인지 확인한다. 실패하면 그 자리에서 풀린다.
- 다람쥐 번호(`wp1`, `wp2`…)는 서버가 켜진 동안 모든 방에서 다시 쓰지 않는다. 빈 필드가 지워졌다 다시 생겨도 옛 번호에 대한 늦은 응답이 새 다람쥐를 건드리지 않는다.
- 처음 배치·다시 나타나기·다음 지점 고르기(`pickInitialWildPetZones`, `pickRespawnZone`, `pickWildPetWaypoint`)는 `shared/pets.ts`에 있어 서버와 공개 데모가 같다.
- 길들이는 동안 `Z`는 타이밍 바에만 쓰이고 벌목으로 넘어가지 않는다. 펫이 있는 사람의 `Z`는 다람쥐가 옆에 있어도 벌목이다.
- 펫은 저장 데이터(`/api/character/save`)로 보내지 않는다. `/api/pet/*`로만 바뀐다.
- 사냥 중에도 펫 창·길들이기는 된다(`huntPolicy.ts`의 `pet: true`).

## 그림 바꾸기

`npm run draw:pets` → `assets/game-source/pets/squirrel.png` → `npm run images -- pets` → `apps/client/public/assets/pets/squirrel.webp`. 원화로 바꿀 때는 png를 교체하고 `npm run images -- pets`만 실행한다(칸 배치는 같게).
