import { estimateOfflinePotionCost } from './potions.js';
import type {
  AccessoryId,
  HairStyleId,
  OutfitId,
  ShopItemDef,
  StarterClassDef,
  StarterClassId,
  WeaponId,
} from './types.js';

export const STARTER_CLASSES: Record<StarterClassId, StarterClassDef> = {
  knight: {
    id: 'knight',
    name: '기사',
    role: '수호 · 근접',
    tagline: '빛의 방패로 앞장서며 묵직한 검격으로 적을 제압합니다.',
    baseHp: 220,
    baseMp: 90,
    baseAtk: 24,
    baseDef: 14,
    defaultOutfit: 'knight_tunic',
    defaultWeapon: 'iron_longsword',
    defaultPrimary: '#F5F7FB',
    defaultSecondary: '#2A4B9B',
    defaultAccent: '#F0C04E',
    skills: [
      {
        id: 'knight_q',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 2 },
        name: '성광 베기',
        description: '전방 넓은 범위에 황금빛 검기를 날려 피해를 줍니다.',
        mpCost: 15,
        cooldownSec: 3.5,
        powerMultiplier: 1.9,
        range: 145,
        kind: 'melee_aoe',
        color: '#F5C953',
      },
      {
        id: 'knight_w',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 2 },
        name: '수호의 성벽',
        description: '4.5초간 받는 피해를 절반으로 줄이는 수호의 보호막을 두릅니다.',
        mpCost: 22,
        cooldownSec: 8,
        powerMultiplier: 0, // potion v1: shield no longer heals (docs/12 §8)
        range: 0,
        kind: 'shield',
        color: '#63B3ED',
      },
      {
        id: 'knight_e',
        slotType: 'ultimate',
        unlockLevel: 1,
        ai: { when: 'always', priority: 9 },
        name: '태양의 심판',
        description: '하늘에서 빛의 검을 떨어뜨려 주변 모든 적에게 큰 피해를 줍니다.',
        mpCost: 35,
        cooldownSec: 11,
        powerMultiplier: 3.4,
        range: 200,
        kind: 'burst_aoe',
        color: '#FFD966',
      },
      // ---- P2 skills (docs/13 §3-2) ----
      {
        id: 'knight_a',
        name: '방패 돌진',
        description: '방패를 앞세워 전방으로 돌진하고, 부딪힌 적을 0.8초간 기절시킵니다.',
        mpCost: 14,
        cooldownSec: 7,
        powerMultiplier: 1.4,
        range: 150,
        kind: 'dash_stun',
        color: '#93C5FD',
        slotType: 'normal',
        unlockLevel: 3,
        ai: { when: 'enemiesNear', value: 1, priority: 2 },
        fx: { move: { dist: 150, dir: 'forward', invulnSec: 0.3 }, cc: { type: 'stun', sec: 0.8 } },
      },
      {
        id: 'knight_b',
        name: '빛의 사슬',
        description: '전방의 적들을 빛의 사슬로 끌어당기고 0.5초간 둔화시킵니다.',
        mpCost: 18,
        cooldownSec: 9,
        powerMultiplier: 1.2,
        range: 230,
        kind: 'pull',
        color: '#FDE68A',
        slotType: 'normal',
        unlockLevel: 8,
        ai: { when: 'enemiesNear', value: 3, priority: 3 },
        fx: { pull: true, cc: { type: 'slow', sec: 0.5, slowMult: 0.4 } },
      },
      {
        id: 'knight_c',
        name: '성광 반격',
        description: '0.6초간 반격 자세를 취합니다. 그 사이 첫 공격을 막아내고 강력한 반격을 가합니다.',
        mpCost: 16,
        cooldownSec: 10,
        powerMultiplier: 3.0,
        range: 150,
        kind: 'counter',
        color: '#FBBF24',
        slotType: 'normal',
        unlockLevel: 13,
        ai: { when: 'incomingHit', priority: 4 },
        fx: { counterWindowSec: 0.6 },
      },
    ],
  },
  healer: {
    id: 'healer',
    // 2026-12-25 봉인 사제 리메이크 v3: id·스킬 id(healer_*)는 기존 저장과 맞추려고 그대로 둔다. 받피감 0%.
    name: '봉인 사제',
    role: '지원 · 성서/악령',
    tagline: '오른손의 성서와 왼손의 붕대 속 악령을 교대로 다루며 아군을 수호하는 사제입니다.',
    baseHp: 180,
    baseMp: 145,
    baseAtk: 23,
    baseDef: 11,
    defaultOutfit: 'healer_robe',
    defaultWeapon: 'dawn_staff',
    defaultPrimary: '#ECE8DF',
    defaultSecondary: '#202229',
    defaultAccent: '#C5A96A',
    skills: [
      {
        id: 'healer_q',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 3 },
        name: '성서의 구절',
        description: '전방 적 위치에 성서의 심판 빛을 2회 내리꽂습니다(총 ×1.4, 참회 시 ×1.75). [악령 개방] 부여.',
        mpCost: 13,
        cooldownSec: 2.8,
        powerMultiplier: 1.4,
        range: 300,
        kind: 'burst_aoe',
        color: '#D4B475',
        hitbox: { shape: 'box', rangeX: 300, minX: 0, halfZ: 60 },
        fx: {
          priestSchool: 'scripture',
          targetNearest: { radius: 70, fallbackDist: 185 },
          multiHit: { hits: 2, intervalSec: 0.14 },
          vfxId: 'priest_verse',
        },
      },
      {
        id: 'healer_w',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 3 },
        name: '악령의 손아귀',
        description: '붕대 속 녹색 악령이 바닥에서 3연타로 솟아오릅니다(총 ×1.7, 개방 시 ×2.21 및 1회성 [악령 낙인] ×0.45). [참회] 부여.',
        mpCost: 18,
        cooldownSec: 5.5,
        powerMultiplier: 1.7,
        range: 230,
        kind: 'burst_aoe',
        color: '#34D399',
        hitbox: { shape: 'box', rangeX: 230, minX: -24, halfZ: 85 },
        fx: {
          priestSchool: 'spirit',
          multiHit: { hits: 3, intervalSec: 0.11 },
          vfxId: 'priest_grasp',
        },
      },
      {
        id: 'healer_e',
        slotType: 'ultimate',
        unlockLevel: 1,
        ai: { when: 'always', priority: 9 },
        name: '금서의 봉인식',
        description: '전방 전체 깊이(Z무시)에 4연타 봉인 피해를 주고(총 ×2.9), 4초간 보호막을 두릅니다(개방/참회 비간섭, 받피감 없음).',
        mpCost: 38,
        cooldownSec: 13.0,
        powerMultiplier: 2.9,
        range: 300,
        kind: 'burst_aoe',
        color: '#C5A96A',
        hitbox: { shape: 'lane', rangeX: 300, minX: -40, halfZ: 'ignore' },
        fx: {
          priestSchool: 'hybrid',
          multiHit: { hits: 4, intervalSec: 0.13 },
          shieldSec: 4,
          vfxId: 'priest_seal_rite',
        },
      },
      {
        id: 'healer_a',
        slotType: 'normal',
        unlockLevel: 3,
        ai: { when: 'incomingHit', value: 0.6, priority: 3 },
        name: '붕대 결박',
        description: '전방의 적을 붕대로 타격해 1.0초 기절(보스 저항)시키며 뒤로 140 물러납니다(×1.25, 무적 0.25초). [참회] 부여.',
        mpCost: 12,
        cooldownSec: 8.0,
        powerMultiplier: 1.25,
        range: 210,
        kind: 'reposition',
        color: '#A7F3D0',
        hitbox: { shape: 'box', rangeX: 210, minX: -24, halfZ: 65 },
        fx: {
          priestSchool: 'spirit',
          move: { dist: 140, dir: 'awayFromNearest', invulnSec: 0.25 },
          cc: { type: 'stun', sec: 1.0 },
          vfxId: 'priest_bandage',
        },
      },
      {
        id: 'healer_b',
        slotType: 'normal',
        unlockLevel: 8,
        ai: { when: 'hpBelow', value: 0.72, priority: 3 },
        name: '성서의 기도',
        description: '자신과 아군의 체력을 즉시 34% 회복합니다(참회 시 40%). [악령 개방] 부여.',
        mpCost: 24,
        cooldownSec: 24.0,
        powerMultiplier: 0.34,
        range: 240,
        kind: 'heal',
        color: '#E5D3A3',
        hitbox: { shape: 'lane', rangeX: 240, minX: -120, halfZ: 'ignore' },
        fx: {
          priestSchool: 'scripture',
          vfxId: 'priest_prayer',
        },
      },
      {
        id: 'healer_c',
        slotType: 'normal',
        unlockLevel: 13,
        ai: { when: 'enemiesNear', value: 1, priority: 3 },
        name: '침묵의 성역',
        description: '5초간 모노톤 금빛 성역을 펼쳐 아군 공격력을 8% 올리고(받피감 없음), 종료 시 정화 폭발(×1.8)을 일으킵니다. [악령 개방] 부여.',
        mpCost: 22,
        cooldownSec: 14.0,
        powerMultiplier: 1.8,
        range: 180,
        kind: 'zone',
        color: '#C5A96A',
        hitbox: { shape: 'ellipse', rangeX: 180, halfZ: 133, offsetX: 0 },
        fx: {
          priestSchool: 'scripture',
          zone: { sec: 5, radius: 180, at: 'self', atkMult: 1.08, expireMult: 1.8 },
          vfxId: 'priest_sanctuary',
        },
      },
    ],
  },
  mage: {
    id: 'mage',
    // 2026-12-25 마녀 리메이크 v3: id·스킬 id(mage_*)는 기존 저장과 맞추려고 그대로 둔다.
    name: '마녀',
    role: '원거리 · 개화 폭딜',
    tagline: '보랏빛 향기를 흩뿌려 나비와 스테인드글라스로 개화시키는 마녀입니다.',
    baseHp: 155,
    baseMp: 155,
    baseAtk: 28,
    baseDef: 8,
    defaultOutfit: 'mage_cloak',
    defaultWeapon: 'star_grimoire',
    defaultPrimary: '#1E1A28',
    defaultSecondary: '#F4F1EA',
    defaultAccent: '#A855F7',
    // Pure DPS, no party buffs/debuffs. Every multi-hit value is the TOTAL multiplier, split evenly.
    skills: [
      {
        id: 'mage_q',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 3 },
        name: '꽃가루 탄',
        description: '보라빛 꽃가루 탄을 2연사합니다(총 ×1.8, 발당 ×0.9). 적중 시 향기 +1(최대 3중첩, 8초).',
        mpCost: 14,
        cooldownSec: 2.8,
        powerMultiplier: 1.8,
        range: 360,
        kind: 'projectile',
        color: '#C084FC',
        hitbox: { shape: 'box', rangeX: 360, minX: 0, halfZ: 52 },
        fx: {
          projectiles: { count: 2, splitTotal: true, speed: 660, halfZ: 52, staggerSec: 0.08 },
          markApply: { id: 'fragrance', delta: 1, max: 3, durationSec: 8 },
          vfxId: 'witch_pollen',
        },
      },
      {
        id: 'mage_w',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 3 },
        name: '나비 떼 습격',
        description: '전방에 나비 떼가 4연타를 가합니다(총 ×2.0). [개화] 향기를 모두 소모해 중첩당 ×0.65 추가 폭발(최대 총 ×3.95).',
        mpCost: 22,
        cooldownSec: 5.5,
        powerMultiplier: 2.0,
        range: 260,
        kind: 'burst_aoe',
        color: '#A855F7',
        hitbox: { shape: 'box', rangeX: 260, minX: -24, halfZ: 85 },
        fx: {
          multiHit: { hits: 4, intervalSec: 0.09 },
          markBloom: { id: 'fragrance', consume: true, bonusMultPerStack: 0.65 },
          vfxId: 'witch_butterfly',
        },
      },
      {
        id: 'mage_e',
        slotType: 'ultimate',
        unlockLevel: 1,
        ai: { when: 'always', priority: 9 },
        name: '스테인드글라스의 개화',
        description: '전방 전체 깊이(Z무시)에 보라·노랑·파랑 빛줄기를 3회 쏟아붓습니다(총 ×3.5). 향기를 소모하지 않고 공명해 중첩당 ×0.40 추가 피해(최대 총 ×4.70).',
        mpCost: 38,
        cooldownSec: 12,
        powerMultiplier: 3.5,
        range: 300,
        kind: 'burst_aoe',
        color: '#E9D5FF',
        hitbox: { shape: 'lane', rangeX: 300, minX: -40, halfZ: 'ignore' },
        fx: {
          multiHit: { hits: 3, intervalSec: 0.14 },
          markBloom: { id: 'fragrance', consume: false, bonusMultPerStack: 0.4 },
          vfxId: 'witch_stained_glass',
        },
      },
      // ---- P2 skills (docs/13 §3-2) ----
      {
        id: 'mage_a',
        name: '나비 흩어짐',
        description: '가장 가까운 적 반대 방향으로 170 이탈하며 0.3초간 무적이 됩니다. 떠난 자리에 향기 안개를 남겨 적에게 향기 +1과 0.8초 둔화를 겁니다.',
        mpCost: 10,
        cooldownSec: 7,
        powerMultiplier: 0,
        range: 170,
        kind: 'reposition',
        color: '#D8B4FE',
        slotType: 'normal',
        unlockLevel: 3,
        ai: { when: 'incomingHit', value: 0.45, priority: 3 },
        fx: {
          move: { dist: 170, dir: 'awayFromNearest', invulnSec: 0.3 },
          cc: { type: 'slow', sec: 0.8, slowMult: 0.5 },
          markApply: { id: 'fragrance', delta: 1, max: 3, durationSec: 8 },
          vfxId: 'witch_scatter',
        },
      },
      {
        id: 'mage_b',
        name: '고목의 덩굴',
        description: '전방 바닥에서 고목 덩굴이 2회 솟아 적을 1.0초간 속박합니다(총 ×1.6, 보스는 0.3초 기절). 적중 시 향기 +1.',
        mpCost: 18,
        cooldownSec: 9.5,
        powerMultiplier: 1.6,
        range: 280,
        kind: 'nova',
        color: '#7C3AED',
        slotType: 'normal',
        unlockLevel: 8,
        ai: { when: 'enemiesNear', value: 1, priority: 3 },
        hitbox: { shape: 'box', rangeX: 280, minX: -16, halfZ: 60 },
        fx: {
          multiHit: { hits: 2, intervalSec: 0.12 },
          cc: { type: 'stun', sec: 1.0 },
          markApply: { id: 'fragrance', delta: 1, max: 3, durationSec: 8 },
          vfxId: 'witch_vines',
        },
      },
      {
        id: 'mage_c',
        name: '향기 웅덩이',
        description: '전방에 4초간 꽃잎 장판을 펼칩니다(0.8초마다 ×0.4, 총 5타 ×2.0). 대상의 향기가 2 미만일 때만 틱당 +1 부여.',
        mpCost: 24,
        cooldownSec: 10,
        powerMultiplier: 2.0,
        range: 250,
        kind: 'zone',
        color: '#9333EA',
        slotType: 'normal',
        unlockLevel: 13,
        ai: { when: 'enemiesNear', value: 1, priority: 3 },
        hitbox: { shape: 'ellipse', offsetX: 130, rangeX: 130, halfZ: 96 },
        fx: {
          zone: {
            sec: 4,
            radius: 130,
            at: 'front',
            frontOffset: 130,
            tickSec: 0.8,
            tickMult: 0.4,
            markApply: { id: 'fragrance', delta: 1, max: 3, durationSec: 8, capBelow: 2 },
          },
          vfxId: 'witch_pool',
        },
      },
    ],
  },
  swordsman: {
    id: 'swordsman',
    name: '검사',
    role: '기동 · 연격',
    tagline: '날렵한 보법과 연속 발도술로 적의 빈틈을 파고듭니다.',
    baseHp: 185,
    baseMp: 105,
    baseAtk: 27,
    baseDef: 10,
    defaultOutfit: 'swordsman_coat',
    defaultWeapon: 'azure_blade',
    defaultPrimary: '#F7F5F2',
    defaultSecondary: '#1E2A45',
    defaultAccent: '#E86A42',
    skills: [
      {
        id: 'sword_q',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 2 },
        name: '질풍 발도',
        description: '전방으로 빠르게 돌진하며 경로의 모든 적을 베어 넘깁니다.',
        mpCost: 15,
        cooldownSec: 3.0,
        powerMultiplier: 2.1,
        range: 190,
        kind: 'dash_slash',
        color: '#63E6BE',
      },
      {
        id: 'sword_w',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 2 },
        name: '초승달 연격',
        description: '검기를 크게 휘둘러 전방 적들에게 강한 치명타 피해를 줍니다.',
        mpCost: 22,
        cooldownSec: 5.5,
        powerMultiplier: 2.6,
        range: 155,
        kind: 'melee_aoe',
        color: '#F6AD55',
      },
      {
        id: 'sword_e',
        slotType: 'ultimate',
        unlockLevel: 1,
        ai: { when: 'always', priority: 9 },
        name: '황혼 일섬',
        description: '순간 가속해 잔상을 남기며 거대한 일섬으로 적을 양단합니다.',
        mpCost: 34,
        cooldownSec: 10.5,
        powerMultiplier: 3.7,
        range: 230,
        kind: 'dash_slash',
        color: '#FC8181',
      },
      // ---- P2 skills (docs/13 §3-2) ----
      {
        id: 'sword_a',
        name: '그림자 회피',
        description: '뒤로 물러나며 0.35초간 무적이 되고, 1.5초 안에 쓰는 다음 스킬이 반드시 치명타가 됩니다.',
        mpCost: 10,
        cooldownSec: 7,
        powerMultiplier: 0,
        range: 140,
        kind: 'reposition',
        color: '#94A3B8',
        slotType: 'normal',
        unlockLevel: 3,
        ai: { when: 'incomingHit', value: 0.5, priority: 3 },
        fx: { move: { dist: 140, dir: 'back', invulnSec: 0.35 }, nextSkillCritSec: 1.5 },
      },
      {
        id: 'sword_b',
        name: '올려베기',
        description: '전방의 적을 베어 올려 0.9초간 띄웁니다.',
        mpCost: 16,
        cooldownSec: 7,
        powerMultiplier: 1.6,
        range: 130,
        kind: 'launch',
        color: '#5EEAD4',
        slotType: 'normal',
        unlockLevel: 8,
        ai: { when: 'always', priority: 2 },
        fx: { cc: { type: 'launch', sec: 0.9 } },
      },
      {
        id: 'sword_c',
        name: '연환 검무',
        description: '1.2초 동안 제자리에서 6연타를 펼칩니다(타당 ×0.8, 총 ×4.8). 회피로 끊을 수 있습니다.',
        mpCost: 28,
        cooldownSec: 10,
        powerMultiplier: 4.8, // P4: ×3.0 → ×4.8 — 채널링 1.2초 동안 막히는 평타(≈×4.9 상당) 기회비용 보상 (docs/11 §11)
        range: 140,
        kind: 'channel',
        color: '#F472B6',
        slotType: 'normal',
        unlockLevel: 13,
        ai: { when: 'enemiesNear', value: 1, priority: 2 },
        fx: { channel: { sec: 1.2, hits: 6 } },
      },
    ],
  },
  archer: {
    id: 'archer',
    // 2026-12-25 큐피드 리메이크 v3: 순수 단일·기동 딜러 (파티 버프/받피감 0개).
    name: '큐피드',
    role: '단일 · 기동 딜러',
    tagline: '붉은 매듭을 엮고 발레 리듬으로 전장을 누비며 심장을 꿰뚫는 궁수입니다.',
    baseHp: 165,
    baseMp: 140,
    baseAtk: 27,
    baseDef: 9,
    defaultOutfit: 'swordsman_coat',
    defaultWeapon: 'dawn_staff',
    defaultPrimary: '#FFF5F7',
    defaultSecondary: '#C81E3A',
    defaultAccent: '#F3C98B',
    skills: [
      {
        id: 'archer_q',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 3 },
        name: '하트 연사',
        description: '작은 하트 화살을 3연사합니다(총 ×1.8, 발당 ×0.6). 붉은 매듭이 걸린 적에게 2타 명중 시 +1단계, 3타 명중 시 +2단계 조입니다.',
        mpCost: 12,
        cooldownSec: 2.4,
        powerMultiplier: 1.8,
        range: 400,
        kind: 'projectile',
        color: '#FB7185',
        hitbox: { shape: 'box', rangeX: 400, minX: 0, halfZ: 52 },
        fx: {
          projectiles: {
            count: 3,
            splitTotal: true,
            speed: 740,
            halfZ: 52,
            staggerSec: 0.07,
            markOnMultiHit: {
              atHits: [2, 3],
              apply: { id: 'red_knot', delta: 1, max: 3, durationSec: 8, requireExisting: true },
            },
          },
          vfxId: 'cupid_heart_volley',
        },
      },
      {
        id: 'archer_w',
        slotType: 'normal',
        unlockLevel: 1,
        ai: { when: 'always', priority: 4 },
        name: '붉은 매듭 화살',
        description: '붉은 리본 관통 화살을 쏩니다(×2.4). 적중 시 8초간 [붉은 매듭] 1단계를 결속합니다(이미 있으면 +1단계 & 지속 갱신).',
        mpCost: 18,
        cooldownSec: 5.5,
        powerMultiplier: 2.4,
        range: 360,
        kind: 'projectile',
        color: '#E11D48',
        hitbox: { shape: 'box', rangeX: 360, minX: 0, halfZ: 55 },
        fx: {
          projectiles: { count: 1, splitTotal: true, speed: 780, halfZ: 55, pierce: true },
          markApply: { id: 'red_knot', delta: 1, max: 3, durationSec: 8 },
          vfxId: 'cupid_red_knot',
        },
      },
      {
        id: 'archer_e',
        slotType: 'ultimate',
        unlockLevel: 1,
        ai: { when: 'always', priority: 9 },
        name: '심장 관통: 매듭 절단',
        description: '전방을 2연타로 관통합니다(총 ×3.4). [절단] 매듭을 소모해 단계당 ×0.45 폭발(3단계 총 ×4.75, 치확 +30%) 및 본인 4초간 쿨가속 10%·이속 12%.',
        mpCost: 34,
        cooldownSec: 11.0,
        powerMultiplier: 3.4,
        range: 420,
        kind: 'burst_aoe',
        color: '#F43F5E',
        hitbox: { shape: 'box', rangeX: 420, minX: -24, halfZ: 95 },
        fx: {
          multiHit: { hits: 2, intervalSec: 0.12 },
          markBloom: {
            id: 'red_knot',
            consume: true,
            bonusMultPerStack: 0.45,
            critBonusAtMax: 30,
            selfBuff: { sec: 4, cdHastePct: 10, moveSpeedPct: 12 },
          },
          vfxId: 'cupid_heart_pierce',
        },
      },
      {
        id: 'archer_a',
        slotType: 'normal',
        unlockLevel: 3,
        ai: { when: 'incomingHit', value: 0.5, priority: 3 },
        name: '발레 스텝',
        description: '짧게 도약하며 0.28초 무적이 됩니다. 2.5초간 다음 스킬 피해 +15% 및 [붉은 매듭] +1단계 추가.',
        mpCost: 10,
        cooldownSec: 5.5,
        powerMultiplier: 0,
        range: 150,
        kind: 'reposition',
        color: '#F9A8D4',
        fx: {
          move: { dist: 150, dir: 'awayFromNearest', invulnSec: 0.28 },
          nextSkillBoost: {
            sec: 2.5,
            dmgMult: 1.15,
            extraMark: { id: 'red_knot', delta: 1, max: 3, durationSec: 8 },
          },
          vfxId: 'cupid_ballet_step',
        },
      },
      {
        id: 'archer_b',
        slotType: 'normal',
        unlockLevel: 8,
        ai: { when: 'enemiesNear', value: 1, priority: 3 },
        name: '리본 휘감기',
        description: '리본을 휘둘러 전방 적을 2회 타격하고 끌어당기며 띄웁니다(총 ×1.5, 보스 흐트러짐). 적중 시 [붉은 매듭] +1단계.',
        mpCost: 16,
        cooldownSec: 8.5,
        powerMultiplier: 1.5,
        range: 200,
        kind: 'nova',
        color: '#FB7185',
        hitbox: { shape: 'box', rangeX: 200, minX: -40, halfZ: 95 },
        fx: {
          multiHit: { hits: 2, intervalSec: 0.12 },
          pull: true,
          cc: { type: 'launch', sec: 0.8 },
          markApply: { id: 'red_knot', delta: 1, max: 3, durationSec: 8 },
          vfxId: 'cupid_ribbon_wrap',
        },
      },
      {
        id: 'archer_c',
        slotType: 'normal',
        unlockLevel: 13,
        ai: { when: 'enemiesNear', value: 1, priority: 2 },
        name: '피루엣 사격',
        description: '1.0초간 회전하며 5연사합니다(총 ×3.0, 발당 ×0.6). 발레 스텝으로 즉시 취소 가능하며, 5타 막타에 [매듭 절단] 발동(단계당 ×0.3, 3단계 총 ×3.9).',
        mpCost: 22,
        cooldownSec: 9.5,
        powerMultiplier: 3.0,
        range: 360,
        kind: 'channel',
        color: '#F3C98B',
        hitbox: { shape: 'box', rangeX: 360, minX: -24, halfZ: 75 },
        fx: {
          channel: { sec: 1.0, hits: 5 },
          markBloom: {
            id: 'red_knot',
            consume: true,
            bonusMultPerStack: 0.3,
            selfBuff: { sec: 4, cdHastePct: 10, moveSpeedPct: 12 },
          },
          vfxId: 'cupid_pirouette',
        },
      },
    ],
  },
};

