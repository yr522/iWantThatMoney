import { ARCHER_LEAP, getSkillBar, getSkillDef, type ClassSkillDef, type StarterClassId } from '@moratorium/shared';

export {
  MAGE_POTION_TOSS_SKILL,
  STAR_SCRAWL_POUR_SEC,
  STAR_SCRAWL_HOLD_SEC,
  MAGE_STAR_SCRAWL_SKILL,
  GIANT_BALL_BURST_RADIUS,
  GIANT_BALL_SCALE,
  MAGE_GIANT_BALL_SKILL,
  ROSE_WINDOW_SEC,
  MAGE_ROSE_CATHEDRAL_SKILL,
  MAGE_SCATTER_SKILL,
  MAGE_SKILLS,
  SPIRIT_REND_HIT_SEC,
  PRIEST_SPIRIT_REND_SKILL,
  PRIEST_PRAYER_SKILL,
  SOUL_JUDGMENT_SEC,
  PRIEST_SOUL_JUDGMENT_SKILL,
  PRIEST_HOLY_GROUND_SKILL,
  PRIEST_LIGHT_STEP_SKILL,
  PRIEST_GRASP_SKILL,
  PRIEST_SKILLS,
} from '@moratorium/shared';

/** What sits on each key: A, S, R (ultimate), Space, D, F. */
export const practiceSlotSkills = (classId: StarterClassId): readonly (ClassSkillDef | null)[] => getSkillBar(classId);

/** Also finds the leap, which Space turns into after the slide. */
export function getRemakeSkillDef(classId: StarterClassId, skillId: string | null | undefined): ClassSkillDef | null {
  return getSkillDef(classId, skillId) ?? (classId === 'archer' && skillId === ARCHER_LEAP.id ? ARCHER_LEAP : null);
}
