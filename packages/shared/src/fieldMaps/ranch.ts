import type { FieldLayoutDef } from '../fieldLayout.js';

/**
 * The shared ranch (docs/35-ranch-design.md §4-1). Coordinates are metres; the floor's centre is the world origin, so
 * layout and world coordinates are the same here. The server and the scene read the same areas from `RANCH_AREA`.
 */
export const RANCH_AREA = {
  /** Inside of the fence. Animals never leave it; the gather button works only in here. */
  pen: { x0: -28, z0: -8, x1: 28, z1: 22 },
  troughs: {
    veggies: { x: -14, z: 6 },
    hay: { x: 14, z: 6 },
  },
  /** Where animals stand to eat: the half axes of the innermost ring around a trough, clear of its block. */
  seats: { rx: 4.4, rz: 2.3 },
  /** How far around its own trough an animal roams (half axes). */
  home: { rx: 11, rz: 8.5 },
  /** Things standing in the pen that animals walk around. */
  blocks: [
    { x: -14, z: 6, rx: 2.9, rz: 1.5 },
    { x: 14, z: 6, rx: 2.9, rz: 1.5 },
    { x: 0, z: 15.5, rx: 4.7, rz: 3 },
  ],
  /** Where feed sacks are picked up: in front of the barn doors. */
  storage: { x: 27, z: -20 },
  /** The ranch hand who sells animals and buys produce. */
  keeper: { x: -13, z: -23.4 },
  /** New animals come in through the north gate. */
  gate: { x: 0, z: -6.4 },
  /** The milk cans beside the feed store, where cheese and butter are made. */
  dairy: { x: 21, z: -20.5 },
} as const;

/** The two feed troughs in metres. The scene builds them in 3D; they fit inside their `blocks`, so animals never clip them. */
export const RANCH_TROUGH_SIZE = { w: 4.2, d: 1.8, h: 0.76 } as const;

const troughBox = (id: string, at: { x: number; z: number }) =>
  ({ id, x: at.x, z: at.z, halfX: RANCH_TROUGH_SIZE.w / 2, halfZ: RANCH_TROUGH_SIZE.d / 2 });

