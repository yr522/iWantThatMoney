/**
 * What stands along an endless hunting road. Everything follows from the zone and the distance alone, so any stretch can
 * be made at any time, in any order, and party members see the same road. Things come in vignettes with open stretches
 * between them; single plants fill in where no vignette stands.
 */
import type { Band, HuntStage, ProfilePoint } from './stage';

/** Metres one vignette, or one open stretch, takes up. */
const BEAT = 11;
/** Stretch in which the single things are drawn lots for. */
export const CELL = 20;
/** Wider than any screen shows, to either side. */
const CELLS_KEPT = 24;

const BAND_Z: Record<Band, readonly [number, number]> = { back: [-32, -13], mid: [-12.5, -4.8], edge: [-4.2, -2.9], front: [2.9, 4.4], close: [6.4, 7.6] };

export interface Placed { k: string; x: number; y: number; z: number; /** Size next to the usual one. */ s: number; flip: boolean; shade: number; close?: boolean }

export function hash(seed: number, a: number, b: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(a | 0, 0x27d4eb2f) ^ Math.imul(b | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Smooth random number 0..1 along a line, a new one every `cell` metres. */
export function wave(seed: number, x: number, cell: number): number {
  const i = Math.floor(x / cell);
  const t = x / cell - i;
  const s = t * t * (3 - 2 * t);
  return hash(seed, i, 7) * (1 - s) + hash(seed, i + 1, 7) * s;
}

/** How hard it rains here, 0..1. Showers come and go along the way, the same for everyone. */
export const rainAt = (x: number): number => Math.min(1, Math.max(0, (wave(8, x, 45) - 0.42) * 6));

/** How wet the road is, 0..1: a little before the rain, and for a while after it. */
export const wetAt = (x: number): number => Math.min(1, Math.max(0, (Math.max(wave(8, x, 45), wave(8, x - 14, 45)) - 0.36) * 5));

/** Ground lower than this next to the water, or the road, holds nothing. */
const DEEP = 0.8;

/** Depths where the ground dips under the water and comes out again; `rows` run away from the road. */
export function banksOf(rows: number, z: (row: number) => number, y: (row: number) => number, level: number): [near: number, far: number] {
  const crossing = (r: number) => z(r) + ((z(r + 1) - z(r)) * (level - y(r))) / (y(r + 1) - y(r));
  let near = z(rows - 1);
  let far = near;
  for (let r = 0; r + 1 < rows; r++) {
    const [here, next] = [y(r) >= level, y(r + 1) >= level];
    if (here && !next && near === z(rows - 1)) near = crossing(r);
    if (!here && next) far = crossing(r);
  }
  return [near, far];
}

export class Roadside {
  private readonly highs = new Map<number, number>();
  private readonly cells = new Map<number, Placed[]>();

  constructor(
    private readonly stage: HuntStage,
    private readonly seed: number,
  ) {}

  /** How far the cross-section is pushed back here. Nothing near the road moves. */
  wander(x: number, z: number): number {
    const free = Math.min(1, Math.max(0, (-z - 3.2) / 4));
    return ((wave(this.seed + 1, x, 17) - 0.5) * 1.5 + (wave(this.seed + 2, x, 6) - 0.5) * 0.5) * this.stage.wander * free;
  }

  /** 1 where the land stands high, 0 where it has sunk. Always high around a landmark. */
  private high(x: number): number {
    const key = Math.round(x * 4);
    let h = this.highs.get(key);
    if (h !== undefined) return h;
    x = key / 4;
    const t = Math.min(1, Math.max(0, (wave(this.seed + 3, x, 26) - 0.15 - this.stage.sunk * 0.7) / 0.18));
    h = t * t * (3 - 2 * t);
    for (const [n, l] of this.stage.landmarks.entries()) {
      const near = Math.floor(x / l.every);
      for (const i of [near - 1, near, near + 1]) {
        const off = Math.abs(this.landmarkX(n, i) - x) - (this.stage.props[l.k].h * this.stage.props[l.k].aspect) / 2;
        h = Math.max(h, Math.min(1, Math.max(0, 1 - (off - 1.5) / 5)));
      }
    }
    if (this.stage.steps) h = Math.round(h * this.stage.steps) / this.stage.steps;
    if (this.highs.size > 4000) this.highs.clear();
    this.highs.set(key, h);
    return h;
  }

  private landmarkX(n: number, i: number): number {
    return (i + 0.25 + hash(this.seed, i, 100 + n) * 0.5) * this.stage.landmarks[n].every;
  }

  /** Height of a corner of the cross-section at `x`. */
  cornerY(p: ProfilePoint, index: number, x: number): number {
    const y = p.low === undefined ? p.y : p.low + (p.y - p.low) * this.high(x);
    return y + (p.rough ? (wave(this.seed + 20 + index, x, 5) - 0.5) * 2 * p.rough : 0);
  }

  heightAt(x: number, z: number): number {
    const { profile } = this.stage;
    const at = z + this.wander(x, z);
    if (at >= profile[0].z) return this.cornerY(profile[0], 0, x);
    for (let i = 1; i < profile.length; i++) {
      if (at < profile[i].z) continue;
      const [near, far] = [profile[i - 1], profile[i]];
      const t = (near.z - at) / (near.z - far.z);
      return this.cornerY(near, i - 1, x) * (1 - t) + this.cornerY(far, i, x) * t;
    }
    return this.cornerY(profile[profile.length - 1], profile.length - 1, x);
  }

  /** The vignette of a beat, or -1 for an open stretch. Never two open ones in a row, never the same thing twice in a row. */
  private pick(beat: number): number {
    const { vignettes, rest } = this.stage;
    const raw = (b: number) => {
      if (hash(this.seed, b, 11) < rest && hash(this.seed, b - 1, 11) >= rest) return -1;
      let left = hash(this.seed, b, 12) * vignettes.reduce((sum, v) => sum + v.weight, 0);
      return Math.max(0, vignettes.findIndex((v) => (left -= v.weight) < 0));
    };
    const now = raw(beat);
    if (now < 0 || vignettes.length < 3) return now;
    const taken = [raw(beat - 1), raw(beat - 2)];
    for (let i = 0; i < vignettes.length; i++) {
      const next = (now + i) % vignettes.length;
      if (!taken.includes(next)) return next;
    }
    return now;
  }

  private add(out: Placed[], k: string, x: number, z: number, s: number, flip: boolean, y = 0, close = false, always = false) {
    // Nobody stands on a cliff face: in front of it instead.
    if (this.heightAt(x, z - 0.4) - this.heightAt(x, z + 0.4) > 0.8) z += 0.9;
    let ground = this.heightAt(x, z);
    const { water, props } = this.stage;
    const floats = props[k]?.floats;
    const level = water && z < water.to && z > water.from ? water.y : 0;
    if (floats !== undefined) ground = Math.max(ground, level) + floats;
    else if (ground < level - DEEP && !always) return;
    out.push({ k, x, y: ground + y, z, s, flip, shade: 0.9 + hash(this.seed, Math.round(x * 100), 5) * 0.14, close });
  }

  /**
   * Everything on one stretch of CELL metres. Kept for a while: the road is laid out anew every few metres, and most of
   * it was there before.
   */
  cell(c: number): readonly Placed[] {
    let list = this.cells.get(c);
    if (!list) {
      list = this.between(c * CELL, (c + 1) * CELL);
      for (const old of this.cells.keys()) if (Math.abs(old - c) > CELLS_KEPT) this.cells.delete(old);
      this.cells.set(c, list);
    }
    return list;
  }

  /** Everything whose centre lies between two distances. */
  between(from: number, to: number): Placed[] {
    const { stage, seed } = this;
    const out: Placed[] = [];
    const taken: { x: number; z: number; r: number }[] = [];
    const width = (k: string, s: number) => (stage.props[k] ? stage.props[k].h * stage.props[k].aspect * s : 1);

    // Beats reach past the ends, so singles near an end keep clear of the same vignettes whatever stretch is asked for.
    for (let b = Math.floor((from - CELL * 2) / BEAT) - 1; b <= Math.ceil((to + CELL * 2) / BEAT) + 1; b++) {
      const v = stage.vignettes[this.pick(b)];
      if (!v) continue;
      const centre = (b + 0.5 + (hash(seed, b, 13) - 0.5) * 0.45) * BEAT;
      const mirror = hash(seed, b, 14) < 0.5 ? -1 : 1;
      v.items.forEach((it, i) => {
        const x = centre + it.dx * mirror + (hash(seed, b * 31 + i, 15) - 0.5) * 0.5;
        const s = (it.s ?? 1) * (0.92 + hash(seed, b * 31 + i, 16) * 0.16);
        taken.push({ x, z: it.z, r: width(it.k, s) / 2 });
        if (x >= from && x < to) this.add(out, it.k, x, it.z, s, (it.flip ?? false) !== mirror < 0, it.y);
      });
    }
    for (const [n, l] of stage.landmarks.entries()) {
      for (let i = Math.floor((from - CELL * 2) / l.every) - 1; i <= Math.ceil((to + CELL * 2) / l.every); i++) {
        const x = this.landmarkX(n, i);
        taken.push({ x, z: l.z, r: width(l.k, 1) / 2 });
        if (x >= from && x < to) this.add(out, l.k, x, l.z, 1, hash(seed, i, 140 + n) < 0.5, l.y, false, true);
      }
    }
    for (let c = Math.floor(from / CELL); c < Math.ceil(to / CELL); c++) {
      const here: { x: number; z: number; r: number }[] = [];
      stage.singles.forEach((single, n) => {
        const want = (single.per100m * CELL) / 100;
        const count = Math.floor(want) + (hash(seed, c, 200 + n) < want % 1 ? 1 : 0);
        const [z0, z1] = single.z ?? BAND_Z[single.band];
        for (let i = 0; i < count; i++) {
          const roll = (j: number) => hash(seed, c * 64 + i, 300 + n * 8 + j);
          const x = (c + (i + 0.1 + roll(0) * 0.8) / count) * CELL;
          const z = z0 + roll(1) * (z1 - z0);
          const s = 0.8 + roll(2) * 0.4;
          const r = width(single.k, s) / 2;
          const crowded = (t: { x: number; z: number; r: number }) => Math.abs(t.z - z) < 1.6 && Math.abs(t.x - x) < (t.r + r) * 0.72;
          if (single.band !== 'close' && (taken.some(crowded) || here.some(crowded))) continue;
          here.push({ x, z, r });
          if (x >= from && x < to) this.add(out, single.k, x, z, s, roll(3) < 0.5, 0, single.band === 'close');
        }
      });
    }
    return out;
  }

  /** Hills of the horizon between two distances. */
  ridges(index: number, from: number, to: number): { x: number; s: number; flip: boolean; dz: number }[] {
    const { every } = this.stage.ridges[index];
    const out = [];
    for (let i = Math.floor(from / every) - 1; i <= Math.ceil(to / every); i++) {
      const x = (i + 0.5 + (hash(this.seed, i, 400 + index) - 0.5) * 0.5) * every;
      if (x < from || x >= to) continue;
      out.push({ x, s: 0.8 + hash(this.seed, i, 420 + index) * 0.45, flip: hash(this.seed, i, 440 + index) < 0.5, dz: (hash(this.seed, i, 460 + index) - 0.5) * 5 });
    }
    return out;
  }
}
