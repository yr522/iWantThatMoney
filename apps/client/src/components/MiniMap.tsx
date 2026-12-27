import React, { useEffect, useRef, useState } from 'react';
import { minimapWindow, type MinimapBase, type MinimapInk, type MinimapMark, type MinimapView } from '../game/minimap';

interface Props {
  /** Asked again and again; null while the place is still being built. */
  getView: () => MinimapView | null;
  className?: string;
}

const REDRAW_MS = 100;
/** Pixels per grain of the stored ground picture: enough to stay sharp in the close view. */
const GROUND_PX = 4;

const INKS: MinimapInk[] = ['wall', 'ground', 'path', 'soil', 'water', 'building'];
const MARKS: MinimapMark[] = ['player', 'npc', 'resource', 'passage', 'plot'];
/** Drawn in this order, so people are never hidden under things. */
const MARK_ORDER: Record<MinimapMark, number> = { plot: 0, resource: 1, passage: 2, npc: 3, player: 4 };
const MARK_RADIUS: Record<MinimapMark, number> = { plot: 4, resource: 2.8, passage: 4, npc: 2.8, player: 3.4 };

type Colours = Record<MinimapInk | MinimapMark | 'self' | 'halo', string>;

function readColours(el: Element): Colours {
  const css = getComputedStyle(el);
  return Object.fromEntries(
    [...INKS, ...MARKS, 'self', 'halo'].map((k) => [k, css.getPropertyValue(`--map-${k}`).trim()]),
  ) as Colours;
}

function drawGround(base: MinimapBase, colours: Colours): HTMLCanvasElement {
  const k = GROUND_PX / base.grain;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(base.width * k);
  canvas.height = Math.ceil(base.depth * k);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  base.paint((ink, x, z, w, d) => {
    ctx.fillStyle = colours[ink];
    ctx.fillRect(Math.round((x - base.minX) * k), Math.round((z - base.minZ) * k), Math.ceil(w * k), Math.ceil(d * k));
  });
  return canvas;
}

function draw(canvas: HTMLCanvasElement, view: MinimapView, ground: HTMLCanvasElement, colours: Colours, whole: boolean) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = colours.wall;
  ctx.fillRect(0, 0, w, h);

  const { base, self } = view;
  const win = minimapWindow(base, self, w, h, whole);
  const px = (x: number) => (x - win.left) * win.scale;
  const py = (z: number) => (z - win.top) * win.scale;
  ctx.drawImage(ground, px(base.minX), py(base.minZ), base.width * win.scale, base.depth * win.scale);

  ctx.lineWidth = 1.2;
  ctx.strokeStyle = colours.halo;
  for (const spot of [...base.spots, ...view.spots].sort((a, b) => MARK_ORDER[a.mark] - MARK_ORDER[b.mark])) {
    const x = px(spot.x);
    const y = py(spot.z);
    if (x < -5 || y < -5 || x > w + 5 || y > h + 5) continue;
    const r = MARK_RADIUS[spot.mark];
    ctx.fillStyle = colours[spot.mark];
    ctx.beginPath();
    if (spot.mark === 'plot' || spot.mark === 'passage') ctx.rect(x - r, y - r, r * 2, r * 2);
    else ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (whole) {
    ctx.save();
    ctx.font='bold 10px sans-serif';
    ctx.textBaseline='middle';
    ctx.lineWidth=3;
    ctx.lineJoin='round';
    ctx.fillStyle=colours.self;
    for (const spot of base.spots) {
      if (!spot.label) continue;
      const x=px(spot.x),y=py(spot.z);
      const side=Math.abs(spot.x-base.minX-base.width*.5)>base.width*.25;
      ctx.textAlign=side ? (x<w/2?'right':'left') : 'center';
      const text=spot.label;
      const inset=ctx.measureText(text).width+2;
      const tx=side?(x<w/2?Math.max(inset,x-7):Math.min(w-inset,x+7)):x;
      const ty=y+(side?0:y<h/2?11:-11);
      ctx.strokeText(text,tx,ty);
      ctx.fillText(text,tx,ty);
    }
    ctx.restore();
  }

  // Me: an arrowhead towards where the character looks.
  const x = px(self.x);
  const y = py(self.z);
  const f = self.facing;
  ctx.beginPath();
  ctx.moveTo(x + 6 * f, y);
  ctx.lineTo(x - 4.5 * f, y - 5);
  ctx.lineTo(x - 2 * f, y);
  ctx.lineTo(x - 4.5 * f, y + 5);
  ctx.closePath();
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = colours.self;
  ctx.fill();
}

/** The map in the top right corner of every field. Pressing it switches between the surroundings and the whole place. */
export const MiniMap: React.FC<Props> = ({ getView, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [whole, setWhole] = useState(false);
  const [name, setName] = useState('');
  /** The drawn ground of the place shown now; kept while switching views. */
  const groundRef = useRef<{ base: MinimapBase; picture: HTMLCanvasElement } | null>(null);
  const latest = useRef(getView);
  latest.current = getView;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const colours = readColours(canvas);
    const redraw = () => {
      const view = latest.current();
      if (!view) return;
      if (groundRef.current?.base !== view.base) {
        groundRef.current = { base: view.base, picture: drawGround(view.base, colours) };
        setName(view.base.name);
      }
      draw(canvas, view, groundRef.current.picture, colours, whole);
    };
    redraw();
    const timer = window.setInterval(redraw, REDRAW_MS);
    return () => window.clearInterval(timer);
  }, [whole]);

  return (
    <button
      type="button"
      className={`ph-map ui-panel pointer-events-auto ${className}`}
      onClick={() => setWhole((v) => !v)}
      aria-pressed={whole}
      aria-label={`미니맵${name ? ` · ${name}` : ''} · 전체 보기`}
      title={whole ? '눌러서 주변 보기' : '눌러서 전체 보기'}
    >
      <canvas ref={canvasRef} />
      <span>{name}</span>
    </button>
  );
};
