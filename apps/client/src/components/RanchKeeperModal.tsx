import React, { useEffect, useRef, useState } from 'react';
import { CookingPot, Sparkles } from 'lucide-react';
import {
  LIFE_MATERIALS, LIFE_MATERIAL_MAX_STACK, RANCH_DEATH_MS, RANCH_FEEDS, RANCH_GOODS, RANCH_HARVESTS, RANCH_MATURE_RATIO, RANCH_MAX_PER_PLAYER, RANCH_MAX_TOTAL, RANCH_NAME_MAX,
  RANCH_SPECIES, RANCH_SPECIES_IDS, RANCH_STAGE_NAMES, normalizeRanchName, ranchBuyRefusal, ranchHarvestsLeft, ranchHarvestsText, ranchStage,
  type CharacterProfile, type RanchGood, type RanchKeeperView, type RanchSpeciesId,
} from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
import type { RanchMirror } from '../game/ranchMirror';
import { coatOf } from '../game/ranchSprites';
import type { RanchActionBody, RanchActionName, RanchBackend } from '../game/ranchTypes';
import { particle, withParticle } from '../korean';
import { DraggableModalShell } from './DraggableModalShell';
import { AnimalFace } from './RanchHud';
import { useNow } from './time';

interface Props {
  profile: CharacterProfile;
  mirror: RanchMirror;
  backend: RanchBackend;
  mayAct: () => boolean;
  onClose: () => void;
}

const TABS = ['가축 사기', '팔기', '내 가축', '소식'] as const;
type Tab = (typeof TABS)[number];

const minutes = (ms: number) => `${Math.round((ms / 60_000) * 10) / 10}분`;

/** The animal a good comes from, or what the dairy makes it with. */
const GoodIcon: React.FC<{ good: RanchGood }> = ({ good }) => {
  if ('species' in good.from) return <AnimalFace species={good.from.species} />;
  const { color } = LIFE_MATERIALS[good.material];
  return <i className="rk-good">{good.material === 'golden_butter' ? <Sparkles color={color} /> : <CookingPot color={color} />}</i>;
};

