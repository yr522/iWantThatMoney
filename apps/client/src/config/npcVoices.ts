/** NPC 대화를 시작하고 끝낼 때 트는 음성. 값은 assets/sounds/voice/ 의 파일 이름(확장자 제외)이다. */
export const NPC_VOICES: Record<string, { greet: string; bye: string }> = {
  npc_poko: { greet: '집배원_인사', bye: '집배원_작별' },
};
