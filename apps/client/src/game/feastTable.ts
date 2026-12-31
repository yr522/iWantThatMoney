import * as T from 'three';
import { type Cooking, type Step, TAU, GOLD } from './restaurantGame';

const flour = 0xffdf9a, milk = 0xfff4dc, yolk = 0xffaf17, wood = 0x98522a, clay = 0xc56a37, iron = 0x434050, red = 0xe7362c, leaf = 0x649339;
const pi = Math.PI, tint = (a: number, b: number, k: number) => new T.Color(a).lerp(new T.Color(b), Math.min(1, k)).getHex();

// Reuse four batches across recipes, including all grains, toasted spots and garnishes.
export class FeastTable {
  readonly group = new T.Group();
  private readonly pose = new T.Object3D();
  private readonly material = new T.MeshStandardMaterial({ roughness: .68, flatShading: true });
  private readonly batches = [new T.SphereGeometry(1, 16, 10), new T.CylinderGeometry(1, 1, 2, 40), new T.BoxGeometry(2, 2, 2), new T.TorusGeometry(1, .09, 8, 48).rotateX(pi / 2)].map(g => {
    const m = new T.InstancedMesh(g, this.material, 640);
    m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    this.group.add(m); return m;
  });
  dispose() { for (const m of this.batches) { m.geometry.dispose(); m.dispose() } this.material.dispose() }
  draw(s: Cooking, preview: boolean, t: number) {
    const [ball, disk, block, ring] = this.batches;
    for (const m of this.batches) m.count = 0;
    const put = (m: T.InstancedMesh, c: number, x: number, y: number, z: number, w: number, h: number, d = w, yaw = 0, tilt = 0, pitch = 0) => {
      const o = this.pose;
      o.position.set(x, y, z); o.scale.set(w, h, d); o.rotation.set(pitch, yaw, tilt); o.updateMatrix();
      if (m.count >= m.instanceMatrix.count) return;
      m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, new T.Color(c));
    };
    const done = preview || s.ready, p = done ? 'served' : s.phase, cake = s.dish === 'food_cake', pizza = s.dish === 'food_pizza';
    const heat = preview ? .73 : s.heat, rise = Math.min(1, heat / GOLD[0]), burn = preview ? 0 : s.burn;
    const brown = (c: number) => tint(c, 0x270e17, burn);
    const fraction = Math.min(1, s.count / s.target);
    const x = Math.max(-2.6, Math.min(2.6, s.cursor.x)), z = Math.max(-1.65, Math.min(1.65, s.cursor.z));
    const marks = (key: Step, n: number, r = 1.1) => preview ? Array.from({ length: n }, (_, i) => ({ x: r * Math.cos(TAU * i / n), z: r * Math.sin(TAU * i / n) })) :
      (s.strokes[key] ?? []).map(({ b }) => { const k = Math.max(1, Math.hypot(b.x, b.z) / 1.36); return { x: b.x / k, z: b.z / k } });
    const dish = (color = clay, height = .53) => {
      put(disk, color, 0, .22 + height / 2, 0, 1.57, height / 2);
      put(ring, color, 0, .22 + height, 0, 1.53, 1);
      put(ring, 0xffce80, 0, .08 + height, 0, 1.556, .25);
    };
    const fruit = (x: number, y: number, z: number, r: number) => {
      put(ball, 0xec2540, x, y, z, r, r * 1.23);
      for (let i = 0; i < 3; i++) {
        put(ball, leaf, x, y + r, z, r * 1.18, r * .2, r * .36, i * 1.04);
        put(ball, 0xffdf86, x + (i - 1) * r * .54, y + (i % 2 - .5) * r * .64, z + r * .87, .017, .03);
      }
    };
    const cap = (x: number, y: number, z: number, r: number) => {
      put(disk, milk, x, y, z, r * .37, r * .45);
      put(ball, s.picks.mushroom === 'milk_cap' ? 0xf2deba : 0x9b552e, x, y + r * .4, z, r, r * .61);
    };
    const utensil = (c: number, h: number) => {
      put(disk, c, x, h + .67, z, .076, .73, .076, 0, -.28, .3);
    };
    const roast = (y: number) => {
      for (let i = 1; i <= 43; i++) {
        const a = i * 2.4, r = .2 + 1.13 * Math.sqrt(i / 44);
        put(ball, brown(i % 3 ? 0xd97b29 : 0x993e15), r * Math.sin(a), y, r * Math.cos(a), (.05 + i % 4 * .023) * rise, .024, .07 * rise, a);
      }
    };
    let top = .6;
    if (s.heating && p !== 'roast') {
      put(disk, iron, 0, .09, 0, 1.58, .095);
      for (let j = 0; j < 22; j++) {
        const a = j * TAU / 22;
        put(ball, j % 3 ? 0xff6522 : 0xffb52d, Math.sin(a) * 1.48, .17, Math.cos(a) * 1.48, .135, .21 + .085 * Math.sin(7 * t + j));
      }
    }
    if (p === 'egg' || p === 'eggs' || p === 'whisk' || p === 'cream' || p === 'milk' && s.dish === 'food_omelet') {
      dish();
      const white = p === 'cream', blend = p === 'whisk' ? fraction : 0;
      put(disk, white ? milk : tint(flour, yolk, blend * .7), 0, .74, 0, 1.41, .025);
      if (white || p === 'whisk') {
        for (let i = 0; i < 32; i++)put(ball, white ? milk : flour, Math.sin(i * 2.4) * Math.sqrt(i) * .23, .76, Math.cos(i * 2.4) * Math.sqrt(i) * .23, .21, .02 + fraction * (white ? .24 : .05));
        utensil(wood, .78);
        for (let j = -3; j <= 3; j++)put(disk, 0xbb8948, x + j * .045, .99, z, .023, .4, .023, 0, j * .14, .31);
      } else for (let i = 0; i < (p === 'egg' ? 1 : 2); i++) {
        if (i < s.count || p === 'milk') put(ball, yolk, i ? -.55 : .43, .79, 0, .37, .23);
        else put(ball, 0xffdea8, i ? -.55 : .43, 1, 0, .36, .38, .51);
      }
    } else if (p === 'roll' || p === 'noodle') {
      const f = p === 'roll' ? fraction : 1;
      put(ball, flour, 0, .33, 0, .85 + .81 * f, .59 - .42 * f, .84 + .61 * f);
      if (p === 'roll') put(disk, wood, 0, 1.14 - f * .45, z, .22, 1.6, .22, 0, pi / 2);
      if (p === 'roll') put(disk, 0x743716, 0, 1.14 - f * .45, z, .08, 2.1, .08, 0, pi / 2);
      if (p === 'noodle') for (const m of marks('noodle', 0)) put(block, wood, m.x, .5, 0, .014, .01, Math.sqrt(2.2 - m.x * m.x) * .93);
    } else if (p === 'tomatoes' || p === 'berries' || p === 'caps' || p === 'potatoes') {
      const count = p === 'berries' ? 3 : 2;
      for (let j = 0; j < count; j++) {
        const i = j - (count - 1) / 2;
        const cx = i * (count === 2 ? 1.12 : .88);
        const cuts = (s.strokes[p] ?? []).filter(({ a, b }) => Math.abs((a.x + b.x) / 2 - cx) < .53);
        if (cuts.length) {
          const n = Math.min(10, cuts.length + 1);
          for (let k = 0; k < n; k++) {
            const px = cx + (k - (n - 1) / 2) * .95 / n;
            const skin = p === 'berries' || p === 'tomatoes' ? red : p === 'caps' && s.picks.mushroom === 'milk_cap' ? milk : wood;
            put(ball, skin, px, .58, 0, .44 / n, .38, .47);
            put(ball, p === 'berries' ? 0xffab99 : p === 'tomatoes' ? 0xff7351 : flour, px, .68, .024, .4 / n, .32, .39);
          }
          continue;
        }
        if (p === 'berries') fruit(i * .88, .56, 0, .35);
        if (p === 'caps') cap(cx, .41, 0, .45);
        if (p === 'tomatoes') put(ball, red, cx, .61, 0, .47, .45);
        if (p === 'potatoes') put(ball, 0xc48948, cx, .57, 0, .43, .38, .68);
      }

    } else if (p === 'crush') {
      dish(0x746561);
      put(disk, red, 0, .78, 0, 1.38, .05);
      for (let j = 0; j < 12; j++)put(ball, red, Math.sin(j * 2.4), .85, Math.cos(j * 2.4), .29, .035 + .24 * (1 - fraction));
      put(disk, wood, x, 1.52 - s.pulse * .39, z, .185, .62);
    } else if (pizza) {
      const base = brown(tint(flour, 0xc66b24, rise));
      put(disk, base, 0, .34, 0, 1.6, .13);
      put(ring, base, 0, .445, 0, 1.5, 1 + rise * .65);
      if (p !== 'spread') {
        put(disk, brown(0xba391b), 0, .465, 0, 1.41, .029);
        if (rise > 0) put(disk, brown(0xffb943), 0, .499, 0, 1.29, .04 * rise);
      }
      for (const m of marks('spread', 18, .92)) put(ball, brown(0xc62b14), m.x * .83, .478, m.z * .83, .48, .04);
      if (preview) put(disk, red, 0, .47, 0, 1.27, .04);
      for (const m of marks('grate', 20, .78)) {
        for (let j = 0; j < 5; j++)put(ball, brown(tint(milk, 0xffc34f, rise)), m.x * .8 + .19 * Math.cos(j * 2.4), .55, m.z * .8 + .19 * Math.sin(j * 2.4), .12 + rise * .22, .036, .045 + rise * .18, j);
      }
      if (preview) put(disk, 0xffd15a, 0, .54, 0, .61, .048);
      if (rise) {
        roast(.595);
        for (let j = 0; j < 12; j++) {
          const a = j * 2.4, r = j % 2 ? .63 : 1.12;
          put(ball, brown(j % 3 === 0 ? leaf : 0xe14022), r * Math.sin(a), .614, r * Math.cos(a), .17, .03, j % 3 === 0 ? .057 : .14, a);
        }
      }
      for (const { a, b } of s.strokes.slice ?? []) {
        const yaw = Math.atan2(b.x - a.x, b.z - a.z), off = Math.max(-1.55, Math.min(1.55, a.x * Math.cos(yaw) - a.z * Math.sin(yaw)));
        put(block, 0x682313, off * Math.cos(yaw), .63, -off * Math.sin(yaw), .019, .016, Math.sqrt(2.56 - off * off), yaw);
      }
      if (p === 'spread') { utensil(wood, .65); put(ball, wood, x, .68, z, .24, .11) }
    } else if (cake) {
      const frosted = p !== 'roast' && p !== 'mould';
      if (!frosted) dish(iron, .42);
      const height = p === 'mould' ? fraction * .46 : .5 + rise * .42;
      put(disk, brown(tint(flour, 0xc67529, rise)), 0, .23 + height / 2, 0, 1.4, height / 2 + .01);
      top = .23 + height;
      if (frosted) {
        put(disk, 0xed4654, 0, .68, 0, 1.407, .042);
        put(disk, milk, 0, .75, 0, 1.41, .036);
        put(disk, milk, 0, top, 0, p === 'ice' ? .3 + fraction * 1.13 : 1.43, .073);
        if (p === 'ice') { utensil(wood, top); put(block, wood, x, top + .11, z, .38, .034, .14) }
        if (p !== 'ice') for (let i = 0; i < 32; i++) {
          const a = i * TAU / 32;
          put(ball, 0xffedd5, Math.sin(a) * 1.335, top - .04, Math.cos(a) * 1.335, .133, .125 + .046 * Math.sin(i * 4));
        }
        for (const a of marks('pipe', 14)) for (let j = 0; j < 4; j++)
          put(ball, 0xfffefd, a.x + .028 * Math.sin(j * 2), top + .09 + j * .073, a.z, .205 - j * .04, .091);
        if (done || p === 'decorate') for (const [i, m] of marks('decorate', 7, .75).entries()) {
          const berries = s.strokes.berries ?? [];
          if (!berries.length) fruit(m.x, top + .31, m.z, .245);
          else {
            const { a, b } = berries[i % berries.length];
            const yaw = Math.atan2(b.x - a.x, b.z - a.z);
            put(ball, red, m.x, top + .16, m.z, .21, .08, .29, yaw);
            put(ball, 0xff8e82, m.x, top + .193, m.z, .163, .06, .233, yaw);
            put(ball, 0xffdfbd, m.x, top + .23, m.z, .058, .034, .148, yaw);
            put(ball, leaf, m.x + .21 * Math.sin(yaw), top + .23, m.z + .21 * Math.cos(yaw), .118, .048, .06, yaw);
          }
        }
        if (p === 'pipe') { put(ball, 0xf4d295, x, top + .83, z, .32, .52); put(disk, 0x907553, x, top + .36, z, .062, .17) }
      }
    } else if (s.dish === 'food_gratin') {
      dish(0x9e492d, .59);
      put(disk, brown(p === 'milk' ? milk : 0xffbf57), 0, .76, 0, 1.48, .052);
      for (const [i, m] of marks('layer', 11).entries()) {
        if (i % 2) cap(m.x * .81, .88, m.z * .81, .32);
        else put(disk, brown(flour), m.x * .8, .85, m.z * .8, .47, .059, .38, i);
      }
      for (const m of marks('grate', 12, .61)) put(ball, brown(tint(milk, yolk, rise)), m.x * .89, 1, m.z * .89, .31, .06, .23);
      roast(1.061); top = 1.1;
    } else if (s.dish === 'food_omelet') {
      dish(done ? milk : iron, .13);
      if (!done) put(block, wood, 2.05, .38, 0, .65, .08, .13);
      if (p === 'melt') put(block, flour, x, .52, z, .31, .15 * (1.05 - fraction), .21);
      const fold = done ? 1 : p === 'fold' ? fraction : 0;
      const color = brown(tint(yolk, 0xffc23b, rise));
      put(ball, p === 'melt' ? flour : color, 0, .42, 0, p === 'pan' ? .12 + fraction * 1.31 : 1.43, .06 + .17 * rise + .28 * fold, 1.39 - fold * .65);
      if (fold) {
        put(ball, brown(0xd4751e), 0, .54, .48, 1.18, .117, .28);
        put(ball, color, 0, .658, .28, 1.29, .233, .425);
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4, u = Math.sin(a) * 1.03, v = Math.cos(a) * .42;
          put(ball, brown(0xd8852b), u, .42 + .51 * Math.sqrt(Math.max(0, 1 - (u / 1.43) ** 2 - (v / .74) ** 2)), v, .064, .019, .044);
        }
      }
      if (fold) for (let i = 0; i < 9; i++)put(ball, i % 2 ? leaf : 0x347231, Math.cos(i) * .34, .93, Math.sin(3 * i) * .14, .09, .025, .04, i);
      if (p === 'fold') { put(block, wood, x, .61, z, .33, .034, .52); utensil(wood, .61) }
    } else {
      const boiling = p === 'boil', wound = done ? 1 : p === 'twirl' ? fraction : 0;
      dish(done ? milk : boiling ? clay : iron, boiling ? .85 : done ? .13 : .4);
      const y = boiling ? 1.06 : done ? .41 : .65;
      put(disk, boiling ? 0x9cc4ca : milk, 0, y, 0, 1.43, .04);
      const cuts = marks('noodle', 8).map(m => m.x).sort((a, b) => a - b);
      for (let i = 0; i <= cuts.length; i++) {
        const w = Math.min(.114, Math.max(.044, ((cuts[i] ?? 1.5) - (cuts[i - 1] ?? -1.5)) * .27));
        put(ring, i % 2 ? flour : 0xffcc65, Math.sin(i * 2.4) * (.4 - .25 * wound), y + .1 + i * .047 * (1 + wound) * Math.min(1, 9 / (cuts.length + 1)), Math.cos(i * 2.4) * .21, .84 - .24 * wound, w * 11, .59, i * 1.3 + wound * 3, .16);
      }
      if (p === 'grate' || p === 'mix') for (const m of marks('grate', 0)) {
        put(block, 0xffce6c, m.x, .99, m.z, .09, .032, .045, m.x * 4);
      }
      if (boiling && s.heating) for (let i = 0; i < 22; i++)put(ball, milk, Math.sin(i * 2.4) * 1.21, y + .08 + .1 * Math.sin(t * 5 + i), Math.cos(i * 2.4) * 1.21, .07, .06);
      if (p === 'mix' || p === 'twirl') {
        utensil(wood, .9);
        if (p === 'twirl') for (let i = -1; i < 2; i++)put(block, wood, x + .145 + i * .055, .87, z - .17, .018, .18, .028, 0, -.24);
        else put(ball, wood, x, .9, z, .21, .085, .28);
      }
      if (done) {
        put(ball, 0xffebbf, 0, .53, 0, 1.15, .21, 1.08);
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4;
          put(ring, i % 2 ? 0xf6b955 : 0xffde83, Math.cos(a) * .28, .72 + i * .038, Math.sin(a) * .19, .93 - i * .023, .76, .51, a, .135);
          put(ball, i % 3 ? leaf : wood, Math.sin(a) * .76, 1.15 + .09 * Math.sin(i), Math.cos(a) * .48, .044, .027, .064, a);
        }
      }
      if (done) for (let i = 0; i < 4; i++)put(ball, leaf, Math.cos(i * 1.6) * .13, 1.38, Math.sin(i * 1.6) * .13, .26, .046, .11, i * 1.6);
    }

    if (!done && s.tipping) {
      const over = s.guide && Math.hypot(x, z) < 1.5;
      const u = s.guide ? x : -2.25 * (1 - s.pulse), v = s.guide ? z : 0, tilt = over ? -1.12 : -s.pulse;
      if (p === 'milk') put(ring, 0x934722, u - .49, 1.47, v, .28, .95, .25, 0, 0, pi / 2);
      if (p === 'milk') put(ball, clay, u, 1.47, v, .51, .59, .51, 0, tilt);
      else {
        put(ball, clay, u, 1.47, v, .67, .33, .67, 0, tilt);
        put(ring, 0xe99857, u - .15 * Math.sin(tilt), 1.47 + .15 * Math.cos(tilt), v, .61, .8, .61, 0, tilt);
        put(disk, p === 'pan' ? yolk : flour, u - .29 * Math.sin(tilt), 1.47 + .29 * Math.cos(tilt), v, .54, .039, .54, 0, tilt);
      }
      if (p === 'milk') put(disk, 0x904329, u - .5 * Math.sin(tilt), 1.47 + .5 * Math.cos(tilt), v, .32, .14, .32, 0, tilt);
      if (over || s.pulse > 0) put(disk, p === 'milk' ? milk : yolk, u + .56, 1.16, v, .062, .63);
    }
    if (p === 'grate') {
      put(block, 0x9c9488, x, 1.27, z, .39, .045, .67, 0, 0, -.36);
      for (let i = -2; i <= 2; i++)for (let j = -1; j <= 1; j++)put(block, iron, x + j * .21, 1.33 + i * .073, z + i * .19, .059, .022, .05);
      put(block, flour, x, 1.54, z + s.pulse * .32, .24, .18, .24);
    }
    if (!done && s.slicingMeal) {
      const q = s.guide, yaw = q ? Math.atan2(x - q.a.x, z - q.a.z) : 0;
      put(block, 0xe7eafa, x, 1.18 - s.pulse * .27, z, .033, .15, .64, yaw);
      put(block, wood, x + .89 * Math.sin(yaw), 1.25 - s.pulse * .27, z + .89 * Math.cos(yaw), .065, .08, .34, yaw);
    }
    for (const m of this.batches) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
