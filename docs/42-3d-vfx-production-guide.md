# 42. 실시간 3D VFX 실무 제작 가이드

> 작성일: 2026-12-31  
> 대상: `iWantThatMoney` 직업 리메이크(기사 등) 및 수동 던전·전투 3D VFX 전반  
> 기준: Riot Games *LoL VFX Style Guide*, Blizzard *Diablo III GDC (Julian Love)*, *Simonschreibt*, *VFX Apprentice (Jason Keyser)*, *Gabriel Aguiar*, *Paulina VFX*, *Cyanilux*, *RealTimeVFX*

---

## 1. 개요 및 적용 범위

- 본 문서는 스킬·타격·방어·장판 등 **실시간 3D 게임 VFX 본체(Three.js 기준)**의 레이어 적층, 발광, 셰이더, 타이밍, 3D 메쉬 제작 표준을 정의한다.
- 도트/양자화 톤은 후처리 셰이더에서 일괄 적용하므로, **VFX 본체 설계·제작 단계에서는 도트 제약 없이 순수 3D 실시간 VFX 실무 표준**에 집중해 입체감·속도감·명도 대비를 확보한다.
- 앞으로 에이전트에게 스킬 VFX 구현을 지시할 때는 모호한 표현 대신 **10장(VFX 스펙 시트 템플릿)**의 6항목 스펙을 채워 전달한다.

---

## 2. 레이어 아키텍처 (5계층 적층)

실무 3D VFX는 단일 메쉬나 단일 파티클로 끝내지 않고, 하나의 스킬을 **4~5개 레이어**로 분해해 적층한다.

| 순서 | 레이어 | 역할 | 지오메트리 형태 | 블렌드 모드 |
|---|---|---|---|---|
| **L1** | **다크 배킹 (Dark Backing)** | 밝은 배경을 어둡게 눌러 **실루엣과 대비(Contrast)** 확보 | 커브드 리본 / 링 / 스모크 쿼드 | `Alpha Blend` (`NormalBlending`) |
| **L2** | **메인 바디 (Main Body / Trail)** | 스킬의 속성색·질감·궤적(몸체) 표현 | 커스텀 3D 메쉬 (초승달 리본, 반구, 원뿔) | `Premultiplied Alpha` 또는 `Alpha Blend` |
| **L3** | **코어 하이라이트 (Hot Core)** | 속도감·날카로움·에너지 밀도 전달 (가장 얇고 강렬함) | L2보다 얇은 중심선 메쉬 / 플래시 쿼드 | `Additive` (`AdditiveBlending`) |
| **L4** | **파동·왜곡 (Shockwave / Distortion)** | 공기 압축·충격량 전달 | 확장되는 링 / 구체 메쉬 | `Additive` 또는 굴절 셰이더 |
| **L5** | **보조 디테일 (Sparks / Debris / Decal)** | 물리적 접지감 (불티, 파편, 먼지, 바닥 긁힘/탄 자국) | `InstancedMesh` 파티클 + 바닥 데칼 | `Additive`(불티) + `Alpha`(먼지/데칼) |

### 시각 위계 원칙 (Riot Games *LoL VFX Style Guide*)
- **Primary (주 요소):** 판정 범위, 공격 방향, 위협 수준을 즉시 읽게 하는 외곽선·코어. 시야에 가장 먼저 들어와야 한다.
- **Secondary (보조 요소):** 불티, 잔연기, 장식 문양. 반드시 Primary보다 채도·명도·크기 비중을 낮춰 가독성을 해치지 않게 배치한다.
- **이펙트 체급 분리:** 기본 공격 → 방어/버프 → 주력 공격 → 궁극기 순으로 면적·레이어 수·지속 시간·명도 대비가 단계적으로 커져야 한다.

---

## 3. 발광(Glow) & 블렌딩 실무 기법

