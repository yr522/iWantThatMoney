import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { CharacterProfile } from '@moratorium/shared';
import App from '../App';
import { upgradeProfile } from '../game/profileUpgrade';
import { isTransient, messageOf, RequestError } from '../network/api';
import {
  OnlineSession, createOnlineCharacter, deleteOnlineCharacter, signInWithRecovery, signOut, signUp, whoAmI, type OnlineStart,
} from '../network/online';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { ClassReselectModal } from './ClassReselectModal';
import { DeleteCharacter } from './DeleteCharacter';
import { RecoveryCode } from './RecoveryCode';
import { SignOut } from './SignOut';
import { TitleCreateScreen } from './TitleCreateScreen';

type Step =
  | { name: 'checking' }
  | { name: 'unreachable'; message: string }
  | { name: 'signedOut' }
  | { name: 'recoveryCode'; code: string }
  | { name: 'create' }
  | { name: 'ready'; profile: CharacterProfile }
  /** Play has started in this tab and what it had unsaved is stored; the free class choice comes before the game. */
  | { name: 'reselect'; online: OnlineStart }
  | { name: 'playing'; online: OnlineStart };

const WAKE_LIMIT_MS = 120_000;
const mayBeWaking = (err: unknown) => isTransient(err) && navigator.onLine;

/** Sign-in and character creation for the private server. The game itself starts with a session in hand. */
export function OnlineGate() {
  const [step, setStep] = useState<Step>({ name: 'checking' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const checkId = useRef(0);
  const check = async () => {
    const id = ++checkId.current;
    setStep({ name: 'checking' });
    const giveUpAt = Date.now() + WAKE_LIMIT_MS;
    try {
      const me = await whoAmI().catch(async function retry(err: unknown): ReturnType<typeof whoAmI> {
        // The free server sleeps when nobody plays; opening the page wakes it.
        if (id !== checkId.current || !mayBeWaking(err) || Date.now() > giveUpAt) throw err;
        await new Promise((r) => setTimeout(r, 4000));
        return whoAmI().catch(retry);
      });
      if (id !== checkId.current) return;
      if (!me) setStep({ name: 'signedOut' });
      else if (!me.character) setStep({ name: 'create' });
      else setStep({ name: 'ready', profile: upgradeProfile(me.character.profile) });
    } catch (err) {
      if (id === checkId.current) setStep({ name: 'unreachable', message: messageOf(err) });
    }
  };
  useEffect(() => {
    void check();
    return () => void checkId.current++;
  }, []);

  /** One request at a time; a failure is shown where the player is. */
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(messageOf(err));
      if (err instanceof RequestError && err.code === 'signed_out') {
        setDeleting(false);
        setStep({ name: 'signedOut' });
      } else if (err instanceof RequestError && err.code === 'no_character') {
        // Deleted in another tab or on another device: on to making a new one.
        setDeleting(false);
        setError('');
        await check();
      } else if (err instanceof RequestError && err.code === 'replaced') {
        // Another tab took over while the class was being chosen: this one starts again from the character card.
        await check();
      }
    } finally {
      setBusy(false);
    }
  };
  /** Takes over play; a character with the free class choice open is asked first. */
  const begin = async () => {
    const online = await OnlineSession.start(upgradeProfile);
    setStep(online.classReselectPending ? { name: 'reselect', online } : { name: 'playing', online });
  };
  const enter = () => run(begin);

  switch (step.name) {
    case 'playing':
      return <App online={step.online} />;
    case 'reselect': {
      const { online } = step;
      return (
        <div className="h-dvh w-full bg-[var(--theme-sub)]">
          <ClassReselectModal
            profile={online.profile}
            busy={busy}
            error={error}
            onConfirm={(classId, applyDefaultLook) =>
              void run(async () => {
                const out = await online.session.reselectClass(classId, applyDefaultLook);
                // Letters are not part of the character; the ones from the start still hold.
                const profile = upgradeProfile({ ...out.profile, letters: online.profile.letters });
                // Shown in the game's chat log with the other start notices.
                const notices = out.notice ? [...online.notices, out.notice] : online.notices;
                setStep({ name: 'playing', online: { ...online, profile, quests: out.quests ?? online.quests, notices, classReselectPending: false } });
              })
            }
          />
        </div>
      );
    }
    case 'create':
      return (
        <TitleCreateScreen
          existingProfile={null}
          onContinue={() => {}}
          online={{ busy, error }}
          onCreate={(draft) =>
            void run(async () => {
              await createOnlineCharacter(draft).catch((err: unknown) => {
                // The character was made, but its answer got lost.
                if (!(err instanceof RequestError && err.code === 'character_exists')) throw err;
              });
              await begin();
            })
          }
        />
      );
    case 'checking':
      return <Frame><Waiting text="서버에 연결하는 중이에요" /></Frame>;
    case 'unreachable':
      return (
        <Frame>
          <p role="alert" className="text-[14px] text-[#1E1E1E]">{step.message}</p>
          <button className={primary} onClick={() => void check()}>다시 연결하기</button>
        </Frame>
      );
    case 'signedOut':
      return (
        <Frame>
          <CodeForm
            busy={busy}
            error={error}
            onSubmit={(kind, code) =>
              void run(async () => {
                if (kind === 'invite') {
                  const { recoveryCode } = await signUp(code);
                  setStep({ name: 'recoveryCode', code: recoveryCode });
                } else {
                  await signInWithRecovery(code);
                  await check();
                }
              })
            }
          />
        </Frame>
      );
    case 'recoveryCode':
      return (
        <Frame>
          <div className="space-y-1.5">
            <h2 className={heading}>복구 코드를 보관해 주세요</h2>
            <p className={body}>다른 기기에서 이어 하거나 로그인이 풀렸을 때 필요해요. 설정에서 재발급하기 전까지 이 코드를 계속 쓸 수 있어요.</p>
          </div>
          <RecoveryCode code={step.code} />
          <button className={primary} onClick={() => void check()}>보관했어요</button>
        </Frame>
      );
    case 'ready': {
      const { profile } = step;
      return (
        <Frame>
          <div className="flex flex-col items-center rounded-xl border border-[#E3DCCD] bg-[#EFE9DD] pb-4">
            <AvatarPreviewCanvas appearance={profile.appearance} scale={2} state="idle" />
            <div className="text-[17px] font-extrabold text-[#1E1E1E]">{profile.nickname}</div>
            <div className="text-[13px] text-[#4A453D]">Lv.{profile.level} · {profile.title}</div>
          </div>
          {error && <p role="alert" className={alert}>{error}</p>}
          {deleting ? (
            <DeleteCharacter
              nickname={profile.nickname}
              busy={busy}
              onCancel={() => { setError(''); setDeleting(false); }}
              onConfirm={(typed) =>
                void run(async () => {
                  await deleteOnlineCharacter(profile, typed);
                  setDeleting(false);
                  await check();
                })
              }
            />
          ) : (
            <>
              {busy ? <Waiting text="캐릭터를 불러오는 중이에요" /> : <button autoFocus className={primary} onClick={() => void enter()}>광장으로 입장</button>}
              <SignOut disabled={busy} onConfirm={() => void run(async () => { await signOut(); setStep({ name: 'signedOut' }); })} />
              {!busy && <button type="button" onClick={() => { setError(''); setDeleting(true); }} className="block mx-auto py-1 text-[13px] font-semibold text-[#4A453D] underline cursor-pointer">캐릭터 삭제</button>}
            </>
          )}
        </Frame>
      );
    }
  }
}

