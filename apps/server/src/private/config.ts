import { z } from 'zod';
import { FARM_DEFAULT_ABANDON_DAYS } from '@moratorium/shared';

/**
 * Active accounts allowed, and also how many can be online at once.
 * Kept here instead of the host's settings so `npm run deploy:private` is all it takes to change it.
 */
export const MAX_PLAYERS = 20;

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(0).max(65535).default(2568),
    DATABASE_URL: z.string().min(1),
    /** Address players open in the browser. Drives the Origin check and the cookie policy. */
    PUBLIC_ORIGIN: z.url({ protocol: /^https?$/ }).transform((v) => new URL(v).origin),
    /** Shared with the Cloudflare Worker so the hosting address can't be used directly. */
    PROXY_SECRET: z.string().min(32).optional(),
    /** Set by the host. Lets the deploy script see which version is running. */
    RENDER_GIT_COMMIT: z.string().default('unknown'),
    ECONOMY_MODE: z.enum(['private', 'public']).default('private'),
    MAIL_ATTACHMENTS: z.enum(['on', 'off']).default('on'),
    /** Days without the owner acting before a farm plot is taken back (docs/26-farm-design.md). */
    FARM_ABANDON_DAYS: z.coerce.number().int().min(1).max(365).default(FARM_DEFAULT_ABANDON_DAYS),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    if (!env.PROXY_SECRET) ctx.addIssue({ code: 'custom', path: ['PROXY_SECRET'], message: 'required in production' });
    if (!env.PUBLIC_ORIGIN.startsWith('https://')) ctx.addIssue({ code: 'custom', path: ['PUBLIC_ORIGIN'], message: 'must be https in production' });
  });

export interface Config {
  port: number;
  databaseUrl: string;
  publicOrigin: string;
  secureCookie: boolean;
  proxySecret?: string;
  maxPlayers: number;
  economyMode: 'private' | 'public';
  mailAttachments: boolean;
  farmAbandonDays: number;
  version: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(env);
  // Report names only: values may contain the database password.
  if (!parsed.success) {
    throw new Error(`Invalid server settings: ${parsed.error.issues.map((i) => `${i.path.join('.')} (${i.message})`).join(', ')}`);
  }
  const e = parsed.data;
  return {
    port: e.PORT,
    databaseUrl: e.DATABASE_URL,
    publicOrigin: e.PUBLIC_ORIGIN,
    secureCookie: e.PUBLIC_ORIGIN.startsWith('https://'),
    proxySecret: e.PROXY_SECRET,
    maxPlayers: MAX_PLAYERS,
    economyMode: e.ECONOMY_MODE,
    mailAttachments: e.MAIL_ATTACHMENTS === 'on',
    farmAbandonDays: e.FARM_ABANDON_DAYS,
    version: e.RENDER_GIT_COMMIT,
  };
}
