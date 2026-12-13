import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

// 32 symbols without 0/O/1/I, so one random byte maps evenly (256 / 32).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Every secret here has 128+ random bits, so a plain SHA-256 is enough (no password stretching needed). */
export const hashSecret = (value: string): string => createHash('sha256').update(value).digest('hex');

export const newSessionToken = (): string => randomBytes(32).toString('base64url');

/** 28 symbols = 140 bits, e.g. SOL-ABCD-… (recovery) or DAY-ABCD-… (invite). */
export function newCode(prefix: 'SOL' | 'DAY'): string {
  const chars = Array.from(randomBytes(28), (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${prefix}-${chars.match(/.{4}/g)!.join('-')}`;
}

/** Forgive case, spaces and missing dashes when a player types a code. */
export function canonicalCode(input: string): string {
  const flat = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${flat.slice(0, 3)}-${(flat.slice(3).match(/.{1,4}/g) ?? []).join('-')}`;
}

export function secretsEqual(a: string, b: string): boolean {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}