### 3-1. 밝은 배경에서의 Additive Washout 문제와 해법
`Additive` 블렌딩(`Src + Dst`)은 픽셀 밝기를 더하기만 하므로, 우리 게임처럼 밝은 중세 판타지 낮 배경 위에서는 색이 흰색으로 뭉개져 형태가 사라진다(**Additive Washout**).

1. **Dark Backing + Additive Core 2단 조합** (*LoL, Diablo* 표준)
   - 먼저 `NormalBlending`(Alpha Blend)으로 진남색/암적색/먹색 등 어두운 톤의 L1 실루엣을 깔아 배경 명도를 깎아낸 뒤, 그 위에 `AdditiveBlending` L3 코어를 올린다.
2. **Premultiplied Alpha (PMA)**
   - `RGB = Color * Alpha`, 블렌드 `Src: One, Dst: OneMinusSrcAlpha`.
   - 하나의 메쉬 안에서 어두운 연기(Alpha Blend 영역)와 빛나는 중심부(Additive 영역)를 연속으로 전환할 수 있으며, 텍스처 밉맵 경계에 생기는 검은 테두리(Dark Fringe)를 방지한다.

### 3-2. 발광(Glow) 구현 2트랙 (고품질 / 저사양 호환)
1. **HDR Emissive (`> 1.0`) + Selective Bloom (선택적 블룸)**
   - 일반 배경·캐릭터 색상은 `0.0 ~ 1.0` 범위에 두고, VFX 코어 출력값만 `2.0 ~ 10.0` 등 **1.0 초과(HDR)**로 출력한다.
   - 포스트프로세싱 블룸의 `threshold`를 `1.0` 이상으로 잡거나 **Selective Bloom(레이어 분리 또는 MRT `emissive` 채널)**을 사용해 밝은 지형까지 번지지 않고 **VFX 코어만** 발광하게 만든다.
   - **컬러 팁:** 코어를 순백(`vec3(1.0) * 10.0`)으로만 태우지 말고, **유채색 틴트(시안·골드·주황 등)에 HDR 배수**를 곱해야 블룸 번짐이 채도 있게 살아난다.
2. **가짜 글로우 (Fake Glow — 블룸 OFF/저사양 그래픽 품질 대응)**
   - 블룸을 끄거나 약화한 그래픽 품질 옵션에서도 발광감이 유지되도록, 메쉬 외곽에 **프레넬(Fresnel) 림 라이트**(`pow(1.0 - max(dot(N, V), 0.0), power)`)를 더하고, 중심보다 1.5~2배 크고 알파가 부드러운 **Radial Halo 쿼드**를 `Additive`로 1장 겹친다.

---

## 4. 3D VFX 셰이더 핵심 수학 3종

빌보드 스프라이트 대신 **커스텀 로우폴리 3D 메쉬 + 아래 3가지 셰이더 연산**을 조합한다.

1. **방향성 UV 패닝(Scrolling) + 2중 노이즈 왜곡**
   - 검기·리본 메쉬의 `U축`을 흐름 방향(0→1), `V축`을 폭(0→1)으로 설계하고, `vUv.x - uTime * speed`로 심리스 노이즈를 흘려보낸다.
   - 보조 노이즈를 더해 UV를 살짝 왜곡(`uv += (noise - 0.5) * distortStrength`)하면 기하학적 직선/원호가 살아 움직이는 불꽃·마력 궤적으로 바뀐다.
2. **알파 침식(Alpha Erosion / Dissolve) + Burn Edge**
   - 단순 투명도 페이드(`opacity: 1 → 0`)는 뿌옇고 힘이 없어 보이므로 피한다.
   - `float mask = smoothstep(uProgress - feather, uProgress, noise);`로 가장자리부터 뜯겨 나가며 소멸시킨다.
   - **Burn Edge(발광 경계선):** 두 개의 `smoothstep` 차분(`edge = mask - smoothstep(uProgress, uProgress + edgeWidth, noise)`)으로 침식 경계선 1~2px만 추출해 고채도 HDR 색을 곱한다.
