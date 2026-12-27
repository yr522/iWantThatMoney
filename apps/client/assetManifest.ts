import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

const ID = 'virtual:asset-manifest';
/** Folders whose pictures are asked for with a version, so browsers may keep them for good (public/_headers). */
const FOLDERS = ['maps', 'enemies', 'sprites', 'icons/items'];

/** Lets the game know the content version and size of every large picture in public/assets. */
export function assetManifest(assetsDir: string): Plugin {
  return {
    name: 'asset-manifest',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return;
      const files: Record<string, [version: string, bytes: number]> = {};
      for (const folder of FOLDERS) {
        for (const e of readdirSync(join(assetsDir, folder), { recursive: true, withFileTypes: true })) {
          if (!e.isFile()) continue;
          const path = join(e.parentPath, e.name);
          const content = readFileSync(path);
          files[relative(assetsDir, path).split(sep).join('/')] = [createHash('sha256').update(content).digest('hex').slice(0, 8), content.length];
        }
      }
      return `export default ${JSON.stringify(files)}`;
    },
  };
}
