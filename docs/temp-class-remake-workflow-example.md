# [임시 기준 문서] 직업 리메이크 · 스킬 구현 · 2D/3D VFX 표준 워크플로우 (마녀 예시)

> **문서 목적**: 컨텍스트가 `/compact` 되거나 새 세션으로 넘어가도, **유저 원문 지시 · AI 협업 워크플로우 · 마녀(Witch) 완성 산출물 및 2D/3D VFX 기준**을 그대로 재사용하기 위한 임시 참조 문서입니다.
> **작업 브랜치**: `work/witch-remake-vfx` (최종 기준 커밋: `96b5f55` — 아직 `main`·실서버 미반영)

---

## 1. 유저 원문 지시 (Verbatim)

### 1-0. 참고 컨셉아트 3종

| 1. 마녀 (마법사) | 2. 큐피드 (궁수) | 3. 프리스트 (사제) |
|---|---|---|
| ![마녀 컨셉아트](./temp-class-remake-assets/concept-1-witch.jpg) | ![큐피드 컨셉아트](./temp-class-remake-assets/concept-2-cupid.jpg) | ![프리스트 컨셉아트](./temp-class-remake-assets/concept-3-priest.jpg) |

### 1-1. 최초 지시 (2026-12-25 02:09 KST)

```text
다음 과제: 대규모 과제
목표: 직업 리메이크, vfx 초안 제작

1. 직업 구상
지금 3가지의 직업군의 컨셉아트가 완성되었다. 기존 클래식한 직업군을 대체할 것이다. 뼈대 직업은 클래식하지만, 컨셉적인 연출이 독특해질 것이다.
내가 줄 컨셉아트에 맞춰 총 3직업의 스킬트리와 특성, 컨셉트를 구상하라. 특히 스킬은 밸런스와. 직업만의 매커니즘을 가져야 하고, 스킬을 보았을 때 유저가 '이런 순서로 스킬을 써서, 최고 딜을 뽑아야 하겠구나'를 깨달을 수 있도록 의도를 가진 설계여야 한다. 스킬의 능력, 범위, 타수, 데미지, 유형 등은 단순 외형 콘셉트가 아니라, 직업만의 플레이 스타일이 담겨야 한다.

2. 스킬 구현
실제 타격을 유효하게 만든다. Vfx 없이 잘 굴러가도록 만든다. 이번엔 스킬의 공격 범위가 2.5d에서 잘 작동하도록 할 것이다. 범위도 z좌표값을 가져야 하지 않을까? (보이는 대로 때리기 위해 몇몇 스킬은 특정 좌표 수치릉 무시해도 좋을 것 같다.)

3. Vfx 작성. 기존 로컬 폴더 (codex/)에 실험용으로 만들어본 스킬 vfx 예제가 있다. 그 방식대로 제작하라.


우선 1번을 제미나이가 구상하고, 코덱스 astral 6.3 low와 클로드 코드 opus 5.6 medium 에게 피드백 또는 조언을 요청할 수 있다. 코덱스에게는 최대 2회, 클로드에게는 최대 4회까지 요청할 수 있다. 제미나이가 필요하다고 생각되면 요청하고, 아니면 완성한 것으로 해라.


# 컨셉아트 설명 (키워드)

1. 보라색 마법사=마법사 직업군: 
-(메인): 마녀, 꽃과 나비, 보라색
-(서브): 향기, 고목, 스테인드 글라스, 흰색, 검정색, 오묘한 분위기의 노랑, 파랑(스테인드글라스)

2. 큐피드=궁수 직업군:
-(메인): 큐피드, 천사, 궁수, 하트, 빨간색
-(서브): 발레리나, 리본(매듭), 분홍색, 파스텔 골드

3. 프리스트=사제:
-(메인): 성직자(사제, 수녀), 종교, 채도낮은 금색, 모노톤
-(서브): 악령, 붕대, 책(성서), 불길한 녹색(악령)

직업군의 스킬은 **1차전직(무전직)** 상태를 가정하라(컨셉 아트에서 보이는 것보다 다운그레이드 된 모습일 것이다./ 3번 프리스트 컨셉 아트 제외). 화려한 스킬은 수가 제한되어야 한다.
모든 컨셉을 다 담아낼 필요는 없다.
스킬은 레이드 컨텐츠, 파티 플레이에서의 사용을 가정한다.

1번 과정까지만 하고 나에게 검사를 맡아라.
결정되지 않은 ai 에이전트 간의 쟁점은 여러 의견을 그대로 남겨서 내 결정을 받아라.
```

### 1-2. 1차 검수 피드백 지시 (2026-12-25 02:23 KST)