export const HAIR_STYLES: { id: HairStyleId; name: string }[] = [
  { id: 'long_straight', name: '긴 생머리' },
  { id: 'high_ponytail', name: '하이 포니테일' },
  { id: 'layered_bob', name: '단발 레이어드' },
  { id: 'short_tousled', name: '쇼트 컷' },
];

export const OUTFIT_META: Record<OutfitId, { name: string; defBonus: number; hpBonus: number }> = {
  knight_tunic: { name: '백은 기사단 제복', defBonus: 4, hpBonus: 20 },
  healer_robe: { name: '여명의 성녀 로브', defBonus: 2, hpBonus: 15 },
  mage_cloak: { name: '별빛 아카데미 코트', defBonus: 2, hpBonus: 10 },
  swordsman_coat: { name: '바람길 모험가 복장', defBonus: 3, hpBonus: 15 },
  dawn_paladin: { name: '태양 기사단 정복', defBonus: 10, hpBonus: 55 },
  starlight_dress: { name: '성좌 무도회 드레스', defBonus: 8, hpBonus: 45 },
  crimson_duelist: { name: '석양의 결투가 코트', defBonus: 9, hpBonus: 40 },
  celestial_mantle: { name: '잔광의 대마도사 망토', defBonus: 12, hpBonus: 65 },
};

