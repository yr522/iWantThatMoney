const PARTICLES = { '을': ['을', '를'], '이': ['이', '가'], '은': ['은', '는'] } as const;

/** The particle that fits the last sound of `word`. */
export function particle(word: string, kind: keyof typeof PARTICLES): string {
  const last = word.charCodeAt(word.length - 1);
  const closed = last >= 0xac00 && last <= 0xd7a3 ? (last - 0xac00) % 28 > 0 : /[013678lmnr]$/i.test(word);
  return PARTICLES[kind][closed ? 0 : 1];
}

/** `withParticle('보리', '을')` is `보리를`. */
export const withParticle = (word: string, kind: keyof typeof PARTICLES) => word + particle(word, kind);
