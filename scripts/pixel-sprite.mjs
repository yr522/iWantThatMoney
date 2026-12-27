/** The pixel painter shared by the drawing scripts (`draw-ranch-animals.mjs`, `draw-dairy-kitchen.mjs`). */
export const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** A small picture built from shaded parts. Later parts lie in front; where they overlap the edge gets a darker line. */
export class Sprite {
  constructor(w, h) {
    Object.assign(this, { w, h, part: new Int16Array(w * h), tone: new Float32Array(w * h), ramps: [null] });
  }

  /** `inside(x, y)` returns null outside, else the surface direction [nx, ny] (-1..1), lit from the upper left. */
  stamp(ramp, inside, { shade = 0 } = {}) {
    const id = this.ramps.push(ramp) - 1;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const n = inside(x + 0.5, y + 0.5);
        if (!n) continue;
        const nz = Math.sqrt(Math.max(0, 1 - n[0] ** 2 - n[1] ** 2));
        this.part[y * this.w + x] = id;
        this.tone[y * this.w + x] = Math.max(0, Math.min(0.999, 0.46 - n[0] * 0.2 - n[1] * 0.44 + nz * 0.14 - shade));
      }
    }
    return id;
  }

  /** Paints a rectangle; `tone(x, y)` gives 0 (dark) to 1 (light) or null to leave the dot alone. */
  fill(ramp, x0, y0, w, h, tone = () => 0.5) {
    const id = this.ramps.push(ramp) - 1;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.h, y0 + h); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(this.w, x0 + w); x++) {
        const t = tone(x, y);
        if (t === null) continue;
        this.part[y * this.w + x] = id;
        this.tone[y * this.w + x] = Math.max(0, Math.min(0.999, t));
      }
    }
    return id;
  }

  oval(ramp, cx, cy, rx, ry, o = {}) {
    const [c, s] = [Math.cos(o.turn ?? 0), Math.sin(o.turn ?? 0)];
    return this.stamp(ramp, (x, y) => {
      const [dx, dy] = [x - cx, y - cy];
      const [a, b] = [(dx * c + dy * s) / rx, (-dx * s + dy * c) / ry];
      if (a * a + b * b > 1) return null;
      return [a * c - b * s, a * s + b * c];
    }, o);
  }

  /** A tapered stick from one point to another. */
  limb(ramp, x0, y0, x1, y1, r0, r1, o = {}) {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const len2 = dx * dx + dy * dy || 1;
    return this.stamp(ramp, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const r = r0 + (r1 - r0) * t;
      const [nx, ny] = [(x - x0 - dx * t) / r, (y - y0 - dy * t) / r];
      return nx * nx + ny * ny > 1 ? null : [nx * 0.85, ny * 0.85];
    }, o);
  }

  /** Recolours pixels of one part. */
  patch(id, ramp, where) {
    const to = this.ramps.push(ramp) - 1;
    for (let i = 0; i < this.part.length; i++) if (this.part[i] === id && where((i % this.w) + 0.5, Math.floor(i / this.w) + 0.5)) this.part[i] = to;
    (this.joined ??= []).push([id, to]);
  }

  dot(color, ...points) {
    const id = this.ramps.push([color]) - 1;
    (this.flat ??= new Set()).add(id);
    for (const [x, y] of points) this.part[Math.floor(y) * this.w + Math.floor(x)] = id;
  }

  pixels(outline) {
    const { w, h, part, tone, ramps } = this;
    const same = (a, b) => a === b || this.joined?.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    const out = Buffer.alloc(w * h * 4);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : part[y * w + x]);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const id = part[y * w + x];
        const near = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
        let color;
        if (!id) {
          if (!near.some((n) => n && !this.flat?.has(n))) continue;
          color = outline;
        } else {
          const ramp = ramps[id];
          let step = Math.floor(tone[y * w + x] * ramp.length);
          // The part in front keeps a dark rim against what is behind it, below and to the right of it.
          if (ramp.length > 1 && [near[1], near[3]].some((n) => n && n < id && !same(n, id) && !this.flat?.has(n))) step = 0;
          color = ramp[step];
        }
        out.set([...hex(color), 255], (y * w + x) * 4);
      }
    }
    return out;
  }
}