export const WEAPON_META: Record<WeaponId, { name: string; atkBonus: number }> = {
  iron_longsword: { name: '은빛 장검', atkBonus: 5 },
  dawn_staff: { name: '여명의 지팡이', atkBonus: 5 },
  star_grimoire: { name: '별빛 마도서', atkBonus: 6 },
  azure_blade: { name: '청풍도', atkBonus: 6 },
  sunburst_greatsword: { name: '태양빛 성검', atkBonus: 16 },
  seraph_scepter: { name: '성좌의 홀', atkBonus: 15 },
};

export const ACCESSORY_META: Record<AccessoryId, { name: string }> = {
  none: { name: '착용 안 함' },
  sun_halo: { name: '태양의 광륜 (헤일로)' },
  blue_ribbon: { name: '로열 블루 리본' },
  royal_cape: { name: '백은 망토' },
  dawn_scarf: { name: '노을빛 머플러' },
};

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: 'shop_halo',
    name: '태양의 광륜 (헤일로)',
    category: 'accessory',
    targetId: 'sun_halo',
    description: '머리 뒤에 황금빛 태양 문양이 은은하게 떠오르는 인기 장식입니다.',
    goldCost: 180,
    shardCost: 2,
    badge: '인기',
  },
  {
    id: 'shop_cape',
    name: '백은 기사단 망토',
    category: 'accessory',
    targetId: 'royal_cape',
    description: '어깨에서 발목까지 우아하게 떨어지는 중세 판타지 롱 망토입니다.',
    goldCost: 140,
    shardCost: 1,
  },
  {
    id: 'shop_ribbon',
    name: '로열 블루 리본',
    category: 'accessory',
    targetId: 'blue_ribbon',
    description: '헤어 뒷부분에 산뜻한 포인트를 주는 사파이어빛 리본입니다.',
    goldCost: 90,
    shardCost: 0,
  },
  {
    id: 'shop_scarf',
    name: '노을빛 머플러',
    category: 'accessory',
    targetId: 'dawn_scarf',
    description: '해 질 녘 바람에 흩날리는 따뜻한 색감의 모험가 머플러입니다.',
    goldCost: 100,
    shardCost: 0,
  },
  {
    id: 'shop_paladin',
    name: '태양 기사단 정복',
    category: 'outfit',
    targetId: 'dawn_paladin',
    description: '금빛 견장과 백은 갑주가 조화를 이루는 고급 기사단 의상입니다.',
    goldCost: 320,
    shardCost: 4,
    defBonus: 10,
    hpBonus: 55,
    badge: '제작',
  },
  {
    id: 'shop_dress',
    name: '성좌 무도회 드레스',
    category: 'outfit',
    targetId: 'starlight_dress',
    description: '화사한 화이트와 네이비, 금사 자수가 어우러진 트렌디 드레스입니다.',
    goldCost: 300,
    shardCost: 3,
    defBonus: 8,
    hpBonus: 45,
    badge: '추천',
  },
  {
    id: 'shop_duelist',
    name: '석양의 결투가 코트',
    category: 'outfit',
    targetId: 'crimson_duelist',
    description: '길게 뻗은 실루엣과 금속 장식이 돋보이는 세련된 결투가 복장입니다.',
    goldCost: 280,
    shardCost: 3,
    defBonus: 9,
    hpBonus: 40,
  },
  {
    id: 'shop_mantle',
    name: '잔광의 대마도사 망토',
    category: 'outfit',
    targetId: 'celestial_mantle',
    description: '던전 보스를 물리친 모험가들이 즐겨 입는 최고급 판타지 예복입니다.',
    goldCost: 450,
    shardCost: 6,
    defBonus: 12,
    hpBonus: 65,
    badge: '희귀',
  },
  {
    id: 'shop_greatsword',
    name: '태양빛 성검',
    category: 'weapon',
    targetId: 'sunburst_greatsword',
    description: '잔광이 깃든 황금 장식 대검. 공격력이 크게 상승합니다.',
    goldCost: 350,
    shardCost: 4,
    atkBonus: 16,
  },
  {
    id: 'shop_scepter',
    name: '성좌의 홀',
    category: 'weapon',
    targetId: 'seraph_scepter',
    description: '별빛 결정이 박힌 화려한 지팡이. 공격력이 크게 상승합니다.',
    goldCost: 340,
    shardCost: 4,
    atkBonus: 15,
  },
];

export const SKIN_PRESETS = ['#FFE5D4', '#F8D2BA', '#EAB89B', '#C98E6B', '#FFF0E6'];
export const HAIR_PRESETS = ['#F3DC9B', '#E58A54', '#2C334D', '#D96B8A', '#7FB3F0', '#ECEFF6', '#694B8E', '#4F9E78'];
export const EYE_PRESETS = ['#3B82F6', '#E11D48', '#10B981', '#F59E0B', '#8B5CF6', '#1F2937', '#06B6D4'];
export const OUTFIT_PRESETS = ['#F8FAFC', '#2A4B9B', '#27293D', '#C94A5A', '#3B8A6E', '#7C5BBF', '#D89B3C', '#E8B4BC'];

export const BALANCE_SCHEMA_VERSION = 5;
export const DAYLIGHT_BLESSING_DURATION_SEC = 90 * 60; // 90 minutes (5,400s) daily 150% bonus
export const DAYLIGHT_BLESSING_MULT = 1.5;
export const OFFLINE_REWARD_RATE = 0.7; // 70% of online base rate
export const OFFLINE_REWARD_MAX_SEC = 12 * 60 * 60; // max 12h accumulation (8.4 effective hours)
export const OFFLINE_REWARD_MIN_SEC = 60; // minimum 1 minute to claim
export const ENHANCE_FAIL_PITY_STEP = 5; // +5% success rate per fail on the same item
/** 가방 칸 수: 8열 × 7줄. (60칸에서 줄임 — 8열 격자에 딱 맞게) */
export const BAG_MAX_SLOTS = 56;
/** 저장 파일 검증 상한. 예전에 57~60개를 들고 있던 저장본도 깨지지 않게 옛 값을 유지한다. */
export const BAG_SAVE_MAX_SLOTS = 60;

export const ADVANCEMENT_META: Record<
  StarterClassId,
  { name: string; title: string; bonusAtk: number; bonusHp: number; bonusDef: number; description: string }
> = {
  knight: {
    name: '성기사',
    title: '태양의 성기사',
    bonusAtk: 14,
    bonusHp: 90,
    bonusDef: 8,
    description: '빛의 맹세를 완수한 수호자. 체력과 방어력, 공격력이 대폭 상승합니다.',
  },
  healer: {
    name: '성좌 사제',
    title: '별빛의 사제',
    bonusAtk: 15,
    bonusHp: 75,
    bonusDef: 6,
    description: '성좌의 가호를 직접 부리는 상위 치유사. 마법 공격력과 생존력이 크게 상승합니다.',
  },
  mage: {
    name: '대마도사',
    title: '잔광의 대마도사',
    bonusAtk: 20,
    bonusHp: 65,
    bonusDef: 5,
    description: '별빛과 잔광을 완벽히 다루는 마법의 정점. 폭발적인 공격력을 얻습니다.',
  },
  swordsman: {
    name: '검성',
    title: '바람의 검성',
    bonusAtk: 19,
    bonusHp: 80,
    bonusDef: 6,
    description: '찰나의 발도술을 완성한 검의 달인. 공격력과 기동 전투력이 대폭 상승합니다.',
  },
  archer: {
    name: '세라핌 큐피드',
    title: '붉은 매듭의 무희',
    bonusAtk: 19,
    bonusHp: 70,
    bonusDef: 6,
    description: '붉은 매듭과 발레 리듬을 극한으로 끌어올린 사수. 단일 표적을 정교하게 절단합니다.',
  },
};

