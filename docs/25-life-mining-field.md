# 25. 생활 레벨·경험치 & 2.5D 채굴 광산 (`solaris_mine`)

2026-12-20 · 브랜치 `work/life-mining` (기준 `work/field-25d` `027f5f3`) · 실험 구현 완료 (`main` 미병합 · 비공개 서버 미배포)

## 개요

> 2026-12-22부터 생활 레벨은 채광·벌목·농사·낚시 면허로 나뉜다. 아래의 "생활 레벨"은 그 필드의 면허 레벨이다. [28-my-info.md](./28-my-info.md)

전투 레벨·경험치와 완전히 분리된 **생활 레벨·생활 경험치·광석 재료** 시스템을 도입하고, 기존 다중 2.5D 필드 엔진 위에 좁은 실험용 채굴 필드 **`solaris_mine` (잔광 채굴 광산)** 을 추가했다.

- 광산은 광장 우측 `채굴 광산` 버튼(모바일 하단 바 4열 `광산`)으로 입장하며, 레거시 2D 광장에서도 광산만 Three.js 2.5D 장면으로 열고 복귀 시 원래 광장 모드로 돌아온다.
- 광맥은 현재 **클라이언트 로컬 생성(연습/실험용)** 이며, 플레이어 이동·채팅·채널/장소 격리는 기존 2.5D 서버 권위 프로토콜(`plaza.ts`)을 사용한다.

## 핵심 구성

| 영역 | 파일 | 역할 |
|---|---|---|
| 공용 생활/채광 로직 | [life.ts](../packages/shared/src/life.ts) | `LIFE_MAX_LEVEL`, `LIFE_EXP_TABLE`, `miningPowerForLifeLevel`, `LIFE_MATERIALS`, `ORE_VEINS`, `spawnRandomOreNodesWorld`, `findStandingPointForNodeWorld`, `applyOreNodeHit`, `rollOreNodeDrops`, `normalizeLifeProfile` |
| 공용 필드 정의 | [field25d.ts](../packages/shared/src/field25d.ts) | `FIELD_MAPS.solaris_mine` (`±9.5 × ±7.5` 월드 단위, 출구 아치·모서리 기둥 충돌체, `mining` 설정 및 `validateFieldMap` 검사) |
| 프로필·저장 스키마 | [types.ts](../packages/shared/src/types.ts), [starterProfile.ts](../packages/shared/src/starterProfile.ts), [profileUpgrade.ts](../apps/client/src/game/profileUpgrade.ts), [profileSchema.ts](../apps/server/src/private/profileSchema.ts) | 선택 필드 `lifeLevel`, `lifeExp`, `lifeMaterials` 추가. `jsonb` 컬럼 재사용(SQL 마이그레이션 없음). 알 수 없는 재료 키는 저장 실패 대신 `normalizeLifeProfile`에서 안전하게 제거 |
| 서버 필드 전환 | [plaza.ts](../apps/server/src/private/plaza.ts) | `field_enter` 메시지(`dungeon`/`inn`/`invalid`/`busy` 시 `field_refused`), 던전 매칭 취소, `spotOf` 격리, `placeSeq` 갱신, 중복 요청 시 `placeSeq` 유지 |
| 클라이언트 통신 | [plazaClient.ts](../apps/client/src/network/plazaClient.ts) | `enterField()`, `onFieldRefused`, `desiredFieldId`/`desiredLegacy2D` 재접속 유지(레거시 출발 광산 재접속 포함), 중첩 거절 복구 카운터(`pendingFieldEnterCount`), 중복 `field_enter` 시 `moveSeq` 보존, `welcome` 순서(`onPlace` → `onChannel` → `recentChats`) |
| 절차적 픽셀 텍스처 | [mineVisuals.ts](../apps/client/src/game/mineVisuals.ts) | 바닥·암벽·출구 아치·기둥·광맥 3종·드랍 아이콘 5종·곡괭이 아크(`NearestFilter`, `SRGBColorSpace`, PNG 교체 용이) |
| 채광 런타임 | [mineController.ts](../apps/client/src/game/mineController.ts) | 랜덤 광맥 생성/리스폰(실패 시 재시도, 초기 부족분 큐 등록), 단일 `Z` 자동 타격 루프, 거리 재검사, 파괴 즉시 보상 확정 + 물리 바운스·0.65s 자석 획득 연출, 실제 반영량(`credited`/`capped`) 토스트, 파티클/드랍 상한, 완전 `dispose()` |
| 장면/UI 연결 | [Field25DScene.ts](../apps/client/src/game/Field25DScene.ts), [audioManager.ts](../apps/client/src/game/audioManager.ts), [App.tsx](../apps/client/src/App.tsx), [PlazaHUD.tsx](../apps/client/src/components/PlazaHUD.tsx), [BagContents.tsx](../apps/client/src/components/BagContents.tsx), [ProfileEditModal.tsx](../apps/client/src/components/ProfileEditModal.tsx) | `procedural:*` 텍스처 로딩, 광맥 알파 마스크 등록/해제, `canUseMineKey`(IME/수정키/입력란 차단), 착석 중 채굴 시 서버 동기 해제(`onEmoteClear`), 장부 테마 HUD, 가방 재료 탭 광석 4종, 프로필 `생활 Lv.` 표시 |

