import { audioManager } from '../game/audioManager';
import { useState } from 'react';
import { mailQuote, MAIL_FEE_PERCENT, PAPERS, parcels, postLetter, collectLetter, mergeClaimedMail, type CharacterProfile, type Draft } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';
import { MailEnvelope } from './MailEnvelope';
import { RewardMails, type RewardMailProps } from './RewardMails';
import { MailRow, MailSplit, ReadingPane, TrashButton, mailState, pointButton, useDeviceSet } from './MailParts';
import { messageOf, RequestError } from '../network/api';
import { MAIL_HIDDEN_KEY, MAIL_READ_KEY, type OnlineSession } from '../network/online';

type Props = RewardMailProps & {
  profile: CharacterProfile;
  compose: boolean;
  save: (change: CharacterProfile | ((prev: CharacterProfile) => CharacterProfile)) => void;
  session?: OnlineSession;
  /** Asked before anything is sent, taken or thrown away; says why when it is not allowed. */
  mayTransact: (action: 'send' | 'claim' | 'remove') => boolean;
  onClose: () => void;
};
type View = 'read'|'reward'|'write';

const field='block w-full rounded-[var(--ui-radius)] border border-ui-line bg-ui-panel-solid p-2 text-sm text-ui-text';
const quiet='rounded-[var(--ui-radius)] border border-ui-line-strong bg-ui-panel-solid text-ui-text font-bold px-3 py-2 cursor-pointer hover:bg-ui-hover disabled:opacity-40 disabled:cursor-default';
const blank:Draft={to:'',title:'',body:'',items:[],paper:'plain'};
const shortDate=(at:number)=>{const d=new Date(at);return `${d.getMonth()+1}.${d.getDate()}`;};

