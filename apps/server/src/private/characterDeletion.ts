import { eq, sql } from 'drizzle-orm';
import { ApiError, withLockedSession } from './accounts.js';
import type { Database } from './db/client.js';
import { characterArt, characters } from './db/schema.js';
import { releasePlots } from './farm.js';
import { endRentals } from './inn.js';

/**
 * Takes the character away from its account, which can then make a new one. The row stays: letters it sent still wait
 * in other inboxes and reports name it. Without an account and a nickname key no sign-in, letter or name check finds
 * it any more. What it held of the shared world (farm plots, inn room) is free again.
 *
 * `characterId` is the one the player was looking at, so a repeated request can never delete the next character.
 */
export function deleteCharacter(
  db: Database, token: string | undefined, req: { characterId: string; nickname: string },
): Promise<{ accountId: string; characterId: string }> {
  return withLockedSession(db, token, async (tx, accountId) => {
    // The locked account already keeps everything else of this player waiting.
    const [current] = await tx
      .select({ id: characters.id, nickname: characters.nickname })
      .from(characters)
      .where(eq(characters.accountId, accountId));
    if (!current || current.id !== req.characterId) throw new ApiError(404, 'no_character', '이미 삭제된 캐릭터입니다.');
    if (req.nickname.normalize('NFC').trim() !== current.nickname.normalize('NFC')) {
      throw new ApiError(400, 'wrong_nickname', '캐릭터 이름이 맞지 않습니다. 그대로 입력해 주세요.');
    }
    // Plots before the character: the farm sweep locks a plot and then writes its owner a letter, which needs the character.
    await releasePlots(tx, current.id);
    await endRentals(tx, current.id);
    await tx.delete(characterArt).where(eq(characterArt.characterId, current.id));
    // Changing the key locks out letters: one being sent here either landed before or finds nobody.
    await tx
      .update(characters)
      .set({ accountId: null, nicknameKey: null, formerAccountId: accountId, deletedAt: sql`now()`, activePlayId: null, activeHunt: null })
      .where(eq(characters.id, current.id));
    return { accountId, characterId: current.id };
  });
}
