export type Kind = 'slime' | 'goblin' | 'chief' | 'boar';
type Spawn = [Kind, number, number]; // x along the trail, z relative to its centre (metres)
export const stages: { name: string; start: number; end: number; spawns: Spawn[] }[] = [
  {
    name: '햇살이 드는 오솔길',
    start: 0,
    end: 23,
    spawns: [
      ['slime', 7, -1.7],
      ['slime', 9, 1.4],
      ['goblin', 12, -0.4],
      ['slime', 17, 1.7],
      ['goblin', 19, -1.4],
    ],
  },
  {
    name: '물안개 구름다리',
    start: 26,
    end: 50,
    spawns: [
      ['goblin', 31, -1],
      ['goblin', 33, 1],
      ['slime', 37, 0],
      ['goblin', 41, -1],
      ['slime', 44, 1],
      ['goblin', 46, -1.5],
    ],
  },
  {
    name: '잊힌 숲의 사당',
    start: 53,
    end: 79,
    spawns: [
      ['slime', 59, -2.4],
      ['slime', 60, 2.3],
      ['goblin', 63, -1.4],
      ['goblin', 64, 1.5],
      ['goblin', 70, -2.4],
      ['goblin', 71, 2.3],
      ['chief', 74, 0],
    ],
  },
  { name: '거목의 심장', start: 84, end: 105, spawns: [['boar', 97, 0]] },
];
export const smooth = (t: number) => {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
};
const span = (x: number, a: number, b: number) => smooth((x - a) / (b - a));
export const centre = (x: number) => -2 * span(x, 9, 26) + 4 * span(x, 46, 61) - 2 * span(x, 70, 84);
export const width = (x: number) => 3.7 - 1.6 * span(x, 22, 28) + 2.4 * span(x, 44, 53) + 1.8 * span(x, 78, 86);
export const elevation = (x: number) =>
  1.6 * span(x, 14, 28) -
  0.8 * Math.sin(Math.PI * span(x, 28, 44)) +
  2.1 * span(x, 49, 59) +
  1.2 * span(x, 75, 86);
export function statScale(count: number) {
  const extra = count - 1;
  return { hp: 1 + 0.75 * extra, atk: 1 + 0.1 * extra, def: 1 + 0.05 * extra };
}
