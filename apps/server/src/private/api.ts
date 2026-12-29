import { randomUUID } from 'node:crypto';
import express, { type ErrorRequestHandler, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import {
  BIO_LENGTH_MAX, BLOCKED_MAX, PET_NAME_MAX_LEN, activePetOf, BOSS_ROSTER, FARM_TILES_PER_PLOT, FARM_TOTAL_WORLD_PLOTS, CUSTOM_ART_KINDS, HUNTING_REFUSAL, LIFE_MATERIAL_MAX_STACK, POTION_DEFS, RANCH_CRAFT_IDS, REPORT_REASON_IDS, isStarterClassId,
  type BossId, type CharacterProfile, type GameAction, type QuestState, type RanchCraftId, type ReportReason, type StarterClassId,
} from '@moratorium/shared';
import {
  ApiError, SESSION_DAYS, createCharacter, findSession, getCharacter, logout, recover, renewRecoveryCode, signedOut, signup, startPlay,
  type Character, type Credentials,
} from './accounts.js';
import { ART_MAX_BYTES, readArt, saveArt } from './art.js';
import { alreadyReselected, characterIdOf, nicknamesOf, renameCharacter, replaced, reselectCharacterClass, saveCharacter } from './characters.js';
import { deleteCharacter } from './characterDeletion.js';
import type { Config } from './config.js';
import type { Database } from './db/client.js';
import { createFarm, getFarmState } from './farm.js';
import { createMegaphone, createNotice, isGm, listNotices, removeNotice, updateNotice } from './gm.js';
import { claimLetter, listLetters, removeLetter, sendLetter, type MailResult } from './mail.js';
import { followOwnedPet, feedOwnedPet, getPetsOf, releaseOwnedPet, renameOwnedPet, strokeOwnedPet } from './pets.js';
import type { Plaza } from './plaza.js';
import { commandBody, executeCommand } from './economy.js';
import { resolveRecipient } from './mail.js';
import { raidRanking } from './raid.js';
import { KeyedLimiter } from './rateLimit.js';
import { fileReport } from './reports.js';
import { cameThroughProxy, clientIp, hasAllowedOrigin, readSessionCookie, sessionCookie } from './request.js';

const codeBody = z.object({ code: z.string().min(1).max(80) });
const characterBody = z.object({
  nickname: z.string().max(40),
  bio: z.string().max(BIO_LENGTH_MAX).default(''),
  classId: z.custom<StarterClassId>(isStarterClassId),
  appearance: z.record(z.string(), z.unknown()),
});

const playing = { playId: z.uuid() };
const versioned = { ...playing, version: z.number().int().min(1) };
const saveBody = z.strictObject({ ...versioned, saveId: z.uuid(), profile: z.unknown() });
const renameBody = z.object({ ...playing, nickname: z.string().max(40) });
const petRenameBody = z.object({ ...playing, petId: z.uuid(), name: z.string().max(PET_NAME_MAX_LEN * 4) });
const petReleaseBody = z.object({ ...playing, petId: z.uuid() });
const petFeedBody = z.object({ ...playing, petId: z.uuid(), foodId: z.string().min(1).max(64), actionId: z.uuid() });
const reselectBody = z.object({ ...playing, classId: z.custom<StarterClassId>(isStarterClassId), applyDefaultLook: z.boolean().default(true) });
const deleteBody = z.object({ characterId: z.uuid(), nickname: z.string().max(40) });
const artBody = z.object({ ...playing, kind: z.enum(CUSTOM_ART_KINDS), image: z.base64().min(1).max(Math.ceil(ART_MAX_BYTES / 3) * 4).nullable() });
const bossId = z.enum(Object.keys(BOSS_ROSTER) as [BossId, ...BossId[]]);
const reportBody = z.object({ ...playing, targetId: z.uuid(), reason: z.enum(REPORT_REASON_IDS as [ReportReason, ...ReportReason[]]) });
const namesBody = z.object({ ids: z.array(z.uuid()).max(BLOCKED_MAX) });
const removeBody = z.object({ ...playing, letterId: z.uuid() });
const claimBody = z.object({ ...versioned, letterId: z.uuid() });
const sendBody = z.object({
  ...versioned,
  sendKey: z.uuid(), recipientId: z.uuid(),
  draft: z.object({
    to: z.string().max(40),
    title: z.string().max(40),
    body: z.string().max(1000),
    paper: z.string().max(40),
    items: z.array(z.object({ key: z.string().max(160), qty: z.number().int().min(1) })).max(5),
  }),
});

const gmRequest = { ...playing, requestId: z.uuid() };
const megaphoneBody = z.object({ ...gmRequest, text: z.string().max(400) });
const noticeText = { title: z.string().max(200), body: z.string().max(4000), pinned: z.boolean() };
const noticeTarget = { no: z.number().int().min(1).max(2_147_483_647), version: z.number().int().min(1).max(2_147_483_646) };
const noticeBodies = {
  create: z.object({ ...gmRequest, ...noticeText }),
  update: z.object({ ...gmRequest, ...noticeTarget, ...noticeText }),
  remove: z.object({ ...gmRequest, ...noticeTarget }),
};

const farmBody = z.object({
  ...playing,
  plotIndex: z.number().int().min(0).max(FARM_TOTAL_WORLD_PLOTS - 1),
  tileIndex: z.number().int().min(0).max(FARM_TILES_PER_PLOT - 1).optional(),
  cropId: z.string().max(40).optional(),
  actionId: z.string().uuid(),
  expectedPrice: z.number().int().min(0).optional(),
});

const wellBody = z.object({ ...playing, actionId: z.uuid() });

const ranchAction = { ...playing, actionId: z.uuid() };
const ranchBodies = {
  buy: z.object({ ...ranchAction, species: z.string().max(20), name: z.string().max(40), expectedPrice: z.number().int().min(0) }),
  feed: z.object({ ...ranchAction, feed: z.string().max(20) }),
  care: z.object({ ...ranchAction, animalId: z.uuid() }),
  harvest: z.object({ ...ranchAction, animalId: z.uuid() }),
  sell: z.object({ ...ranchAction, material: z.string().max(40), amount: z.number().int().min(1).max(LIFE_MATERIAL_MAX_STACK), expectedPrice: z.number().int().min(0) }),
  release: z.object({ ...ranchAction, animalId: z.uuid() }),
  craft: z.object({ ...ranchAction, output: z.enum(RANCH_CRAFT_IDS as [RanchCraftId, ...RanchCraftId[]]), stirs: z.number().int().min(0).max(10_000).optional() }),
};

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new ApiError(400, 'invalid_request', '입력 내용을 확인해 주세요.');
  return result.data;
}