export const RANCH_LAYOUT: FieldLayoutDef = {
  floors: [
    {
      // 구름보다 높은 고원의 목초지. 바람이 늘 불어 구름 그림자가 초원을 빠르게 훑고, 북쪽 돌계단 위 마당에서 울타리 안을 한눈에 내려다본다.
      // 농장의 금빛 마을과 달리 차고 맑은 하늘빛에 짙은 초록, 이끼 낀 바위벽과 침엽수가 둘레를 막는다.
      id: 'f1', name: '구름마루 목장', originX: 0, originZ: 0, w: 116, d: 84, wall: 'mossy_rock', ground: 'grass',
      wildPetZones: [
        { id: 'ranch_f1_1', x0: -20, z0: -14, x1: -16, z1: -10, species: ['collie', 'corgi'], secondChance: 0.15, maxCount: 1, spawnChance: 0.15 },
        { id: 'ranch_f1_2', x0: 20, z0: 2, x1: 24, z1: 6, species: ['collie', 'corgi'], secondChance: 0.15, maxCount: 1, spawnChance: 0.15 },
        { id: 'ranch_f1_3', x0: 4, z0: 26, x1: 8, z1: 30, species: ['collie', 'corgi'], secondChance: 0.15, maxCount: 1, spawnChance: 0.15 },
      ],
      mood: { sky: '#8FCBF2', fog: '#DDEFFA', ambient: '#A9C3D6', key: '#FFF4D2', keyStrength: 0.94 },
      carve: [
        { t: 'rect', x0: -22, z0: -34, x1: 12, z1: -17, tile: 'grass' },
        { t: 'rect', x0: -10, z0: -18, x1: 2, z1: -11, tile: 'dirt_road' },
        { t: 'rect', x0: 11, z0: -27, x1: 18, z1: -20, tile: 'dirt_road' },
        { t: 'rect', x0: 16, z0: -32, x1: 40, z1: -11, tile: 'grass' },
        { t: 'rect', x0: -34, z0: -15, x1: 40, z1: -8, tile: 'grass' },
        { t: 'rect', x0: -28, z0: -9, x1: 28, z1: 22, tile: 'grass' },
        { t: 'rect', x0: 27, z0: -12, x1: 41, z1: 28, tile: 'grass' },
        { t: 'rect', x0: -38, z0: 21, x1: 40, z1: 30, tile: 'flower_grass' },
        { t: 'rect', x0: -40, z0: -15, x1: -27, z1: 30, tile: 'flower_grass' },
        { t: 'ellipse', x: -45, z: 6, rx: 9, rz: 15, tile: 'flower_grass' },
        { t: 'ellipse', x: 38, z: 14, rx: 8, rz: 9, tile: 'flower_grass' },
        { t: 'ellipse', x: 6, z: 30, rx: 12, rz: 5, tile: 'flower_grass' },
      ],
      paint: [
        // The upper yard and the way down.
        { t: 'ellipse', x: -4, z: -26, rx: 8, rz: 5.5, tile: 'cobble' },
        { t: 'rect', x0: -7, z0: -24, x1: -1, z1: -12, tile: 'cobble' },
        { t: 'rect', x0: -17, z0: -25, x1: -8, z1: -21, tile: 'cobble' },
        { t: 'path', pts: [[2, -25], [12, -24], [18, -23], [24, -19]], w: 3.4, tile: 'dirt_road' },
        // Barn yard and the lane that feeds both gates.
        { t: 'ellipse', x: 27, z: -19, rx: 9, rz: 5, tile: 'dirt_road' },
        { t: 'path', pts: [[25, -17], [18, -12], [8, -10.5], [-4, -11], [-24, -11]], w: 3, tile: 'dirt_road' },
        { t: 'path', pts: [[30, -17], [33, -9], [33, 0], [31, 5], [26, 5]], w: 3, tile: 'dirt_road' },
        // Trodden grass inside: gate to troughs, bare earth around each trough.
        { t: 'path', pts: [[0, -10], [0, -5], [-6, 1], [-14, 6]], w: 2.6, tile: 'dirt_road' },
        { t: 'path', pts: [[0, -5], [6, 1], [14, 6]], w: 2.6, tile: 'dirt_road' },
        { t: 'path', pts: [[28, 5], [21, 5.5], [14, 6]], w: 2.4, tile: 'dirt_road' },
        { t: 'path', pts: [[-30.5, 5], [-26, 5], [-20, 5.5], [-14, 6]], w: 2.4, tile: 'dirt_road' },
        { t: 'ellipse', x: -14, z: 6.8, rx: 7, rz: 3.8, tile: 'dirt' },
        { t: 'ellipse', x: 14, z: 6.8, rx: 7, rz: 3.8, tile: 'dirt' },
        { t: 'ellipse', x: 0, z: 15.5, rx: 5.4, rz: 3.4, tile: 'pebble' },
        { t: 'ellipse', x: -22, z: 17, rx: 4.5, rz: 3, tile: 'flower_grass' },
        { t: 'ellipse', x: 22, z: 17.5, rx: 4, rz: 2.6, tile: 'flower_grass' },
        { t: 'ellipse', x: 21, z: -4, rx: 5, rz: 2.2, tile: 'flower_grass' },
        { t: 'ellipse', x: -21, z: -3.6, rx: 5.5, rz: 2.4, tile: 'flower_grass' },
        // Around the outside.
        { t: 'path', pts: [[-24, -11], [-30.5, -8], [-30.5, 4], [-37, 4], [-44, 5]], w: 2.6, tile: 'dirt_road' },
        { t: 'path', pts: [[-30.5, 4], [-30, 20], [-22, 25.5], [6, 26.5], [28, 25.5], [33, 18], [32, 5]], w: 2.4, tile: 'dirt_road' },
      ],
      walls: [
        { t: 'rect', x0: -58, z0: 24, x1: 58, z1: 42, tile: 'forest' },
        { t: 'rect', x0: 38, z0: -10, x1: 58, z1: 42, tile: 'forest' },
      ],
      water: [
        { t: 'path', pts: [[-36, -42], [-35.5, -22], [-35, -12], [-34, 2], [-35, 14], [-34.5, 26], [-36, 42]], w: 3.4, waterY: -0.4 },
        { t: 'ellipse', x: 0, z: 15.5, rx: 4, rz: 2.4, waterY: -0.3 },
      ],
      platforms: [
        { id: 'yard', x0: -22, z0: -34, x1: 12, z1: -17, y: 1.6 },
        { id: 'knoll', x0: -56, z0: -4, x1: -45, z1: 16, y: 1.4 },
      ],
      ramps: [
        { id: 'yardSouth', x0: -7, z0: -17, x1: -1, z1: -12, fromY: 1.6, toY: 0, axis: 'z' },
        { id: 'yardEast', x0: 12, z0: -26, x1: 17, z1: -21, fromY: 1.6, toY: 0, axis: 'x' },
        { id: 'knollRamp', x0: -45, z0: 3, x1: -40, z1: 7, fromY: 1.4, toY: 0, axis: 'x' },
      ],
      bridges: [
        { id: 'knollBridge', x0: -37, z0: 2, x1: -32, z1: 6, axis: 'x' },
      ],
      fences: [
        { x0: -28, z0: -8, x1: -2.5, z1: -8 },
        { x0: 2.5, z0: -8, x1: 28, z1: -8 },
        { x0: -28, z0: 22, x1: 28, z1: 22 },
        { x0: -28, z0: -8, x1: -28, z1: 2.5 },
        { x0: -28, z0: 7.5, x1: -28, z1: 22 },
        { x0: 28, z0: -8, x1: 28, z1: 2.5 },
        { x0: 28, z0: 7.5, x1: 28, z1: 22 },
      ],
      props: [
        // The troughs are built in 3D by the scene (ranchTroughs.ts); `boxes` below makes them solid.
        { k: 'sack_veggies', x: 25.2, z: -20.4 },
        { k: 'sack_hay', x: 28.9, z: -20.4 },
        { k: 'barn', x: 27, z: -23 },
        { k: 'silo', x: 33.5, z: -23.5 },
        { k: 'stall', x: -14.5, z: -25 },
        { k: 'bell', x: 4.5, z: -29 },
        { k: 'sign', x: 0.5, z: -19 },
        { k: 'sign', x: -30, z: -12.5, flip: true },
        { k: 'sign', x: 34.5, z: 3 },
        { k: 'cans', x: -18.5, z: -24.5 },
        { k: 'cans', x: 21, z: -20.5, flip: true },
        { k: 'cans', x: 36, z: -14 },
        { k: 'crates', x: -10, z: -26.5 },
        { k: 'crates', x: 21.5, z: -24.5 },
        { k: 'crates', x: 36.5, z: -19, flip: true },
        { k: 'bales', x: 32.5, z: -18 },
        { k: 'bales', x: 20, z: -28 },
        { k: 'bales', x: 37, z: -8.5, flip: true },
        { k: 'bales', x: 35.5, z: 12 },
        { k: 'bales', x: -18, z: 27.5, flip: true },
        { k: 'barrow', x: 17, z: -16 },
        { k: 'barrow', x: -25, z: -13, flip: true },
        { k: 'barrow', x: 31, z: 24.5 },
        { k: 'lantern', x: -8, z: -18.6 },
        { k: 'lantern', x: 3.4, z: -9 },
        { k: 'lantern', x: -3.4, z: -9, flip: true },
        { k: 'lantern', x: 29.4, z: 1.6 },
        { k: 'lantern', x: 29.4, z: 8.4, flip: true },
        { k: 'lantern', x: 19, z: -19 },
        { k: 'lantern', x: -31.6, z: 1.4 },
        { k: 'bench', x: -17, z: -19.2 },
        { k: 'bench', x: 7, z: -20 },
        { k: 'bench', x: -50, z: 1 },
        { k: 'bench', x: -8, z: 28 },
        { k: 'hives', x: -51, z: 9 },
        { k: 'hives', x: -48, z: 12.5, flip: true },
        { k: 'hives', x: 38, z: 19 },
        { k: 'line', x: 7.5, z: -31 },
        { k: 'line', x: 36, z: 7.5, flip: true },
        { k: 'boulder', x: -39, z: -11 },
        { k: 'boulder', x: 14, z: -13.4 },
        { k: 'boulder', x: 38.5, z: 24 },
        { k: 'boulder', x: -30, z: 27.5, flip: true },
        { k: 'flowers', x: -20, z: -31.5 },
        { k: 'flowers', x: 9.5, z: -26, flip: true },
        { k: 'flowers', x: -20.5, z: -20.5 },
        { k: 'flowers', x: -30, z: 10 },
        { k: 'flowers', x: -38.5, z: 11, flip: true },
        { k: 'flowers', x: -47, z: -5 },
        { k: 'flowers', x: -42, z: 15 },
        { k: 'flowers', x: -53, z: 5, flip: true },
        { k: 'flowers', x: 12, z: 31 },
        { k: 'flowers', x: 1, z: 32, flip: true },
        { k: 'flowers', x: 22, z: 28 },
        { k: 'flowers', x: 42, z: 13 },
        { k: 'flowers', x: 31, z: 14, flip: true },
        { k: 'flowers', x: -38.5, z: 25 },
        { k: 'flowers', x: 39, z: -3 },
        { k: 'flowers', x: 5.2, z: 18.4 },
        { k: 'flowers', x: -5.2, z: 13, flip: true },
      ],
      boxes: [
        troughBox('trough_veggies', RANCH_AREA.troughs.veggies),
        troughBox('trough_hay', RANCH_AREA.troughs.hay),
      ],
      lights: [
        { x: -4, z: -30, y: 3.6, color: '#FFEFC0', r: 9, i: 0.7 },
        { x: -14, z: -23, y: 2.4, color: '#FFD9A0', r: 6, i: 0.5 },
        { x: 27, z: -20, y: 2.6, color: '#FFB65C', r: 7, i: 0.8, flicker: true },
        { x: -8, z: -18.6, y: 3.2, color: '#FFB65C', r: 5, i: 0.55, flicker: true },
        { x: 19, z: -19, y: 1.7, color: '#FFB65C', r: 5, i: 0.55, flicker: true },
        { x: 3.4, z: -9, y: 1.7, color: '#FFB65C', r: 4.5, i: 0.5, flicker: true },
        { x: -3.4, z: -9, y: 1.7, color: '#FFB65C', r: 4.5, i: 0.5, flicker: true },
        { x: 29.4, z: 1.6, y: 1.7, color: '#FFB65C', r: 4.5, i: 0.5, flicker: true },
        { x: 29.4, z: 8.4, y: 1.7, color: '#FFB65C', r: 4.5, i: 0.5, flicker: true },
        { x: 0, z: 15.5, y: 0.8, color: '#9FE4FF', r: 7, i: 0.5 },
        { x: -34.5, z: 4, y: 0.9, color: '#9FE4FF', r: 7, i: 0.5 },
        { x: -34.5, z: 20, y: 0.9, color: '#9FE4FF', r: 7, i: 0.4 },
        { x: -48, z: 6, y: 3, color: '#FFF3C4', r: 9, i: 0.45 },
        { x: 38, z: 15, y: 3, color: '#FFF3C4', r: 8, i: 0.4 },
      ],
      particles: ['pollen', 'butterfly', 'dandelion', 'mist'],
    },
  ],
  spawn: { floor: 'f1', x: -4, z: -26.5 },
  exit: { floor: 'f1', x: -4, z: -32.5 },
  warps: [],
  propKinds: [
    { k: 'sack_veggies', h: 1.15, aspect: 0.75, solid: true },
    { k: 'sack_hay', h: 1.15, aspect: 0.75, solid: true },
    { k: 'barn', h: 6.4, aspect: 1.084, solid: true },
    { k: 'stall', h: 3.1, aspect: 1.237, solid: true },
    { k: 'silo', h: 7.2, aspect: 0.463, solid: true },
    { k: 'bell', h: 5, aspect: 0.756, solid: true },
    { k: 'sign', h: 1.9, aspect: 0.492, solid: true },
    { k: 'bales', h: 1.5, aspect: 1.594, solid: true },
    { k: 'cans', h: 1.1, aspect: 1.257, solid: true },
    { k: 'barrow', h: 1.3, aspect: 1.181, solid: true },
    { k: 'lantern', h: 2.1, aspect: 0.41, solid: true, glow: true },
    { k: 'hives', h: 1.6, aspect: 1.529, solid: true },
    { k: 'bench', h: 1, aspect: 2.109, solid: true },
    { k: 'flowers', h: 1, aspect: 1.25 },
    { k: 'line', h: 2.2, aspect: 1.404, solid: true },
    { k: 'crates', h: 1.2, aspect: 1.208, solid: true },
    { k: 'boulder', h: 1.3, aspect: 1.759, solid: true },
  ],
};
