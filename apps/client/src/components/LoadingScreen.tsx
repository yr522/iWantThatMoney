import { useEffect, useState } from 'react';

export interface SceneLoad {
  /** The place that opens next. */
  title: string;
  /** 0..1 */
  progress: number;
  /** It cannot be opened at all. */
  failed: boolean;
  /** The first one after signing in, which fetches the game's pictures as well. */
  opening: boolean;
  /** Who goes there together, and whose game is ready. */
  party?: ReadonlyArray<{ id: string; nickname: string; ready: boolean }>;
  /** Back out when it cannot be opened. */
  onLeave?: () => void;
}

const TIPS = [
  '사냥 중에 광장으로 나와도 캐릭터는 계속 싸워요.',
  '쉬는 동안의 방치 보상은 최대 12시간까지 쌓이고, 우편함에서 받아요.',
  '수동 던전의 주간 보상은 일주일에 한 번 받을 수 있어요.',
  '가방에서 요리를 먹으면 10분 동안 강해져요.',
  '여관 방은 하루에 한 번 빌릴 수 있고, 밤 12시에 초기화돼요.',
];

/** Covers the stage until a place can be shown. Looks like the plain stage at first, so a quick change does not flash. */
export function LoadingScreen({ title, progress, failed, opening, party, onLeave }: SceneLoad) {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);
  const percent = Math.round(progress * 100);
  return (
    <div className="ls-cover">
      <section className="ls-sheet" aria-label="불러오는 중">
        <p className="ls-eyebrow">{opening ? '게임을 준비하는 중' : '다음 장을 펼치는 중'}</p>
        <h2 className="ls-title">{opening ? '모라토리엄' : title}</h2>
        <div className="ls-row">
          <div className="ls-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="ls-ink" style={{ transform: `scaleX(${progress})` }} />
          </div>
          <span className="ls-percent">{percent}%</span>
        </div>
        {party && party.length > 1 && (
          <ul className="ls-party" aria-label="파티">
            {party.map((p) => (
              <li key={p.id} className={p.ready ? 'is-ready' : undefined}>
                <strong>{p.nickname}</strong>
                <span>{p.ready ? '준비 완료' : '불러오는 중'}</span>
              </li>
            ))}
          </ul>
        )}
        {failed ? (
          <>
            <p className="ls-tip" role="alert">화면을 열지 못했어요. 다시 불러와 주세요.</p>
            <button type="button" className="ui-btn-point ls-retry" onClick={() => window.location.reload()}>다시 불러오기</button>
            {onLeave && <button type="button" className="ui-btn-sub ls-retry ml-2" onClick={onLeave}>나가기</button>}
          </>
        ) : (
          <p className="ls-tip">{slow ? opening ? '필요한 그림을 미리 받고 있어요. 다음부터는 더 빨리 열려요.' : '인터넷이 느려서 조금 더 걸리고 있어요.' : tip}</p>
        )}
      </section>
    </div>
  );
}
