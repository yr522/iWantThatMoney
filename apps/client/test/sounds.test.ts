import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sounds, soundPath, type SoundId } from '../src/game/sounds';

test('each effect has a packaged MP3 and safe playback settings', () => {
  for (const id of Object.keys(sounds) as SoundId[]) {
    const [label, gain, gap, spread] = sounds[id];
    const bytes = readFileSync(new URL('../public/' + soundPath(id), import.meta.url));
    assert.ok(bytes.length > 200 && (bytes.toString('ascii',0,3)==='ID3' || (bytes.readUInt16BE() & 0xffe0)===0xffe0), id);
    assert.ok(label && gain > 0 && gain <= 1 && gap > 0 && spread >= 0 && spread < 1, id);
  }
});

test('effects respect silence, cache decoded data, limit overlap and cancel pending playback', async t => {
  let loads = 0, starts = 0, stops = 0;
  const storage = new Map<string,string>();
  class FakeContext {
    state = 'running';
    createGain() { return { gain:{value:0}, connect:(node:unknown)=>node }; }
    createBufferSource() {
      return { playbackRate:{value:1}, connect:(node:unknown)=>node, start:()=>starts++, stop:()=>stops++ };
    }
    async decodeAudioData() { return {}; }
  }
  const doc = { hidden:false };
  const mockWindow = { AudioContext:FakeContext, localStorage:{
    getItem:(k:string)=>storage.get(k)??null, setItem:(k:string,v:string)=>storage.set(k,v)
  }};
  Object.assign(globalThis,{ window:mockWindow, document:doc });
  t.after(()=>{
    Reflect.deleteProperty(globalThis,'window');
    Reflect.deleteProperty(globalThis,'document');
  });
  t.mock.method(globalThis,'fetch',async()=>{loads++;return new Response('sound')});
  const { audioManager:a } = await import('../src/game/audioManager');
  const settle=()=>new Promise<void>(r=>setImmediate(r));
  a.silently(true,()=>a.play('click'));
  doc.hidden=true;
  a.play('click');
  doc.hidden=false;
  a.setSfxVolume(0);
  a.play('click');
  assert.equal(loads,0);
  a.setSfxVolume(48);
  assert.equal(storage.get('moratorium_sfx_volume'),'48');
  a.play('click');
  a.play('click');
  await settle();
  assert.deepEqual([loads,starts],[1,1]);
  a.play('talk');
  a.setSfxEnabled(false);
  a.play('menu');
  await settle();
  assert.deepEqual([loads,starts,stops],[2,1,1]);
  a.setSfxEnabled(true);
  a.play('click');
  await settle();
  assert.deepEqual([loads,starts],[2,2]);
  for(const id of Object.keys(sounds) as SoundId[]) a.play(id);
  await settle();
  assert.equal(starts-stops,12);
  a.stopEffects();
  assert.equal(starts,stops);
});