const primary = 'fantasy-btn-gold w-full py-3 text-[14px] cursor-pointer disabled:opacity-50 disabled:cursor-default';
const heading = 'text-[18px] font-extrabold text-[#1E1E1E]';
const body = 'text-[13px] leading-relaxed text-[#4A453D]';
const alert = 'text-[13px] font-bold text-[#B5483F]';

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="h-dvh w-full overflow-y-auto bg-[#1E1E1E] flex justify-center p-4" style={{ fontFamily: 'var(--font-editorial)' }}>
      <main className="my-auto w-full max-w-sm space-y-5">
        <h1 className="text-center font-serif-kr text-3xl font-bold text-[#FBF9F4]">
          모라토리엄 <span className="block text-xl mt-1 text-[#F7D782]">빌린 낮의 도시</span>
        </h1>
        <div className="fantasy-panel p-6 space-y-4">{children}</div>
      </main>
    </div>
  );
}

function Waiting({ text }: { text: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <p role="status" className="py-3 text-center text-[14px] font-bold text-[#1E1E1E]">
      {text}…
      {slow && <span className="block mt-1 text-[12px] font-medium text-[#4A453D]">한동안 아무도 없었다면 서버가 켜지는 데 1분쯤 걸려요.</span>}
    </p>
  );
}

const CODE_KINDS = {
  invite: { tab: '초대 코드', label: '받은 초대 코드', button: '새로 시작하기' },
  recovery: { tab: '복구 코드', label: '보관해 둔 복구 코드', button: '이어서 하기' },
};
type CodeKind = keyof typeof CODE_KINDS;

function CodeForm({ busy, error, onSubmit }: { busy: boolean; error: string; onSubmit: (kind: CodeKind, code: string) => void }) {
  const [kind, setKind] = useState<CodeKind>('invite');
  const [code, setCode] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim()) onSubmit(kind, code.trim());
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex gap-1 rounded-xl bg-[#ECE6DA] p-1">
        {(Object.keys(CODE_KINDS) as CodeKind[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            onClick={() => { setKind(id); setCode(''); }}
            className={`flex-1 rounded-lg py-2 text-[13px] font-bold cursor-pointer ${kind === id ? 'bg-white text-[#1E1E1E]' : 'text-[#4A453D]'}`}
          >
            {CODE_KINDS[id].tab}
          </button>
        ))}
      </div>
      <label className="block text-[13px] font-bold text-[#4A453D]">
        {CODE_KINDS[kind].label}
        <input
          data-silent
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={80}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          // 16px keeps iOS from zooming into the field
          className="mt-1.5 block w-full rounded-[10px] border border-[#C9BFAC] bg-white px-3 py-2.5 text-[16px] font-semibold text-[#1E1E1E]"
        />
      </label>
      {error && <p role="alert" className={alert}>{error}</p>}
      <button className={primary} disabled={busy || !code.trim()}>{busy ? '확인하는 중…' : CODE_KINDS[kind].button}</button>
    </form>
  );
}