```text
1. 근접직업은 지금 없는게 맞다. 탱커 겸 근접 클래스는 아직 컨셉 아트가 안 나와서 그런 것이다. 지금은 보내준 직업에 충실하라.
2. 당연히 알 거라 생갇하고 말 안해줬는데, 마법사 궁수는 딜러고, 사제는 서포터다(물론 솔플도 가능해야하니 지금 딜 가능하게 한 구조는 나쁘지 않다).
3. 모두가 파티 버프를 가진게 문제가. 특히 받피감은 알다시피 후반으로 갈수록 개사기다. 버프 형식은 서포터에 가까우므로, 받피증을 넣어야한다고 생각한다면 차라리 일회성으로 스스로만 터트리도록 해라(다른 파티원이 영향 안 받도록)
```

### 1-3. 후속 실행 지시 요약 (마녀 구현 ~ 3D 이식)

- `2026-12-25 06:37`: *"마녀만 2번 과정, 3번 과정까지 완료해봐"*
- `2026-12-25 08:19`: 모바일용 테스트 플레이 공간(모든 스킬 해금 연습장) 제작 및 테스트 서버 재오픈 지시
- `2026-12-25 08:33`: *"응 차차 다 3d 공간으로 옮길거임! 한번 스킬 이펙트까지 같이 이식해봐"*
- `2026-12-25 08:45`: *"Vfx가 무조건 화면기준이라고 해야하나? 3d 공간 기준이 아니고 위에 깔림 / 3d 공간처럼 보여야 하는 vfx일부는 화면 위가 아니라 스테인드글라스 밑면 vfx처럼 입체적으로 깔려야함 / 지금 몇몇이 어느 각도에서든 허수아비 위에 잇는것으로 보임! 이거고쳐줘"*

---

## 2. 재사용 표준 워크플로우 (다음 직업 작업 시 그대로 적용)

### Phase 1. 직업 구상 및 멀티 에이전트 검토 (유저 승인 전 코딩 금지)
1. **제미나이 네온**: 컨셉아트 키워드 기반으로 1차 전직(무전직) 기준 **6스킬 + 고유 자원/스택 + 최적 딜사이클(유저가 설명만 보고 순서를 깨닫도록)** 설계.
2. **코덱스 피드백** (최대 2회, 세계관 매력도·연출·스킬명·가독성 점검).
3. **클로드 코드 피드백** (최대 4회, 밸런스·딜사이클·파티/솔플 역할·경계 조건 점검).
4. **쟁점 정리 후 유저 검사 대기**: AI 간 의견이 갈린 부분은 임의로 확정하지 말고 선택지 그대로 보고.

### Phase 2. 2.5D 헤드리스 전투 로직 구현 (VFX 없이 검증)
1. **공용 2.5D 판정 재사용**: `packages/shared/src/hitbox25d.ts` (`box` / `ellipse` / `lane`, `halfZ: number | 'ignore'`, `bodyRadius`).
2. **고유 메커니즘/스택 추적기**: `packages/shared/src/skillMarks.ts` 패턴으로 확장 (마녀 예시: `fragrance`, 최대 3중첩, 8초, 장판 `capBelow: 2`).
3. **세이브 호환 유지**: 기존 `classId` 및 스킬 ID(`mage_q/w/e/a/b/c` 등)는 변경하지 않고 표시명·수치·판정만 교체.
4. **스킬 런타임 연동**: `apps/client/src/game/skillRuntime.ts`, `huntEngine.ts`, `DungeonScene.ts`, `BossRaidScene.ts`.
5. **검증**:
   - `npm --workspace=packages/shared run build`
   - `npm --workspace=apps/client run test` (신규 직업 단위 테스트 추가 필수)
   - `node scripts/skill-test.mjs`
   - `npm run test:private` (서버 변경 시 필수)

### Phase 3. SolarisVFX 스타일 이펙트 제작 (2D + 3D 동시 대응)
- **참고 원본**: `C:\Users\skkui\Documents\Codex\2026-12-12\x20\SolarisVFX\effects.js` (3px 저해상도 `NearestFilter` 렌더 타겟 + 2-pass 9-tap 가우시안 블러 + 글로우 합성)
1. **2D 오버레이**: `apps/client/src/game/vfx/SolarisVfxOverlay.ts` + 직업별 모듈(예: `witchVfx.ts`).
2. **3D 공간 어댑터**: `apps/client/src/game/vfx/SolarisVfx3D.ts`
   - 3D 씬의 `WebGLRenderer`와 **컨텍스트 공유** (모바일 WebGL 안정성).
   - **Depth Prepass 필수**: `colorWrite = false`로 바닥·벽·기둥·캐릭터·허수아비(`alphaTest: 0.1`)를 Depth 버퍼에 먼저 기록한 뒤, 모든 VFX 재질을 `depthTest = true`, `depthWrite = false`로 렌더링해 **앞뒤 가림**을 맞춤.
   - 보조 메시(그림자·스폰 링·등불 후광·히트박스 가이드)에는 `obj.userData.noVfxDepth = true` 지정.
