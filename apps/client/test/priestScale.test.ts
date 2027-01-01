import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CrowdControl, type ClassSkillDef } from '@moratorium/shared';
import { PRIEST_SCALE_MAX, PRIEST_SCALE_RULES as RULES, PriestScale } from '../src/game/priest/priestScale.ts';
import { getRemakeSkillDef, remakePracticeSlotSkill } from '../src/game/remakeSkills.ts';
import { castSkill, SkillRuntime, type SkillHost } from '../src/game/skillRuntime.ts';

const lean = (scale: PriestScale, side: 'spirit' | 'holy') => {
  for (let i = 0; i < PRIEST_SCALE_MAX; i++) scale.cast(side);
};

describe('성직자의 저울', () => {
  it('spirit skills tip it left, holy skills right, and skills of both leave it alone', () => {
    const scale = new PriestScale();
    scale.cast('spirit');
    scale.cast('spirit');
    assert.equal(scale.view.value, -2);
    assert.equal(scale.view.state, null);
    scale.cast(null);
    assert.equal(scale.view.value, -2);
    scale.cast('holy');
    scale.cast('holy');
    assert.equal(scale.view.value, 0);
    assert.deepEqual([scale.view.glow.spirit.count, scale.view.glow.holy.count], [3, 3]);
  });

  it('a basic attack only glows softly', () => {
    const scale = new PriestScale();
    scale.cast('holy', { basic: true });
    assert.equal(scale.view.value, 0);
    assert.equal(scale.view.glow.holy.soft, true);
  });

  it('the end of the scale charges it until a skill takes the charge', () => {
    const entered: string[] = [];
    const spent: Array<[string, boolean]> = [];
    const scale = new PriestScale({ entered: (side) => entered.push(side), spent: (side, stronger) => spent.push([side, stronger]) });
    lean(scale, 'spirit');
    assert.deepEqual(entered, ['spirit']);
    assert.equal(scale.cast('holy', { basic: true }), 1);
    assert.equal(scale.view.state, 'spirit');
    assert.equal(scale.cast('spirit'), RULES.spiritDamageMult);
    assert.deepEqual([scale.view.state, scale.view.value], [null, -1]);
    assert.equal(scale.cast('spirit'), 1);
    assert.deepEqual(spent, [['spirit', true]]);
  });

  it('악령 strengthens only an attack, 성스러움 only a heal, and either is used up', () => {
    const cases = [
      { charge: 'spirit', side: 'holy', heal: true, mult: 1 },
      { charge: 'spirit', side: 'spirit', heal: false, mult: RULES.spiritDamageMult },
      { charge: 'holy', side: 'holy', heal: true, mult: RULES.holyHealMult },
      { charge: 'holy', side: 'spirit', heal: false, mult: 1 },
    ] as const;
    for (const { charge, side, heal, mult } of cases) {
      const scale = new PriestScale();
      lean(scale, charge);
      assert.equal(scale.cast(side, { heal }), mult);
      assert.deepEqual([scale.view.state, scale.view.value], [null, side === 'holy' ? 1 : -1]);
    }
  });

  it('a skill of both takes the charge too and leaves the scale in the middle', () => {
    const scale = new PriestScale();
    lean(scale, 'spirit');
    assert.equal(scale.cast(null), RULES.spiritDamageMult);
    assert.deepEqual([scale.view.state, scale.view.value], [null, 0]);
  });
});