export type AttendanceRewardKind = 'gold' | 'stones' | 'shards' | 'potions';

export const ATTENDANCE_REWARDS: Array<{
  day: number;
  /** Shown as the day's thumbnail */
  main: AttendanceRewardKind;
  gold: number;
  stones: number;
  shards: number;
  potions?: number;
}> = [
  { day: 1, main: 'stones', gold: 200, stones: 3, shards: 0 },
  { day: 2, main: 'potions', gold: 300, stones: 0, shards: 0, potions: 3 },
  { day: 3, main: 'shards', gold: 150, stones: 4, shards: 3 },
  { day: 4, main: 'stones', gold: 450, stones: 5, shards: 0 },
  { day: 5, main: 'shards', gold: 300, stones: 2, shards: 5 },
  { day: 6, main: 'gold', gold: 600, stones: 8, shards: 2 },
  { day: 7, main: 'shards', gold: 1000, stones: 12, shards: 10 },
];

export const MARKET_FEE_RATE = 0.08; // 8% gold sink (2% listing + 6% sale)
export const MARKET_MIN_FEE = 1;

export function computeMarketNetGold(price: number): { fee: number; netGold: number } {
  const safePrice = Math.max(0, Math.floor(price));
  if (safePrice <= 0) return { fee: 0, netGold: 0 };
  const fee = Math.min(safePrice, Math.max(MARKET_MIN_FEE, Math.floor(safePrice * MARKET_FEE_RATE)));
  return { fee, netGold: Math.max(0, safePrice - fee) };
}

export const COOKING_RECIPES = [
  {
    id: 'food_croissant',
    price: 100,
    name: '황금 크루아상',
    description: '10분간 공격력 +15% 상승 (던전·보스 레이드 적용)',
    wheatCost: 2,
    herbCost: 1,
    berryCost: 0,
    atkBonusPct: 15,
    hpBonusPct: 0,
    critBonusPct: 0,
  },
  {
    id: 'food_herbtea',
    price: 100,
    name: '별빛 허브티',
    description: '10분간 최대 체력 +20% 상승 (보스 생존력 대폭 강화)',
    wheatCost: 0,
    herbCost: 2,
    berryCost: 1,
    atkBonusPct: 0,
    hpBonusPct: 20,
    critBonusPct: 0,
  },
  {
    id: 'food_stew',
    price: 200,
    name: '기사단 특제 스튜',
    description: '10분간 공격력 +10% & 치명타 +10% 동시 상승!',
    wheatCost: 2,
    herbCost: 1,
    berryCost: 2,
    atkBonusPct: 10,
    hpBonusPct: 0,
    critBonusPct: 10,
  },
];

export const BOSS_ROSTER = {
  rubric: {
    id: 'rubric' as const,
    name: '탐욕의 사도 · 루브릭',
    subtitle: '근접 강타 · 추적 낙뢰 · 십자 심판',
    rewardTitle: '탐욕을 꺾은 자',
    baseHp: 1850,
  },
  selene: {
    id: 'selene' as const,
    name: '교만의 여왕 · 셀레네',
    subtitle: '성광 거울 링 · 연속 별빛 낙뢰 · 2페이즈 전방위 심판',
    rewardTitle: '교만을 꿰뚫은 자',
    baseHp: 2150,
  },
};

export const ENHANCE_TABLE: Array<{
  level: number;
  goldCost: number;
  stoneCost: number;
  successRate: number; // 0~100
  statMult: number;
}> = [
  { level: 1, goldCost: 60, stoneCost: 1, successRate: 100, statMult: 1.12 },
  { level: 2, goldCost: 100, stoneCost: 1, successRate: 100, statMult: 1.24 },
  { level: 3, goldCost: 150, stoneCost: 2, successRate: 100, statMult: 1.38 },
  { level: 4, goldCost: 220, stoneCost: 2, successRate: 95, statMult: 1.52 },
  { level: 5, goldCost: 310, stoneCost: 3, successRate: 85, statMult: 1.68 },
  { level: 6, goldCost: 420, stoneCost: 4, successRate: 75, statMult: 1.86 },
  { level: 7, goldCost: 560, stoneCost: 5, successRate: 65, statMult: 2.06 },
  { level: 8, goldCost: 720, stoneCost: 6, successRate: 58, statMult: 2.28 },
  { level: 9, goldCost: 920, stoneCost: 8, successRate: 50, statMult: 2.52 },
  { level: 10, goldCost: 1200, stoneCost: 10, successRate: 45, statMult: 2.8 },
];

export const RARITY_META = {
  common: { label: '일반', color: '#D6D3D1', mult: 1.0, dismantleGold: 25, dismantleStones: 1 },
  uncommon: { label: '고급', color: '#4ADE80', mult: 1.18, dismantleGold: 48, dismantleStones: 2 },
  rare: { label: '희귀', color: '#60A5FA', mult: 1.38, dismantleGold: 95, dismantleStones: 4 },
  epic: { label: '영웅', color: '#FACC15', mult: 1.62, dismantleGold: 180, dismantleStones: 7 },
} as const;

/** Item level used when an old save lacks `ilvl`: the set whose reqLevel matches, else zone 3 (factor 1.0). */
const DISMANTLE_REF_ILVL = 16;

/**
 * Dismantle gold scales with item level like the stat budget (docs/11 §15): (12 + 4·ilvl) / (12 + 4·16).
 * Zone 1 gear ≈ ×0.37, zone 3 = ×1.0, zone 5 ≈ ×1.63 — so a zone-1 drop never out-earns zone-1 kill gold.
 */
export function dismantleGoldFactor(item: Pick<EquipmentItem, 'ilvl' | 'levelReq'>): number {
  const fromReq = Object.values(GEAR_SETS).find((g) => g.reqLevel === item.levelReq)?.ilvl;
  const raw = Number.isFinite(item.ilvl) ? (item.ilvl as number) : (fromReq ?? DISMANTLE_REF_ILVL);
  const ilvl = Math.max(1, raw);
  return (12 + 4 * ilvl) / (12 + 4 * DISMANTLE_REF_ILVL);
}

/** Pure helper to convert dismantled equipment items into gold and enhance stones. */
export function dismantleItems(items: readonly EquipmentItem[]): { gold: number; stones: number } {
  let gold = 0;
  let stones = 0;
  for (const item of items) {
    const meta = RARITY_META[item.rarity] ?? RARITY_META.common;
    gold += Math.max(1, Math.round(meta.dismantleGold * dismantleGoldFactor(item)));
    stones += meta.dismantleStones;
  }
  return { gold, stones };
}

/**
 * Market appraisal: equipment sells at a fixed price, never a player-chosen one (there is no buyer to haggle with).
 * Gold only, twice the dismantle gold; dismantling stays the way to get enhance stones. Enhancement adds nothing.
 */
export const MARKET_PRICE_DISMANTLE_MULT = 2;
export function appraiseMarketPrice(item: EquipmentItem): number {
  return dismantleItems([item]).gold * MARKET_PRICE_DISMANTLE_MULT;
}

/** System mail granted once per character. */
export const WELCOME_MAIL = { id: 'welcome_mail', starShards: 10 } as const;

export const BOSS_EPIC_PITY_THRESHOLD = 5;
export const BASE_CRIT_DAMAGE_MULT = 1.5; // 150% base critical hit damage
export const MAX_EQUIP_CRIT_RATE = 45; // % cap from equipment + set bonuses
export const MAX_EQUIP_CRIT_DAMAGE = 150; // +150% cap from equipment + set bonuses (max 300% total)

export const GEAR_SETS: Record<GearSetId, GearSetDef> = {
  novice_meadow: {
    id: 'novice_meadow',
    zoneId: 'zone0_meadow',
    tier: 0,
    name: '견습 모험가 세트',
    themeTag: 'Zone 0 · 첫걸음',
    reqLevel: 1,
    ilvl: 1,
    pieceNames: {
      head: '견습생 천 두건',
      top: '견습생 누비 상의',
      bottom: '견습생 무명 바지',
      gloves: '견습생 천 장갑',
      shoes: '견습생 가죽 신발',
    },
    bonus2: { hp: 15, summary: '최대 HP +15' },
    bonus4: { atk: 4, def: 3, summary: '공격력 +4 · 방어력 +3' },
    // weapon + 4 set pieces only (no gloves / face / neck), always common
    dropSlots: ['weapon', 'head', 'top', 'bottom', 'shoes'],
    fixedRarity: 'common',
  },
  dawn_forest: {
    id: 'dawn_forest',
    zoneId: 'zone1_forest',
    tier: 1,
    name: '여명의 숲길 세트',
    themeTag: 'Zone 1 · 숲길 수련',
    reqLevel: 1,
    ilvl: 4,
    pieceNames: {
      head: '새벽 이슬 가죽 두건',
      top: '여명의 가죽 흉갑',
      bottom: '숲길 수련 가죽 바지',
      gloves: '이끼빛 가죽 장갑',
      shoes: '초원 산책 가죽 장화',
    },
    bonus2: { hp: 30, summary: '최대 HP +30' },
    bonus4: { atk: 10, def: 6, summary: '공격력 +10 · 방어력 +6' },
  },
  willow_river: {
    id: 'willow_river',
    zoneId: 'zone2_river',
    tier: 2,
    name: '버들 나루터 세트',
    themeTag: 'Zone 2 · 강변 수호',
    reqLevel: 7,
    ilvl: 10,
    pieceNames: {
      head: '버들잎 사공 모자',
      top: '버들물결 경갑',
      bottom: '나루터 물결 각반',
      gloves: '강변 물방울 장갑',
      shoes: '청류 징검다리 장화',
    },
    bonus2: { def: 6, hp: 60, summary: '방어력 +6 · 최대 HP +60' },
    bonus4: { atk: 16, critRate: 3, summary: '공격력 +16 · 치명타 +3%' },
  },
  golden_wheat: {
    id: 'golden_wheat',
    zoneId: 'zone3_wheat',
    tier: 3,
    name: '황금 풍차 세트',
    themeTag: 'Zone 3 · 수확제 기사',
    reqLevel: 13,
    ilvl: 16,
    pieceNames: {
      head: '황금 이삭 장식 투구',
      top: '풍차지기 판금갑',
      bottom: '수확제 판금 하갑',
      gloves: '햇살 밀알 건틀릿',
      shoes: '밀밭 순례 철장화',
    },
    bonus2: { atk: 10, hp: 80, summary: '공격력 +10 · 최대 HP +80' },
    bonus4: { atk: 22, critRate: 4, summary: '공격력 +22 · 치명타 +4%' },
  },
  east_gate: {
    id: 'east_gate',
    zoneId: 'zone4_gate',
    tier: 4,
    name: '동쪽 성벽 수호자 세트',
    themeTag: 'Zone 4 · 국경 수비대',
    reqLevel: 19,
    ilvl: 22,
    pieceNames: {
      head: '관문 수호자의 철제 투구',
      top: '성벽 백은 갑주',
      bottom: '봉인석 백은 다리갑',
      gloves: '수비대 인장 건틀릿',
      shoes: '성벽 순찰 군화',
    },
    bonus2: { def: 14, hp: 100, summary: '방어력 +14 · 최대 HP +100' },
    bonus4: { atk: 30, critRate: 5, summary: '공격력 +30 · 치명타 +5%' },
  },
  twilight_iris: {
    id: 'twilight_iris',
    zoneId: 'zone5_iris',
    tier: 5,
    name: '황혼의 아이리스 세트',
    themeTag: 'Zone 5 · 시즌 0 최종',
    reqLevel: 25,
    ilvl: 28,
    pieceNames: {
      head: '황혼 아이리스 서클렛',
      top: '아이리스 잔광 예복',
      bottom: '들꽃 자수 황혼 치마바지',
      gloves: '보랏빛 들꽃 장갑',
      shoes: '별빛 황혼 의식 장화',
    },
    bonus2: { atk: 18, hp: 120, summary: '공격력 +18 · 최대 HP +120' },
    bonus4: { atk: 38, def: 10, critRate: 4, summary: '공격력 +38 · 방어력 +10 · 치명타 +4%' },
  },
};

