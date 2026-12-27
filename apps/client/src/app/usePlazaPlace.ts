import { useRef, useState, type Dispatch, type SetStateAction, type RefObject } from 'react';
import type { ChatMessage, InnRental, FieldMapId, FieldMode } from '@moratorium/shared';
import type { MiningHudSnapshot } from '../game/mineController';
import type { FishingHudSnapshot } from '../game/fishingController';
import { isPlaza25DRequested, probeWebGLSupport } from '../game/plazaFeatureFlag';
import type { PlazaSceneController } from '../game/plazaSceneTypes';
import { PlazaNetworkClient, type PlaceTransitionMeta } from '../network/plazaClient';
import type { InnStay } from '../components/PlazaHUD';
import type { GameCore } from './core';
import { staysOnMove } from './useChatLog';

const FIELD_ENTRY_NOTICE: Record<FieldMapId, string> = {
  solaris_plaza: '빌린 낮의 광장으로 돌아왔어요.',
  solaris_mine: '잔광 채굴 광산에 입장했어요! 광맥 앞에서 Z 키를 눌러 채굴해 보세요.',
  solaris_lumber: '잔광 벌목장에 입장했어요! 나무 앞에서 Z 키를 눌러 벌목해 보세요.',
  solaris_farm: '잔광 소셜 농장에 입장했어요!',
  solaris_ranch: '구름마루 목장에 도착했어요! 목장지기 하루에게 가축을 살 수 있고, 먹이통은 누가 채워도 모두가 먹어요.',
  solaris_fishing: '잔광 낚시터에 입장했어요! 호수 물가에서 Z 키나 물 클릭으로 낚시해 보세요.',
};

interface PlaceParts {
  netRef: RefObject<PlazaNetworkClient | null>;
  plazaSceneRef: RefObject<PlazaSceneController | null>;
  /** The plaza shows other players only once its own pictures are loaded. */
  plazaReadyRef: RefObject<boolean>;
  setChats: Dispatch<SetStateAction<ChatMessage[]>>;
  setInnOpen: (open: boolean) => void;
  setSelectedPlayer: (player: null) => void;
  setPhotoMode: (on: boolean) => void;
}