function toClient(c: Character): { version: number; profile: CharacterProfile; quests?: QuestState; classReselectPending: boolean } {
  const { quests, ...profile } = c.profile;
  return { version: c.version, profile: { ...profile, id: c.id, nickname: c.nickname }, quests, classReselectPending: c.classReselectPending };
}

/** The character with its pets, which live in their own table (docs/40-pets.md). */
async function withPets(db: Database, c: Character) {
  const out = toClient(c);
  return { ...out, profile: { ...out.profile, pets: await getPetsOf(db, c.id) } };
}

/** Express 4 ignores rejected handlers; forward them to the error handler. */
const route = (fn: (req: Request, res: Response) => Promise<void>): RequestHandler => (req, res, next) => void fn(req, res).catch(next);

export function createApi(config: Config, db: Database, plaza: Plaza) {
  const app = express();
  app.disable('x-powered-by');
  app.disable('etag');

  // Liveness only. It must not query the database, or the platform's checks would keep it awake.
  app.get('/health', (_req, res) => void res.json({ ok: true, version: config.version }));

  const perIp = new KeyedLimiter(5, 60);
  const codeAttempts = new KeyedLimiter(1 / 60, 10);
  const artChanges = new KeyedLimiter(1 / 10, 10);
  const reportsMade = new KeyedLimiter(1 / 60, 5);

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!cameThroughProxy(config, req)) throw new ApiError(403, 'forbidden', '접근할 수 없습니다.');
    if (!perIp.take(clientIp(config, req))) throw new ApiError(429, 'rate_limited', '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.');
    if (req.method !== 'GET' && (!hasAllowedOrigin(config, req) || !req.is('application/json'))) {
      throw new ApiError(403, 'forbidden', '허용되지 않은 요청입니다.');
    }
    next();
  });
  // A full bag with bookmarks is about 40 KB; everything else is tiny.
  app.use('/api/character/save', express.json({ limit: '256kb' }));
  app.use('/api/art', express.json({ limit: '1mb' }));
  app.use('/api', express.json({ limit: '16kb' }));

  const limitCodes = (req: Request) => {
    if (!codeAttempts.take(clientIp(config, req))) throw new ApiError(429, 'rate_limited', '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.');
  };
  const requireSession = async (req: Request) => {
    const session = await findSession(db, readSessionCookie(config, req));
    if (!session) throw signedOut();
    return session;
  };
  const sendCredentials = (res: Response, c: Credentials, status: number) => {
    res.set('Set-Cookie', sessionCookie(config, c.token, SESSION_DAYS * 86_400));
    res.status(status).json({ recoveryCode: c.recoveryCode });
  };

  app.post('/api/auth/signup', route(async (req, res) => {
    limitCodes(req);
    const { code } = parse(codeBody, req.body);
    if (await findSession(db, readSessionCookie(config, req))) throw new ApiError(409, 'signed_in', '이미 로그인되어 있습니다.');
    sendCredentials(res, await signup(db, code, config.maxPlayers), 201);
  }));

  app.post('/api/auth/recover', route(async (req, res) => {
    limitCodes(req);
    const { token } = await recover(db, parse(codeBody, req.body).code);
    res.set('Set-Cookie', sessionCookie(config, token, SESSION_DAYS * 86_400));
    res.json({ ok: true });
  }));

  app.post('/api/auth/logout', route(async (req, res) => {
    const accountId = await logout(db, readSessionCookie(config, req));
    if (accountId) plaza.disconnect(accountId, 'signed_out');
    res.set('Set-Cookie', sessionCookie(config, '', 0));
    res.json({ ok: true });
  }));

  app.post('/api/auth/recovery-code', route(async (req, res) => {
    limitCodes(req);
    res.json({ recoveryCode: await renewRecoveryCode(db, readSessionCookie(config, req)) });
  }));

  app.get('/api/me', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    const character = await getCharacter(db, accountId);
    // `playing` tells a tab that lost its connection whether another tab took over.
    res.json({ character: character && (await withPets(db, character)), playing: !!character?.activePlayId && character.activePlayId === req.query.play });
  }));

  app.post('/api/character', route(async (req, res) => {
    await requireSession(req);
    res.status(201).json({ character: await withPets(db, await createCharacter(db, readSessionCookie(config, req), parse(characterBody, req.body))) });
  }));

  // From the start screen, where no tab is playing yet, so without a playId.
  app.post('/api/character/delete', route(async (req, res) => {
    const { accountId, characterId } = await deleteCharacter(db, readSessionCookie(config, req), parse(deleteBody, req.body));
    plaza.characterDeleted(accountId, characterId);
    res.json({ ok: true });
  }));

  app.post('/api/play/start', route(async (req, res) => {
    const { playId, accountId, character, offlineSec } = await startPlay(db, readSessionCookie(config, req));
    // Before answering: a hunt of the old tab already belongs to this one, so its first requests are judged by it.
    plaza.disconnect(accountId, 'replaced', playId);
    res.json({ playId, offlineSec, character: await withPets(db, character), letters: await listLetters(db, character.id), gm: await isGm(db, accountId) });
  }));

  app.post('/api/character/save', route(async (req, res) => {
    const body = parse(saveBody, req.body);
    const saved = await saveCharacter(db, readSessionCookie(config, req), body);
    if (saved.saved) plaza.refresh(saved.saved);
    res.json({ version: saved.version });
  }));

  app.post('/api/economy', route(async (req, res) => {
    const body = parse(commandBody, req.body);
    const reply = await executeCommand(db, readSessionCookie(config, req), body,
      action => plaza.mayNot(body.playId, action));
    const { character, result } = reply;
    if ('committed' in reply && reply.committed) {
      if (reply.worldLight !== undefined) plaza.publishLight(reply.worldLight);
      if (body.action.type === 'potion' && !body.action.autoBuy) {
        const { kind, amount } = POTION_DEFS[body.action.id];
        plaza.restore(character.id, kind, amount);
      }
    }
    if ('marks' in result && result.marks) plaza.huntPaid(character.id, result.marks);
    plaza.refresh(character);
    res.json({ character: toClient(character), result });
  }));

  // The one free class change (2026-12-25 class line-up change), asked for before the game is entered.
  app.post('/api/character/reselect-class', route(async (req, res) => {
    const { playId, classId, applyDefaultLook } = parse(reselectBody, req.body);
    const { accountId } = await requireSession(req);
    // Checked here as well, so a request that will be refused never ends a hunt.
    const before = await getCharacter(db, accountId);
    if (!before) throw new ApiError(404, 'no_character', '캐릭터를 먼저 만들어 주세요.');
    if (before.activePlayId !== playId) throw replaced();
    if (!before.classReselectPending) throw alreadyReselected();
    // A run the server goes on with fights with the old class: it ends first, in the queue of the hunt's own writes.
    await plaza.endHunt(before.id);
    const saved = await reselectCharacterClass(db, readSessionCookie(config, req), playId, classId, applyDefaultLook);
    plaza.refresh(saved);
    res.json({ character: await withPets(db, saved), version: saved.version });
  }));

  app.post('/api/character/rename', route(async (req, res) => {
    const { playId, nickname } = parse(renameBody, req.body);
    const saved = await renameCharacter(db, readSessionCookie(config, req), playId, nickname);
    plaza.refresh(saved);
    res.json({ nickname: saved.nickname });
  }));

  // Pets (docs/40-pets.md). Taming goes over the plaza connection; these change a pet already kept.
  app.post('/api/pet/rename', route(async (req, res) => {
    const body = parse(petRenameBody, req.body);
    refuseWhileHunting(body.playId, 'pet');
    const { characterId, pet } = await renameOwnedPet(db, readSessionCookie(config, req), body);
    plaza.setPet(characterId, pet);
    res.json({ pet, active: activePetOf([pet], Date.now()) });
  }));
  app.post('/api/pet/follow', route(async (req, res) => {
    const body = parse(petReleaseBody, req.body);
    refuseWhileHunting(body.playId, 'pet');
    const { characterId, pets } = await followOwnedPet(db, readSessionCookie(config, req), body);
    plaza.setRoster(characterId, pets);
    res.json({ pets });
  }));
  app.post('/api/pet/release', route(async (req, res) => {
    const body = parse(petReleaseBody, req.body);
    refuseWhileHunting(body.playId, 'pet');
    const { characterId, pets } = await releaseOwnedPet(db, readSessionCookie(config, req), body);
    plaza.setRoster(characterId, pets);
    res.json({ ok: true });
  }));
  /** The following pet was stroked: bond up, once every two hours (409 pet_stroked before that). */
  app.post('/api/pet/stroke', route(async (req, res) => {
    const body = parse(petReleaseBody, req.body);
    refuseWhileHunting(body.playId, 'pet');
    const { characterId, pet, bondGained, leveledUp } = await strokeOwnedPet(db, readSessionCookie(config, req), body);
    plaza.petFed(characterId, pet, 'stroked');
    res.json({ pet, bondGained, leveledUp });
  }));
  /** One food from the bag to the pet: fullness and bond up (docs/40-pets.md). A full pet or no such food is a 409. */
  app.post('/api/pet/feed', route(async (req, res) => {
    const body = parse(petFeedBody, req.body);
    refuseWhileHunting(body.playId, 'pet');
    const out = await feedOwnedPet(db, readSessionCookie(config, req), body);
    // A repeat (its first answer got lost) changed nothing: no second cheer for everybody around.
    if (out.fresh && out.pet) plaza.petFed(out.characterId, out.pet);
    const client = toClient(out.character);
    res.json({
      pet: out.pet, gained: out.gained, bondGained: out.bondGained, leveledUp: out.leveledUp, foodId: out.foodId,
      version: out.version, profile: { ...client.profile, pets: await getPetsOf(db, out.characterId) },
    });
  }));

  app.post('/api/art', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    if (!artChanges.take(accountId)) throw new ApiError(429, 'rate_limited', '사진을 너무 자주 바꿨어요. 잠시 후 다시 시도해 주세요.');
    const { playId, kind, image } = parse(artBody, req.body);
    plaza.artChanged(await saveArt(db, readSessionCookie(config, req), playId, kind, image));
    res.json({ ok: true });
  }));
  // Others' pictures are shown only to the people they are in a dungeon with.
  app.get(['/api/art', '/api/art/:characterId'], route(async (req, res) => {
    const { accountId } = await requireSession(req);
    const ownId = await characterIdOf(db, accountId);
    const wanted = req.params.characterId ? String(req.params.characterId) : ownId;
    if (!ownId || !wanted || !plaza.together(ownId, wanted)) throw new ApiError(404, 'not_found', '찾을 수 없습니다.');
    res.json(await readArt(db, wanted));
  }));

  app.post('/api/report', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    if (!reportsMade.take(accountId)) throw new ApiError(429, 'rate_limited', '신고를 너무 자주 보냈어요. 잠시 후 다시 시도해 주세요.');
    await fileReport(db, readSessionCookie(config, req), parse(reportBody, req.body), plaza.recentChatsOf);
    res.json({ ok: true });
  }));

  /** Names for the block list, which stores only ids because players can rename. */
  app.post('/api/characters/names', route(async (req, res) => {
    await requireSession(req);
    res.json({ names: await nicknamesOf(db, parse(namesBody, req.body).ids) });
  }));

  app.get('/api/raid/:bossId', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    res.json(await raidRanking(db, parse(bossId, req.params.bossId), await characterIdOf(db, accountId)));
  }));
  app.post('/api/raid/clear', route(async (req, res) => {
    await requireSession(req);
    throw new ApiError(400, 'server_only', '클라이언트 측정 기록은 등록할 수 없습니다.');
  }));

  /** 400 rather than 409, which tells the game that this tab is outdated. */
  const refuseWhileHunting = (playId: string, action: GameAction) => {
    if (plaza.mayNot(playId, action)) throw new ApiError(400, 'hunting', HUNTING_REFUSAL);
  };
  const sendMail = async (res: Response, result: MailResult) => {
    if (result.recipientAccountId) plaza.notify(result.recipientAccountId, { type: 'mail' });
    res.json({ character: await withPets(db, result.character), letters: result.letters });
  };

  app.get('/api/mail', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    const id = await characterIdOf(db, accountId);
    res.json({ letters: id ? await listLetters(db, id) : [] });
  }));
  app.post('/api/mail/recipient', route(async (req, res) => {
    const body = parse(z.strictObject({ ...playing, to: z.string().max(40) }), req.body);
    res.json(await resolveRecipient(db, readSessionCookie(config, req), body.playId, body.to));
  }));
  app.post('/api/mail/send', route(async (req, res) => {
    const body = parse(sendBody, req.body);
    refuseWhileHunting(body.playId, 'sendMail');
    await sendMail(res, await sendLetter(db, readSessionCookie(config, req), body, config.mailAttachments));
  }));
  app.post('/api/mail/claim', route(async (req, res) => {
    const body = parse(claimBody, req.body);
    refuseWhileHunting(body.playId, 'claimMail');
    await sendMail(res, await claimLetter(db, readSessionCookie(config, req), body));
  }));
  app.post('/api/mail/remove', route(async (req, res) => {
    const body = parse(removeBody, req.body);
    refuseWhileHunting(body.playId, 'claimMail');
    await sendMail(res, await removeLetter(db, readSessionCookie(config, req), body));
  }));

  // Notices and GMs (docs/36-gm-account-plan.md). Others are told only after the change is stored, and once.
  app.get('/api/notices', route(async (req, res) => {
    await requireSession(req);
    res.json({ notices: await listNotices(db) });
  }));
  const megaphone = createMegaphone();
  app.post('/api/gm/megaphone', route(async (req, res) => {
    const { answer, fresh } = await megaphone(db, readSessionCookie(config, req), parse(megaphoneBody, req.body));
    if (fresh) plaza.announce({ type: 'megaphone', ...answer });
    res.json(answer);
  }));
  const noticeRoute = <A extends keyof typeof noticeBodies>(
    action: A, run: (token: string | undefined, body: z.infer<(typeof noticeBodies)[A]>) => Promise<{ answer: object; fresh: boolean }>,
  ) => app.post(`/api/gm/notices/${action}`, route(async (req, res) => {
    const { answer, fresh } = await run(readSessionCookie(config, req), parse(noticeBodies[action] as unknown as z.ZodType<z.infer<(typeof noticeBodies)[A]>>, req.body));
    if (fresh) plaza.announce({ type: 'notice' });
    res.json(answer);
  }));
  noticeRoute('create', (token, body) => createNotice(db, token, body));
  noticeRoute('update', (token, body) => updateNotice(db, token, body));
  noticeRoute('remove', (token, body) => removeNotice(db, token, body));

  // Farm (docs/26-farm-design.md). Like every other route here it lives under /api.
  const farm = createFarm();
  app.get('/api/farm/state', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    const id = await characterIdOf(db, accountId);
    if (!id) throw new ApiError(404, 'no_character', '캐릭터를 먼저 만들어 주세요.');
    res.json(await getFarmState(db, id));
  }));
  for (const action of ['buy', 'till', 'plant', 'water', 'harvest'] as const) {
    app.post(`/api/farm/${action}`, route(async (req, res) => {
      const body = parse(farmBody, req.body);
      refuseWhileHunting(body.playId, 'farm');
      const out = await farm[action](db, readSessionCookie(config, req), body);
      res.json({ ...(await withPets(db, out.character)), plot: out.plot, helperExp: out.helperExp, harvest: out.harvest, myPlotCount: out.myPlotCount, nextPlotPrice: out.nextPlotPrice, waterLeft: out.waterLeft, tillResult: out.tillResult });
    }));
  }
  app.post('/api/farm/well', route(async (req, res) => {
    const body = parse(wellBody, req.body);
    refuseWhileHunting(body.playId, 'farm');
    const out = await farm.well(db, readSessionCookie(config, req), body);
    res.json({ ...(await withPets(db, out.character)), waterLeft: out.waterLeft });
  }));

  // Ranch (docs/35-ranch-design.md). The ranch itself comes over the plaza connection; these are the writes that are stored.
  const { ranch } = plaza;
  app.get('/api/ranch/keeper', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    const id = await characterIdOf(db, accountId);
    if (!id) throw new ApiError(404, 'no_character', '캐릭터를 먼저 만들어 주세요.');
    res.json(await ranch.keeper(id));
  }));
  const ranchRoute = <A extends keyof typeof ranchBodies>(
    action: A, run: (token: string | undefined, body: z.infer<(typeof ranchBodies)[A]>) => ReturnType<typeof ranch.feed>,
  ) => app.post(`/api/ranch/${action}`, route(async (req, res) => {
    const body = parse(ranchBodies[action] as unknown as z.ZodType<z.infer<(typeof ranchBodies)[A]>>, req.body);
    refuseWhileHunting(body.playId, 'ranch');
    res.json(await run(readSessionCookie(config, req), body));
  }));
  ranchRoute('buy', (token, body) => ranch.buy(token, body, randomUUID()));
  ranchRoute('feed', ranch.feed);
  ranchRoute('care', ranch.care);
  ranchRoute('harvest', ranch.harvest);
  ranchRoute('sell', ranch.sell);
  ranchRoute('release', ranch.release);
  ranchRoute('craft', ranch.craft);

  app.use((_req, _res) => {
    throw new ApiError(404, 'not_found', '찾을 수 없습니다.');
  });

  const onError: ErrorRequestHandler = (err, req, res, _next) => {
    if (err instanceof ApiError) return void res.status(err.status).json({ error: err.code, message: err.message });
    const status = (err as { status?: unknown })?.status;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return void res.status(status).json({ error: 'invalid_request', message: '요청을 읽을 수 없습니다.' });
    }
    // Driver errors can carry query parameters; log only what identifies the failure.
    const cause = (err as { cause?: { code?: string } })?.cause;
    console.error(`[api] ${req.method} ${req.path} failed:`, cause?.code ?? (err as Error)?.name ?? 'unknown');
    res.status(500).json({ error: 'server_error', message: '서버에서 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
  };
  app.use(onError);
  return app;
}