describe('성서의 기도', () => {
  const prayer = remakePracticeSlotSkill('healer', 4) as ClassSkillDef;
  const setup = (scale: PriestScale | null) => {
    const heals: number[] = [];
    const texts: string[] = [];
    const rt = new SkillRuntime(new CrowdControl());
    rt.priestScale = scale;
    const host = {
      atk: 100,
      maxHp: 1000,
      arenaW: 1120,
      tuning: { dashDist: 165, dashMargin: 60, dashCrescent: 90, dashRangeMult: 1, burstRingMult: 1, meleeCrescent: 80 },
      player: () => ({ x: 500, y: 430, facing: 1 as const }),
      setPlayerX: () => {},
      addInvuln: () => {},
      setShield: () => {},
      healPlayer: (amount: number) => heals.push(amount),
      targets: () => [],
      hitInRadius: () => [],
      damageTarget: () => {},
      moveTarget: () => {},
      spawnProjectile: () => {},
      fx: { ring: () => {}, spark: () => {}, crescent: () => {}, afterimage: () => {}, shake: () => {}, text: (_x: number, _y: number, s: string) => texts.push(s) },
    } as unknown as SkillHost;
    return { heals, texts, rt, host };
  };

  it('heals a little, once, and moves the scale instead of opening 악령 개방', () => {
    const scale = new PriestScale();
    const { heals, texts, rt, host } = setup(scale);
    castSkill(prayer, host, rt);
    for (let i = 0; i < 100; i++) rt.tick(0.1, host);
    assert.deepEqual(heals, [60]);
    assert.equal(scale.view.value, 1);
    assert.equal(rt.isSpiritOpen, false);
    assert.deepEqual(texts, []);
    assert.equal(getRemakeSkillDef('healer', prayer.id), prayer);
  });

  it('heals the one of the party with the smallest share of health left, and the light shows on them', () => {
    const { heals, rt, host } = setup(null);
    const got: Array<[string, number]> = [];
    const member = (id: string, hp: number, maxHp: number, x: number) => ({ id, hp, maxHp, at: () => ({ x, y: 430 }), heal: (amount: number) => got.push([id, amount]) });
    const lit: number[] = [];
    host.fx.castVfx = (ev) => {
      if (ev.kind === 'cast' && ev.vfxId === 'priest_heal_light') lit.push(ev.x);
      return true;
    };
    // fewer points left than the knight, but a larger share
    host.party = () => [member('priest', 400, 1000, 500), member('knight', 900, 3000, 300), member('fallen', 0, 1000, 700)];
    castSkill(prayer, host, rt);
    host.party = () => [member('priest', 200, 1000, 500), member('knight', 900, 3000, 300)];
    castSkill(prayer, host, rt);
    assert.deepEqual(got.map(([id]) => id), ['knight', 'priest']);
    assert.equal(got[0][1], 60);
    assert.deepEqual(lit, [300, 500]);
    assert.deepEqual(heals, []);
  });

  it('heals by the attack of the priest, rounded up, and more in 성스러움', () => {
    const scale = new PriestScale();
    const { heals, rt, host } = setup(scale);
    const priest = host as { atk: number };
    priest.atk = 101;
    castSkill(prayer, host, rt);
    priest.atk = 100;
    castSkill(prayer, host, rt);
    assert.deepEqual(heals, [61, 60]);
    const strong = new PriestScale();
    const holy = setup(strong);
    lean(strong, 'holy');
    castSkill(prayer, holy.host, holy.rt);
    assert.deepEqual(holy.heals, [Math.ceil(100 * prayer.powerMultiplier * RULES.holyHealMult - 1e-9)]);
  });

  it('its scripture goes along with the priest', () => {
    const { rt, host } = setup(null);
    const at = { x: 500, y: 430 };
    host.player = () => ({ ...at, facing: 1 as const });
    let follow: (() => { x: number; y: number }) | undefined;
    host.fx.castVfx = (ev) => {
      if (ev.kind === 'cast' && ev.vfxId === 'priest_scripture') follow = ev.follow;
      return true;
    };
    castSkill(prayer, host, rt);
    at.x += 30;
    assert.deepEqual(follow?.(), { x: 30, y: 0 });
  });

  it('without a scale (hunt, raid) the old alternation still works', () => {
    const { rt, host } = setup(null);
    castSkill(prayer, host, rt);
    assert.equal(rt.isSpiritOpen, true);
  });

  it('a 성스러움 charge spent on an attack heals the weakest of the party, once', () => {
    const scale = new PriestScale();
    const { rt, host } = setup(scale);
    const got: Array<[string, number]> = [];
    const member = (id: string, hp: number) => ({ id, hp, maxHp: 1000, at: () => ({ x: 500, y: 430 }), heal: (n: number) => got.push([id, n]) });
    host.party = () => [member('priest', 900), member('friend', 100)];
    (host as { atk: number }).atk = 101;
    const rend = remakePracticeSlotSkill('healer', 0) as ClassSkillDef;
    lean(scale, 'holy');
    castSkill(rend, host, rt);
    castSkill(rend, host, rt);
    assert.deepEqual(got, [['friend', Math.ceil(101 * RULES.holyAttackHeal)]]);
    assert.equal(scale.view.state, null);
  });

  it('clearing the runtime empties the scale', () => {
    const scale = new PriestScale();
    const { rt } = setup(scale);
    lean(scale, 'holy');
    rt.clear();
    assert.equal(scale.view.state, null);
    assert.equal(scale.view.value, 0);
  });
});