3. **그레이스케일 텍스처 + 1D 컬러 램프 (Gradient Mapping / LUT)**
   - 텍스처에는 RGB 색 대신 **흑백 명도 마스크**만 저장하고, 셰이더에서 명도(`0.0 ~ 1.0`)를 **1D 그라데이션 팔레트**에 매핑한다.
   - 예: `0.0(투명) → 0.2(진한 배킹색) → 0.6(고채도 주색) → 0.9~1.0(백열 코어 * HDR)`.
   - 명도 대비가 자동 보장되며, 팔레트만 교체해 속성(신성·화염·암흑·얼음) 변형을 즉시 제작할 수 있다.

---

## 5. 타이밍 · 리듬 · 커브

타이밍이 선형(Linear)이면 셰이더가 좋아도 장난감처럼 보인다.

- **3박자 구조 (Anticipation → Impact → Dissipation)**
  1. **예고 (Anticipation, 2~5프레임):** 수축 입자, 무기 끝 충전 플래시, 바닥 예고선. 시선을 집중시키고 피격/발동 타이밍을 읽게 한다.
  2. **임팩트 (Impact, 1~3프레임 피크):** 순간적인 고강도 플래시(HDR 배수 스파이크) + 최대 스케일 전개 + 미세 히트스톱/카메라 쉐이크.
  3. **소멸 (Dissipation):** 알파 침식으로 빠르게 정리해 전투 시야를 가리지 않는다.
- **비선형 커브 필수 규칙**
  - **Scale Pop:** 수명의 **첫 10% 안에 `0 → 1`(또는 `1.15` 오버슈트)로 수직 상승**시킨 뒤 완만히 유지·감쇠한다.
  - **Drag Spike:** 파편·불티는 초반 초고속 사출 후 급격한 공기저항(Drag)으로 감속시켜 폭발력을 강조한다.
  - **Shape Language:** 날카롭고 뾰족한 실루엣 = 물리/베기/번개/공격, 둥글고 부드러운 실루엣 = 방어/회복/버프.

---

## 6. 쿼터뷰/탑다운 3D 카메라 보정 트릭

위에서 비스듬히 내려다보는 쿼터뷰 3D 카메라에서는 정면 기준 VFX가 납작하게 뭉개진다.

1. **슬래시 메쉬 카메라 틸트(Tilt):** 수평 베기라도 바닥과 `0°` 평행으로 두면 얇은 선으로 보인다. 카메라 시선 방향으로 **15°~30° 기울이거나** 단면 자체가 아치/원뿔대 입체감을 갖도록 설계한다.
2. **Depth Write 비활성화 + `renderOrder` 명시:** 투명 VFX끼리 서로 가리는 Z-fighting을 막기 위해 `depthWrite: false`를 기본으로 두고 `L1(배킹) < L2(바디) < L3(코어) < L5(불티)` 순으로 `renderOrder`를 지정한다.
3. **Soft Particles / Depth Fade & 바닥 데칼 보정:** 연기·충격파가 지면·캐릭터와 교차할 때 칼로 자른 듯한 직선이 생기지 않게 깊이 차이 기반 알파 감쇠를 적용하거나 바닥 높이를 미세 오프셋 + `polygonOffset`으로 처리한다.

---

## 7. 3D VFX 메쉬(형태) 제작 4대 규칙

캐릭터·배경 모델링과 달리 VFX 메쉬는 아래 4가지 규칙을 반드시 따른다.

1. **UV가 곧 애니메이션 궤적이다 (UV Flow = Motion)**
   - 메쉬가 곡선·원뿔·나선으로 휘어 있어도 **UV는 반드시 0~1 사각 그리드**로 곧게 편다 (`U축` = 진행 방향, `V축` = 폭/두께).
