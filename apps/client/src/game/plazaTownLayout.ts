/**
 * 메인 마을 「빌린 낮의 광장」 정적 배치 데이터.
 *
 * 월드 좌표계: 가로 PLAZA_WORLD_WIDTH, 세로 640(설계 높이). 광장 뒷벽(건물 발밑) 기준선은 y=380,
 * 보행 구간은 y=390~560. 모든 소품은 "발밑 중앙(anchor 0.5,1)" 좌표로 배치하고, 높이(px)만 지정해
 * 원본 해상도와 무관하게 비율을 유지한다.
 *
 * 레이어
 * - back  : 광장 뒷벽에 붙은 건물·랜드마크. 캐릭터보다 항상 뒤.
 * - depth : 보행 구간 안의 소품. 발밑 y로 캐릭터와 깊이 정렬.
 * - front : 화면 맨 앞(보행 구간 아래)의 근경 소품. 캐릭터보다 항상 앞, 살짝 어둡게.
 */
/** 차원문 오른쪽에 녹지 완충 구간을 둬서, 카메라가 오른쪽 끝에 있을 때 차원문이 HUD(퀘스트 패널) 밑에 깔리지 않게 함 */
export const PLAZA_WORLD_WIDTH = 2180;
export const PLAZA_BACK_LINE_Y = 380;

export type TownPropLayer = 'back' | 'depth' | 'front';

export interface TownPropDef {
  /** 텍스처 키 (TOWN_TEXTURES) */
  tex: TownTextureKey;
  x: number;
  /** 발밑 y */
  y: number;
  /** 표시 높이(px, 월드 단위) */
  h: number;
  layer: TownPropLayer;
  flip?: boolean;
  /** 클릭 시 동작 (선택) */
  action?: TownAction;
  /** 배치 의도 — 코드 리뷰·기획 확인용 주석 데이터 */
  why: string;
}

export type TownAction =
  | 'quest'
  | 'enhance'
  | 'shop'
  | 'wardrobe'
  | 'market'
  | 'postbox'
  | 'mail'
  | 'bossRaid'
  | 'inn'
  | 'restaurant'
  | 'ranch'
  | 'dungeon'
  | 'leave_mine';

const BASE = './assets/maps/town/';
export const TOWN_TEXTURES = {
  backdrop: `${BASE}bg-town.webp`,
  floor: `${BASE}floor-plaza.webp`,
  guildHall: `${BASE}bld-guild-hall.webp`,
  forge: `${BASE}bld-forge.webp`,
  generalStore: `${BASE}bld-general-store.webp`,
  tailor: `${BASE}bld-tailor.webp`,
  restaurant: `${BASE}bld-restaurant.webp`,
  inn: `${BASE}bld-inn.webp`,
  fountain: `${BASE}obj-sun-fountain.webp`,
  portal: `${BASE}obj-afterglow-gate.webp`,
  noticeBoard: `${BASE}obj-notice-board.webp`,
  marketStall: `${BASE}obj-market-stall.webp`,
  mailbox: `${BASE}obj-mailbox.webp`,
  tree: `${BASE}rep-tree.webp`,
  bush: `${BASE}rep-bush.webp`,
  fence: `${BASE}rep-fence.webp`,
  lamp: `${BASE}rep-lamp.webp`,
  planter: `${BASE}rep-planter.webp`,
} as const;
export type TownTextureKey = keyof typeof TOWN_TEXTURES;

/** 던전 차원문 중심(클릭 판정·글로우 위치) */
export const PLAZA_PORTAL = { x: 1890, y: 380, radius: 105 } as const;

const B = PLAZA_BACK_LINE_Y;