/** Where outside of fights the player is: the plaza, a room of the inn or a life field, in 2.5D or the older 2D. */
export function usePlazaPlace(
  { session, addNotice }: GameCore,
  { netRef, plazaSceneRef, plazaReadyRef, setChats, setInnOpen, setSelectedPlayer, setPhotoMode }: PlaceParts,
) {
  const [innRoom, setInnRoom] = useState<InnStay | null>(null);
  const innRoomRef = useRef(0);
  const fromInnRef = useRef(false);
  const [plazaFieldMode, setPlazaFieldMode] = useState<FieldMode>(() => (isPlaza25DRequested() ? 'field25d' : 'legacy2d'));
  const plazaFieldModeRef = useRef<FieldMode>(plazaFieldMode);
  plazaFieldModeRef.current = plazaFieldMode;
  const plazaFieldIdRef = useRef<FieldMapId>('solaris_plaza');
  const [activeFieldId, setActiveFieldId] = useState<FieldMapId>('solaris_plaza');
  const [miningHud, setMiningHud] = useState<MiningHudSnapshot | null>(null);
  const [fishingHud, setFishingHud] = useState<FishingHudSnapshot | null>(null);
  const plazaPlaceSeqRef = useRef<number>(0);
  const serverSelfRef = useRef<{ x: number; z: number; facing?: 1 | -1 } | null>(null);
  const [plazaFallback2D, setPlazaFallback2D] = useState(false);

  /** 3D does not work here (any more): the older plaza, for as long as the page is open. */
  const fallBackTo2D = (why: string) => {
    addNotice(why);
    setPlazaFallback2D(true);
    setPlazaFieldMode('legacy2d');
    plazaFieldIdRef.current = 'solaris_plaza';
    setActiveFieldId('solaris_plaza');
    setMiningHud(null);
    setFishingHud(null);
    netRef.current?.forceLegacy2D();
  };

  const handlePlace = (rental: InnRental | null, asked: boolean, meta?: PlaceTransitionMeta) => {
    const before = innRoomRef.current;
    const room = rental?.room ?? 0;
    const prevFieldId = plazaFieldIdRef.current;
    // A legacy 2D plaza reply omits fieldId on the wire: that means the plaza.
    const incomingFieldId: FieldMapId | null = meta && room === 0 ? (meta.fieldId ?? (meta.fieldMode === 'legacy2d' ? 'solaris_plaza' : null)) : null;
    const fieldSwitched = Boolean(meta && incomingFieldId && incomingFieldId !== prevFieldId);
    if (meta) {
      plazaPlaceSeqRef.current = meta.placeSeq;
      if (incomingFieldId) plazaFieldIdRef.current = incomingFieldId;
      if (meta.self) serverSelfRef.current = { x: meta.self.x, z: meta.self.y, facing: meta.self.facing };
      if (room === 0) setPlazaFieldMode(meta.fieldMode);
    }
    setInnRoom(rental && { room, owner: rental.owner, endsAt: Date.now() + rental.msLeft });
    if (fieldSwitched && incomingFieldId && room === before) {
      // Plaza <-> mine: the old scene is unmounted by the activeFieldId change (it flushes uncollected loot).
      plazaReadyRef.current = false;
      setActiveFieldId(incomingFieldId);
      setMiningHud(null);
      setFishingHud(null);
      setChats((prev) => prev.filter(staysOnMove));
      setSelectedPlayer(null);
      setPhotoMode(false);
      addNotice(FIELD_ENTRY_NOTICE[incomingFieldId]);
      return;
    }
    if (room === before) {
      if (meta && plazaSceneRef.current) {
        plazaSceneRef.current.setPlaceSeq(meta.placeSeq);
        if (room === 0 && meta.fieldMode === plazaFieldModeRef.current && meta.self) {
          plazaSceneRef.current.applyServerPosition({
            placeSeq: meta.placeSeq,
            ackSeq: 0,
            x: meta.self.x,
            y: meta.self.y,
            facing: meta.self.facing,
            moving: false,
            reason: 'place',
          });
          if (plazaReadyRef.current) serverSelfRef.current = null;
        }
        netRef.current?.activateScene(meta.placeSeq);
      }
      return;
    }
    innRoomRef.current = room;
    fromInnRef.current = before > 0;
    // Other players belong to the new place; the scene shows them once it is built.
    plazaReadyRef.current = false;
    setInnOpen(false);
    setSelectedPlayer(null);
    setPhotoMode(false);
    if (rental) addNotice(`${room}호실에 들어왔어요. 여기서 하는 말은 방 안에서만 보여요.`);
    else addNotice(asked ? '광장으로 나왔어요.' : '방을 쓸 수 있는 시간이 끝나서 광장으로 나왔어요.');
  };

  const handleEnterLifeField = (fieldId: Exclude<FieldMapId, 'solaris_plaza'>) => {
    if (plazaFallback2D || !probeWebGLSupport()) {
      addNotice('이 기기에서는 3D 가속이 꺼져 있거나 연결이 끊겨 생활 필드에 입장할 수 없어요.');
      return;
    }
    if (session && netRef.current) {
      if (!netRef.current.enterField(fieldId, false)) addNotice('서버 연결이 불안정해 지금은 이동할 수 없어요.');
      return;
    }
    plazaFieldIdRef.current = fieldId;
    setActiveFieldId(fieldId);
    setMiningHud(null);
    setFishingHud(null);
    setChats((prev) => prev.filter(staysOnMove));
    addNotice(FIELD_ENTRY_NOTICE[fieldId]);
  };

  const handleLeaveLifeField = () => {
    if (session && netRef.current) {
      if (!netRef.current.enterField('solaris_plaza', !isPlaza25DRequested())) addNotice('서버 연결이 불안정해 지금은 이동할 수 없어요.');
      return;
    }
    plazaFieldIdRef.current = 'solaris_plaza';
    setActiveFieldId('solaris_plaza');
    setMiningHud(null);
    setFishingHud(null);
    setChats((prev) => prev.filter(staysOnMove));
    addNotice(FIELD_ENTRY_NOTICE.solaris_plaza);
  };

  const handleFieldRefused = (reason: 'dungeon' | 'inn' | 'invalid' | 'busy' | 'outdated') => {
    addNotice(
      {
        dungeon: '던전에 있는 동안에는 이동할 수 없어요.',
        inn: '여관 방 안에서는 생활 필드로 이동할 수 없어요. 먼저 광장으로 나와 주세요.',
        invalid: '지금은 그곳으로 이동할 수 없어요.',
        busy: '너무 빨리 눌렀어요. 잠시 후 다시 시도해 주세요.',
        outdated: '게임이 새로 업데이트됐어요. 새로고침한 뒤 다시 들어가 주세요.',
      }[reason],
    );
  };

  return {
    innRoom, setInnRoom, innRoomRef, fromInnRef, plazaFieldMode, plazaFieldIdRef, activeFieldId, miningHud,
    setMiningHud, fishingHud, setFishingHud, plazaPlaceSeqRef, serverSelfRef, plazaFallback2D, fallBackTo2D,
    handlePlace, handleEnterLifeField, handleLeaveLifeField, handleFieldRefused,
  };
}