2. **버텍스 알파(Vertex Alpha)로 경계선·이음새(Seam) 제거**
   - 바깥쪽 엣지 루프, 상·하단 끝, UV 이음새 정점에 `Vertex Alpha = 0.0`, 중심부에 `1.0`을 미리 기록한다.
   - 셰이더에서 `alpha *= vVertexAlpha`를 곱하면 텍스처 비용 없이 경계와 이음새가 자연스럽게 녹는다.
3. **뚜껑(Cap) 제거 + 흐름 방향 균등 쿼드(Quad) 루프**
   - 원기둥·원뿔·돔의 위아래 막힌 면(Cap)을 삭제하고, 버텍스 변형이 깨지지 않도록 흐름 방향을 따라 균등한 Quad 루프를 유지한다.
4. **피벗(Pivot)은 무조건 발사점/회전축 `(0, 0, 0)`**
   - 검기는 캐릭터 손/중심, 빔·원뿔은 발사 원점, 충격파 링은 바닥 중심에 피벗을 고정해 스케일·회전 커브만으로 연출을 제어한다.

---

## 8. 실무 3D VFX 7대 표준 형태 & 제작법

현업 VFX 아티스트들이 재사용하는 표준 저폴리 메쉬 키트 7종과 버텍스 변형 기법이다.

1. **① 슬래시 아크 / 초승달 메쉬 (Slash Arc / Crescent)**
   - 원호(Arc)를 따라 12~24세그먼트 리본을 만들고 양끝을 테이퍼링.
   - 평면 띠 대신 폭 방향(V축)으로 **3줄 이상 루프를 두고 가운데를 들어 올린 아치형 곡면**으로 만들어 쿼터뷰 가시성을 확보한다.
2. **② 소울러코스터 / 스플라인 리본 (Soulercoaster / Curve Mesh)**
   - 스플라인 경로를 따라 사각 스트립을 뽑은 트레일 메쉬.
   - **교차 리본(`+` 단면):** 서로 `90°` 교차하는 두 리본으로 구성하면 카메라 각도가 바뀌어도 종잇장처럼 사라지지 않는다.
3. **③ 원뿔 / 테이퍼드 실린더 (Cone / Tapered Cylinder)**
   - 8~16각 원기둥의 뚜껑을 지우고 한쪽 끝을 좁힌 형태(찌르기, 빔, 승천 기둥).
   - **2~3중 중첩:** 안쪽(좁고 밝은 Additive 코어) + 바깥쪽(넓고 침식되는 오라) + 외곽 나선(Helix) 리본을 함께 묶는다.
4. **④ 비틀린 볼텍스 / 헬릭스 (Twisted Vortex / Tornado)**
   - 원기둥/원뿔의 가로 루프를 높이(Y)에 비례해 `180°~540°` 비틀어 배치. UV는 곧은 사각형을 유지하므로 단순 V축 패닝만으로 소용돌이 모션이 나온다.
5. **⑤ 반구 / 돔 (Dome / Hemisphere)**
   - 구체 상반부만 사용(방어막, 폭발 돔). 극점(Pole) UV 찌그러짐을 피하기 위해 **Top-down 투영 또는 원통 투영 + 극점 Vertex Alpha=0**을 적용하고 Fresnel 림 라이트를 건다.
6. **⑥ 충격파 링 / 디스크 (Shockwave Ring / Polar Disc)**
   - 납작한 원환 또는 바깥쪽이 살짝 들린 접시형 원뿔대.
   - 셰이더 극좌표(`atan`) 사용 시 360°→0° 경계에서 밉맵 1px 실선(**Polar Seam**)이 생기므로, **원환 메쉬 자체에 사각 UV를 펴거나** 밉맵을 끄고(`generateMipmaps = false`) 명시적 미분(`dFdx/dFdy`)을 사용한다.
