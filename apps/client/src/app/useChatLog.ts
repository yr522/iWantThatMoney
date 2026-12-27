import { useCallback, useState } from 'react';
import type { ChatMessage } from '@moratorium/shared';

/** Lines that stay when the player goes somewhere else: they were not said by the people left behind. */
export const staysOnMove = (c: ChatMessage) => Boolean(c.system || c.megaphone);

/** The chat window: what players said, and lines from the game itself. */
export function useChatLog(notices: readonly string[] = []) {
  const [chats, setChats] = useState<ChatMessage[]>([
    {
      id: 'sys_welcome',
      senderId: 'system',
      senderName: '안내',
      senderClass: 'knight',
      text: '빌린 낮의 광장에 오신 걸 환영합니다! WASD/클릭으로 이동하고, 오른쪽 차원문에서 던전을 체험해 보세요.',
      timestamp: Date.now(),
      system: true,
    },
    ...notices.map((text, i): ChatMessage => ({
      id: `sys_notice_${i}`, senderId: 'system', senderName: '안내', senderClass: 'knight', text, timestamp: Date.now(), system: true,
    })),
  ]);
  const addNotice = useCallback((text: string) => {
    setChats((prev) => [
      ...prev.slice(-39),
      { id: `sys_${crypto.randomUUID()}`, senderId: 'system', senderName: '안내', senderClass: 'knight', text, timestamp: Date.now(), system: true },
    ]);
  }, []);
  return { chats, setChats, addNotice };
}
