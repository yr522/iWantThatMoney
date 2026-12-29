import { and, eq, gt, sql } from 'drizzle-orm';
import { ApiError, withLockedSession } from './accounts.js';
import type { Database } from './db/client.js';
import { characterArt, characterPets, characters } from './db/schema.js';
import { releasePlots } from './farm.js';
import { endRentals } from './inn.js';
import { removeAnimalsOf } from './ranch.js';

/** An account may delete once in this time. Counted from the stored deletions, so a server restart changes nothing. */
const DELETE_AGAIN_MIN = 60;

/**
 * Takes the character away from its account, which can then make a new one. The row stays: letters it sent still wait
 * in other inboxes and reports name it. Without an account and a nickname key no sign-in, letter or name check finds
 * it any more. What it held of the shared world (farm plots, ranch animals, inn room) is free again.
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
    const [last] = await tx
      .select({ minutes: sql<number>`ceil(extract(epoch from max(${characters.deletedAt}) + make_interval(mins => ${DELETE_AGAIN_MIN}) - now()) / 60)::int` })
      .from(characters)
      .where(and(eq(characters.formerAccountId, accountId), gt(characters.deletedAt, sql`now() - make_interval(mins => ${DELETE_AGAIN_MIN})`)));
    if (last?.minutes) throw new ApiError(429, 'deleted_lately', `캐릭터 삭제는 한 시간에 한 번만 할 수 있어요. ${last.minutes}분 뒤에 다시 시도해 주세요.`);
    if (req.nickname.normalize('NFC').trim() !== current.nickname.normalize('NFC')) {
      throw new ApiError(400, 'wrong_nickname', '캐릭터 이름이 맞지 않습니다. 그대로 입력해 주세요.');
    }
    // Plots before the character: the farm sweep locks a plot and then writes its owner a letter, which needs the character.
    await releasePlots(tx, current.id);
    await removeAnimalsOf(tx, current.id);
    await endRentals(tx, current.id);
    await tx.delete(characterArt).where(eq(characterArt.characterId, current.id));
    await tx.delete(characterPets).where(eq(characterPets.characterId, current.id));
    // Changing the key locks out letters: one being sent here either landed before or finds nobody.
    await tx
      .update(characters)
      .set({ accountId: null, nicknameKey: null, formerAccountId: accountId, deletedAt: sql`now()`, activePlayId: null, activeHunt: null })
      .where(eq(characters.id, current.id));
    return { accountId, characterId: current.id };
  });
}
