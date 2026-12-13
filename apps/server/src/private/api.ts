import express, { type ErrorRequestHandler, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { BIO_LENGTH_MAX, isStarterClassId, type CharacterProfile, type StarterClassId } from '@moratorium/shared';
import {
  ApiError, SESSION_DAYS, createCharacter, findSession, getCharacter, logout, recover, signedOut, signup, startPlay,
  type Character, type Credentials,
} from './accounts.js';
import type { Config } from './config.js';
import type { Database } from './db/client.js';
import type { Plaza } from './plaza.js';
import { KeyedLimiter } from './rateLimit.js';
import { cameThroughProxy, clientIp, hasAllowedOrigin, readSessionCookie, sessionCookie } from './request.js';

const codeBody = z.object({ code: z.string().min(1).max(80) });
const characterBody = z.object({
  nickname: z.string().max(40),
  bio: z.string().max(BIO_LENGTH_MAX).default(''),
  classId: z.custom<StarterClassId>(isStarterClassId),
  appearance: z.record(z.string(), z.unknown()),
});

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new ApiError(400, 'invalid_request', '입력 내용을 확인해 주세요.');
  return result.data;
}

const toClient = (c: Character): { version: number; profile: CharacterProfile } => ({
  version: c.version,
  profile: { ...c.profile, id: c.id, nickname: c.nickname },
});

/** Express 4 ignores rejected handlers; forward them to the error handler. */
const route = (fn: (req: Request, res: Response) => Promise<void>): RequestHandler => (req, res, next) => void fn(req, res).catch(next);

export function createApi(config: Config, db: Database, plaza: Plaza) {
  const app = express();
  app.disable('x-powered-by');
  app.disable('etag');

  // Liveness only. It must not query the database, or the platform's checks would keep it awake.
  app.get('/health', (_req, res) => void res.json({ ok: true }));

  const perIp = new KeyedLimiter(5, 60);
  const codeAttempts = new KeyedLimiter(1 / 60, 10);

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!cameThroughProxy(config, req)) throw new ApiError(403, 'forbidden', '접근할 수 없습니다.');
    if (!perIp.take(clientIp(config, req))) throw new ApiError(429, 'rate_limited', '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.');
    if (req.method !== 'GET' && (!hasAllowedOrigin(config, req) || !req.is('application/json'))) {
      throw new ApiError(403, 'forbidden', '허용되지 않은 요청입니다.');
    }
    next();
  });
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
    const credentials = await recover(db, parse(codeBody, req.body).code);
    plaza.disconnect(credentials.accountId, 'signed_out');
    sendCredentials(res, credentials, 200);
  }));

  app.post('/api/auth/logout', route(async (req, res) => {
    const accountId = await logout(db, readSessionCookie(config, req));
    if (accountId) plaza.disconnect(accountId, 'signed_out');
    res.set('Set-Cookie', sessionCookie(config, '', 0));
    res.json({ ok: true });
  }));

  app.get('/api/me', route(async (req, res) => {
    const { accountId } = await requireSession(req);
    const character = await getCharacter(db, accountId);
    res.json({ character: character && toClient(character) });
  }));

  app.post('/api/character', route(async (req, res) => {
    await requireSession(req);
    res.status(201).json({ character: toClient(await createCharacter(db, readSessionCookie(config, req), parse(characterBody, req.body))) });
  }));

  app.post('/api/play/start', route(async (req, res) => {
    const { playId, character } = await startPlay(db, readSessionCookie(config, req));
    plaza.disconnect(character.accountId, 'replaced', playId);
    res.json({ playId, character: toClient(character) });
  }));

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