export const TOWN_PROPS: TownPropDef[] = [
  // ── 뒷벽 랜드마크 (왼→오: 출발 준비 → 정비 → 보급 → 광장 중심 → 꾸미기 → 거래·소식 → 출정) ──
  { tex: 'guildHall', x: 215, y: B + 4, h: 330, layer: 'back', action: 'quest', why: '마을 입구(왼쪽 끝) 첫 건물 = 모험가 길드. 의뢰(퀘스트)를 받고 출발하는 동선의 시작점이라 가장 크게.' },
  { tex: 'forge', x: 520, y: B + 4, h: 250, layer: 'back', action: 'enhance', why: '길드 바로 옆 대장간. 의뢰를 받은 뒤 장비를 강화하는 순서로 배치.' },
  { tex: 'generalStore', x: 790, y: B + 4, h: 245, layer: 'back', action: 'shop', why: '분수(광장 중심) 직전 잡화점. 물약 보급은 출정 전 마지막 준비라 중앙 동선에 붙임.' },
  { tex: 'tailor', x: 1225, y: B + 4, h: 255, layer: 'back', action: 'wardrobe', why: '분수 오른쪽 의상 공방. 광장 중심의 사교 공간과 가까워 꾸민 모습을 보여주기 좋은 위치.' },
  { tex: 'inn', x: 1500, y: B + 4, h: 290, layer: 'back', action: 'inn', why: '공방과 던전 차원문 사이 여관. 출정 전에 모이고 돌아와서 쉬는 자리.' },
  { tex: 'portal', x: PLAZA_PORTAL.x, y: B + 10, h: 270, layer: 'back', action: 'dungeon', why: '오른쪽 끝 잔광 던전 차원문. 마을을 가로질러 준비를 마치면 도착하는 출정 지점.' },

  // ── 광장 안 랜드마크 (깊이 정렬) ──
  { tex: 'fountain', x: 1005, y: 452, h: 190, layer: 'depth', why: '월드 가로 중앙 근처의 태양 분수. 광장의 시선 중심이자 만남의 장소.' },
  { tex: 'noticeBoard', x: 1715, y: 404, h: 120, layer: 'depth', action: 'quest', why: '공방과 차원문 사이 게시판. 던전 가기 직전 마지막으로 의뢰를 확인하는 자리.' },
  { tex: 'restaurant', x: 1375, y: 565, h: 176, layer: 'depth', action: 'restaurant', why: '분수 오른쪽의 빨간 지붕 식당.' },
  { tex: 'marketStall', x: 1740, y: 548, h: 150, layer: 'depth', action: 'market', why: '차원문 앞 행상 노점. 던전에서 돌아온 직후 전리품을 파는 귀환 동선.' },
  { tex: 'mailbox', x: 100, y: 410, h: 88, layer: 'depth', action: 'postbox', why: '마을 입구 우편함. 접속(입장) 직후 보상 우편을 확인하는 위치.' },

  // ── 반복 오브젝트: 가로등 (보행로 위 가장자리, 일정 간격 = 거리의 리듬) ──
  ...[370, 660, 1110, 1350, 1650].map<TownPropDef>((x) => ({ tex: 'lamp', x, y: 392, h: 150, layer: 'depth', why: '건물 사이 경계마다 가로등 — 상점 구획을 나누는 리듬.' })),

  // ── 반복 오브젝트: 가로수·덤불 (건물 사이 빈 벽을 메우는 녹지) ──
  { tex: 'tree', x: 385, y: B + 2, h: 220, layer: 'back', why: '길드와 대장간 사이 틈 — 대장간 연기·열기를 가리는 완충 녹지.' },
  { tex: 'tree', x: 1695, y: B + 2, h: 205, layer: 'back', flip: true, why: '여관과 차원문 사이 — 마을과 던전 입구의 경계.' },
  { tex: 'tree', x: 2100, y: B + 2, h: 230, layer: 'back', why: '차원문 오른쪽 숲 경계 — 마을 바깥(던전 쪽)으로 이어지는 느낌과 HUD 아래 여백.' },
  { tex: 'bush', x: 2030, y: B + 6, h: 60, layer: 'back', why: '차원문 옆 덤불 — 숲 경계 마감.' },
  { tex: 'bush', x: 640, y: B + 6, h: 56, layer: 'back', why: '대장간·잡화점 사이 벽 밑 덤불.' },
  { tex: 'bush', x: 1080, y: B + 6, h: 52, layer: 'back', flip: true, why: '분수 뒤 벽 밑 덤불 — 중앙 배경을 부드럽게.' },
  { tex: 'planter', x: 905, y: 396, h: 62, layer: 'depth', why: '잡화점 입구 화분.' },
  { tex: 'planter', x: 1105, y: 396, h: 62, layer: 'depth', flip: true, why: '공방 입구 화분 — 분수를 좌우 대칭으로 감쌈.' },

  // ── 반복 오브젝트: 근경 울타리·덤불 (화면 하단 프레이밍, 보행 구간 밖 y>590) ──
  ...[0, 1].flatMap<TownPropDef>((side) =>
    [0, 1, 2].map((i) => ({
      tex: 'fence' as const,
      x: side === 0 ? 70 + i * 150 : PLAZA_WORLD_WIDTH - 70 - i * 150,
      y: 640,
      h: 62,
      layer: 'front' as const,
      flip: side === 1,
      why: '좌우 끝 근경 울타리 — 광장 바깥 경계를 표시하고 중앙(분수) 시야는 비워 둠.',
    })),
  ),
  { tex: 'bush', x: 470, y: 648, h: 70, layer: 'front', why: '근경 덤불 — 울타리 끝을 자연스럽게 마감.' },
  { tex: 'bush', x: 1550, y: 648, h: 70, layer: 'front', flip: true, why: '근경 덤불(오른쪽 대칭).' },
];

/** NPC가 서 있는 기능 지점. 건물/소품 앞 보행선에 맞춤. */
export const NPC_POSTS = {
  guide: { x: 300, y: 430 },
  smith: { x: 600, y: 440 },
  grocer: { x: 860, y: 438 },
  tailor: { x: 1160, y: 440 },
  innkeeper: { x: 1580, y: 440 },
  peddler: { x: 1865, y: 540 },
  courier: { x: 150, y: 470 },
  commander: { x: 1780, y: 450 },
} as const;

/** Where people stand and walk. Feet stay inside `walk`. */
export interface PlaceMap {
  width: number;
  walk: { left: number; right: number; top: number; bottom: number };
  /** Arrivals spread around this point instead of standing inside each other. */
  arrival: { x: number; y: number; spreadX: number; spreadY: number };
}

export const TOWN_MAP: PlaceMap = {
  width: PLAZA_WORLD_WIDTH,
  walk: { left: 70, right: PLAZA_WORLD_WIDTH - 90, top: 390, bottom: 560 },
  arrival: { x: 610, y: 480, spreadX: 240, spreadY: 50 },
};
/** In front of the inn, for those who come out of it. */
export const INN_FRONT: PlaceMap['arrival'] = { x: 1480, y: 450, spreadX: 120, spreadY: 40 };

/** A room of the inn. The picture covers y -60..700; its wall meets the floor at y 380, like in the town. */
export const INN_ROOM_MAP: PlaceMap = {
  width: 1140,
  walk: { left: 60, right: 1080, top: 400, bottom: 560 },
  arrival: { x: 300, y: 470, spreadX: 160, spreadY: 60 },
};
export const INN_ROOM_PICTURE = { src: `${BASE}inn-room.jpg`, y: -60, height: 760 } as const;
export const INN_ROOM_DOOR = { x: 137, y: 380, width: 150, height: 250 } as const;
