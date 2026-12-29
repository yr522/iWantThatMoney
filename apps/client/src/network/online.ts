/**
 * One signed-in tab of the private server: what the game may ask for, and the rules for keeping progress
 * safe around it (docs/15-private-server-plan.md §4). The public demo never creates a session.
 */
import {
  classReselectedElsewhereNotice, sanitizeOwnedPets, preferencesOf, type Preferences, type EconomyAction, type EconomyOutcome,
  type BossId, type CharacterProfile, type CustomArtKind, type OwnedPet, type Draft, type Letter, type MegaphoneCall, type Notice, type Parcel, type QuestState, type RaidRanking, type RanchKeeperView, type ReportReason,
  type StarterClassId,
} from '@moratorium/shared';
import type { ArtServer, CustomArt } from '../game/customArt';
import type { FarmActionBody, FarmActionName, FarmHarvestResult, FarmPlotView, FarmStateView, FarmTillResult } from '../game/farmTypes';
import type { RanchActionBody, RanchActionName, RanchReply } from '../game/ranchTypes';
import { api, isTransient, RequestError } from './api';
import { SaveQueue, type SaveStatus, type Unsaved } from './saveQueue';

export const ONLINE = import.meta.env.MODE === 'private';

/** Why this tab may not play on. `no_character`: the character was deleted in another tab or on another device. */
export type EndCode = 'replaced' | 'signed_out' | 'no_character' | 'class_reselect';

/** Which mail was opened or cleared away on this device, by nickname. */
export const MAIL_READ_KEY = 'moratorium_mail_read_v1:';
export const MAIL_HIDDEN_KEY = 'moratorium_mail_hidden_v1:';

/** What feeding the pet changed (POST /api/pet/feed). The page takes one `foodId` off its own character. */
export interface PetFeedReply {
  /** null only when a repeat answers for a pet let go since (the food went to it before). */
  pet: OwnedPet | null;
  gained: number;
  bondGained: number;
  leveledUp: boolean;
  foodId: string;
}

interface ServerCharacter {
  version: number;
  profile: CharacterProfile;
  quests?: QuestState;
  /** May choose its class once more for free (2026-12-25 class change). Absent from a server before it. */
  classReselectPending?: boolean;
}

/** What is stored per character. Letters and identity belong to the server. */
type SaveData = Preferences;

/** Everything after the server moved items: replaces the local character. */
export interface MailOutcome {
  profile: CharacterProfile;
}

/** Result of claiming a letter's attachments; merged onto the live character when hunting. */
export interface MailClaimOutcome {
  profile: CharacterProfile;
  letters: Letter[];
  claimedItems: Parcel[];
  applied: boolean;
}

/** After a farm action: the character as the server now has it, plus the plot that changed. */
export interface FarmOutcome {
  profile: CharacterProfile;
  quests?: QuestState;
  /** Absent after `well`. */
  plot?: FarmPlotView;
  helperExp?: number;
  harvest?: FarmHarvestResult;
  myPlotCount?: number;
  nextPlotPrice?: number | null;
  waterLeft?: number;
  tillResult?: FarmTillResult;
}

export interface OnlineStart {
  session: OnlineSession;
  profile: CharacterProfile;
  quests?: QuestState;
  offlineSec: number;
  /** Things the player should know about what happened to unfinished business. */
  notices: string[];
  /** The free class choice is still open: asked before the game starts (ClassReselectModal). */
  classReselectPending: boolean;
}

/** The character after the free class choice, as the server stored it. */
export interface ReselectOutcome {
  profile: CharacterProfile;
  quests?: QuestState;
  /** The choice had already been made with another class (an earlier try whose answer got lost); says which. */
  notice?: string;
}

/** What a GM writes in a notice. */
export type NoticeText = Pick<Notice, 'title' | 'body' | 'pinned'>;

/** Waits before asking again whether a GM's request got through. */
const GM_RETRY_MS = [1500, 4000];

const UNSAVED_KEY = 'moratorium_online_unsaved:';
const CONFLICT_KEY = 'moratorium_online_conflict:';
const COMMAND_KEY = 'moratorium_command:';
const LETTER_KEY = 'moratorium_online_letter:';
const TAB_KEY = 'moratorium_online_tab:';

interface PendingLetter {
  recipientId: string;
  sendKey: string;
  version: number;
  draft: Draft;
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or disabled: saving to the server still works, only the refresh safety net is missing.
  }
}