export const GEAR_SET_BY_ZONE: Record<DungeonZoneId, GearSetDef> = {
  zone0_meadow: GEAR_SETS.novice_meadow,
  zone1_forest: GEAR_SETS.dawn_forest,
  zone2_river: GEAR_SETS.willow_river,
  zone3_wheat: GEAR_SETS.golden_wheat,
  zone4_gate: GEAR_SETS.east_gate,
  zone5_iris: GEAR_SETS.twilight_iris,
};

/**
 * Single per-slot tuning table. budgetMult sums to 4.00 so total stat budget per ilvl
 * matches the v5 curve (weapon 1.10 + head 0.30 + face 0.60 + neck 0.40 + top 0.50 +
 * bottom 0.40 + gloves 0.40 + shoes 0.30).
 */
export const SLOT_DEFS: Record<EquipSlot, SlotDef> = {
  weapon: { label: '무기', isSetSlot: false, budgetMult: 1.1, weights: { atk: 1.0 }, minCritOne: false, dropWeight: 1.5, hideable: true, zOrder: 70 },
  head: { label: '머리', isSetSlot: true, budgetMult: 0.3, weights: { def: 0.4, hp: 0.6 }, minCritOne: false, dropWeight: 1.0, hideable: true, zOrder: 60 },
  face: { label: '얼굴', isSetSlot: false, budgetMult: 0.6, weights: { atk: 0.4, critRate: 0.6 }, critStatPool: ['critRate', 'critDamage'], minCritOne: true, dropWeight: 1.0, hideable: true, zOrder: 65 },
  neck: { label: '목', isSetSlot: false, budgetMult: 0.4, weights: { def: 0.375, hp: 0.625 }, minCritOne: false, dropWeight: 1.0, hideable: true, zOrder: 55 },
  top: { label: '상의', isSetSlot: true, budgetMult: 0.5, weights: { def: 0.4, hp: 0.6 }, minCritOne: false, dropWeight: 1.0, hideable: true, zOrder: 40 },
  bottom: { label: '하의', isSetSlot: true, budgetMult: 0.4, weights: { def: 0.4, hp: 0.6 }, minCritOne: false, dropWeight: 1.0, hideable: true, zOrder: 20 },
  gloves: { label: '장갑', isSetSlot: true, budgetMult: 0.4, weights: { atk: 0.4, critRate: 0.6 }, critStatPool: ['critRate', 'critDamage'], minCritOne: true, dropWeight: 1.0, hideable: true, zOrder: 50 },
  shoes: { label: '신발', isSetSlot: true, budgetMult: 0.3, weights: { def: 0.4, hp: 0.6 }, minCritOne: false, dropWeight: 1.0, hideable: true, zOrder: 10 },
};

export const SET_PIECE_COUNT = SET_SLOTS.length; // 5

export const GEAR_SCHEMA_VERSION = 2;
export const GEAR_BACKUP_STORAGE_KEY = 'moratorium_profile_backup_v1';

/** Always build empty gear from EQUIP_SLOTS — never hand-write slot literals elsewhere. */
export function createEmptyGear(): EquippedGear {
  const gear = {} as EquippedGear;
  for (const slot of EQUIP_SLOTS) gear[slot] = null;
  return gear;
}

export function isEquipSlot(value: unknown): value is EquipSlot {
  return typeof value === 'string' && (EQUIP_SLOTS as readonly string[]).includes(value);
}

/** Standalone pieces (weapon/face/neck) drop without a set. 5 zones x 3 slots. */
export const STANDALONE_GEAR_NAMES: Record<DungeonZoneId, Record<StandaloneEquipSlot, string>> = {
  zone0_meadow: { weapon: '견습생 목검', face: '견습생 안대', neck: '견습생 끈 목걸이' },
  zone1_forest: { weapon: '숲길 수련 장검', face: '이끼빛 수련 안대', neck: '초원의 새싹 목걸이' },
  zone2_river: { weapon: '청류 나루터 검', face: '강변 물안개 가면', neck: '나루터 진주 목걸이' },
  zone3_wheat: { weapon: '황금 이삭 대검', face: '풍차지기 황동 안경', neck: '수확제의 호박 목걸이' },
  zone4_gate: { weapon: '관문 수호자의 창검', face: '봉인석 인장 면갑', neck: '관문 수비대 펜던트' },
  zone5_iris: { weapon: '황혼빛 성좌 검', face: '보랏빛 들꽃 베일', neck: '별빛 황혼의 성배 목걸이' },
};

/** Weighted random slot pick driven by SLOT_DEFS[slot].dropWeight, limited to `slots`. */
export function pickDropSlot(rand: () => number = Math.random, slots: readonly EquipSlot[] = EQUIP_SLOTS): EquipSlot {
  const pool = slots.length > 0 ? slots : EQUIP_SLOTS;
  let total = 0;
  for (const s of pool) total += SLOT_DEFS[s].dropWeight;
  let roll = rand() * total;
  for (const s of pool) {
    roll -= SLOT_DEFS[s].dropWeight;
    if (roll < 0) return s;
  }
  return pool[pool.length - 1];
}

const PREFIX_POOL: ReadonlyArray<{
  label: string;
  weights: { atk?: number; def?: number; hp?: number; critRate?: number };
}> = [
  { label: '맹렬한', weights: { atk: 1.0 } },
  { label: '견고한', weights: { def: 1.0 } },
  { label: '활력의', weights: { hp: 1.0 } },
  { label: '예리한', weights: { critRate: 0.6, atk: 0.4 } },
  { label: '균형 잡힌', weights: { atk: 0.5, hp: 0.5 } },
];

const SUFFIX_POOL: ReadonlyArray<{
  label: string;
  weights: { atk?: number; def?: number; hp?: number; critRate?: number };
}> = [
  { label: '일격', weights: { atk: 1.0 } },
  { label: '수호', weights: { def: 0.6, hp: 0.4 } },
  { label: '축복', weights: { hp: 1.0 } },
  { label: '통찰', weights: { critRate: 0.65, atk: 0.35 } },
  { label: '잔광', weights: { atk: 0.6, critRate: 0.4 } },
];

function budgetToStats(
  budget: number,
  weights: { atk?: number; def?: number; hp?: number; critRate?: number; critDamage?: number },
  minCritOne = false,
): { atk: number; def: number; hp: number; critRate: number; critDamage: number } {
  // Stat Budget weights: ATK 1.0, DEF 1.0, HP 10 per 1.5, CRIT_RATE 1% per 3.0, CRIT_DMG 1% per 2.25
  const atk = weights.atk ? Math.max(1, Math.round(budget * weights.atk)) : 0;
  const def = weights.def ? Math.max(1, Math.round(budget * weights.def)) : 0;
  const hp = weights.hp ? Math.max(5, Math.round(((budget * weights.hp) / 1.5) * 10)) : 0;
  let critRate = weights.critRate ? Math.round((budget * weights.critRate) / 3.0) : 0;
  let critDamage = weights.critDamage ? Math.round((budget * weights.critDamage) / 2.25) : 0;
  if (minCritOne && weights.critRate && critRate < 1) critRate = 1;
  if (minCritOne && weights.critDamage && critDamage < 2) critDamage = 2;
  return { atk, def, hp, critRate, critDamage };
}

function resolveSlotWeightsForRoll(
  slotDef: SlotDef,
  forceCritStat?: CritStatKey,
  rand: () => number = Math.random,
): SlotStatWeights {
  const pool = slotDef.critStatPool;
  const critWeight = slotDef.weights.critRate ?? slotDef.weights.critDamage ?? 0;
  if (!pool || pool.length === 0 || critWeight <= 0) {
    return slotDef.weights;
  }
  const chosen: CritStatKey =
    forceCritStat && pool.includes(forceCritStat)
      ? forceCritStat
      : pool[Math.floor(rand() * pool.length)];
  const next: SlotStatWeights = { ...slotDef.weights };
  delete next.critRate;
  delete next.critDamage;
  next[chosen] = critWeight;
  return next;
}

import { EQUIP_SLOTS, SET_SLOTS } from './types.js';
import type {
  CritStatKey,
  DungeonZoneDef,
  DungeonZoneId,
  EquipSlot,
  EquipmentItem,
  EquippedGear,
  GearSetDef,
  GearSetId,
  ItemAffix,
  ItemRarity,
  SetEquipSlot,
  SlotDef,
  SlotStatWeights,
  StandaloneEquipSlot,
} from './types.js';

export const SEASON_0_MAX_LEVEL = 30;

/**
 * Season 0 (Lv.1 ~ Lv.30) v5 finalized leveling curve:
 * - Total EXP (Lv.1 -> 30, 29 transitions): 31,004,400 EXP = 350 effective hours (4P online 100% baseline)
 * - Zone 1 (Lv.1~6):   441,000 EXP (21.0h @ 350/min) — fast Lv.1->2 (~10m) & Lv.2->3 (~36m) early hook
 * - Zone 2 (Lv.7~12):  1,562,400 EXP (42.0h @ 620/min)
 * - Zone 3 (Lv.13~18): 4,410,000 EXP (70.0h @ 1,050/min)
 * - Zone 4 (Lv.19~24): 8,788,500 EXP (94.5h @ 1,550/min)
 * - Zone 5 (Lv.25~30): 15,802,500 EXP (122.5h @ 2,150/min) — Lv.28->30 time share = 14.7% (<= 15%)
 */
export const SEASON_0_EXP_TABLE: readonly number[] = [
  // Zone 1 (Lv.1 -> 7): sum = 441,000
  3500, 12500, 35000, 80000, 135000, 175000,
  // Zone 2 (Lv.7 -> 13): sum = 1,562,400
  210000, 235000, 255000, 275000, 290000, 297400,
  // Zone 3 (Lv.13 -> 19): sum = 4,410,000
  520000, 610000, 700000, 790000, 865000, 925000,
  // Zone 4 (Lv.19 -> 25): sum = 8,788,500
  1150000, 1280000, 1410000, 1540000, 1660000, 1748500,
  // Zone 5 (Lv.25 -> 30): sum = 15,802,500
  2923460, 3081490, 3160500, 3286920, 3350130,
];

export function maxExpForLevel(lv: number): number {
  const clamped = Math.max(1, Math.min(SEASON_0_MAX_LEVEL - 1, Math.floor(lv)));
  return SEASON_0_EXP_TABLE[clamped - 1] ?? SEASON_0_EXP_TABLE[SEASON_0_EXP_TABLE.length - 1];
}

