/** Operator settings for the private server, kept outside this public repository. */
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const SETTINGS_FILE = join(homedir(), '.moratorium', 'production.env');

export function requireSettings(...names) {
  if (existsSync(SETTINGS_FILE)) process.loadEnvFile(SETTINGS_FILE);
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) {
    console.error(`${SETTINGS_FILE} 파일에 다음 값이 필요해요: ${missing.join(', ')}`);
    process.exit(1);
  }
}