3. **바닥형 vs 입체형 방향 규칙 (`ctx.is3D === true`)**:
   - 장판·장미창·안개·균열·충격파 링: **`rotation.x = -Math.PI / 2`로 3D XZ 바닥에 눕히고 `y = 2` 근처**에 깔아 캐릭터 발 아래에 위치하게 함 (`setScalar` 애니메이션이 있는 메시는 애초에 지오메트리 높이를 `× 1.35`로 생성).
   - 나비·덩굴·빛줄기·파편·꽃잎: 실제 3D `Z` 깊이(`× 1.35`)와 높이 `+Y`에 분산.
   - **중요**: 2D 던전/보스전(`!ctx.is3D`)의 기존 동작이 깨지지 않도록 분기 유지.

### Phase 4. 모바일 3D 스킬 연습장 QA & 원격 테스트 서버
1. **연습장**: `apps/client/src/game/Practice3DScene.ts` + `apps/client/src/components/PracticeHUD.tsx` (URL: `/?practice=witch` 등).
   - 모든 스킬 즉시 해금, MP 무제한, `노쿨`(0.15초), `범위`(3D 바닥 히트박스 표시), `컷인` ON/OFF, `리셋`, 핀치/휠 줌 각도 전환 카메라.
   - **세로(`390×844`)** 및 **가로(`844×390`)** 모두 실기 스크린샷 QA 필수.
   - **컷인 OFF 상태**에서 바닥 장판/장미창 위에 캐릭터·허수아비가 제대로 서 있는지, 뒤쪽 이펙트가 스프라이트에 가려지는지 직접 눈으로 확인.
2. **원격 테스트 서버 (유저 로컬 접속 불가 시)**:
   - Vite dev 서버 대신 빌드본(`apps/client/dist`)을 에러 방어(`stream.on('error')`)가 들어간 Node 정적 서버로 `127.0.0.1:5173`에 띄우고, **Cloudflare Quick Tunnel (`trycloudflare.com`)**로 HTTPS 공개.

### Phase 5. 문서 기록 & 작업 브랜치 푸시
- `docs/UPDATE-NOTES.md`, `docs/11-season0-balance-and-economy-spec.md`, `docs/13-class-skill-expansion-spec.md` 갱신.
- `work/<작업이름>` 브랜치에 커밋·푸시하고 결과 보고.
- **유저가 `"올려"`라고 명시하기 전에는 절대 `main` 병합 및 `npm run deploy:private` 금지.**

---

## 3. 완료 예시 — 마녀(Witch, `id: 'mage'`)

### 3-1. 스킬 구성 요약 (1차 전직 · 순수 딜러 · 파티 버프 0개)

| 키 | 스킬 ID | 스킬명 | 해금 | 판정(2.5D) | 핵심 메커니즘 |
|---|---|---|---|---|---|
| **Z** | `mage_q` | 꽃가루 탄 | Lv.1 | 투사체 2연사 (`X 360 / Z ±52`) | 총 `×1.8` (`×0.9 × 2`), 적중 시 `향기 +1` (최대 3, 8초) |
| **X** | `mage_w` | 나비 떼 습격 | Lv.1 | `box` (`X 260 / Z ±85`) 4연타 | 총 `×2.0`, **[개화]** 향기 전부 소모해 중첩당 `+×0.65` (최대 `×3.95`) |
| **C (궁)** | `mage_e` | 스테인드글라스의 개화 | Lv.1 | `box` (`X 300 / Z ignore`) 3연타 | 총 `×3.5`, 향기 **비소모 공명** 중첩당 `+×0.40` (최대 `×4.70`) |
| **F (연습장)** / A | `mage_a` | 나비 흩어짐 | Lv.3 | 후방 이탈 `170` + 원점 안개 `r=90` | 무적 `0.3s`, 원점 적 `향기 +1` · 둔화 `0.8s` |
| **G (연습장)** / B | `mage_b` | 고목의 덩굴 | Lv.8 | `box` (`X 280 / Z ±60`) 2연타 | 총 `×1.6`, 기절 `1.0s` (보스 `0.3s`), `향기 +1` |
| **H (연습장)** / D | `mage_c` | 향기 웅덩이 | Lv.13 | `ellipse` (`r=130`) 4s / 5틱 | 총 `×2.0` (`×0.4 × 5`), 향기 `2` 미만일 때만 `+1` (`capBelow: 2`) |

