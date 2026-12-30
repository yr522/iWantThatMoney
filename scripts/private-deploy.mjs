/**
 * Deploys the private server, then the game page: npm run deploy:private
 * The server goes first because an open page may be older than the server, but never newer.
 */
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { requireSettings } from './private-settings.mjs';

requireSettings('PUBLIC_ORIGIN', 'BACKEND_ORIGIN', 'RENDER_DEPLOY_HOOK');
const { PUBLIC_ORIGIN, BACKEND_ORIGIN, RENDER_DEPLOY_HOOK } = process.env;
const run = (command, env = {}) => execSync(command, { stdio: 'inherit', env: { ...process.env, ...env } });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

git('fetch', '-q', 'origin', 'main');
const commit = git('rev-parse', 'HEAD');
// The page is built from this folder, and everything in public/ becomes visible to visitors.
const loose = [git('status', '--porcelain', '--untracked-files=no'), git('ls-files', '-o', '--exclude-standard', 'apps', 'packages', 'deploy'), git('ls-files', '-o', 'apps/client/public')];
if (loose.some(Boolean)) stop(`커밋하지 않은 파일이 있어요:\n${loose.filter(Boolean).join('\n')}`);
if (commit !== git('rev-parse', 'origin/main')) stop('main에 푸시한 커밋만 배포할 수 있어요.');

// The bought music is not in git, so a deploy from a copy without it would bring back the old tune.
const bgmFolder = new URL('../assets/sounds/BGM', import.meta.url);
if (!existsSync(bgmFolder) || !readdirSync(bgmFolder).some((name) => name.endsWith('.ogg'))) stop('assets/sounds/BGM에 배경음악(.ogg)이 없어요. 원본이 있는 PC에서 배포하세요.');
// NPC voices are not in git either, and a build without them is silently mute.
const voiceNames = [...readFileSync(new URL('../apps/client/src/config/npcVoices.ts', import.meta.url), 'utf8').matchAll(/(?:greet|bye): '([^']+)'/g)].map((m) => m[1]);
const missingVoices = voiceNames.filter((name) => !existsSync(new URL(`../assets/sounds/voice/${name}.wav`, import.meta.url)));
if (missingVoices.length) stop(`assets/sounds/voice에 음성이 없어요: ${missingVoices.join(', ')}. 원본이 있는 PC에서 복사해 두고 배포하세요.`);

run('npm run test:private');
run('npm --workspace=apps/client run build:private');

const runningVersion = async () => {
  try {
    const r = await fetch(new URL('/health', BACKEND_ORIGIN), { signal: AbortSignal.timeout(70_000) });
    return (await r.json()).version;
  } catch {
    return undefined; // starting up
  }
};
if ((await runningVersion()) !== commit) {
  const hook = new URL(RENDER_DEPLOY_HOOK);
  hook.searchParams.set('ref', commit);
  const asked = await fetch(hook, { method: 'POST' });
  if (!asked.ok) stop(`Render가 배포 요청을 거절했어요 (${asked.status}).`);
  console.log('서버 배포 중… 몇 분 걸려요.');
  const giveUpAt = Date.now() + 20 * 60_000;
  while ((await runningVersion()) !== commit) {
    if (Date.now() > giveUpAt) stop('새 서버가 20분 안에 켜지지 않았어요. 이전 서버와 화면은 그대로예요. Render 로그를 확인하세요.');
    await new Promise((r) => setTimeout(r, 10_000));
  }
}

run(`npm run worker -- deploy --var BACKEND_ORIGIN:${new URL(BACKEND_ORIGIN).origin}`);

// Cloudflare needs a moment until the address serves the new page everywhere.
const builtPage = readFileSync(new URL('../apps/client/dist-private/index.html', import.meta.url), 'utf8');
const servedPage = () => fetch(PUBLIC_ORIGIN, { signal: AbortSignal.timeout(15_000) }).then((r) => r.text()).catch(() => undefined);
const pageGiveUpAt = Date.now() + 3 * 60_000;
while ((await servedPage()) !== builtPage) {
  if (Date.now() > pageGiveUpAt) stop('화면을 올렸지만 3분이 지나도 새 화면이 보이지 않아요.');
  await new Promise((r) => setTimeout(r, 5000));
}
run('node scripts/private-smoke.mjs', { SMOKE_INVITE: '' });
console.log(`배포 완료: ${PUBLIC_ORIGIN}`);