7. **⑦ 교차 플레인 / 임팩트 스파이크 (Cross-Plane / Star / Shard)**
   - 2~3장 쿼드 교차 별(`*`) 섬광 + `InstancedMesh` 뾰족한 파편.
   - 파편/불티는 **이동 속도 벡터 방향으로 길게 스트레치(Velocity-Aligned Stretch)**해 타격 속도감을 배가한다.
- **+ 버텍스 변형 (Vertex Displacement):** `pos += normal * snoise(uv * freq + uTime) * amp * vVertexAlpha`로 정적 메쉬에 유기적 일렁임을 부여한다.

---

## 9. 우리 프로젝트(Three.js) 적용 전략

- **표준 7종 메쉬 → 파라메트릭 `BufferGeometry` 팩토리 코드화**
  - 예: `createSlashArcGeometry`, `createTaperedConeGeometry`, `createCrossRibbonGeometry`, `createDomeGeometry`, `createShockwaveRingGeometry`
  - 에셋 용량 0KB로 모든 메쉬에 **정규화된 U/V 흐름 + `aVertexAlpha` 어트리뷰트**를 수학적으로 100% 오차 없이 생성하고, 각도·비틀림·두께를 수치로 즉시 튜닝한다.
- **고유 상징 조형물만 외부 모델(GLB) 사용**
  - 예: 기사 궁극기의 거대한 대검 낙하, 바닥에서 솟아오르는 성벽/방패 조형물처럼 수식으로 표현하기 어려운 모델만 Blender로 제작한다.

---

## 10. AI 구현 지시용 VFX 스펙 시트 템플릿

스킬 VFX 기획 및 구현 지시 시 아래 6항목을 채워 전달한다.

```text
[스킬명] 예: 기사 — 성광 가르기
1. 3D 메쉬 구조: 160° 초승달 리본 메쉬 (카메라 방향 20° 틸트, 아치형 단면) + 바닥 균열 데칼
2. 레이어 구성: L1(진남색 다크 배킹 Alpha) → L2(황금빛 노이즈 트레일) → L3(백금색 얇은 코어 Additive) → L5(속도 정렬 황금 불티 18개)
3. 셰이더 기법: U축 패닝(속도 2.8) + 알파 침식(Burn Edge #FFE680) + 1D 4단 컬러 램프
4. 발광 세팅: 코어 HDR x3.0 (Selective Bloom) + 외곽 Fresnel(power 2.5) + 저사양 Fake Glow Halo
5. 타이밍 커브: 예고 0.08s(검끝 충전) → 임팩트 0.05s(Scale Pop 0→1.15 + HDR 스파이크) → 침식 소멸 0.28s
6. 셰이프/위계: Primary(날카로운 호 외곽선 = 타격 범위 일치), Secondary(후행 불티/먼지)
7. 현대적 임팩트 폴리싱: 히트스톱 2f + 1f 보색 플래시, 타격점 방사형 색수차(0.08s 감쇠), 지면 황금 Point Light 0.2s 펄스, 검기 내부 패럴랙스 성광 패턴
```

---

## 11. 참고 아카이브 & 로컬 레퍼런스 경로

- **핵심 원문 레퍼런스 키워드:**
  - *League of Legends VFX Style Guide* (Riot Games)
  - *Technical Art of Diablo III* (Julian Love, GDC)
  - *Simonschreibt — Stylized VFX in RiME* (Simon Trümpler)
  - *VFX Apprentice* (Jason Keyser)
  - *Gabriel Aguiar Prod.* (Blender for VFX / Sword Slash)
  - *Paulina VFX* (VFX Mesh Topology & UV)
  - *Cyanilux* (Sword Slash / Dissolve Shader Breakdown)
  - *RealTimeVFX.com* (`#slash`, `#soulercoaster`, `#impact`, `#stylized`)
