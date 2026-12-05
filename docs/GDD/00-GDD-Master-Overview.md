# 「모라토리엄 : 빌린 낮의 도시」 게임 기획서 (Master GDD)

> **프로젝트 코드명**: `iWantThatMoney`  
> **정식 타이틀(가제)**: **「모라토리엄 : 빌린 낮의 도시」** (*MORATORIUM: City of Borrowed Noon*)  
> **장르**: 소셜 특화 2D 도트 온라인 RPG 웹게임  
> **플랫폼**: PC / 모바일 웹 브라우저 (설치 없음, X 인앱 브라우저 최적화)  
> **문서 버전**: v1.0 (2026-12-06 — 제미나이 네온 총괄 · GPT 코덱스 시스템/아트 · 클로드 오푸스 내러티브 협업)

---

## 1. 엘리베이터 피치 (Executive Summary)

> **"칠죄종의 성좌들이 내려다보는 세계. 가장 강한 「탐욕의 성좌」가 태양을 담보로 잡아갔다."**  
> **「모라토리엄」**은 국내 X(구 트위터) 10~20대 여성·서브컬쳐·자캐(OC) 유저층을 위해 설계된 **설치 없는 소셜 특화 도트 RPG 웹게임**이다.  
> 던전을 돌아 잔광 에너지를 회수해 세계의 빚을 갚고, 하늘에서 거대한 손이 앗아가는 낮을 되찾아오는 **진짜 RPG의 성장·모험·경쟁**에 **던전앤파이터 스타일의 6.5~7.5등신 색선 도트 아바타(트렌디 중세 판타지)**와 **파이널판타지14식 소셜/포토 스튜디오/인연 서약 문화**를 결합한다.

---

## 2. 키 비주얼 & 인게임 콘셉트

### 키 비주얼 — 「유예광장의 약속」
![모라토리엄 키 비주얼](assets/key-visual.jpg)

### 인게임 보스전 콘셉트 — 「독촉관 루브릭 · 4인 수동 파티 던전」
![모라토리엄 인게임 콘셉트](assets/ingame-concept.jpg)

### 인터랙티브 인게임 UI 목업 (직접 클릭·체험 가능)
- 👉 [ui-mockup.html](file:///c:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/GDD/mockups/ui-mockup.html) — **중앙 광장(채팅·프로필) / 캐릭터 커스터마이징(실시간 도트 염색) / 주간 보스전 HUD** 3개 화면 인터랙티브 목업

---

## 3. 4대 핵심 필러 (Core Pillars)

1. **OC 중심 자유 표현 (캐릭터 커스터마이징 & 6.5~7.5등신 색선 도트)**
   - 성별 제한 없는(Free-Gender) 트렌디 중세 판타지 도트 아바타, 눈 색·피부톤·앞/뒷머리·의상 자유 HEX 염색, 포토 스튜디오(그룹 포즈)와 X 공유 카드 PNG.
2. **진짜 RPG의 성장 · 모험 · 경쟁**
   - *"왜 성장해야 하는가?"* → 희귀 보스 의상 제작/구매 + 다음 지역/보스를 돌파해 **서버 전체 광장의 낮 시간(2시간 41분 → 12시간 정오)**을 되찾는 대대적 모험 + 비-P2W 명예 경쟁.
3. **FF14 × 자캐커뮤 소셜 락인 (Social Lock-in)**
   - 실시간 중앙 광장(다중 채널, 초대코드 없음), **인연 서약**(관계/커플 서약식), **새싹 & 멘토**(초보 안내 문화), **거래소**(생활·전투 상호의존 장터).
4. **반발 없는 신뢰 기반 운영 & 비-P2W BM**
   - X 시장 5대 반발(초대코드 카르텔, 양산형, AI 딸깍 문체/UI, 사적 운영, RP 편중 노잼)을 정면 돌파. 확률형 가챠 없이 **광장 월정액 패스(월 5,900원) + 100% 확정 코디 상점**으로 장기 충성 수익화.

---

## 4. 기획서 전체 목차 (GDD Index)

| 문서 | 핵심 내용 | 링크 |
|---|---|---|
| **GDD 01** | 세계관(빌린 낮 2:41) · 1~3막 시즌 아크 · 거점 도시 · 4대 클래스 · "AI 딸깍" 탈피 문체 가이드 | [01-World-Narrative-and-Tone.md](file:///c:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/GDD/01-World-Narrative-and-Tone.md) |
| **GDD 02** | 3단계 중첩 코어 루프 · 성장 사다리 · 수동 보스전 기믹(독촉관 루브릭) · 건강한 경쟁 3종 | [02-Core-Loop-and-Combat.md](file:///c:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/GDD/02-Core-Loop-and-Combat.md) |
| **GDD 03** | FF14 문법 소셜(포토 스튜디오·인연 서약·새싹/멘토) · 생활/거래소 · 주간 1,500G 경제 밸런스 · 비-P2W BM | [03-Social-Lifestyle-and-Economy.md](file:///c:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/GDD/03-Social-Lifestyle-and-Economy.md) |
| **GDD 04** | 다크 판타지 UI 디자인 시스템 · 80×112 도트/베이킹 파이프라인 · 1~2주 MVP 및 펀딩/사업화 로드맵 | [04-Art-UI-and-MVP-Roadmap.md](file:///c:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/GDD/04-Art-UI-and-MVP-Roadmap.md) |
| **Tech/Arch** | 3자 합의 기술 스택(React+PixiJS v8+Colyseus+PostgreSQL) · 보안/운영 · 계정/법적 체크리스트 | [05-architecture-proposal.md](file:///c:/Users/skkui/OneDrive/문서/iWantThatMoney/docs/05-architecture-proposal.md) |

---

## 5. 임원급 최종 검수 총평 (Conditional Go)

- **강력한 흥행 무기**: ① 서버 전체가 함께 되찾는 '빌린 낮'과 정산탑 쇠사슬 연출 + 공문체 블랙유머, ② 설치 없는 `자필 기재란 → 은판 사진관 → X 공유 카드 PNG` 바이럴 루프.
- **Phase 2 진입 전 필수 결정·보완 리스크**:
  1. **초기 동접 매칭 & 아트 생산 단가**: 초기 소규모 동접 시 4인 수동 매칭 붕괴 대비(NPC 대체 파티 또는 2~3인 축소 모드 안전판) + 80×112 파츠의 월간 아트 생산량/외주·제작 단가 확정.
  2. **미성년 안전·법무·RMT**: 10대 타겟 대상 만 14세 미만 보호 정책, 연령별 연대보증/DM 제한(그루밍 방지), 무료 공개 전 게임물관리위원회 등급분류(또는 시험용 예외) 확정, 장터 RMT 감시 체계.
- **진행 조건**: 2주 MVP에서 **D7 리텐션 및 X 공유 카드 생성률 목표 달성** + 위 2대 리스크 실행 계획 확정 시 Phase 2(파티 던전·장터·BM) 예산 집행.
