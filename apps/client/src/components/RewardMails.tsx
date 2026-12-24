import React, { useState } from 'react';
import { PAPERS, WELCOME_MAIL } from '@moratorium/shared';
import { MailRow, MailSplit, ReadingPane, TrashButton, mailState, pointButton } from './MailParts';

export interface RewardMailProps {
  /** Pending idle reward, or null when there is none. */
  offlineReward: { exp: number; gold: number; enhanceStones: number } | null;
  welcomeClaimed: boolean;
  onClaimOfflineReward: () => void;
  onClaimWelcome: () => void;
}

interface ReadState {
  read: Set<string>;
  markRead: (id: string) => void;
  hidden: Set<string>;
  hide: (id: string) => void;
}

interface MailEntry {
  id: string;
  from: string;
  title: string;
  rewards: string[];
  msg: string;
  isOffline?: boolean;
}

/** System reward mail, shown as the "보상 우편" tab of the post office. */
export const RewardMails: React.FC<RewardMailProps & ReadState> = ({
  offlineReward,
  welcomeClaimed,
  onClaimOfflineReward,
  onClaimWelcome,
  read,
  markRead,
  hidden,
  hide,
}) => {
  const [selectedId, setSelectedId] = useState('');
  const isClaimed = (m: MailEntry) => !m.isOffline && welcomeClaimed;

  // Hidden mail is remembered by nickname; a new character with a used name must still see what it has not claimed.
  const mails: MailEntry[] = [
    ...(offlineReward
      ? [
          {
            id: 'offline_reward',
            from: '시스템',
            title: '오프라인 방치 수확 보상',
            rewards: [`경험치 ${offlineReward.exp.toLocaleString()}`, `${offlineReward.gold.toLocaleString()}G`, `강화석 × ${offlineReward.enhanceStones}`],
            msg: '접속하지 않은 동안 모험가가 자동으로 모아둔 전리품입니다. 사냥 중 쓴 물약 비용(예상치)을 뺀 순수익이 지급됩니다. 받지 않은 보상은 최대 12시간분까지 쌓입니다.',
            isOffline: true,
          },
        ]
      : []),
    {
      id: WELCOME_MAIL.id,
      from: '운영팀',
      title: '솔라리스 광장 환영 선물',
      rewards: [`별조각 × ${WELCOME_MAIL.starShards}`],
      msg: '모라토리엄 : 빌린 낮의 도시에 오신 것을 환영합니다. 즐거운 모험 되세요!',
    },
  ].filter((m) => !(hidden.has(m.id) && isClaimed(m)));

  const cur = mails.find((m) => m.id === selectedId) ?? mails[0];
  const curId = cur?.id;
  React.useEffect(() => {
    if (curId) markRead(curId);
  }, [curId, markRead]);
  if (!cur) return <p className="h-full flex items-center justify-center font-bold text-ui-text-2">받은 보상 우편이 없습니다.</p>;
  const claim = (m: MailEntry) => (m.isOffline ? onClaimOfflineReward() : onClaimWelcome());

  return (
    <MailSplit
      list={mails.map((m) => (
        <MailRow
          key={m.id}
          title={m.title}
          from={m.from}
          when="기한 없음"
          active={m.id === cur.id}
          state={mailState(read.has(m.id), true, isClaimed(m))}
          onSelect={() => setSelectedId(m.id)}
        />
      ))}
      pane={
        <ReadingPane
          title={cur.title}
          meta={[['보낸 사람', cur.from], ['기한', '없음']]}
          body={cur.msg}
          paper={PAPERS[0].color}
          stamp
          attachments={cur.rewards}
          claimed={isClaimed(cur)}
          action={
            <button type="button" disabled={isClaimed(cur)} onClick={() => claim(cur)} className={pointButton}>
              {isClaimed(cur) ? '받기 완료' : '보상 받기'}
            </button>
          }
          corner={<TrashButton disabled={!isClaimed(cur)} hint="보상을 받은 뒤에 지울 수 있어요" onDelete={() => hide(cur.id)} />}
        />
      }
    />
  );
};