- **로컬 전용 예시 GIF/영상 저장소 (Git 미추적):**
  - `docs/assets/references-local/3d-vfx/` (`.gitignore`의 `docs/assets/references-local/` 규칙에 의해 로컬 PC에만 보관되며 원격 저장소에는 올라가지 않음)
  - `docs/assets/references-local/3d-vfx/modern-skills/` — 최신 화려한 인게임 스킬 VFX 12종
  - `docs/assets/references-local/3d-vfx/ingame-skills/` — 클래식 탑다운 3D 스킬 VFX 교과서 15종
  - 상세 목록 및 관찰 포인트는 `docs/assets/references-local/3d-vfx/README.md` 참조.

---

## 12. 우리 게임 VFX 비주얼 방향성 & 현대적 화려함 5대 연출 기법

기본(2010년대식) VFX는 판정 가독성에는 충실하지만 최신 게임 대비 밋밋하게 보인다. **밝은 중세 판타지 + 쿼터뷰 3D**인 우리 게임은 아래 3축을 결합한 **현대적 하이-임팩트 스타일**을 목표로 한다.

- **베이스 시점·스케일·묵직함 — *로스트아크 (Lost Ark)***: 쿼터뷰 3D 다중 회전 룬 마법진, 입체 지면 균열, 거대 반투명 무기 투영, 타격 순간 Radial Blur.
- **밝은 판타지 색감·발광 밀도 — *그랑블루 판타지: 리링크 (Granblue Fantasy: Relink)***: 밝은 낮 배경에서도 고급스럽게 빛나는 백열 코어 + 황금·청빛 고채도 블룸 + 촘촘한 빛가루 리본.
- **타격감·세련된 엣지 — *명조 / 붕괴: 스타레일 / ZZZ / 최신 롤 스킨(창공·소울 파이터·먹그림자)***: 임팩트 프레임, 방사형 색수차, 패럴랙스 내부 깊이감.

### 현대적 화려함을 만드는 5대 연출 기법 (Three.js 구현 포인트)

1. **임팩트 프레임 & 히트스톱 (Impact Frame & Hit-Stop)**
   - 강타·궁극기 적중 순간 애니메이션/이펙트 진행을 `2~4프레임` 정지(Hit-Stop)시키고, `1~2프레임` 동안 피격 대상·배경에 고대비 플래시나 보색 실루엣 오버라이드를 걸어 타격 쾌감을 극대화한다.
2. **방사형 색수차(Radial Chromatic Aberration) + 공기 굴절(Distortion Ring)**
   - 타격점의 스크린 좌표를 중심으로 화면 RGB 채널을 방사형으로 순간 분리(`0.06~0.12s` 급격 감쇠)하고, 확장되는 링 메쉬/스크린 왜곡으로 공기가 찢어지는 충격파를 표현한다.
3. **패럴랙스 내부 깊이감 (Parallax Interior)**
   - 검기·방패·결계 내부를 단색으로 채우지 않고, 시선 벡터(`viewDir`)에 따라 UV를 오프셋하는 패럴랙스 셰이더로 메쉬 **안쪽에 별빛·성광·균열이 입체적으로 떠 있는 듯한 깊이**를 준다.
4. **기하학 파편 · 다중 회전 룬 + 거대 반투명 무기 투영**
   - 뭉개진 연기 파티클 비중을 줄이고, 날카로운 마름모/유리/성광 샤드(`InstancedMesh`), 서로 다른 속도로 역회전하는 룬 마법진 링, 실제 무기보다 2~3배 큰 반투명 에너지 검/방패 실루엣을 얹는다.
5. **동적 지면 광원(Dynamic Point Light) + 입체 지면 균열 데칼**
   - 스킬 발동/폭발 순간 해당 지점에 `0.15~0.30s` 수명의 `PointLight` 펄스를 터뜨려 주변 바닥과 캐릭터가 스킬 색으로 번쩍 물들게 하고, 바닥에는 균열·탄 자국 데칼을 남겨 현장감을 고정한다.