export type Me = { character: ServerCharacter | null; playing: boolean };

/** null when nobody is signed in on this browser. */
export async function whoAmI(): Promise<Me | null> {
  try {
    return await api<Me>('/api/me');
  } catch (err) {
    if (err instanceof RequestError && err.code === 'signed_out') return null;
    throw err;
  }
}

export const signUp = (code: string) => api<{ recoveryCode: string }>('/api/auth/signup', { code });
export const signInWithRecovery = (code: string) => api<{ ok: true }>('/api/auth/recover', { code });
export const signOut = () => api('/api/auth/logout', {});
export const createOnlineCharacter = ({ nickname, bio, classId, appearance }: CharacterProfile) =>
  api('/api/character', { nickname, bio, classId, appearance });

/** The account stays and can make a new character. */
export async function deleteOnlineCharacter({ id, nickname: name }: CharacterProfile, nickname: string): Promise<void> {
  await api('/api/character/delete', { characterId: id, nickname }).catch((err: unknown) => {
    // Already gone: an earlier answer got lost, or another tab did it.
    if (!(err instanceof RequestError && err.code === 'no_character')) throw err;
  });
  for (const key of [UNSAVED_KEY, CONFLICT_KEY, LETTER_KEY, COMMAND_KEY, TAB_KEY]) write(key + id, null);
  // The next character may get the same name.
  for (const key of [MAIL_READ_KEY, MAIL_HIDDEN_KEY]) write(key + name, null);
}

/** The server looked at the request and will never accept it. Being signed out or replaced says nothing about it. */
const isFinalRefusal = (err: unknown) =>
  err instanceof RequestError && ([400, 404, 413].includes(err.status) || err.code === 'conflict');

/** Tabs of this browser take over one after another, so a slow answer cannot touch a newer tab's notes. */
async function oneTabAtATime<T>(fn: () => Promise<T>): Promise<T> {
  return navigator.locks ? await navigator.locks.request('moratorium_online_start', fn) : fn();
}

const JPEG_URL = 'data:image/jpeg;base64,';
const toArt = (images: CustomArt): CustomArt =>
  Object.fromEntries(Object.entries(images).map(([kind, image]) => [kind, JPEG_URL + image]));

export class OnlineSession implements ArtServer {
  private statusListener: (status: SaveStatus, err?: unknown) => void = () => {};
  private status: [SaveStatus, unknown?] = ['saved'];
  private readonly queue: SaveQueue<SaveData>;
  private mailChanges = 0;
  private lettersRequest = 0;
  /** Only decides which buttons are shown; the server checks every request itself. */
  gm = false;

  private constructor(
    private readonly characterId: string,
    private readonly playId: string,
    version: number,
    restored?: Unsaved<SaveData>,
  ) {
    this.queue = new SaveQueue<SaveData>({
      version,
      restored,
      isTransient,
      isRejected: (err) => err instanceof RequestError && (err.status === 400 || err.status === 413),
      persist: (unsaved) => this.note(UNSAVED_KEY, unsaved),
      onStatus: (status, err) => {
        this.status = [status, err];
        this.statusListener(status, err);
      },
      send: async ({ saveId, version: v, data }) =>
        (await api<{ version: number }>('/api/character/save', { playId, version: v, saveId, profile: data }, 20_000)).version,
    });
  }

  /** Takes over play in this tab, then finishes what an earlier visit on this device could not confirm. */
  static start(upgrade: (p: CharacterProfile) => CharacterProfile): Promise<OnlineStart> {
    return oneTabAtATime(() => OnlineSession.takeOver(upgrade));
  }

