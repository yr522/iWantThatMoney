import { CHARM, getSkillBar, GROUND_DEPTH_RATIO, RAIN, type SkillHitbox25D, type StarterClassId } from '@moratorium/shared';
import { crossSwingDef } from '../basicAttack';
import type { SolarisVfx3D } from './SolarisVfx3D';

const NO_HITBOX: SkillHitbox25D = { shape: 'box', rangeX: 0, minX: 0, halfZ: 0 };

/** Everything a class shows is drawn once out of sight, so that its first use costs no pause. */
export function warmUpClass(vfx: SolarisVfx3D, classId: StarterClassId, { x, y }: { x: number; y: number }) {
  for (const { fx, hitbox } of getSkillBar(classId).filter((s) => s !== null)) {
    const { vfxId, zone } = fx ?? {};
    if ((vfxId === 'priest_spirit_rend' || vfxId === 'priest_scripture') && hitbox) {
      vfx.warmUp({ kind: 'cast', vfxId, x, y, facing: 1, hitbox, hits: 1, intervalSec: 0, color: 0 });
      if (fx?.healsWeakest) vfx.warmUp({ kind: 'cast', vfxId: 'priest_heal_light', x, y, facing: 1, hitbox, hits: 1, intervalSec: 0, color: 0 });
    }
    if (!zone || (vfxId !== 'mage_rose_cathedral' && vfxId !== 'priest_soul_judgment' && vfxId !== 'priest_holy_ground')) continue;
    vfx.warmUp({ kind: 'zone', vfxId, x, y, radius: zone.radius, radiusZ: zone.radius / GROUND_DEPTH_RATIO, sec: zone.sec });
  }

  if (classId === 'mage') {
    vfx.warmUp({ kind: 'projectile', vfxId: 'mage_seeker_ball', x, y, groundY: y, vx: 1, life: 1, facing: 1 });
  }
  if (classId === 'healer') {
    const at = { vfxId: 'priest_cross_swing', x, y } as const;
    vfx.warmUp({ ...at, kind: 'cast', facing: 1, hitbox: crossSwingDef().hitbox!, hits: 1, intervalSec: 0, color: 0 });
    vfx.warmUp({ ...at, kind: 'impact' });
  }
  if (classId === 'archer') {
    const at = { vfxId: 'archer_shot', x, y } as const;
    vfx.warmUp({ ...at, kind: 'projectile', groundY: y, vx: 1, life: 1, facing: 1 });
    vfx.warmUp({ ...at, kind: 'impact' });
    vfx.warmUp({ kind: 'zone', vfxId: 'archer_charm', x, y, radius: CHARM.radius, radiusZ: CHARM.radius / GROUND_DEPTH_RATIO, sec: CHARM.sec });
    const rain = { vfxId: 'archer_rain', x, y, radius: RAIN.radius } as const;
    vfx.warmUp({ ...rain, kind: 'lob', toX: x, toY: y, flightSec: RAIN.drawSec, arcHeight: 0 });
    vfx.warmUp({ ...rain, kind: 'zone', radiusZ: RAIN.radius / GROUND_DEPTH_RATIO, sec: RAIN.sec });
  }
  if (classId === 'knight') {
    vfx.prepare();
    vfx.warmUp({ kind: 'impact', vfxId: 'knight_stage', x, y });
  }
  const heavyCasts = classId === 'archer'
    ? (['archer_shot', 'archer_charm', 'archer_pierce', 'archer_slide', 'archer_leap'] as const)
    : classId === 'knight'
      ? (['knight_slash', 'knight_first_light', 'knight_parry', 'knight_parry_hit', 'knight_slide', 'knight_horizon', 'knight_sunrise'] as const)
      : [];
  for (const vfxId of heavyCasts) {
    vfx.warmUp({ kind: 'cast', vfxId, x, y, facing: 1, hitbox: { ...NO_HITBOX, rangeX: 180 }, hits: 1, intervalSec: 0, color: 0 });
  }
}
