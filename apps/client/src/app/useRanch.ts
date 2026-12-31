import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { FIELD_MAPS, RANCH_SPECIES, ranchGainMaterials, type FieldMapId, type LifeMaterialId, type LifeSkillId, type RanchGain, type RanchKeeperView, type RanchMessage, type RanchSpeciesId } from '@moratorium/shared';
import { createDemoRanch, type RanchDemo } from '../game/ranchDemo';
import { RanchMirror } from '../game/ranchMirror';
import type { RanchBackend, RanchHost, RanchHudSnapshot } from '../game/ranchTypes';
import type { PlazaSceneController } from '../game/plazaSceneTypes';
import { particle, withParticle } from '../korean';
import type { PlazaNetworkClient } from '../network/plazaClient';
import type { GameCore } from './core';

const leftText = (sec: number) => (sec < 60 ? `${sec}초` : `${Math.floor(sec / 60)}분${sec % 60 ? ` ${sec % 60}초` : ''}`);
const SEEN_KEY = 'moratorium_ranch_seen_';
const ALERT_MS = 7000;
/** `콩이(토끼)가`. */
const called = (name: string, species: RanchSpeciesId) => `${name}(${RANCH_SPECIES[species].name})${particle(RANCH_SPECIES[species].name, '이')}`;

interface RanchParts {
  activeFieldId: FieldMapId;
  netRef: RefObject<PlazaNetworkClient | null>;
  plazaSceneRef: RefObject<PlazaSceneController | null>;
  handleLifeExp: (skill: LifeSkillId, exp: number) => void;
}

const clock = (at: number) => new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

/** The shared ranch (docs/35-ranch-design.md): what the server tells, what the player does there, and what it earns. */
export function useRanch({ session, profile, profileRef, setProfile, mayDo, addNotice, reportQuest }: GameCore, { activeFieldId, netRef, plazaSceneRef, handleLifeExp }: RanchParts) {
  const mirror = useMemo(() => new RanchMirror(), []);
  const [hud, setHud] = useState<RanchHudSnapshot | null>(null);
  const [keeperOpen, setKeeperOpen] = useState(false);
  const [dairyOpen, setDairyOpen] = useState(false);
  /** Shown over everything, also over a fight: two minutes are left to act. */
  const [alert, setAlert] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    if (!alert) return;
    const timer = window.setTimeout(() => setAlert(null), ALERT_MS);
    return () => window.clearTimeout(timer);
  }, [alert]);
  const selfId = profile?.id ?? '';

  /** Numbers to add rather than a new character, so nothing earned elsewhere meanwhile is lost. */
  const credit = (gain: RanchGain) => {
    const { gold = 0, exp = 0 } = gain;
    const materials = Object.entries(ranchGainMaterials(gain)).filter(([, n]) => n) as [LifeMaterialId, number][];
    for(const [id,n] of materials)if(n>0){
      if(id==='fresh_egg')reportQuest('egg',n);
      if(id==='fresh_milk')reportQuest('milk',n);
      if(id==='artisan_cheese'||id==='golden_butter')reportQuest('dairy',n);
    }
    if (gold || materials.length) {
      setProfile((p) => {
        if (!p) return p;
        const lifeMaterials = { ...p.lifeMaterials };
        for (const [id, n] of materials) {
          const left = (lifeMaterials[id] ?? 0) + n;
          if (left > 0) lifeMaterials[id] = left;
          else delete lifeMaterials[id];
        }
        return { ...p, gold: p.gold + gold, lifeMaterials };
      });
    }
    if (exp) handleLifeExp('ranching', exp);
  };

  /** Runs for messages wherever the player is: alerts about their animals also come elsewhere. */
  const receive = (m: RanchMessage) => {
    mirror.apply(m);
    if (m.type === 'ranch_alert') {
      const text = m.kind === 'sick' ? `목장의 ${called(m.name, m.species)} 배고파서 쓰러졌어요! ${leftText(m.leftSec)} 안에 먹이를 채워 주세요.` : `목장의 ${called(m.name, m.species)} 먹이를 먹지 못해 세상을 떠났어요.`;
      addNotice(text);
      setAlert({ id: Date.now(), text });
    } else if (m.type === 'ranch_helped') {
      addNotice(`${m.by.name}님이 ${withParticle(m.name, '을')} ${m.care === 'wash' ? '씻겨' : '쓰다듬어'} 주셨어요.`);
    } else if (m.type === 'ranch_thanked') addNotice(`${m.by}님이 목장 일을 도와줘서 고맙대요!`);
  };
  const receiveRef = useRef(receive);
  receiveRef.current = receive;
  const creditRef = useRef(credit);
  creditRef.current = credit;

  const backend = useMemo<RanchBackend>(() => {
    const paid = async <T extends { gain: RanchGain }>(run: Promise<T>,action:string): Promise<T> => {
      const reply = await run;
      if(action==='feed')reportQuest('feed');
      creditRef.current(reply.gain);
      return reply;
    };
    if (session) {
      return {
        ask: (m) => { netRef.current?.sendRanch(m); },
        act: (action, body) => paid(session.ranchAction(action, body),action),
        keeper: () => session.ranchKeeper(),
      };
    }
    const demo = createDemoRanch({
      selfId,
      getProfile: () => profileRef.current!,
      where: () => {
        const at = plazaSceneRef.current?.getSelfWirePosition?.();
        const { units } = FIELD_MAPS.solaris_ranch;
        return at ? { x: at.x / units, z: at.z / units } : null;
      },
      emit: (m) => receiveRef.current(m),
    });
    return { ...demo, act: (action, body) => paid(demo.act(action, body),action) } satisfies RanchDemo;
  }, [session, selfId, netRef, plazaSceneRef, profileRef]);

  const here = activeFieldId === 'solaris_ranch' && selfId !== '';
  useEffect(() => {
    if (!here) return;
    if ('enter' in backend) (backend as RanchDemo).enter();
    let left = false;
    // What happened to the animals since the last visit.
    backend.keeper().then((view: RanchKeeperView) => {
      if (left) return;
      const key = SEEN_KEY + selfId;
      let seen = 0;
      try {
        seen = Number(localStorage.getItem(key)) || 0;
        localStorage.setItem(key, String(Math.max(seen, ...view.news.map((n) => n.at))));
      } catch {
        // Without storage the news is simply told again.
      }
      for (const n of view.news) {
        if (n.kind !== 'death' || n.at <= seen) continue;
        addNotice(`${called(n.name, n.species)} ${clock(n.at)}에 먹이를 먹지 못해 세상을 떠났어요. 수확 ${n.harvests}번을 함께했어요.`);
      }
    }).catch(() => {});
    return () => {
      left = true;
      setKeeperOpen(false);
      setDairyOpen(false);
      mirror.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here, backend]);

  const host: RanchHost | undefined = selfId
    ? { selfId, mirror, backend, mayAct: () => mayDo('ranch'), onHudChange: setHud, openDairy: () => setDairyOpen(true) }
    : undefined;
  return { mirror, backend, host, hud, alert, receive: (m: RanchMessage) => receiveRef.current(m), keeperOpen, setKeeperOpen, dairyOpen, setDairyOpen };
}
