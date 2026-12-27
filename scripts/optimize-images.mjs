/**
 * Turns the original pictures into the smaller ones the game loads: npm run images [-- part of a path]
 *   assets/game-source/**.png  →  apps/client/public/assets/**.webp
 * To change a picture, replace the PNG in assets/game-source and run this again. Commit both.
 */
import { mkdir, readdir, stat } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SOURCE = join(ROOT, 'assets/game-source');
const OUT = join(ROOT, 'apps/client/public/assets');

/** Large paintings are shown smaller than they are, so a little loss is invisible. Everything else is magnified dots. */
const PAINTED = /^(enemies|maps\/(forest|river|wheat|gate|iris)|maps\/hunt\/\w+(?=\/preview\.))\//;
const PAINTING = { quality: 90, alphaQuality: 100, smartSubsample: true, effort: 6 };
const DOTS = { nearLossless: true, quality: 60, effort: 6 };

const only = process.argv[2] ?? '';
const names = (await readdir(SOURCE, { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile() && e.name.endsWith('.png'))
  .map((e) => relative(SOURCE, join(e.parentPath, e.name)).split(sep).join('/'))
  .filter((name) => name.includes(only))
  .sort();
if (!names.length) {
  console.error(`맞는 그림이 없어요: ${only}`);
  process.exit(1);
}

let [before, after] = [0, 0];
await Promise.all(names.map(async (name) => {
  const from = join(SOURCE, name);
  const to = join(OUT, name.replace(/\.png$/, '.webp'));
  await mkdir(dirname(to), { recursive: true });
  const image = sharp(from);
  // Keep the artist's full-size original, trim the transparent border for the foot anchor.
  if (name === 'maps/town/bld-restaurant.png') image.trim({ threshold: 8 }).resize({ height: 560, withoutEnlargement: true });
  const { size } = await image.webp(PAINTED.test(name) ? PAINTING : DOTS).toFile(to);
  const original = (await stat(from)).size;
  before += original;
  after += size;
}));
const mb = (bytes) => `${(bytes / 1e6).toFixed(1)}MB`;
console.log(`그림 ${names.length}장: ${mb(before)} → ${mb(after)}`);
