import type { IncomingMessage } from 'node:http';
import type { Config } from './config.js';
import { secretsEqual } from './secrets.js';

// Set by deploy/cloudflare/worker.js.
const PROXY_HEADER = 'x-moratorium-proxy';
const CLIENT_IP_HEADER = 'x-moratorium-client-ip';

/** Checks shared by HTTP requests and WebSocket upgrades. */
export function cameThroughProxy(config: Config, req: IncomingMessage): boolean {
  if (!config.proxySecret) return true;
  const sent = req.headers[PROXY_HEADER];
  return typeof sent === 'string' && secretsEqual(sent, config.proxySecret);
}

export const hasAllowedOrigin = (config: Config, req: IncomingMessage): boolean => req.headers.origin === config.publicOrigin;

/** Only meaningful when the proxy secret proved who set it. cf-connecting-ip would be the same for everyone behind the Worker. */
export function clientIp(config: Config, req: IncomingMessage): string {
  const forwarded = req.headers[CLIENT_IP_HEADER];
  if (config.proxySecret && typeof forwarded === 'string') return forwarded;
  return req.socket.remoteAddress ?? 'unknown';
}

/** __Host- requires Secure, so plain-http local development uses the bare name. */
export const cookieName = (config: Config): string => (config.secureCookie ? '__Host-mora_session' : 'mora_session');

export function readSessionCookie(config: Config, req: IncomingMessage): string | undefined {
  const prefix = `${cookieName(config)}=`;
  return req.headers.cookie?.split(/;\s*/).find((c) => c.startsWith(prefix))?.slice(prefix.length);
}

export function sessionCookie(config: Config, token: string, maxAgeSec: number): string {
  return `${cookieName(config)}=${token}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax${config.secureCookie ? '; Secure' : ''}`;
}