const when = (at: number) => new Date(at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const gold = (n: number) => `${n.toLocaleString()} G`;

/** 목장지기 하루: buys produce, sells young animals and keeps the records. */
export const RanchKeeperModal: React.FC<Props> = ({ profile, mirror, backend, mayAct, onClose }) => {
  const [tab, setTab] = useState<Tab>('가축 사기');
  const [species, setSpecies] = useState<RanchSpeciesId>('chicken');
  const [names, setNames] = useState<Partial<Record<RanchSpeciesId, string>>>({});
  const [releasing, setReleasing] = useState<string | null>(null);
  const [view, setView] = useState<RanchKeeperView | null>(null);
  const [thanked, setThanked] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useNow(1000);

  useEffect(() => {
    alive.current = true;
    backend.keeper().then((v) => { if (alive.current) setView(v); }).catch(() => { if (alive.current) setNote({ text: '소식을 불러오지 못했어요.', bad: true }); });
    return () => { alive.current = false; };
  }, [backend, tab === '소식']);

  useEffect(() => mirror.listen((m) => {
    if (m.type !== 'ranch_thank_result') return;
    if (m.ok) setThanked((t) => new Set(t).add(m.to));
    setNote(m.ok ? { text: '고마운 마음을 전했어요.' } : { text: '지금 접속해 있지 않아서 전하지 못했어요.', bad: true });
  }), [mirror]);

  const world = mirror.world();
  const mine = world.animals.filter((a) => a.ownerId === profile.id);
  const kind = RANCH_SPECIES[species];
  // A name nobody of mine has yet.
  const suggested = kind.names.find((n) => !mine.some((a) => a.name === n)) ?? kind.names[0];
  const name = names[species] ?? suggested;
  const refusal = ranchBuyRefusal(world, profile.id);

  const run = async (action: RanchActionName, body: RanchActionBody, done: string) => {
    if (busy || !mayAct()) return;
    setBusy(true);
    setNote(null);
    try {
      await backend.act(action, body);
      if (!alive.current) return;
      audioManager.playCoin();
      setNote({ text: done });
    } catch (err) {
      if (alive.current) setNote({ text: err instanceof Error && err.message ? err.message : '지금은 할 수 없어요. 잠시 뒤에 다시 해 주세요.', bad: true });
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const buy = async () => {
    if (!normalizeRanchName(name)) return setNote({ text: `이름은 한글·영문·숫자 1~${RANCH_NAME_MAX}자로 정해 주세요.`, bad: true });
    await run('buy', { species, name: name.trim(), expectedPrice: kind.price }, `${withParticle(name.trim(), '이')} 울타리 문으로 들어왔어요.`);
    if (alive.current) setNames((n) => ({ ...n, [species]: undefined }));
  };

  return (
    <DraggableModalShell title="목장지기 하루" variant="compact" tone="theme" onClose={onClose}>
      <div className="rk">
        <div className="rk-top">
          <div className="rk-tabs" role="group" aria-label="목장지기에게 할 일">
            {TABS.map((t) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => { setTab(t); setNote(null); setReleasing(null); }}>{t}</button>
            ))}
          </div>
          <span className="rk-gold">{gold(profile.gold)}</span>
        </div>

        {tab === '가축 사기' && (
          <>
            <ul className="rk-kinds">
              {RANCH_SPECIES_IDS.map((id) => {
                const s = RANCH_SPECIES[id];
                return (
                  <li key={id}>
                    <button type="button" aria-pressed={species === id} onClick={() => setSpecies(id)}>
                      <AnimalFace species={id} stage="baby" />
                      <b>새끼 {s.name}</b>
                      <span>{gold(s.price)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <dl className="rk-facts">
              <div><dt>먹이</dt><dd>{RANCH_FEEDS[kind.feed].name}</dd></div>
              <div><dt>생산물</dt><dd>{LIFE_MATERIALS[kind.product].name} · 개당 {kind.productPrice} G</dd></div>
              <div><dt>자라기</dt><dd>첫 수확까지 약 {minutes(kind.growMs * (1 + RANCH_MATURE_RATIO))} (아기 → 자라는 중 → 성체)</dd></div>
              <div><dt>수확</dt><dd>그 뒤 약 {minutes(kind.growMs)}마다, {RANCH_HARVESTS}번 하면 은퇴</dd></div>
            </dl>
            <p className="rk-warn">목장을 나가거나 접속을 끊어도 배가 고파져요. 먹이가 떨어진 채 {RANCH_DEATH_MS / 60_000}분이 지나면 죽고, 되돌릴 수 없어요.</p>
            <form className="rk-buy" onSubmit={(e) => { e.preventDefault(); void buy(); }}>
              <label>
                이름
                <input value={name} maxLength={RANCH_NAME_MAX} onChange={(e) => setNames((n) => ({ ...n, [species]: e.target.value }))} autoComplete="off" />
              </label>
              <button type="submit" className="ui-btn-point" disabled={busy || refusal !== null || profile.gold < kind.price}>{gold(kind.price)}에 데려오기</button>
            </form>
            <p className="rk-count">
              {refusal ?? (profile.gold < kind.price ? '골드가 부족해요.' : `내 가축 ${mine.length}/${RANCH_MAX_PER_PLAYER} · 목장 전체 ${world.animals.length}/${RANCH_MAX_TOTAL}`)}
            </p>
          </>
        )}

        {tab === '팔기' && (
          <ul className="rk-list">
            {RANCH_GOODS.map((good) => {
              const product = LIFE_MATERIALS[good.material];
              const have = profile.lifeMaterials?.[good.material] ?? 0;
              const sell = (amount: number) =>
                void run('sell', { material: good.material, amount, expectedPrice: good.price }, `${product.name} ${amount}개를 ${gold(amount * good.price)}에 팔았어요.`);
              return (
                <li key={good.material}>
                  <GoodIcon good={good} />
                  <div><strong>{product.name}</strong><span>{have.toLocaleString()}/{LIFE_MATERIAL_MAX_STACK}개 · 개당 {good.price} G</span></div>
                  <button type="button" className="ui-btn-sub" disabled={busy || have < 1} onClick={() => sell(1)}>1개</button>
                  <button type="button" className="ui-btn-point" disabled={busy || have < 1} onClick={() => sell(have)}>{have ? `전부 ${gold(have * good.price)}` : '전부'}</button>
                </li>
              );
            })}
          </ul>
        )}

        {tab === '내 가축' && (
          <>
            <ul className="rk-list">
              {mine.map((a) => {
                const stage = ranchStage(a, mirror.at());
                return (
                <li key={a.id}>
                  <AnimalFace species={a.species} coat={coatOf(a.id)} stage={stage} />
                  <div><strong>{a.name}</strong><span>{RANCH_SPECIES[a.species].name} {RANCH_STAGE_NAMES[stage]} · {ranchHarvestsText(ranchHarvestsLeft(a))}</span></div>
                  {releasing === a.id ? (
                    <>
                      <button type="button" className="ui-btn-sub" onClick={() => setReleasing(null)}>취소</button>
                      <button type="button" className="ui-btn-point" disabled={busy} onClick={() => { setReleasing(null); void run('release', { animalId: a.id }, `${withParticle(a.name, '을')} 떠나보냈어요.`); }}>정말 보내기</button>
                    </>
                  ) : (
                    <button type="button" className="ui-btn-sub is-last" disabled={busy} onClick={() => setReleasing(a.id)}>사육 그만두기</button>
                  )}
                </li>
                );
              })}
              {mine.length === 0 && <li className="is-empty">아직 가축이 없어요.</li>}
            </ul>
            <p className="rk-count">사육을 그만두면 값도, 아직 수확하지 않은 생산물도 돌려받지 못해요.</p>
          </>
        )}

        {tab === '소식' && (
          <>
            <ul className="rk-news">
              {[...(view?.news ?? [])].reverse().map((n, i) => (
                <li key={`${n.at}-${i}`}>
                  <time>{when(n.at)}</time>
                  {n.kind === 'death' ? (
                    <p>{n.name}({RANCH_SPECIES[n.species].name}){particle(RANCH_SPECIES[n.species].name, '이')} 먹이를 먹지 못해 세상을 떠났어요. 수확 {n.harvests}번을 함께했어요.</p>
                  ) : (
                    <>
                      <p>{n.by.name}님이 {withParticle(n.name, '을')} {n.care === 'wash' ? '씻겨' : '쓰다듬어'} 주셨어요.</p>
                      <button
                        type="button" className="ui-btn-sub" disabled={thanked.has(n.by.id)}
                        onClick={() => backend.ask({ type: 'ranch_thank', to: n.by.id })}
                      >
                        {thanked.has(n.by.id) ? '전했어요' : '고맙다고 하기'}
                      </button>
                    </>
                  )}
                </li>
              ))}
              {view && view.news.length === 0 && <li className="is-empty">아직 소식이 없어요.</li>}
              {!view && <li className="is-empty">소식을 불러오는 중이에요.</li>}
            </ul>
            <h3 className="rk-h">은퇴한 가축 {view?.retired ?? 0}마리</h3>
            <ul className="rk-retired">
              {[...(view?.records ?? [])].reverse().map((r, i) => <li key={`${r.at}-${i}`}><AnimalFace species={r.species} />{r.name}<time>{when(r.at)}</time></li>)}
            </ul>
          </>
        )}
        {note && <p className={`rk-note${note.bad ? ' is-danger' : ''}`} role="status">{note.text}</p>}
      </div>
    </DraggableModalShell>
  );
};
