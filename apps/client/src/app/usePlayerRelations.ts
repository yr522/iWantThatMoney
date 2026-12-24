import { BLOCKED_MAX, BOOKMARKS_MAX, type ChatMessage, type PlazaPlayerSnapshot } from '@moratorium/shared';
import type { Dispatch, SetStateAction } from 'react';
import type { GameCore } from './core';

/** What a player does with another player: bookmark, whisper (demo only), block. */
export function usePlayerRelations({ session, profile, setProfile, addNotice }: GameCore, setChats: Dispatch<SetStateAction<ChatMessage[]>>) {
  const handleToggleBookmark = (target: PlazaPlayerSnapshot): string => {
    const saved = profile?.bookmarkedOcs ?? [];
    const removing = saved.some((b) => b.id === target.id);
    if (!removing && saved.length >= BOOKMARKS_MAX) return `관심 자캐는 ${BOOKMARKS_MAX}명까지 등록할 수 있어요.`;
    setProfile((prev) => {
      if (!prev) return prev;
      const cur = prev.bookmarkedOcs ?? [];
      const exists = cur.some((b) => b.id === target.id);
      const next = exists
        ? cur.filter((b) => b.id !== target.id)
        : [
            ...cur,
            {
              id: target.id,
              nickname: target.nickname,
              classId: target.classId,
              level: target.level,
              title: target.title,
              bio: '',
              appearance: target.appearance,
            },
          ];
      return { ...prev, bookmarkedOcs: next };
    });
    return removing ? '관심 자캐에서 해제했습니다.' : '관심 자캐로 등록했습니다.';
  };

  const handleWhisper = (target: PlazaPlayerSnapshot, msg: string) => {
    if (!profile) return;
    setChats((prev) => [
      ...prev.slice(-39),
      {
        id: `wh_${Date.now()}`,
        senderId: profile.id,
        senderName: `귓속말 → ${target.nickname}`,
        senderClass: profile.classId,
        text: msg,
        timestamp: Date.now(),
        system: true,
      },
    ]);
  };

  const handleBlockPlayer = (target: PlazaPlayerSnapshot) => {
    if ((profile?.blockedIds?.length ?? 0) >= BLOCKED_MAX) {
      addNotice(`차단은 ${BLOCKED_MAX}명까지 할 수 있어요. 설정에서 먼저 정리해 주세요.`);
      return;
    }
    setProfile((prev) => {
      if (!prev) return prev;
      const next = Array.from(new Set([...(prev.blockedIds ?? []), target.id]));
      return { ...prev, blockedIds: next };
    });
    addNotice(`${target.nickname}님을 차단했어요.${session ? ' 설정에서 풀 수 있어요.' : ''}`);
  };

  const handleUnblockPlayer = (id: string) => {
    setProfile((prev) => {
      if (!prev) return prev;
      return { ...prev, blockedIds: (prev.blockedIds ?? []).filter((b) => b !== id) };
    });
  };

  return { handleToggleBookmark, handleWhisper, handleBlockPlayer, handleUnblockPlayer };
}
