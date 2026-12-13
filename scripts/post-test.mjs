import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { mailQuote, parcels, collectLetter, postLetter, buyPaper } from '../packages/shared/dist/index.js';

const cwd=mkdtempSync(join(tmpdir(),'moratorium-mail-'));
const server=spawn(process.execPath,[fileURLToPath(new URL('../apps/server/dist/index.js',import.meta.url))],
  {cwd,env:{...process.env,PORT:'0'},windowsHide:true});
try {
  const [log]=await once(server.stdout,'data',{signal:AbortSignal.timeout(8000)});
  const port=String(log).match(/http:\/\/localhost:(\d+)/)[1];
  async function call(path,body,status=200) {
    const r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal(r.status,status);
    return r.json();
  }
  const a=buyPaper({id:'a',nickname:'A',level:1,classId:'knight',gold:1100,herbs:3,wheat:1,
    starShards:2,foodStock:{food_stew:1},potionStock:{hp_minor:3},inventory:[{id:'test',name:'Item',enhanceLevel:2}]},'rose');
  const b={id:'b',nickname:'B',level:1,classId:'knight',gold:0};
  const from=(await call('profile/save',{profile:a})).profile;
  const to=(await call('profile/save',{profile:b})).profile;
  const draft={to:'B',title:'Hello',body:'Test',paper:'rose',
    items:['herbs','hp_minor','food_stew','starShards','gear/test'].map(key=>({key,qty:1}))};
  for(const items of [[...draft.items,{key:'wheat',qty:1}],[draft.items[0],draft.items[0]],[{key:'herbs',qty:-1}],[{key:'herbs',qty:5}]])
    assert.throws(()=>postLetter(a,b,{...draft,items},'1',1));
  const stock=parcels(a);
  assert.equal(mailQuote(stock,[]).fee,0);
  assert.equal(mailQuote(stock,[{key:'food_stew',qty:1}]).fee,10);
  assert.equal(mailQuote(stock,[{key:'herbs',qty:2},{key:'wheat',qty:1}]).fee,1);
  assert.throws(()=>postLetter({...a,gold:0},b,draft,'x',1),/수수료/);
  assert.equal(postLetter(a,b,{...draft,items:[]},'y',1).sender.gold,a.gold);
  const send={code:from.recoveryCode,revision:0,action:'send',draft};
  await call('mail',{...send,draft:{...draft,to:'missing'}},400);
  const {profile}=await call('mail',send);
  assert.equal(profile.gold,a.gold-mailQuote(stock,draft.items).fee);
  assert.equal(profile.papers.rose,0);
  assert.equal(profile.herbs,2);
  assert.equal(profile.inventory.length,0);
  await call('mail',send,409);
  await call('profile/save',{profile:from},409);
  await call('profile/save',{profile:to});
  const code=to.recoveryCode;
  const {letters}=await call('mail',{code,action:'list'});
  assert.equal(letters.length,1);
  const claim={code,action:'claim',letterId:letters[0].id,revision:0};
  assert.throws(()=>collectLetter({...b,letters,foodStock:{food_stew:999}},claim.letterId));
  await call('mail',{...claim,action:'remove'},400);
  const got=(await call('mail',claim)).profile;
  assert.equal(got.gold,0);
  assert.deepEqual([got.herbs,got.potionStock.hp_minor,got.foodStock.food_stew,got.starShards,got.inventory.length],[1,1,1,1,1]);
  await call('mail',claim,409);
  await call('mail',{...claim,revision:1},400);
  assert.equal((await call('mail',{...claim,revision:1,action:'remove'})).profile.letters.length,0);
  console.log('PASS server delivery, five attachments, atomic claim, stale saves and retries');
} finally {
  server.kill();
}