export function PostOffice({profile:p,compose,save,session,mayTransact,onClose,...rewards}:Props) {
  const [view,setView]=useState<View>(compose?'write':'reward');
  const [draft,setDraft]=useState<Draft>(blank);
  const [selected,setSelected]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [confirm,setConfirm]=useState(false);
  const {set:read,add:markRead}=useDeviceSet(MAIL_READ_KEY+p.nickname);
  const {set:hidden,add:hide}=useDeviceSet(MAIL_HIDDEN_KEY+p.nickname);
  const inbox=p.letters ?? [];
  const letter=inbox.find(l=>l.id===selected) ?? inbox[0];
  const available=parcels(p);
  const quote=mailQuote(available,draft.items);
  const affordable=quote !== null && p.gold >= quote.fee;
  const paper=PAPERS.find(x=>x.id===(view==='write'?draft.paper:letter?.paper)) ?? PAPERS[0];
  const rewardCount=(rewards.offlineReward?1:0)+(rewards.welcomeClaimed?0:1);
  const update=(patch:Partial<Draft>)=>{setDraft({...draft,...patch});setNotice('');setConfirm(false);};
  const setCount=(key:string,qty:number)=>{
    const items=draft.items.filter(i=>i.key!==key);
    if(qty>0) items.push({key,qty});
    update({items});
  };
  const transact=async(action:'send'|'claim'|'remove')=>{
    if(busy || !mayTransact(action)) return;
    setBusy(true);setNotice('');
    try {
      if(session) {
        if(action==='send') {
          const result=await session.sendLetter(draft);
          save(result.profile);
        } else if(action==='claim') {
          const result=await session.claimLetter(letter.id);
          save((prev)=>mergeClaimedMail(prev,result.profile,result.letters,result.claimedItems,result.applied));
        } else {
          const letters=await session.removeLetter(letter.id);
          save((prev)=>({...prev,letters}));
        }
      } else if(action==='send') {
        if(draft.to.trim()!==p.nickname) throw Error('체험판에서는 내 캐릭터에게만 보낼 수 있어요.');
        save((prev)=>postLetter(prev,prev,draft,crypto.randomUUID(),Date.now()).sender);
      } else {
        save((prev)=>collectLetter(prev,letter.id,action==='remove'));
      }
      audioManager.play(action==='send'?'send':action==='claim'?'reward':'close');
      setNotice(action==='send'?'편지를 보냈습니다.':action==='claim'?'첨부를 가방에 담았습니다.':'편지를 삭제했습니다.');
      if(action==='send') {setDraft(blank);setView('read');setSelected('');}
    } catch(e) {
      audioManager.play('reject');
      setNotice(e instanceof RequestError ? messageOf(e) : e instanceof Error ? e.message : '편지를 처리하지 못했어요.');
    } finally {setBusy(false);setConfirm(false);}
  };
  const tabs:[View,string][]=[['reward','보상 우편 '+rewardCount],['read','받은 편지 '+inbox.length],...(compose?[['write','편지 쓰기'] as [View,string]]:[])];

  return <DraggableModalShell title={compose?'마을 우체통':'우편'} eyebrow="Post Office" variant="post" tone="theme" onClose={()=>{if(!busy)onClose();}}>
    <div className="h-full flex flex-col gap-3 text-[13px] text-ui-text">
      <nav role="tablist" className="flex shrink-0 border-b border-ui-line">
        {tabs.map(([id,name])=>
          <button key={id} role="tab" aria-selected={view===id} disabled={busy} onClick={()=>{setView(id);setNotice('');setConfirm(false);}}
            className={'flex-1 -mb-px py-2 font-bold border-b-2 cursor-pointer '+(view===id?'border-ui-text text-ui-text':'border-transparent text-ui-text-3 hover:text-ui-text-2')}>{name}</button>)}
      </nav>
      {busy && <p role="status" className="shrink-0 font-bold text-ui-text-2">우체국에서 확인하는 중이에요…</p>}
      {notice && <p role="status" className="shrink-0 font-bold text-ui-text">{notice}</p>}
      <div className="flex-1 min-h-0">
      {view==='reward' ? <RewardMails {...rewards} read={read} markRead={markRead} hidden={hidden} hide={hide} /> : view==='write' ? <fieldset disabled={busy} className="space-y-2 min-w-0 h-full overflow-y-auto no-scrollbar">
        <div className="flex gap-2">
          <input aria-label="받는 분" placeholder="받는 분 닉네임" maxLength={40} className={field} value={draft.to} onChange={e=>update({to:e.target.value})}/>
          <button className={quiet+' shrink-0'} onClick={()=>update({to:p.nickname})}>내게 쓰기</button>
        </div>
        {!session && <p className="text-xs text-ui-text-3">체험판 · 이 기기의 내 캐릭터에게만 보낼 수 있어요.</p>}
        <div className="flex gap-1">
          {PAPERS.map(x=><button key={x.id} disabled={!!x.price && !p.papers?.[x.id]} aria-pressed={draft.paper===x.id}
            style={{background:x.color}} className={'flex-1 text-xs rounded-[var(--ui-radius)] border py-2 cursor-pointer disabled:opacity-50 disabled:cursor-default '+(x.id===draft.paper?'border-ui-text font-bold':'border-ui-line')}
            onClick={()=>update({paper:x.id})}>{x.name}{x.price?' ×'+(p.papers?.[x.id]??0):''}</button>)}
        </div>
        <div style={{background:paper.color}} className="rounded-[var(--ui-radius)] border border-ui-line p-3">
          <input className="w-full bg-transparent text-base font-bold border-b border-ui-line pb-2" placeholder="제목" aria-label="제목" maxLength={40} value={draft.title} onChange={e=>update({title:e.target.value})}/>
          <textarea className="w-full bg-transparent text-sm mt-2 resize-y" rows={4} maxLength={1000} placeholder="마음을 담아 편지를 써 보세요." aria-label="내용" value={draft.body} onChange={e=>update({body:e.target.value})}/>
          <div className="text-right text-xs text-ui-text-3">{draft.body.length} / 1,000</div>
        </div>
        <select aria-label="첨부 아이템" className={field} value="" disabled={draft.items.length>=5} onChange={e=>setCount(e.target.value,1)}>
          <option value="" disabled>＋ 아이템 첨부 ({draft.items.length}/5)</option>
          {available.filter(x=>!draft.items.some(i=>i.key===x.key)).map(x=><option key={x.key} value={x.key}>{x.name} · 보유 {x.qty}</option>)}
        </select>
        {draft.items.map(i=>{
          const x=available.find(x=>x.key===i.key);
          return <div key={i.key} className="flex items-center gap-2"><span className="flex-1">{x?.name} × {i.qty}</span>
            <input type="number" aria-label={x?.name+' 수량'} min={1} max={x?.qty} value={i.qty || ''} className="w-16 rounded-[var(--ui-radius)] border border-ui-line p-1 bg-ui-panel-solid"
              onChange={e=>update({items:draft.items.map(a=>a===i?{...a,qty:Number(e.target.value)}:a)})}/>
            <button className="text-ui-text-2 underline cursor-pointer" onClick={()=>setCount(i.key,0)}>빼기</button></div>;
        })}
        <div aria-live="polite" className="rounded-[var(--ui-radius)] bg-ui-sunken p-3 text-xs space-y-1 tabular-nums">
          <div className="flex justify-between"><span>첨부 평가액 {quote?.value.toLocaleString() ?? '—'}G</span>
            <strong>발송 수수료 {MAIL_FEE_PERCENT}% · {quote?.fee.toLocaleString() ?? '—'}G</strong></div>
          <div className="flex justify-between text-ui-text-2"><span>{paper.price ? paper.name+' 1장 별도 사용' : '기본 편지지 무료'}</span>
            <span>보유 {p.gold.toLocaleString()}G</span></div>
          {!affordable && <p className="text-ui-danger">{quote ? '발송 수수료가 부족합니다.' : '첨부 수량을 확인해 주세요.'}</p>}
        </div>
        {confirm ? <div className="space-y-2"><p>{draft.to} 님께 발송하면 수수료 {quote?.fee ?? 0}G가 차감됩니다. 발송 후에는 취소할 수 없습니다.</p>
          <div className="flex gap-2"><button className={quiet} onClick={()=>setConfirm(false)}>취소</button>
          <button disabled={!affordable} className={pointButton+' flex-1'} onClick={()=>transact('send')}>발송 확정</button></div></div>
          : <button className={pointButton} disabled={!affordable || !draft.to.trim() || !draft.title.trim() || !draft.body.trim()}
            onClick={()=>setConfirm(true)}>편지 보내기</button>}
      </fieldset> : !letter ? <div className="h-full flex flex-col items-center justify-center gap-1 text-ui-text-3">
          <p className="font-bold text-ui-text-2">받은 편지가 없습니다.</p>
          {!compose && <p className="text-xs">편지는 마을 왼쪽 집배원 포코 옆 우체통에서 보낼 수 있어요.</p>}
        </div> :
        <MailSplit
          list={inbox.map(l=><MailRow key={l.id} title={l.title} from={l.from} when={shortDate(l.at)} active={l.id===letter.id}
            state={mailState(read.has(l.id),l.items.length>0,!!l.claimed)} onSelect={()=>{setSelected(l.id);setConfirm(false);setNotice('');}}/>)}
          pane={!read.has(letter.id) ? <MailEnvelope key={letter.id} paper={paper.color} onOpen={()=>markRead(letter.id)}/> : <ReadingPane title={letter.title} paper={paper.color} stamp={paper.id==='plain'}
            meta={[['보낸 사람', letter.from], ['받은 날', new Date(letter.at).toLocaleDateString('ko-KR')]]}
            body={letter.body} attachments={letter.items.map(x=>`${x.name} × ${x.qty}`)} claimed={!!letter.claimed}
            action={letter.items.length>0 && <button disabled={busy || letter.claimed} className={pointButton} onClick={()=>transact('claim')}>
              {letter.claimed ? '받기 완료' : '첨부 받기'}</button>}
            corner={<TrashButton key={letter.id} disabled={busy || (letter.items.length>0 && !letter.claimed)} hint="첨부를 받은 뒤에 지울 수 있어요" onDelete={()=>transact('remove')}/>}/>}
        />}
      </div>
    </div>
  </DraggableModalShell>;
}
