import React, { useEffect, useState } from 'react';
import type { PotionSettings } from '@moratorium/shared';
import { HP_THRESHOLD_OPTIONS, MP_THRESHOLD_OPTIONS } from '@moratorium/shared';
import { audioManager, DEFAULT_SFX_VOLUME, DEFAULT_BGM_VOLUME } from '../game/audioManager';
import { messageOf } from '../network/api';
import { QUALITY_LOCKED, defaultQuality, type GraphicsQuality } from '../game/graphicsQuality';
import { signOut, type OnlineSession } from '../network/online';
import { DraggableModalShell } from './DraggableModalShell';
import { RecoveryCode } from './RecoveryCode';
import { SignOut } from './SignOut';

interface Props {
  sfxOn: boolean;
  showFps: boolean;
  onShowFps: (on: boolean) => void;
  graphicsQuality: GraphicsQuality;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  potionSettings: PotionSettings;
  onChangePotionSettings: (patch: Partial<PotionSettings>) => void;
  /** Set on the private server. */
  session?: OnlineSession;
  blockedIds: string[];
  onUnblock: (id: string) => void;
  onToggleSfx: () => void;
  onClose: () => void;
}

const Toggle: React.FC<{ label: string; on: boolean; onClick: () => void }> = ({ label, on, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    aria-label={label}
    className={`shrink-0 w-[44px] h-[26px] rounded-full relative transition cursor-pointer ${on ? 'bg-[#B3262E]' : 'bg-[#C9BFAC]'}`}
  >
    <span className={`absolute top-[3px] w-[20px] h-[20px] rounded-full bg-white transition-all ${on ? 'left-[21px]' : 'left-[3px]'}`} />
  </button>
);

export const SettingsModal: React.FC<Props> = ({ sfxOn, showFps, onShowFps, graphicsQuality, onChangeGraphicsQuality, potionSettings, onChangePotionSettings, session, blockedIds, onUnblock, onToggleSfx, onClose }) => {
  // A code being issued replaces the old one, so the window stays until it has been shown.
  const [busy, setBusy] = useState(false);
  const [sfxVolume,setSfxVolume]=useState(()=>audioManager.getSfxVolume());
  const changeSfx=(value:number)=>{
    setSfxVolume(value);
    audioManager.setSfxVolume(value);
  };
  const [bgmVolume, setBgmVolume] = useState(() => audioManager.getBgmVolume());
  const changeBgmVolume = (volume: number) => {
    audioManager.setBgmVolume(volume);
    setBgmVolume(volume);
  };
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <DraggableModalShell
      eyebrow="Settings"
      title="설정"
      onClose={close}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              changeBgmVolume(DEFAULT_BGM_VOLUME);
              changeSfx(DEFAULT_SFX_VOLUME);
              if (!sfxOn) onToggleSfx();
              onShowFps(false);
              if (!QUALITY_LOCKED) onChangeGraphicsQuality(defaultQuality());
            }}
            className="px-4 py-2 rounded-[10px] border border-[#C9BFAC] bg-white text-[13px] font-semibold text-[#1E1E1E] hover:bg-[#ECE6DA] cursor-pointer"
          >
            기본값
          </button>
          <button
            type="button"
            onClick={close}
            className="px-4 py-2 rounded-[10px] bg-[#B3262E] text-[13px] font-bold text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer"
          >
            확인
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="bg-white border border-[#E3DCCD] rounded-xl px-4">
          <div className="flex items-center justify-between py-3.5 border-b border-[#E3DCCD] text-[14px] font-bold">
            <span className="shrink-0">배경음악 (BGM)</span>
            <span className="flex flex-1 items-center justify-end gap-2.5 pl-4">
              <input
                type="range"
                min={0}
                max={100}
                value={bgmVolume}
                onChange={(e) => changeBgmVolume(Number(e.target.value))}
                aria-label="배경음악 볼륨"
                className="w-full max-w-[200px] min-w-0 accent-[#B3262E] cursor-pointer"
              />
              <span className="w-[34px] shrink-0 text-right text-[13px] tabular-nums text-[#4A453D]">{bgmVolume}</span>
            </span>
          </div>
          <div className="flex items-center justify-between py-3.5 border-b border-[#E3DCCD] text-[14px] font-bold">
            <span className="shrink-0">효과음</span>
            <span className="flex flex-1 items-center justify-end gap-2.5 px-4">
              <input type="range" min={0} max={100} value={sfxVolume} aria-label="효과음 볼륨"
                disabled={!sfxOn} onChange={e=>changeSfx(Number(e.target.value))}
                onPointerUp={()=>audioManager.play('menu')} onKeyUp={()=>audioManager.play('menu')}
                className="w-full max-w-[160px] min-w-0 accent-[#B3262E] cursor-pointer"/>
              <span className="w-[32px] text-right tabular-nums">{sfxVolume}</span>
            </span>
            <Toggle label="효과음" on={sfxOn} onClick={onToggleSfx} />
          </div>
          <div className="flex items-center justify-between gap-3 py-3.5 border-b border-[#E3DCCD] text-[14px] font-bold">
            <span>
              프레임 표시 (FPS)
              <span className="block text-[12px] font-normal text-[#6E685E] mt-0.5">1초에 화면을 몇 번 그리는지 보여줘요. 숫자가 클수록 부드러워요.</span>
            </span>
            <Toggle label="프레임 표시" on={showFps} onClick={() => onShowFps(!showFps)} />
          </div>
          <div className="flex items-center justify-between py-3.5 text-[14px] font-bold">
            <span>
              그래픽 품질
              <span className="block text-[12px] font-normal text-[#6E685E] mt-0.5">
                {QUALITY_LOCKED
                  ? '준비 중이에요. 지금은 기기에 맞춰 자동으로 정해져요.'
                  : '해상도·물 반사·그림자·입자·프레임을 조절해요. 바꾸면 바로 적용돼요.'}
              </span>
            </span>
            <div className={`inline-flex shrink-0 bg-[#ECE6DA] rounded-[10px] p-[3px] gap-0.5 ${QUALITY_LOCKED ? 'opacity-50' : ''}`}>
              {(
                [
                  { id: 'low', label: '낮음' },
                  { id: 'mid', label: '보통' },
                  { id: 'high', label: '높음' },
                ] as const
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  disabled={QUALITY_LOCKED}
                  onClick={() => onChangeGraphicsQuality(q.id)}
                  className={`px-3 py-1 rounded-lg text-[12px] ${QUALITY_LOCKED ? 'cursor-not-allowed' : 'cursor-pointer'} ${
                    graphicsQuality === q.id
                      ? 'bg-white text-[#1E1E1E] font-extrabold border border-[#E3DCCD]'
                      : 'text-[#4A453D] font-semibold'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Auto potion (applies from the next dungeon entry) */}
        <div className="bg-white border border-[#E3DCCD] rounded-xl px-4">
          <div className="py-3 border-b border-[#E3DCCD]">
            <div className="text-[14px] font-bold">자동 물약</div>
            <div className="text-[12px] text-[#6E685E] mt-0.5">AUTO 사냥 중 기준 이하로 떨어지면 자동으로 마십니다. 다음 던전 입장부터 적용됩니다.</div>
          </div>
          {(
            [
              { key: 'hpThreshold', label: '체력 물약 사용 기준', options: HP_THRESHOLD_OPTIONS },
              { key: 'mpThreshold', label: '마나 물약 사용 기준', options: MP_THRESHOLD_OPTIONS },
            ] as const
          ).map((row) => (
            <div key={row.key} className="flex items-center justify-between py-3 border-b border-[#E3DCCD] text-[14px] font-bold">
              <span>{row.label}</span>
              <div className="inline-flex bg-[#ECE6DA] rounded-[10px] p-[3px] gap-0.5">
                {row.options.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onChangePotionSettings({ [row.key]: v })}
                    className={`px-2.5 py-1 rounded-lg text-[12px] cursor-pointer tabular-nums ${
                      Math.abs(potionSettings[row.key] - v) < 0.001
                        ? 'bg-white text-[#1E1E1E] font-extrabold border border-[#E3DCCD]'
                        : 'text-[#4A453D] font-semibold'
                    }`}
                  >
                    {Math.round(v * 100)}%
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between py-3.5 text-[14px] font-bold">
            <div>
              <div>물약 자동 구매</div>
              <div className="text-[12px] font-medium text-[#6E685E] mt-0.5">재고가 3개 미만이면 골드로 보충합니다. 골드가 없으면 회복 없이 계속 사냥합니다.</div>
            </div>
            <Toggle label="물약 자동 구매" on={potionSettings.autoBuy} onClick={() => onChangePotionSettings({ autoBuy: !potionSettings.autoBuy })} />
          </div>
        </div>

        {session && <BlockedSection session={session} ids={blockedIds} onUnblock={onUnblock} />}

        {session && <AccountSection session={session} busy={busy} setBusy={setBusy} />}
      </div>
    </DraggableModalShell>
  );
};

/** Blocked players can't be clicked anywhere in the game, so this is the only place to unblock them. */
const BlockedSection: React.FC<{ session: OnlineSession; ids: string[]; onUnblock: (id: string) => void }> = ({ session, ids, onUnblock }) => {
  const [names, setNames] = useState<Record<string, string> | null>(null);
  // Nobody can be blocked while this window is open, so the names are asked for once.
  const [asked] = useState(ids);
  useEffect(() => {
    if (!asked.length) return;
    let open = true;
    session.namesOf(asked).then(
      (found) => open && setNames(found),
      () => open && setNames({}),
    );
    return () => {
      open = false;
    };
  }, [session, asked]);
  return (
    <section className="bg-white border border-[#E3DCCD] rounded-xl p-4">
      <h3 className="text-[14px] font-bold">차단한 사람 {ids.length > 0 && <span className="tabular-nums text-[#6E685E]">{ids.length}</span>}</h3>
      <p className="text-[12px] text-[#4A453D] mt-0.5">
        {ids.length ? '서로 같은 파티가 되지 않고, 상대의 모습과 채팅이 보이지 않아요. 편지도 받지 않아요.' : '차단한 사람이 없어요.'}
      </p>
      {ids.length > 0 && (
        <ul className="mt-2 max-h-[220px] overflow-y-auto divide-y divide-[#E3DCCD]">
          {ids.map((id) => {
            const name = names?.[id] ?? (names ? '이름을 불러오지 못했어요' : '불러오는 중…');
            return (
              <li key={id} className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-[13px] font-semibold truncate">{name}</span>
                <button
                  type="button"
                  onClick={() => onUnblock(id)}
                  aria-label={`${name} 차단 해제`}
                  className="shrink-0 min-h-[44px] px-3.5 rounded-[10px] border border-[#C9BFAC] bg-[#F4F1EA] text-[12px] font-bold cursor-pointer"
                >
                  차단 해제
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

const AccountSection: React.FC<{ session: OnlineSession; busy: boolean; setBusy: (busy: boolean) => void }> = ({ session, busy, setBusy }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="bg-white border border-[#E3DCCD] rounded-xl p-4 space-y-3">
      <div>
        <h3 className="text-[14px] font-bold">복구 코드</h3>
        <p className="text-[12px] text-[#4A453D] mt-0.5">
          {code ? '새 코드예요. 이전 코드와 다른 기기 로그인은 이제 쓸 수 없어요.' : '다른 기기에서 이어 할 때 필요해요. 재발급을 누르기 전까지는 기존 코드가 유지돼요.'}
        </p>
      </div>
      {code ? (
        <RecoveryCode code={code} />
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(async () => setCode(await session.renewRecoveryCode()))}
          className="px-3.5 py-2 rounded-[10px] border border-[#C9BFAC] bg-[#F4F1EA] text-[13px] font-bold cursor-pointer disabled:opacity-50"
        >
          복구 코드 재발급
        </button>
      )}
      {error && <p role="alert" className="text-[12px] font-bold text-[#B5483F]">{error}</p>}
      <div className="border-t border-[#E3DCCD] pt-3">
        <SignOut
          disabled={busy}
          onConfirm={() => void run(async () => {
            await session.flush();
            await signOut();
            location.reload();
          })}
        />
      </div>
    </section>
  );
};