  private static async takeOver(upgrade: (p: CharacterProfile) => CharacterProfile): Promise<OnlineStart> {
    const started = await api<{ playId: string; offlineSec: number; character: ServerCharacter; letters: Letter[]; gm?: boolean }>('/api/play/start', {});
    const { playId } = started;
    let { character, letters } = started;
    // Read before a resumed save may stand in for the character below; only the server changes it.
    const classReselectPending = started.character.classReselectPending === true;
    const { id } = character.profile;
    const notices: string[] = [];
    const unsaved = read<Unsaved<SaveData>>(UNSAVED_KEY + id);
    const pending = read<PendingLetter>(LETTER_KEY + id);
    write(TAB_KEY + id, playId);

    const command = read<{ key: string; version: number; action: EconomyAction }>(COMMAND_KEY + id);
    if (command) {
      try {
        const reply = await api<{ character: ServerCharacter }>('/api/economy', { ...command, playId });
        character = { ...reply.character, profile: { ...reply.character.profile, pets: character.profile.pets } };
      } catch (err) {
        if (!isFinalRefusal(err)) throw err;
        notices.push('이전 작업의 결과를 서버 기록으로 확인해 주세요.');
      }
      write(COMMAND_KEY + id, null);
    }
    if (pending) {
      try {
        const sent = await api<{ character: ServerCharacter; letters: Letter[] }>('/api/mail/send', { playId, ...pending });
        ({ character, letters } = sent);
        notices.push(`${pending.draft.to} 님께 보내던 편지를 전송했어요.`);
      } catch (err) {
        if (!isFinalRefusal(err)) throw err;
        notices.push(`${pending.draft.to} 님께 보내던 편지는 전송되지 않았어요. 아이템은 그대로예요.`);
      }
      write(LETTER_KEY + id, null);
    }

    // The server has already banked the offline interval at the start of play.
    const offlineSec = 0;
    // A resumed save never carries pets: the server's are the only ones.
    const serverPets = character.profile.pets;
    let session = new OnlineSession(id, playId, character.version);
    if (unsaved) {
      const resumed = new OnlineSession(id, playId, unsaved.version, unsaved);
      const newest = unsaved.latest ?? unsaved.sending?.data;
      try {
        await resumed.queue.flush();
        session = resumed;
        if (newest) character.profile = { ...character.profile, ...preferencesOf(newest as CharacterProfile), pets: serverPets };
      } catch (err) {
        if (!isFinalRefusal(err)) throw err;
        // Never merged or overwritten automatically; kept on the device so an operator can look at it.
        write(CONFLICT_KEY + id, { at: new Date().toISOString(), ...unsaved });
        write(UNSAVED_KEY + id, null);
        notices.push('이 기기에 저장하지 못한 기록은 서버 기록과 맞지 않아서, 서버 기록으로 이어가요.');
      }
    }
    session.gm = started.gm === true;
    // quests may still hang on the profile of a resumed save
    const { quests: _quests, ...profile } = character.profile as CharacterProfile & { quests?: QuestState };
    return { session, profile: upgrade({ ...profile, letters }), quests: character.quests, offlineSec, notices, classReselectPending };
  }

  /** A tab that was taken over must not write over the notes of the tab that replaced it. */
  private note(key: string, value: unknown) {
    if (read(TAB_KEY + this.characterId) === this.playId) write(key + this.characterId, value);
  }

  /** Attaches the running game. Returns the cleanup. */
  watch(listener: (status: SaveStatus, err?: unknown) => void): () => void {
    this.statusListener = listener;
    listener(...this.status);
    const now = () => this.queue.saveSoon();
    window.addEventListener('online', now);
    window.addEventListener('pagehide', now);
    document.addEventListener('visibilitychange', now);
    return () => {
      this.statusListener = () => {};
      window.removeEventListener('online', now);
      window.removeEventListener('pagehide', now);
      document.removeEventListener('visibilitychange', now);
    };
  }

  save(profile: CharacterProfile, _quests: QuestState) {
    this.queue.schedule(preferencesOf(profile));
  }

  flush = () => this.queue.flush();
  setPace = (ms: number) => this.queue.setPace(ms);
  saveIfDue = () => this.queue.saveIfDue();
  get isBusy(): boolean {
    return this.queue.isBusy;
  }

