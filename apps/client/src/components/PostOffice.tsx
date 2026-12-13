import { useState } from 'react';
import { mailQuote, MAIL_FEE_PERCENT, PAPERS, parcels, postLetter, collectLetter, type CharacterProfile, type Draft, type Letter } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';
import { MailModal } from './MailModal';

export const postServer = ['localhost','127.0.0.1'].includes(location.hostname)
  ? 'http://' + location.hostname + ':2567/api' : '';

async function request(path:string, body:unknown) {
  const r=await fetch(postServer+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  const data=await r.json();
  if(!r.ok) throw Error(data.error || '저장 상태를 확인해 주세요.');
  return data;
}

export async function readLetters(p:CharacterProfile):Promise<Letter[]> {
  const result=await request('/mail',{code:p.recoveryCode,action:'list'});
  if(result.revision!==(p.mailRevision ?? 0)) throw Error('다른 세션에서 우편이 변경되었습니다. 캐릭터를 복구해 주세요.');
  return result.letters;
}

type Props = Omit<React.ComponentProps<typeof MailModal>, 'onLetters'> & {
  profile: CharacterProfile;
  compose: boolean;
  save: (p:CharacterProfile)=>void;
};

const field='block w-full rounded-lg border border-[#d7c7ab] bg-white/80 p-2 text-sm text-[#28233a]';
const button='rounded-lg bg-[#28233a] text-white font-bold px-3 py-2 cursor-pointer disabled:opacity-40 disabled:cursor-default';
const blank:Draft={to:'',title:'',body:'',items:[],paper:'plain'};

export function PostOffice({profile:p,compose,save,onClose,...rewards}:Props) {
  const [view,setView]=useState(compose?'write':'read');
  const [draft,setDraft]=useState<Draft>(blank);
  const [selected,setSelected]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [confirm,setConfirm]=useState(false);
  const online=Boolean(postServer && p.recoveryCode);
  const inbox=p.letters ?? [];
  const letter=inbox.find(l=>l.id===selected) ?? inbox[0];
  const available=parcels(p);
  const quote=mailQuote(available,draft.items);
  const affordable=quote !== null && p.gold >= quote.fee;
  const paper=PAPERS.find(x=>x.id===(view==='write'?draft.paper:letter?.paper)) ?? PAPERS[0];
  const update=(patch:Partial<Draft>)=>{setDraft({...draft,...patch});setNotice('');setConfirm(false);};
  const setCount=(key:string,qty:number)=>{
    const items=draft.items.filter(i=>i.key!==key);
    if(qty>0) items.push({key,qty});
    update({items});
  };
  const transact=async(action:'send'|'claim'|'remove')=>{
    if(busy) return;
    setBusy(true);setNotice('');
    try {
      let next:CharacterProfile;
      if(online) {
        await request('/profile/save',{profile:p});
        const result=await request('/mail',{code:p.recoveryCode,action,revision:p.mailRevision ?? 0,draft,letterId:letter?.id});
        next=result.profile;
      } else if(action==='send') {
        if(draft.to.trim()!==p.nickname) throw Error('서버 연결 전에는 내 캐릭터에게만 보낼 수 있어요.');
        next=postLetter(p,p,draft,crypto.randomUUID(),Date.now()).sender;
      } else next=collectLetter(p,letter.id,action==='remove');
      save(next);
      setNotice(action==='send'?'편지를 보냈습니다.':action==='claim'?'첨부를 가방에 담았습니다.':'편지를 삭제했습니다.');
      if(action==='send') {setDraft(blank);setView('read');setSelected('');}
    } catch(e) {
      setNotice(e instanceof Error && e.constructor===Error ? e.message : '우편 서버 연결을 확인해 주세요. 다시 열어 처리 결과를 확인하세요.');
    } finally {setBusy(false);setConfirm(false);}
  };
  if(view==='reward') return <MailModal {...rewards} onClose={onClose} onLetters={()=>setView('read')} />;
  return <DraggableModalShell title={compose?'마을 우체통':'우편'} eyebrow="Post Office" onClose={()=>{if(!busy)onClose();}}>
    <div className="space-y-3 text-[13px] text-[#29243b]">
      <nav className="flex gap-1 bg-[#efe8da] p-1 rounded-xl">
        {[[ 'read','받은 편지 '+inbox.length],['reward','보상 우편'],...(compose?[['write','편지 쓰기']]:[])].map(([id,name])=>
          <button key={id} disabled={busy} onClick={()=>{setView(id);setNotice('');setConfirm(false);}}
            className={'flex-1 rounded-lg py-2 font-bold cursor-pointer '+(view===id?'bg-white shadow-sm':'')}>{name}</button>)}
      </nav>
      {notice && <p role="status" className="font-bold text-[#85452f]">{notice}</p>}
      {view==='write' ? <fieldset disabled={busy} className="space-y-2 min-w-0">
        <div className="flex gap-2">
          <input aria-label="받는 분" placeholder="받는 분 닉네임" maxLength={40} className={field} value={draft.to} onChange={e=>update({to:e.target.value})}/>
          <button className={button+' shrink-0'} onClick={()=>update({to:p.nickname})}>내게 쓰기</button>
        </div>
        {!online && <p className="text-xs">서버 미연결 · 이 기기의 내 캐릭터에게만 보낼 수 있어요.</p>}
        <div className="flex gap-1">
          {PAPERS.map(x=><button key={x.id} disabled={!!x.price && !p.papers?.[x.id]} aria-pressed={draft.paper===x.id}
            style={{background:x.color}} className={'flex-1 text-xs rounded-lg border py-2 disabled:opacity-50 '+(x.id===draft.paper?'border-[#976320] font-bold':'border-[#ddd]')}
            onClick={()=>update({paper:x.id})}>{x.name}{x.price?' ×'+(p.papers?.[x.id]??0):''}</button>)}
        </div>
        <div style={{background:paper.color}} className="rounded-xl border border-[#d7c7ab] p-3">
          <input className="w-full text-base font-bold border-b border-black/15 pb-2" placeholder="제목" aria-label="제목" maxLength={40} value={draft.title} onChange={e=>update({title:e.target.value})}/>
          <textarea className="w-full text-sm mt-2 resize-y" rows={4} maxLength={1000} placeholder="마음을 담아 편지를 써 보세요." aria-label="내용" value={draft.body} onChange={e=>update({body:e.target.value})}/>
          <div className="text-right text-xs">{draft.body.length} / 1,000</div>
        </div>
        <select aria-label="첨부 아이템" className={field} value="" disabled={draft.items.length>=5} onChange={e=>setCount(e.target.value,1)}>
          <option value="" disabled>＋ 아이템 첨부 ({draft.items.length}/5)</option>
          {available.filter(x=>!draft.items.some(i=>i.key===x.key)).map(x=><option key={x.key} value={x.key}>{x.name} · 보유 {x.qty}</option>)}
        </select>
        {draft.items.map(i=>{
          const x=available.find(x=>x.key===i.key);
          return <div key={i.key} className="flex items-center gap-2"><span className="flex-1">{x?.name} × {i.qty}</span>
            <input type="number" aria-label={x?.name+' 수량'} min={1} max={x?.qty} value={i.qty || ''} className="w-16 rounded border p-1 bg-white"
              onChange={e=>update({items:draft.items.map(a=>a===i?{...a,qty:Number(e.target.value)}:a)})}/>
            <button onClick={()=>setCount(i.key,0)}>빼기</button></div>;
        })}
        <div aria-live="polite" className="rounded-lg bg-[#efe8da] p-3 text-xs space-y-1 tabular-nums">
          <div className="flex justify-between"><span>첨부 평가액 {quote?.value.toLocaleString() ?? '—'}G</span>
            <strong>발송 수수료 {MAIL_FEE_PERCENT}% · {quote?.fee.toLocaleString() ?? '—'}G</strong></div>
          <div className="flex justify-between"><span>{paper.price ? paper.name+' 1장 별도 사용' : '기본 편지지 무료'}</span>
            <span>보유 {p.gold.toLocaleString()}G</span></div>
          {!affordable && <p className="text-red-800">{quote ? '발송 수수료가 부족합니다.' : '첨부 수량을 확인해 주세요.'}</p>}
        </div>
        {confirm ? <div className="space-y-2"><p>{draft.to} 님께 발송하면 수수료 {quote?.fee ?? 0}G가 차감됩니다. 발송 후에는 취소할 수 없습니다.</p>
          <div className="flex gap-2"><button className="px-3" onClick={()=>setConfirm(false)}>취소</button>
          <button disabled={!affordable} className={button+' flex-1'} onClick={()=>transact('send')}>발송 확정</button></div></div>
          : <button className={button+' w-full'} disabled={!affordable || !draft.to.trim() || !draft.title.trim() || !draft.body.trim()}
            onClick={()=>setConfirm(true)}>편지 보내기</button>}
      </fieldset> : <>
        {!compose && <p>편지는 마을 왼쪽 집배원 포코 옆 우체통에서 보낼 수 있어요.</p>}
        {!letter ? <p className="text-center py-5">받은 편지가 없습니다.</p> : <>
          <select aria-label="받은 편지 선택" className={field} value={letter.id} onChange={e=>{setSelected(e.target.value);setConfirm(false);setNotice('');}}>
            {inbox.map(l=><option key={l.id} value={l.id}>{l.from} · {l.title}</option>)}
          </select>
          <article className="rounded-xl p-4 space-y-3 break-words border border-black/10" style={{background:paper.color}}>
            <div className="font-bold text-lg">{letter.title}</div>
            <div className="text-xs">보낸 분 · {letter.from} · {new Date(letter.at).toLocaleDateString('ko-KR')}</div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{letter.body}</p>
            {letter.items.map(x=><div key={x.key}>{x.name} × {x.qty}</div>)}
          </article>
          {letter.items.length>0 && !letter.claimed ? <button disabled={busy} className={button+' w-full'} onClick={()=>transact('claim')}>첨부 모두 받기</button> :
          <div className="flex gap-3 justify-end">{letter.claimed && <span>수령 완료</span>}
            {confirm && <button onClick={()=>setConfirm(false)}>취소</button>}
            <button disabled={busy} onClick={()=>confirm?transact('remove'):setConfirm(true)}>{confirm?'삭제 확정':'편지 삭제'}</button></div>}
        </>}
      </>}
    </div>
  </DraggableModalShell>;
}