- **유도 딜사이클**: `향기 웅덩이(H)` / `고목 덩굴(G)` / `꽃가루 탄(Z)`으로 **향기 3중첩 축적** → `스테인드글라스(C)`로 비소모 공명 폭발 → `나비 떼 습격(X)`으로 중첩 소모 개화 마무리.

### 3-2. 핵심 파일 맵

- 공용 로직: `packages/shared/src/hitbox25d.ts`, `packages/shared/src/skillMarks.ts`, `packages/shared/src/gameData.ts`
- 전투 런타임: `apps/client/src/game/skillRuntime.ts`, `apps/client/src/hunt/huntEngine.ts`, `apps/client/src/game/DungeonScene.ts`, `apps/client/src/game/BossRaidScene.ts`
- 테스트: `apps/client/test/witchCombat.test.ts`
- 2D VFX: `apps/client/src/game/vfx/SolarisVfxOverlay.ts`, `apps/client/src/game/vfx/loadSolarisVfx.ts`, `apps/client/src/game/vfx/fragrancePips.ts`
- 2D/3D 공용 셰이더: `apps/client/src/game/vfx/witchVfx.ts` (`VfxContext.is3D` 분기)
- 3D VFX & 연습장: `apps/client/src/game/vfx/SolarisVfx3D.ts`, `apps/client/src/game/Practice3DScene.ts`, `apps/client/src/game/PracticeScene.ts` (WebGL 폴백), `apps/client/src/components/PracticeHUD.tsx`

### 3-3. 산출물 스크린샷 예시 (2D 던전 & 3D Depth Occlusion)

#### (A) 2D 횡스크롤 전투 화면 (`DungeonScene` + `SolarisVfxOverlay`)
| Z `꽃가루 탄` (향기 스택 부여) | X `나비 떼 습격` (개화) | C `스테인드글라스의 개화` (Z무시) |
|---|---|---|
| ![2D 꽃가루 탄](./temp-class-remake-assets/witch-2d-z-fragrance.png) | ![2D 나비 떼](./temp-class-remake-assets/witch-2d-x-butterfly.png) | ![2D 스테인드글라스](./temp-class-remake-assets/witch-2d-c-stained-glass.png) |

#### (B) 3D 공간 연습장 (`Practice3DScene` + `SolarisVfx3D` + Depth Prepass)
| `향기 장판` (바닥 XZ, 허수아비 위) | `나비 떼` (입체 리본·앞뒤 가림) |
|---|---|
| ![3D 향기 장판](./temp-class-remake-assets/witch-3d-pool-depth.png) | ![3D 나비 떼](./temp-class-remake-assets/witch-3d-swarm-depth.png) |

| `고목의 덩굴` (뒤 덩굴 가림) | `스테인드글라스` (컷인 OFF, 바닥 장미창) |
|---|---|
| ![3D 고목 덩굴](./temp-class-remake-assets/witch-3d-vines-depth.png) | ![3D 스테인드글라스](./temp-class-remake-assets/witch-3d-ult-depth.png) |

#### (C) 모바일 세로(`390×844`) 3D 연습장 실기 (`기절` · `◆◆◆` · `503!`)
![3D 모바일 세로 화면](./temp-class-remake-assets/witch-3d-mobile-portrait.png)

---

## 4. 다음 직업(큐피드 · 프리스트) 작업 시 필수 체크포인트

1. **역할군 원칙 (유저 1차 피드백 확정)**:
   - **마법사(마녀) · 궁수(큐피드)**: **순수 딜러** — 파티 버프/받피감 **금지**. 받피증이 필요하다면 본인만 일회성으로 터트리는 표식 폭발 형태로 제한.
   - **사제(프리스트)**: **서포터** (솔플 가능 딜 구조 유지) — **받피감(후반 과밸런스) 금지**.
   - **근접/탱커 직업**: 컨셉아트 미확정 상태이므로 임의 추가 금지.
2. **3D 우선 설계**:
   - 새 직업 VFX는 처음부터 `VfxContext.is3D` 분기를 같이 작성하고, `Practice3DScene`에 직업 선택 파라미터(`?practice=cupid` 등)만 연결해 동일한 3D Depth Prepass 검증을 거칩니다.
3. **알려진 소소한 참고 사항**:
   - 공용 `SkillCutInOverlay`는 `390px` 좁은 세로 화면에서 닉네임과 긴 스킬명이 살짝 겹칠 수 있습니다(가로 `844×390` 정상). 필요 시 별도 수정.
   - `SolarisVfx3D`의 Depth Prepass는 VFX 저해상도(`1/3` 픽셀화) 버퍼에서 동작해 SolarisVFX 픽셀 격자 단위로 실루엣이 맞물립니다.