export function getKstDateKey(nowMs: number = Date.now()): string {
  // Fixed UTC+9 (KST) calendar date so daily resets are deterministic across timezones
  const kst = new Date(nowMs + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

export function getRemainingDaylightBlessingSec(
  usedSec?: number,
  savedDate?: string,
  todayKey: string = getKstDateKey(),
): number {
  const effectiveUsed = savedDate === todayKey ? Math.max(0, Math.floor(usedSec ?? 0)) : 0;
  return Math.max(0, DAYLIGHT_BLESSING_DURATION_SEC - effectiveUsed);
}

export function getEffectiveEnhanceSuccessRate(baseRate: number, failCount = 0): number {
  const safeFail = Math.max(0, Math.floor(failCount));
  return Math.min(100, Math.max(0, Math.round(baseRate + safeFail * ENHANCE_FAIL_PITY_STEP)));
}

export function applyExpGain(
  currentLevel: number,
  currentExp: number,
  gainExp: number,
  currentHonorPoints = 0,
): {
  level: number;
  exp: number;
  maxExp: number;
  honorPoints: number;
  honorGained: number;
  leveledUp: boolean;
} {
  let level = Math.max(1, Math.min(SEASON_0_MAX_LEVEL, Math.floor(currentLevel || 1)));
  let exp = Math.max(0, Math.floor(currentExp || 0));
  let honorPoints = Math.max(0, Math.floor(currentHonorPoints || 0));
  let honorGained = 0;
  const startLevel = level;
  const safeGain = Math.max(0, Math.floor(gainExp || 0));

  if (level >= SEASON_0_MAX_LEVEL) {
    honorGained = safeGain;
    honorPoints += safeGain;
    return {
      level: SEASON_0_MAX_LEVEL,
      exp: 0,
      maxExp: maxExpForLevel(SEASON_0_MAX_LEVEL),
      honorPoints,
      honorGained,
      leveledUp: false,
    };
  }

  exp += safeGain;
  let maxExp = maxExpForLevel(level);
  while (level < SEASON_0_MAX_LEVEL && exp >= maxExp) {
    exp -= maxExp;
    level += 1;
    maxExp = maxExpForLevel(level);
  }

  if (level >= SEASON_0_MAX_LEVEL) {
    honorGained = exp;
    honorPoints += exp;
    exp = 0;
  }

  return {
    level,
    exp,
    maxExp,
    honorPoints,
    honorGained,
    leveledUp: level > startLevel,
  };
}

export const DUNGEON_ZONES: Record<DungeonZoneId, DungeonZoneDef> = {
  zone0_meadow: {
    id: 'zone0_meadow',
    index: 0,
    isStarter: true,
    name: '왕도 앞 햇살 초원',
    subtitle: 'Zone 0 · 첫걸음 수련장',
    timeTag: '아침 · 화창함',
    description: '왕도 성문을 나서자마자 펼쳐지는 햇살 가득한 초원. 순한 슬라임과 장난꾸러기 고블린뿐이라 갓 모험을 시작한 이들이 몸을 푸는 곳입니다.',
    minLevel: 1,
    maxLevel: 3,
    refLevel: 1,
    // Deliberately outside the pacing curve (docs/11 §18): ~45 % of zone 1 HP, ~45 % ATK
    mobBaseHp: 850,
    bossBaseHp: 4000,
    mobBaseAtk: 8,
    bossBaseAtk: 14,
    recommendedPower: 0,
    lootGoldUnit: 0.25,
    mobExp: 10,
    bossExp: 40,
    mobGold: 0.25,
    bossGold: 1.5,
    targetExpPerMin: 300,
    targetGoldPerHour: 900,
    bossTitle: '도토리 고블린 대장',
    assets: {
      bg: './assets/maps/forest/bg-forest.webp',
      preview: './assets/maps/forest/preview.webp',
      floor: './assets/maps/forest/floor-dirt.webp',
      midPrimary: './assets/maps/forest/mid-tree-1.webp',
      midSecondary: './assets/maps/forest/mid-tree-2.webp',
      midFence: './assets/maps/forest/mid-fence.webp',
      fgPrimary: './assets/maps/forest/fg-rock.webp',
      fgSecondary: './assets/maps/forest/fg-fence.webp',
      fallbackSkyHex: 0x8fb3a8,
      fallbackGroundHex: 0x7a7060,
    },
    // brighter, warmer morning than zone 1 on the same art
    atmosphere: {
      warmth: 0.78,
      humidity: 0.05,
      sunbeam: 0.2,
      bloom: 0.2,
      vignette: 0.22,
      mistColor: [0.92, 0.95, 0.86],
      rayColor: [1.0, 0.96, 0.8],
      clarity: 0.1,
    },
    mobs: [
      { id: 'slime_meadow', name: '아기 초원 슬라임', spriteUrl: './assets/enemies/slime_meadow.webp', heightPx: 56, hpWeight: 0.85, atkWeight: 0.85 },
      { id: 'goblin_acorn', name: '꼬마 도토리 고블린', spriteUrl: './assets/enemies/goblin_acorn.webp', heightPx: 74, hpWeight: 1.15, atkWeight: 1.15 },
    ],
    boss: { id: 'boss_goblin_chief', name: '도토리 고블린 대장', spriteUrl: './assets/enemies/goblin_acorn.webp', heightPx: 128 },
  },
  zone1_forest: {
    id: 'zone1_forest',
    index: 1,
    name: '솔라리스 외곽 숲길',
    subtitle: 'Zone 1 · 맑은 오전의 왕도 근교',
    timeTag: '오전 · 맑음',
    description: '왕도 광장 바로 밖의 평화로운 숲길. 초보 모험가들이 야생 마물을 정리하며 첫 장비를 맞추는 구역입니다.',
    minLevel: 1,
    maxLevel: 6,
    refLevel: 3,
    mobBaseHp: 1890,
    bossBaseHp: 9000,
    mobBaseAtk: 19,
    bossBaseAtk: 32,
    recommendedPower: 0,
    lootGoldUnit: 0.45,
    mobExp: 19,
    bossExp: 73,
    mobGold: 0.45,
    bossGold: 2.7,
    targetExpPerMin: 350,
    targetGoldPerHour: 1200,
    bossTitle: '이끼 뿔 멧돼지',
    assets: {
      bg: './assets/maps/forest/bg-forest.webp',
      preview: './assets/maps/forest/preview.webp',
      floor: './assets/maps/forest/floor-dirt.webp',
      midPrimary: './assets/maps/forest/mid-tree-1.webp',
      midSecondary: './assets/maps/forest/mid-tree-2.webp',
      midFence: './assets/maps/forest/mid-fence.webp',
      fgPrimary: './assets/maps/forest/fg-rock.webp',
      fgSecondary: './assets/maps/forest/fg-fence.webp',
      fallbackSkyHex: 0x7c9798,
      fallbackGroundHex: 0x6e6765,
    },
    atmosphere: {
      warmth: 1.0,
      humidity: 0.6,
      sunbeam: 0.145,
      bloom: 0.34,
      vignette: 0.85,
      mistColor: [0.87, 0.91, 0.91],
      rayColor: [1.0, 0.97, 0.85],
    },
    mobs: [
      { id: 'slime_meadow', name: '초원 슬라임', spriteUrl: './assets/enemies/slime_meadow.webp', heightPx: 66, hpWeight: 0.9, atkWeight: 0.9 },
      { id: 'goblin_acorn', name: '도토리 고블린', spriteUrl: './assets/enemies/goblin_acorn.webp', heightPx: 86, hpWeight: 1.1, atkWeight: 1.1 },
    ],
    boss: { id: 'boss_boar', name: '이끼 뿔 멧돼지', spriteUrl: './assets/enemies/boss_boar.webp', heightPx: 142 },
  },
  zone2_river: {
    id: 'zone2_river',
    index: 2,
    name: '버들 강변 나루터',
    subtitle: 'Zone 2 · 청량한 낮의 왕국 하천',
    timeTag: '낮 · 청량함',
    description: '버드나무와 오래된 목조 나루터가 이어지는 평화로운 강변길. 강가 마물들이 뱃길을 방해하고 있습니다.',
    minLevel: 7,
    maxLevel: 12,
    refLevel: 9,
    mobBaseHp: 4230,
    bossBaseHp: 22150,
    mobBaseAtk: 41,
    bossBaseAtk: 71,
    recommendedPower: 2400,
    lootGoldUnit: 0.76,
    mobExp: 38,
    bossExp: 152,
    mobGold: 0.76,
    bossGold: 4.56,
    targetExpPerMin: 620,
    targetGoldPerHour: 2100,
    bossTitle: '나루터 이끼 거북',
    assets: {
      bg: './assets/maps/river/bg-river.webp',
      preview: './assets/maps/river/preview.webp',
      floor: './assets/maps/river/floor-river.webp',
      midPrimary: './assets/maps/river/mid-willow.webp',
      midSecondary: './assets/maps/river/mid-pier.webp',
      fgPrimary: './assets/maps/river/fg-reed.webp',
      fallbackSkyHex: 0x89b4c4,
      fallbackGroundHex: 0x8b8373,
    },
    atmosphere: {
      warmth: 0.7,
      humidity: 0.08,
      sunbeam: 0.13,
      bloom: 0.14,
      vignette: 0.55,
      mistColor: [0.80, 0.92, 0.96],
      rayColor: [0.92, 0.99, 1.0],
      moteColor: [0.78, 0.96, 1.0],
      motes: 0.45,
      clarity: 0.14,
    },
    mobs: [
      { id: 'slime_meadow', name: '강변 물슬라임', spriteUrl: './assets/enemies/slime_meadow.webp', heightPx: 68, hpWeight: 0.92, atkWeight: 0.92 },
      { id: 'river_crab', name: '갈대 집게게', spriteUrl: './assets/enemies/river_crab.webp', heightPx: 82, hpWeight: 1.08, atkWeight: 1.08 },
    ],
    boss: { id: 'boss_turtle', name: '나루터 이끼 거북', spriteUrl: './assets/enemies/boss_turtle.webp', heightPx: 148 },
  },
  zone3_wheat: {
    id: 'zone3_wheat',
    index: 3,
    name: '햇살 밀밭 & 풍차',
    subtitle: 'Zone 3 · 따뜻한 한낮의 황금 들판',
    timeTag: '한낮 · 따스함',
    description: '왕국에 곡식을 대는 너른 황금빛 밀밭. 언제부턴가 들판의 허수아비들이 제멋대로 움직이기 시작했습니다.',
    minLevel: 13,
    maxLevel: 18,
    refLevel: 15,
    mobBaseHp: 7000,
    bossBaseHp: 38080,
    mobBaseAtk: 86,
    bossBaseAtk: 150,
    recommendedPower: 4100,
    lootGoldUnit: 1.62,
    mobExp: 74,
    bossExp: 289,
    mobGold: 1.62,
    bossGold: 9.72,
    targetExpPerMin: 1050,
    targetGoldPerHour: 3400,
    bossTitle: '들판의 붉은 수확자',
    assets: {
      bg: './assets/maps/wheat/bg-wheat.webp',
      preview: './assets/maps/wheat/preview.webp',
      floor: './assets/maps/wheat/floor-wheat.webp',
      midPrimary: './assets/maps/wheat/mid-windmill.webp',
      midSecondary: './assets/maps/wheat/mid-hay.webp',
      fgPrimary: './assets/maps/wheat/fg-wheat.webp',
      fallbackSkyHex: 0xb7cde0,
      fallbackGroundHex: 0x9b835b,
    },
    atmosphere: {
      warmth: 1.1,
      humidity: 0.05,
      sunbeam: 0.1,
      bloom: 0.14,
      vignette: 0.55,
      mistColor: [0.98, 0.91, 0.72],
      rayColor: [1.0, 0.90, 0.62],
      cloudShadow: 0.26,
      moteColor: [1.0, 0.88, 0.50],
      motes: 0.35,
      clarity: 0.12,
    },
    mobs: [
      { id: 'scarecrow', name: '짚단 허수아비', spriteUrl: './assets/enemies/scarecrow.webp', heightPx: 96, hpWeight: 1.0, atkWeight: 1.0 },
      { id: 'goblin_acorn', name: '밀밭 도적 고블린', spriteUrl: './assets/enemies/goblin_acorn.webp', heightPx: 88, hpWeight: 0.98, atkWeight: 1.05 },
    ],
    boss: { id: 'boss_harvester', name: '들판의 붉은 수확자', spriteUrl: './assets/enemies/boss_harvester.webp', heightPx: 156 },
  },
  zone4_gate: {
    id: 'zone4_gate',
    index: 4,
    name: '동쪽 국경 관문',
    subtitle: 'Zone 4 · 맑은 오후의 오래된 석조 관문',
    timeTag: '오후 · 고요함',
    description: '솔라리스의 동쪽 끝을 지키는 석조 관문. 평온해 보이지만 관문 너머로 악신의 신도들이 스며들고 있습니다.',
    minLevel: 19,
    maxLevel: 24,
    refLevel: 21,
    mobBaseHp: 10660,
    bossBaseHp: 55200,
    mobBaseAtk: 143,
    bossBaseAtk: 251,
    recommendedPower: 6100,
    lootGoldUnit: 3.4,
    mobExp: 128,
    bossExp: 499,
    mobGold: 3.4,
    bossGold: 20.4,
    targetExpPerMin: 1550,
    targetGoldPerHour: 5200,
    bossTitle: '나태의 전도사 · 모로스',
    isCultistZone: true,
    assets: {
      bg: './assets/maps/gate/bg-gate.webp',
      preview: './assets/maps/gate/preview.webp',
      floor: './assets/maps/gate/floor-gate.webp',
      midPrimary: './assets/maps/gate/mid-pillar.webp',
      midSecondary: './assets/maps/gate/mid-wall.webp',
      fgPrimary: './assets/maps/gate/fg-stone.webp',
      fallbackSkyHex: 0x9eb2c4,
      fallbackGroundHex: 0x73706e,
    },
    atmosphere: {
      warmth: 0.9,
      humidity: 0.1,
      sunbeam: 0.17,
      bloom: 0.16,
      vignette: 0.75,
      mistColor: [0.80, 0.82, 0.88],
      rayColor: [1.0, 0.88, 0.66],
      cloudShadow: 0.32,
      moteColor: [0.90, 0.82, 0.68],
      motes: 0.18,
      clarity: 0.12,
    },
    mobs: [
      { id: 'cult_acolyte', name: '나태 교단 기도사', spriteUrl: './assets/enemies/cult_acolyte.webp', heightPx: 98, hpWeight: 1.02, atkWeight: 1.05 },
      { id: 'scarecrow', name: '잠든 관문 수호인형', spriteUrl: './assets/enemies/scarecrow.webp', heightPx: 98, hpWeight: 0.98, atkWeight: 0.95 },
    ],
    boss: { id: 'boss_moros', name: '나태의 전도사 · 모로스', spriteUrl: './assets/enemies/boss_moros.webp', heightPx: 164 },
  },
  zone5_iris: {
    id: 'zone5_iris',
    index: 5,
    name: '보랏빛 아이리스 언덕',
    subtitle: 'Zone 5 · 노을 지는 국경 너머 들꽃 언덕',
    timeTag: '노을 · 시즌 0 최종',
    description: '노을빛 아래 밤에 피는 보랏빛 아이리스가 덤불 사이로 고개를 드는 언덕. 시즌 1 「나태」로 향하는 마지막 관문입니다.',
    minLevel: 25,
    maxLevel: 30,
    refLevel: 27,
    mobBaseHp: 14990,
    bossBaseHp: 84700,
    mobBaseAtk: 228,
    bossBaseAtk: 399,
    recommendedPower: 8100,
    lootGoldUnit: 5.87,
    mobExp: 199,
    bossExp: 772,
    mobGold: 5.87,
    bossGold: 35.22,
    targetExpPerMin: 2150,
    targetGoldPerHour: 7500,
    bossTitle: '황혼의 대사제 · 레테',
    isCultistZone: true,
    assets: {
      bg: './assets/maps/iris/bg-iris.webp',
      preview: './assets/maps/iris/preview.webp',
      floor: './assets/maps/iris/floor-iris.webp',
      midPrimary: './assets/maps/iris/mid-tree.webp',
      midSecondary: './assets/maps/iris/mid-bush.webp',
      fgPrimary: './assets/maps/iris/fg-iris.webp',
      fallbackSkyHex: 0x7b6380,
      fallbackGroundHex: 0x524654,
    },
    atmosphere: {
      warmth: 0.55,
      humidity: 0.08,
      sunbeam: 0.12,
      bloom: 0.2,
      vignette: 0.7,
      mistColor: [0.92, 0.64, 0.84],
      rayColor: [1.0, 0.56, 0.68],
      tintColor: [0.82, 0.46, 0.78],
      tintStrength: 0.42,
      dreamGlow: 0.08,
      moteColor: [1.0, 0.66, 0.86],
      motes: 0.85,
      clarity: 0.18,
    },
    mobs: [
      { id: 'cult_acolyte', name: '황혼의 안개 기도사', spriteUrl: './assets/enemies/cult_acolyte.webp', heightPx: 100, hpWeight: 1.04, atkWeight: 1.06 },
      { id: 'river_crab', name: '아이리스 덤불 야수', spriteUrl: './assets/enemies/river_crab.webp', heightPx: 88, hpWeight: 0.96, atkWeight: 0.98 },
    ],
    boss: { id: 'boss_lethe', name: '황혼의 대사제 · 레테', spriteUrl: './assets/enemies/boss_lethe.webp', heightPx: 172 },
  },
};

export const DUNGEON_ZONE_LIST: DungeonZoneDef[] = [
  DUNGEON_ZONES.zone1_forest,
  DUNGEON_ZONES.zone2_river,
  DUNGEON_ZONES.zone3_wheat,
  DUNGEON_ZONES.zone4_gate,
  DUNGEON_ZONES.zone5_iris,
];

/** What the dungeon select window lists: the starter dungeon first, then the zone 1–5 progression. */
export const DUNGEON_SELECT_LIST: DungeonZoneDef[] = [DUNGEON_ZONES.zone0_meadow, ...DUNGEON_ZONE_LIST];

/**
 * Dungeon the select window recommends: the starter dungeon while the player is inside its range,
 * otherwise the progression zone. Rewards / offline income keep using getRecommendedZoneForLevel.
 */
export function getRecommendedDungeonForLevel(level: number): DungeonZoneDef {
  const starter = DUNGEON_ZONES.zone0_meadow;
  const lv = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  return lv <= starter.maxLevel ? starter : getRecommendedZoneForLevel(lv);
}

export function getRecommendedZoneForLevel(level: number): DungeonZoneDef {
  const clamped = Math.max(1, Math.min(SEASON_0_MAX_LEVEL, Math.floor(level || 1)));
  return (
    DUNGEON_ZONE_LIST.find((z) => clamped >= z.minLevel && clamped <= z.maxLevel) ??
    DUNGEON_ZONES.zone1_forest
  );
}

/**
 * Dungeon enemy → player hit mitigation (docs/11 §14). Ratio-based so DEF never zeroes damage:
 * dmg = ATK × K / (K + DEF). The old subtractive `ATK − DEF×0.45` (min 5) made every at-level
 * character take the 5-damage floor in every zone. Boss raids keep their own pattern formula.
 */
export const ENEMY_HIT_DEF_K = 100;

/** A cycle counts boss clears only. Combat and reward multipliers stay at zone base values. */
export const STAGE_SCALE_PER_BOSS = 0;

export function stageScale(_cycle: number): number {
  return 1;
}

/** Dungeon loot orbs. goldWeight × zone.lootGoldUnit = base orb gold. */
export interface LootOrbDef {
  name: string;
  tier: 'common' | 'rare' | 'epic';
  color: number;
  hex: string;
  goldWeight: number;
  shards: number;
  light: number;
}

/** Rows 0..4 are the mob pool (gold weights average exactly 1.0); rows 3..5 are the boss pool. */
export const LOOT_ORB_TABLE: readonly LootOrbDef[] = [
  { name: '금화 주머니', tier: 'common', color: 0xfacc15, hex: '#FACC15', goldWeight: 0.63, shards: 0, light: 6 },
  { name: '은 반지', tier: 'common', color: 0x86efac, hex: '#86EFAC', goldWeight: 1.02, shards: 0, light: 10 },
  { name: '가죽 헤어 밴드', tier: 'common', color: 0xd6d3d1, hex: '#D6D3D1', goldWeight: 0.86, shards: 0, light: 8 },
  { name: '은 목걸이', tier: 'rare', color: 0x93c5fd, hex: '#93C5FD', goldWeight: 1.7, shards: 1, light: 18 },
  { name: '별빛 조각', tier: 'rare', color: 0x7cc6fe, hex: '#7CC6FE', goldWeight: 0.79, shards: 1, light: 16 },
  { name: '잔광 결정석', tier: 'epic', color: 0xfde047, hex: '#FDE047', goldWeight: 2.49, shards: 2, light: 32 },
];
export const MOB_LOOT_POOL_SIZE = 5;
export const BOSS_LOOT_POOL_START = 3;
/** Chance a mob kill drops an orb at all; bosses always drop BOSS_LOOT_ORBS orbs. */
export const MOB_LOOT_ORB_CHANCE = 0.72;
export const BOSS_LOOT_ORBS = 4;
/** Gold weight of a kept (not dismantled) gear orb. */
export const GEAR_ORB_GOLD_WEIGHT = 0.34;

/** Chance an orb is real gear, with an explicit multiplier (boss: first orb only, pity aside). */
export function gearOrbChance(isBoss: boolean, scale: number): number {
  const s = Math.max(1, Number.isFinite(scale) ? scale : 1);
  return isBoss ? Math.min(1, 0.2 * s) : Math.min(0.5, 0.05 * s);
}

/**
 * AI healer companion (성녀 리아) heal, docs/11 §16. It used to heal 14 % max HP on every basic attack
 * (0.72 s) below 75 % HP — ~19 %/s, so an over-spec dungeon could never kill the player. It now has its
 * own cooldown; the basic attack always deals damage.
 */
export const COMPANION_HEAL = { hpBelow: 0.5, pct: 0.2, cooldownSec: 10 } as const;

export function computeEnemyHitDamage(enemyAtk: number, def: number): number {
  const atk = Math.max(0, Number.isFinite(enemyAtk) ? enemyAtk : 0);
  const d = Math.max(0, Number.isFinite(def) ? def : 0);
  return Math.max(1, Math.round((atk * ENEMY_HIT_DEF_K) / (ENEMY_HIT_DEF_K + d)));
}

export interface ZoneKillRewards {
  mobExp: number;
  bossExp: number;
  mobGold: number;
  bossGold: number;
  /** True when the player is below the zone's level range and rewards were capped. */
  capped: boolean;
}

/**
 * Per-kill EXP/gold for `zone` at `playerLevel` (docs/11 §14). Below the zone's minLevel each value is
 * capped at the zone recommended for the player's level, so diving into a higher zone is never a
 * faster way to level or farm gold. Gear drops are untouched (levelReq already locks them).
 */
export function getZoneKillRewards(zone: DungeonZoneDef, playerLevel: number): ZoneKillRewards {
  const own = { mobExp: zone.mobExp, bossExp: zone.bossExp, mobGold: zone.mobGold, bossGold: zone.bossGold };
  const level = Math.max(1, Math.floor(Number.isFinite(playerLevel) ? playerLevel : 1));
  if (level >= zone.minLevel) return { ...own, capped: false };
  const cap = getRecommendedZoneForLevel(level);
  return {
    mobExp: Math.min(own.mobExp, cap.mobExp),
    bossExp: Math.min(own.bossExp, cap.bossExp),
    mobGold: Math.min(own.mobGold, cap.mobGold),
    bossGold: Math.min(own.bossGold, cap.bossGold),
    capped: true,
  };
}

export function calculateOfflineReward(level: number, elapsedSec: number): {
  zone: DungeonZoneDef;
  clampedSec: number;
  exp: number;
  /** Net gold after the estimated potion upkeep is deducted */
  gold: number;
  grossGold: number;
  potionCost: number;
  enhanceStones: number;
} {
  const zone = getRecommendedZoneForLevel(level);
  const clampedSec = Math.max(0, Math.min(OFFLINE_REWARD_MAX_SEC, Math.floor(elapsedSec || 0)));
  if (clampedSec < OFFLINE_REWARD_MIN_SEC) {
    return { zone, clampedSec, exp: 0, gold: 0, grossGold: 0, potionCost: 0, enhanceStones: 0 };
  }
  const mins = clampedSec / 60;
  const hours = clampedSec / 3600;
  const exp = Math.round(mins * zone.targetExpPerMin * OFFLINE_REWARD_RATE);
  const grossGold = Math.round(hours * zone.targetGoldPerHour * OFFLINE_REWARD_RATE);
  const potionCost = Math.min(grossGold, estimateOfflinePotionCost(zone.index, hours, OFFLINE_REWARD_RATE));
  const gold = grossGold - potionCost;
  const enhanceStones = Math.max(1, Math.floor(hours * (1 + zone.index * 0.6)));
  return { zone, clampedSec, exp, gold, grossGold, potionCost, enhanceStones };
}

export function getEnhanceMultiplier(enhanceLevel: number): number {
  if (enhanceLevel <= 0) return 1;
  const row = ENHANCE_TABLE.find((e) => e.level === enhanceLevel);
  return row ? row.statMult : 1 + enhanceLevel * 0.14;
}

export function getEffectiveItemStats(item: EquipmentItem) {
  const m = getEnhanceMultiplier(item.enhanceLevel);
  const critMult = 1 + (m - 1) * 0.5;
  const totalCritDamage = item.critDamage ?? 0;

  // Separate affix (sub-stat) sums so only main stats scale with enhancement.
  let affixAtk = 0;
  let affixDef = 0;
  let affixHp = 0;
  let affixCritRate = 0;
  let affixCritDamage = 0;
  if (item.affixes && item.affixes.length > 0) {
    for (const af of item.affixes) {
      affixAtk += af.atk ?? 0;
      affixDef += af.def ?? 0;
      affixHp += af.hp ?? 0;
      affixCritRate += af.critRate ?? 0;
      affixCritDamage += af.critDamage ?? 0;
    }
  }

  const safeAffixAtk = Math.min(item.atk, affixAtk);
  const safeAffixDef = Math.min(item.def, affixDef);
  const safeAffixHp = Math.min(item.hp, affixHp);
  const safeAffixCritRate = Math.min(item.critRate, affixCritRate);
  const safeAffixCritDamage = Math.min(totalCritDamage, affixCritDamage);

  const baseAtk = item.atk - safeAffixAtk;
  const baseDef = item.def - safeAffixDef;
  const baseHp = item.hp - safeAffixHp;
  const baseCritRate = item.critRate - safeAffixCritRate;
  const baseCritDamage = totalCritDamage - safeAffixCritDamage;

  return {
    atk: Math.round(baseAtk * m) + safeAffixAtk,
    def: Math.round(baseDef * m) + safeAffixDef,
    hp: Math.round(baseHp * m) + safeAffixHp,
    critRate: (baseCritRate > 0 ? Math.round(baseCritRate * critMult) : 0) + safeAffixCritRate,
    critDamage: (baseCritDamage > 0 ? Math.round(baseCritDamage * critMult) : 0) + safeAffixCritDamage,
  };
}

export interface ActiveGearSetSummary {
  set: GearSetDef;
  count: number;
  has2: boolean;
  has4: boolean;
}

export function computeEquippedBonus(gear?: EquippedGear, playerLevel?: number) {
  let atk = 0;
  let def = 0;
  let hp = 0;
  let critRate = 0;
  let critDamage = 0;
  const activeSets: ActiveGearSetSummary[] = [];
  /** The part of the totals that comes from set bonuses (before the crit caps). */
  const fromSets = { atk: 0, def: 0, hp: 0, critRate: 0, critDamage: 0 };
  if (!gear) return { atk, def, hp, critRate, critDamage, activeSets, fromSets };

  const setCounts = new Map<GearSetId, number>();
  for (const slot of EQUIP_SLOTS) {
    const item = gear[slot];
    if (!item) continue;
    // Defensive levelReq check (prevents equip bypass via stale saves or direct mutations)
    if (playerLevel !== undefined && (item.levelReq ?? 1) > playerLevel) continue;
    const s = getEffectiveItemStats(item);
    atk += s.atk;
    def += s.def;
    hp += s.hp;
    critRate += s.critRate;
    critDamage += s.critDamage;
    // Only the 5 set slots count toward set bonuses (standalone weapon/face/neck never do)
    if (SLOT_DEFS[slot].isSetSlot && item.setId && GEAR_SETS[item.setId]) {
      setCounts.set(item.setId, (setCounts.get(item.setId) ?? 0) + 1);
    }
  }

  // Cumulative 2-piece and 4-piece set bonuses (NOT multiplied by enhance level)
  for (const [setId, count] of setCounts.entries()) {
    const setDef = GEAR_SETS[setId];
    const has2 = count >= 2;
    const has4 = count >= 4;
    for (const bonus of [has2 && setDef.bonus2, has4 && setDef.bonus4]) {
      if (!bonus) continue;
      fromSets.atk += bonus.atk ?? 0;
      fromSets.def += bonus.def ?? 0;
      fromSets.hp += bonus.hp ?? 0;
      fromSets.critRate += bonus.critRate ?? 0;
      fromSets.critDamage += bonus.critDamage ?? 0;
    }
    activeSets.push({ set: setDef, count, has2, has4 });
  }

  return {
    atk: atk + fromSets.atk,
    def: def + fromSets.def,
    hp: hp + fromSets.hp,
    critRate: Math.min(MAX_EQUIP_CRIT_RATE, critRate + fromSets.critRate),
    critDamage: Math.min(MAX_EQUIP_CRIT_DAMAGE, critDamage + fromSets.critDamage),
    activeSets,
    fromSets,
  };
}

export interface RollEquipmentOptions {
  bossEpicPityCount?: number;
  forceRarity?: ItemRarity;
  slot?: EquipSlot;
  forceCritStat?: CritStatKey;
}

/**
 * Season 0 v5 Equipment Generator:
 * - TotalBudget(ilvl, rarity) = (12 + 4 * ilvl) * RARITY_META[rarity].mult
 * - Base slot stats use 1.00x; rarity surplus (+0.18 / +0.20 / +0.24) is allocated strictly into
 *   Prefix / Suffix / Epic Unique affixes (zero double-counting).
 * - Boss 5-pity: 4 consecutive non-epic boss drops guarantee Epic on the 5th drop.
 */
export function rollEquipmentDropForZone(
  zoneId: DungeonZoneId,
  isBoss: boolean,
  options: RollEquipmentOptions = {},
): { item: EquipmentItem; nextBossEpicPityCount: number } {
  const setDef = GEAR_SET_BY_ZONE[zoneId] ?? GEAR_SETS.dawn_forest;
  const slot: EquipSlot = options.slot ?? pickDropSlot(Math.random, setDef.dropSlots);
  const slotDef = SLOT_DEFS[slot];
  const currentPity = Math.max(0, Math.floor(options.bossEpicPityCount ?? 0));

  let rarity: ItemRarity;
  if (options.forceRarity) {
    rarity = options.forceRarity;
  } else if (setDef.fixedRarity) {
    rarity = setDef.fixedRarity;
  } else if (isBoss && currentPity >= BOSS_EPIC_PITY_THRESHOLD - 1) {
    rarity = 'epic';
  } else {
    const r = Math.random();
    if (isBoss) {
      // v5 Boss online drop table: Epic 13% / Rare 42% / Uncommon 35% / Common 10%
      rarity = r < 0.13 ? 'epic' : r < 0.55 ? 'rare' : r < 0.90 ? 'uncommon' : 'common';
    } else {
      // v5 Mob online drop table: Epic 0.2% / Rare 5.8% / Uncommon 22% / Common 72%
      rarity = r < 0.002 ? 'epic' : r < 0.06 ? 'rare' : r < 0.28 ? 'uncommon' : 'common';
    }
  }

  // the starter dungeon's fixed-rarity drops never touch the boss epic pity counter
  const nextBossEpicPityCount =
    isBoss && !setDef.fixedRarity ? (rarity === 'epic' ? 0 : currentPity + 1) : currentPity;

  // slotBudget = (12 + 4 * ilvl) * slot share; affix budgets scale off the same slot budget
  const baseBudget = (12 + 4 * setDef.ilvl) * slotDef.budgetMult;
  const effectiveWeights = resolveSlotWeightsForRoll(slotDef, options.forceCritStat);
  const baseStats = budgetToStats(baseBudget, effectiveWeights, slotDef.minCritOne);

  let atk = baseStats.atk;
  let def = baseStats.def;
  let hp = baseStats.hp;
  let critRate = baseStats.critRate;
  let critDamage = baseStats.critDamage;
  const affixes: ItemAffix[] = [];
  let displayName = slotDef.isSetSlot
    ? setDef.pieceNames[slot as SetEquipSlot]
    : STANDALONE_GEAR_NAMES[setDef.zoneId][slot as StandaloneEquipSlot];

  if (rarity === 'uncommon' || rarity === 'rare' || rarity === 'epic') {
    const prefix = PREFIX_POOL[Math.floor(Math.random() * PREFIX_POOL.length)];
    const pStats = budgetToStats(baseBudget * 0.18, prefix.weights);
    atk += pStats.atk;
    def += pStats.def;
    hp += pStats.hp;
    critRate += pStats.critRate;
    critDamage += pStats.critDamage;
    affixes.push({ kind: 'prefix', label: prefix.label, ...pStats });
    displayName = `${prefix.label} ${displayName}`;
  }

  if (rarity === 'rare' || rarity === 'epic') {
    const suffix = SUFFIX_POOL[Math.floor(Math.random() * SUFFIX_POOL.length)];
    const sStats = budgetToStats(baseBudget * 0.2, suffix.weights);
    atk += sStats.atk;
    def += sStats.def;
    hp += sStats.hp;
    critRate += sStats.critRate;
    critDamage += sStats.critDamage;
    affixes.push({ kind: 'suffix', label: suffix.label, ...sStats });
    displayName = `${displayName} (${suffix.label})`;
  }

  if (rarity === 'epic') {
    const uStats = budgetToStats(baseBudget * 0.24, effectiveWeights);
    atk += uStats.atk;
    def += uStats.def;
    hp += uStats.hp;
    critRate += uStats.critRate;
    critDamage += uStats.critDamage;
    affixes.push({ kind: 'unique', label: `${setDef.name} 각인`, ...uStats });
  }

  const item: EquipmentItem = {
    id: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: displayName,
    slot,
    rarity,
    levelReq: setDef.reqLevel,
    ilvl: setDef.ilvl,
    // Standalone pieces (weapon/face/neck) carry no set identity
    ...(slotDef.isSetSlot ? { setId: setDef.id, setName: setDef.name } : {}),
    affixes,
    enhanceLevel: 0,
    enhanceFailCount: 0,
    atk,
    def,
    hp,
    critRate,
    ...(critDamage > 0 ? { critDamage } : {}),
  };

  return { item, nextBossEpicPityCount };
}

export function rollEquipmentDropForLevel(
  level: number,
  isBoss: boolean,
  options: RollEquipmentOptions = {},
): EquipmentItem {
  const zone = getRecommendedZoneForLevel(level);
  return rollEquipmentDropForZone(zone.id, isBoss, options).item;
}

export function rollEquipmentDrop(level: number, isBoss: boolean): EquipmentItem {
  return rollEquipmentDropForLevel(level, isBoss);
}


