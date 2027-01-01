import type { ClassSkillDef, CrowdControl, StarterClassId } from '@moratorium/shared';
import type { Fighter, HuntEngine } from '../hunt/huntEngine';
import { ClassKit } from './classKit';
import { SkillRuntime, type SkillHost } from './skillRuntime';

/** Shown skills stun nobody. */
const NO_CROWD: Pick<CrowdControl, 'apply' | 'isStaggered' | 'tick'> = { apply: () => {}, isStaggered: () => false, tick: () => {} };

interface Shown {
  kit: ClassKit;
  rt: SkillRuntime;
}

/**
 * Shows what companions and other players do. What it does to the enemies is decided elsewhere (huntEngine.ts, or the
 * server for a matched party).
 */
export class FighterKits {
  private readonly shown = new Map<Fighter, Shown>();

  constructor(
    private readonly engine: HuntEngine,
    private readonly fx: (f: Fighter) => SkillHost['fx'],
  ) {}

  skill(f: Fighter, classId: StarterClassId, def: ClassSkillDef) {
    this.of(f, classId).kit.cast(def, { fillGauge: true });
  }

  basic(f: Fighter, classId: StarterClassId) {
    this.of(f, classId).kit.swing();
  }

  runtimeOf(f: Fighter): SkillRuntime | null {
    return this.shown.get(f)?.rt ?? null;
  }

  tick(dt: number) {
    const { companions, mates } = this.engine;
    for (const [f, { kit }] of this.shown) {
      if (![...companions, ...mates].includes(f as never)) {
        kit.clear();
        this.shown.delete(f);
        continue;
      }
      // where they stand is known; only the time of a slide goes by
      kit.glideStep(dt);
      kit.tick(dt);
    }
  }

  shiftX(dx: number) {
    for (const { kit } of this.shown.values()) kit.shiftX(dx);
  }

  private of(f: Fighter, classId: StarterClassId): Shown {
    let s = this.shown.get(f);
    if (s?.kit.classId === classId) return s;
    const rt = new SkillRuntime(NO_CROWD);
    s = { rt, kit: new ClassKit(classId, rt, this.host(f)) };
    this.shown.set(f, s);
    return s;
  }

  private host(f: Fighter): SkillHost {
    const { arenaW, tuning, targets } = this.engine.skillHost;
    return {
      atk: 0,
      maxHp: 0,
      arenaW,
      tuning,
      player: () => ({ x: f.x, y: f.y, facing: f.facing }),
      // A dash arrives with the next position; until then effects start from where it leads.
      setPlayerX: (x) => {
        f.x = x;
      },
      addInvuln: () => {},
      setShield: () => {},
      healPlayer: () => {},
      targets,
      hitInRadius: () => [],
      damageTarget: () => {},
      moveTarget: () => {},
      spawnProjectile: (x, y, vx, vy, _dmg, color, opts) => this.engine.shootForShow(x, y, vx, vy, color, opts),
      fx: this.fx(f),
    };
  }
}