  get plazaUrl(): string {
    return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/plaza?play=${this.playId}`;
  }

  stop(code: EndCode) {
    this.queue.stop(new RequestError(409, code, ''));
  }

  /** A refused plaza connection does not say why, so ask. */
  async checkStillPlaying() {
    try {
      const me = await api<Me>(`/api/me?play=${this.playId}`, undefined, 20_000);
      if (!me.playing) this.stop(me.character ? 'replaced' : 'no_character');
    } catch (err) {
      if (err instanceof RequestError && err.code === 'signed_out') this.stop('signed_out');
    }
  }

  /** null when a newer request took over. */
  async letters(): Promise<Letter[] | null> {
    const request = ++this.lettersRequest;
    const changes = this.mailChanges;
    const { letters } = await api<{ letters: Letter[] }>('/api/mail', undefined, 20_000);
    if (request !== this.lettersRequest) return null;
    // A claim or removal finished meanwhile, so it is unclear which of the two lists is newer.
    return changes === this.mailChanges ? letters : this.letters();
  }

  private mail(path: string, body: (version: number) => object): Promise<MailOutcome> {
    return this.queue.exclusive(async (version) => {
      const r = await api<{ character: ServerCharacter; letters: Letter[] }>(`/api/mail/${path}`, { playId: this.playId, ...body(version) }, 20_000);
      this.mailChanges++;
      return { version: r.character.version, result: { profile: { ...r.character.profile, letters: r.letters } } };
    }).catch((err: unknown) => {
      // Another tab or a newer save: this tab's character is outdated.
      if (err instanceof RequestError && (err.status === 409 || err.code === 'signed_out')) this.queue.stop(err);
      throw err;
    });
  }

  async sendLetter(draft: Draft): Promise<MailOutcome> {
    const { recipientId } = await api<{ recipientId: string }>('/api/mail/recipient', { playId: this.playId, to: draft.to });
    const sendKey = crypto.randomUUID();
    let noted = false;
    try {
      const outcome = await this.mail('send', (version) => {
        // Noted before the first request: after a refresh the same key finds out whether the letter went out.
        if (!noted) this.note(LETTER_KEY, { sendKey, version, draft, recipientId } satisfies PendingLetter);
        noted = true;
        return { version, sendKey, draft, recipientId };
      });
      this.note(LETTER_KEY, null);
      return outcome;
    } catch (err) {
      // Any other failure leaves the outcome open, so the note stays for the next start.
      if (err instanceof RequestError && err.status === 400) this.note(LETTER_KEY, null);
      throw err;
    }
  }

  ownArt = async () => toArt(await api<CustomArt>('/api/art', undefined, 20_000));
  /** Pictures of someone in the same dungeon party. */
  partyArt = async (characterId: string) => toArt(await api<CustomArt>(`/api/art/${characterId}`, undefined, 20_000));
  async saveArt(kind: CustomArtKind, dataUrl: string | null) {
    await api('/api/art', { playId: this.playId, kind, image: dataUrl && dataUrl.slice(dataUrl.indexOf(',') + 1) }, 30_000);
  }

  notices = async () => (await api<{ notices: Notice[] }>('/api/notices', undefined, 20_000)).notices;

  /** Requests that got no answer, by what they asked: the same one asked again by hand keeps its id. */
  private readonly unanswered = new Map<string, string>();

  /** One id for all tries, so a request whose answer got lost is not carried out twice. */
  private async asGm<T>(path: string, body: object): Promise<T> {
    const asked = JSON.stringify([path, body]);
    const requestId = this.unanswered.get(asked) ?? crypto.randomUUID();
    this.unanswered.set(asked, requestId);
    for (let attempt = 0; ; attempt++) {
      try {
        const answer = await api<T>(`/api/gm/${path}`, { playId: this.playId, requestId, ...body }, 20_000);
        this.unanswered.delete(asked);
        return answer;
      } catch (err) {
        if (!isTransient(err)) this.unanswered.delete(asked);
        // "Too often" is an answer; only silence is worth another try.
        if (!isTransient(err) || (err as RequestError).status === 429 || attempt >= GM_RETRY_MS.length) throw err;
        await new Promise((r) => setTimeout(r, GM_RETRY_MS[attempt]));
      }
    }
  }
  callOut = (text: string) => this.asGm<MegaphoneCall>('megaphone', { text });
  createNotice = ({ title, body, pinned }: NoticeText) => this.asGm<Notice>('notices/create', { title, body, pinned });
  updateNotice = ({ no, version }: Notice, { title, body, pinned }: NoticeText) => this.asGm<Notice>('notices/update', { no, version, title, body, pinned });
  removeNotice = ({ no, version }: Notice) => this.asGm<{ no: number }>('notices/remove', { no, version });

  /** Current names of characters known only by id. */
  namesOf = async (ids: string[]) => (await api<{ names: Record<string, string> }>('/api/characters/names', { ids }, 20_000)).names;

  report = (targetId: string, reason: ReportReason) => api<{ ok: true }>('/api/report', { playId: this.playId, targetId, reason }, 20_000);

  /** This week's fastest clears of a boss. */
  raidRanking = (bossId: BossId) => api<RaidRanking>(`/api/raid/${bossId}`, undefined, 20_000);

  /** Runs through the save queue, so saves finish first and nothing older is saved after the action. */
  private exclusive<R>(run: () => Promise<{ version: number; result: R }>): Promise<R> {
    return this.queue.exclusive(run).catch((err: unknown) => {
      // Only "this tab is outdated" ends the session; a rule that says no (409 farm_changed, ranch_refused) does not.
      if (err instanceof RequestError && (err.code === 'replaced' || err.code === 'conflict' || err.code === 'signed_out')) this.queue.stop(err);
      throw err;
    });
  }

  private commands: Promise<void> = Promise.resolve();

  command(action: EconomyAction, apply: (state: ServerCharacter, result: EconomyOutcome) => void) {
    const key = crypto.randomUUID();
    const run = this.commands.then(async () => {
      // A field reward can arrive while mail, ranch or a pet action owns the save queue.
      while (this.queue.isBusy) await new Promise(resolve => setTimeout(resolve, 50));
      const reply = await this.queue.exclusive(async version => {
        const request = { version, key, action };
        this.note(COMMAND_KEY, request);
        const data = await api<{ character: ServerCharacter; result: EconomyOutcome }>('/api/economy',
          { ...request, playId: this.playId }, 20_000);
        return { version: data.character.version, result: data };
      }).catch((err: unknown) => {
        if (isFinalRefusal(err)) this.note(COMMAND_KEY, null);
        if (err instanceof RequestError && (err.status === 409 || err.code === 'signed_out')) this.queue.stop(err);
        throw err;
      });
      this.note(COMMAND_KEY, null);
      apply(reply.character, reply.result);
      return reply.result;
    });
    this.commands = run.then(() => {}, () => {});
    return run;
  }

  ranchKeeper = () => api<RanchKeeperView>('/api/ranch/keeper', undefined, 20_000);

  /** Like a farm action, but the answer says what to add to the character instead of replacing it. */
  ranchAction(action: RanchActionName, body: RanchActionBody): Promise<RanchReply> {
    const actionId = crypto.randomUUID();
    return this.exclusive(async () => {
      const { version, ...reply } = await api<RanchReply & { version: number }>(`/api/ranch/${action}`, { playId: this.playId, ...body, actionId }, 20_000);
      return { version, result: reply };
    });
  }

  farmState = () => api<FarmStateView>('/api/farm/state', undefined, 20_000);

  /** Runs through the save queue like mail: saves finish first, and the answer replaces the local character. */
  farmAction(action: FarmActionName, body: FarmActionBody): Promise<FarmOutcome> {
    // One id per call, made before the queue: a queue retry resends the same id and the server answers it only once.
    const actionId = crypto.randomUUID();
    return this.exclusive(async () => {
      const r = await api<ServerCharacter & { plot?: FarmPlotView; helperExp?: number; harvest?: FarmHarvestResult; myPlotCount?: number; nextPlotPrice?: number | null; waterLeft?: number; tillResult?: FarmTillResult }>(
        `/api/farm/${action}`,
        { playId: this.playId, ...body, actionId },
        20_000,
      );
      return {
        version: r.version,
        result: { profile: r.profile, quests: r.quests, plot: r.plot, helperExp: r.helperExp, harvest: r.harvest, myPlotCount: r.myPlotCount, nextPlotPrice: r.nextPlotPrice, waterLeft: r.waterLeft, tillResult: r.tillResult },
      };
    });
  }

  /**
   * The one free class choice. Runs through the save queue like mail, so what was waiting is saved first and nothing
   * from before the change is saved after it. A retry whose first answer got lost is refused as already done; then
   * the character is read again and the change counts as made.
   */
  reselectClass(classId: StarterClassId, applyDefaultLook: boolean): Promise<ReselectOutcome> {
    return this.queue
      .exclusive<ReselectOutcome>(async () => {
        try {
          const r = await api<{ character: ServerCharacter; version: number }>(
            '/api/character/reselect-class', { playId: this.playId, classId, applyDefaultLook }, 20_000,
          );
          return { version: r.version, result: { profile: r.character.profile, quests: r.character.quests } };
        } catch (err) {
          if (!(err instanceof RequestError && err.code === 'already_reselected')) throw err;
          const me = await api<Me>(`/api/me?play=${this.playId}`, undefined, 20_000);
          if (!me.character) throw new RequestError(404, 'no_character', '캐릭터를 먼저 만들어 주세요.');
          if (!me.playing) throw new RequestError(409, 'replaced', '다른 탭이나 기기에서 플레이 중입니다.');
          if (me.character.classReselectPending) throw err;
          const { profile, quests, version } = me.character;
          // The stored choice may be another class than this try asked for; the player is told which one counts.
          return { version, result: { profile, quests, notice: classReselectedElsewhereNotice(classId, profile.classId) } };
        }
      })
      .catch((err: unknown) => {
        // Another tab took over or the sign-in ended: this tab is outdated. A refused choice leaves it as it is.
        if (err instanceof RequestError && (err.code === 'replaced' || err.code === 'no_character' || err.code === 'signed_out')) this.queue.stop(err);
        throw err;
      });
  }

  async claimLetter(letterId: string): Promise<MailClaimOutcome> {
    try {
      return await this.queue.exclusive(async (version) => {
        const r = await api<{ character: ServerCharacter; letters: Letter[] }>(
          '/api/mail/claim',
          { playId: this.playId, version, letterId },
          20_000,
        );
        this.mailChanges++;
        const claimedItems = r.letters.find((l) => l.id === letterId)?.items ?? [];
        return {
          version: r.character.version,
          result: {
            profile: { ...r.character.profile, letters: r.letters },
            letters: r.letters,
            claimedItems,
            applied: r.character.version !== version,
          },
        };
      });
    } catch (err: unknown) {
      // Another tab or a newer save: this tab's character is outdated.
      if (err instanceof RequestError && (err.status === 409 || err.code === 'signed_out')) this.queue.stop(err);
      throw err;
    }
  }

  async removeLetter(letterId: string): Promise<Letter[]> {
    try {
      const r = await api<{ character: ServerCharacter; letters: Letter[] }>(
        '/api/mail/remove',
        { playId: this.playId, letterId },
        20_000,
      );
      this.mailChanges++;
      return r.letters;
    } catch (err: unknown) {
      if (err instanceof RequestError && (err.status === 409 || err.code === 'signed_out')) this.queue.stop(err);
      throw err;
    }
  }

  async rename(nickname: string): Promise<string> {
    return (await api<{ nickname: string }>('/api/character/rename', { playId: this.playId, nickname }, 20_000)).nickname;
  }

  /** Gives the kept pet a new name; the server cleans it and answers with the stored pet. */
  async renamePet(petId: string, name: string): Promise<OwnedPet> {
    return (await api<{ pet: OwnedPet }>('/api/pet/rename', { playId: this.playId, petId, name }, 20_000)).pet;
  }

  /**
   * Feeds the kept pet one food. Runs through the save queue like a ranch action: saves finish first, and the answer
   * says what changed (one `foodId` less, the pet) rather than replacing the character. One id per call, made before
   * the queue, so a retry whose answer got lost is fed only once. A full pet or a missing food (409 pet_full, no_food)
   * is only a refusal; a full queue throws `busy`.
   */
  feedPet(petId: string, foodId: string): Promise<PetFeedReply> {
    const actionId = crypto.randomUUID();
    return this.exclusive(async () => {
      const r = await api<PetFeedReply & { version: number; profile: unknown }>('/api/pet/feed', { playId: this.playId, petId, foodId, actionId }, 20_000);
      const pet = r.pet === null ? null : sanitizeOwnedPets([r.pet])[0];
      if (pet === undefined) throw new Error('invalid pet');
      return { version: r.version, result: { pet, gained: r.gained, bondGained: r.bondGained, leveledUp: r.leveledUp, foodId: r.foodId } };
    });
  }

  /** The following pet was stroked. Refused (409 pet_stroked) until two hours after the last time. */
  async strokePet(petId: string): Promise<{ pet: OwnedPet; bondGained: number; leveledUp: boolean }> {
    const r = await api<{ pet: unknown; bondGained: number; leveledUp: boolean }>('/api/pet/stroke', { playId: this.playId, petId }, 20_000);
    const [pet] = sanitizeOwnedPets([r.pet]);
    if (!pet) throw new Error('invalid pet');
    return { pet, bondGained: r.bondGained, leveledUp: r.leveledUp };
  }

  async followPet(petId: string): Promise<OwnedPet[]> {
    const result = await api<{ pets: OwnedPet[] }>('/api/pet/follow', { playId: this.playId, petId }, 20_000);
    return sanitizeOwnedPets(result.pets);
  }

  /** Lets the kept pet go for good. */
  async releasePet(petId: string): Promise<void> {
    await api<{ ok: true }>('/api/pet/release', { playId: this.playId, petId }, 20_000);
  }

  async renewRecoveryCode(): Promise<string> {
    return (await api<{ recoveryCode: string }>('/api/auth/recovery-code', {}, 20_000)).recoveryCode;
  }
}