## 실험 밸런스 요약 (추후 재조정 대상)

- **최대 생활 레벨**: `LIFE_MAX_LEVEL = 30` (재료 상한 `9,999`)
- **초반 생활 경험치 요구량**: Lv.1→2 `60`, Lv.2→3 `110`, Lv.3→4 `175` … Lv.29→30 `13,800` (단조 증가 29구간)
- **채굴력 공식**: `10 + floor((lifeLevel - 1) × 0.5)` (Lv.1 `10`, Lv.10 `14`, Lv.20 `19`, Lv.30 `24`)
- **광맥별 타수표** (어떤 레벨에서도 1타 파괴 불가)

| 광맥 | HP | 타격 간격 | 생활 EXP | Lv.1 (10) | Lv.10 (14) | Lv.20 (19) | Lv.30 (24) | 주 재료 / 보너스 |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| 구리 광맥 | 30 | 0.65s | 18 | 3타 | 3타 | 2타 | 2타 | 구리 원석 / 철 원석(15%+) |
| 철 광맥 | 50 | 0.70s | 32 | 5타 | 4타 | 3타 | 3타 | 철 원석 / 잔광 석영(20%+) · 강화석(4%) |
| 잔광 석영맥 | 75 | 0.75s | 55 | 8타 | 6타 | 4타 | 4타 | 잔광 석영 / 태양 결정석(25%+) · 강화석(12%) |

- **스폰 배치 조건 (`solaris_mine`)**: 최대 `6개`, 광맥 간 최소 거리 `3.0` 월드 단위, 벽 패딩 `1.35`, 스폰 지점 회피 반경 `2.2`, 리스폰 시 플레이어 회피 반경 `1.7`, 상호작용 사거리 `2.35`, 첫 타격 지연 `0.25s`, 리스폰 `4.5s`(실패 시 `1.0s` 간격 재시도).

## 멀티 에이전트 검토 이력

1. **클로드 코드 계획 검토**: `solaris_mine` 필수 `fromInn`, 재접속 `reqField` 고정, `field_refused`, 스키마 `enum` 대신 `text(64)` 필터링, 거리 단위 월드 통일, 광맥 도달 가능 오프셋 검사 등 반영.
2. **클로드 코드 구현**: Pass A(공용·서버·테스트), Pass B(클라이언트 채광·비주얼·UI).
3. **코덱스 중간 리뷰**: P0 1건(레거시 광장 복귀 시 `fieldId` 누락), P1 7건(레거시 출발 광산 재접속, 거절 후 이동 잠김, 중복 `field_enter` `moveSeq` 리셋, 파괴 전 탭 종료 드랍 유실·상한 토스트, 원거리 광맥 클릭 인근 폴백, 광맥 알파 마스크 누락, `welcome` 순서 역전), P2 정리 반영.
4. **코덱스 최종 QA**: 잔여 P0 0건, P1 2건(WebGL 폴백 후 광산 재입장 가드, 중첩 `field_enter` 거절 롤백 카운터), P2 3건(착석 해제 서버 동기, 투명 전경 광맥 가림 비교, `private.test.ts` 테스트 독립성) 추가 수정 완료.

## 후속 과제

- 공유 광맥(서버 권위 생성·채굴 경쟁) 여부 결정 및 실험 밸런스 확정.
- 채광 전용 PNG 아트 교체(`procedural:*` → 실제 PNG 파일 경로).
- 채광 광석 기반 제작·거래소 레시피 연동.
- 브라우저 실기 스크린샷 확인(Chrome 원격 디버깅 비활성 환경).
