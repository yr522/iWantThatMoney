import { and, eq, sql } from 'drizzle-orm';
import { CUSTOM_ART_SIZES, type CustomArtKind } from '@moratorium/shared';
import { ApiError } from './accounts.js';
import { withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characterArt } from './db/schema.js';

export const ART_MAX_BYTES = 700_000;

/** Width and height from the frame header, or null when this is not a JPEG. */
export function jpegSize(data: Buffer): { width: number; height: number } | null {
  if (data.length < 4 || data.readUInt16BE(0) !== 0xffd8) return null;
  let at = 2;
  while (at + 9 <= data.length) {
    if (data[at] !== 0xff) return null;
    const marker = data[at + 1];
    if (marker === 0xff) {
      at++;
      continue;
    }
    // SOF0-SOF15, except the three codes in that range that mean something else.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: data.readUInt16BE(at + 5), width: data.readUInt16BE(at + 7) };
    }
    if (marker === 0xda || marker === 0xd9) return null;
    const length = data.readUInt16BE(at + 2);
    if (length < 2) return null;
    at += 2 + length;
  }
  return null;
}

/** Pictures as base64 JPEG. They travel as JSON because the Worker passes nothing else from the API. */
export async function readArt(db: Database, characterId: string): Promise<Partial<Record<CustomArtKind, string>>> {
  const rows = await db.select().from(characterArt).where(eq(characterArt.characterId, characterId));
  return Object.fromEntries(rows.map((r) => [r.kind, r.image]));
}

/** Returns whose picture it was. */
export async function saveArt(db: Database, token: string | undefined, playId: string, kind: CustomArtKind, image: string | null): Promise<string> {
  if (image !== null) {
    const data = Buffer.from(image, 'base64');
    const size = data.length <= ART_MAX_BYTES ? jpegSize(data) : null;
    const expected = CUSTOM_ART_SIZES[kind];
    if (size?.width !== expected.width || size.height !== expected.height) {
      throw new ApiError(400, 'invalid_image', '저장할 수 없는 사진이에요. 다른 사진으로 다시 해 주세요.');
    }
  }
  return withActivePlay(db, token, playId, async (tx, { id }) => {
    if (image === null) await tx.delete(characterArt).where(and(eq(characterArt.characterId, id), eq(characterArt.kind, kind)));
    else {
      await tx
        .insert(characterArt)
        .values({ characterId: id, kind, image })
        .onConflictDoUpdate({ target: [characterArt.characterId, characterArt.kind], set: { image, updatedAt: sql`now()` } });
    }
    return id;
  });
}
