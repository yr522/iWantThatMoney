import { soundPath, sounds, type SoundId } from './sounds';
import { tierRank, type CombatImpactStyle, type HitFeelTier } from './combatFeel';
export const DEFAULT_SFX_VOLUME=65;
const SFX_VOLUME_KEY='moratorium_sfx_volume';
const SFX_STORAGE_KEY = 'moratorium_sfx_enabled';

function readStoredSfx(): boolean {
  try {
    if (typeof window === 'undefined') return true;
    const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
    return raw === null ? true : raw !== 'false';
  } catch {
    return true;
  }
}

const FALLBACK_BGM = './assets/audio/village-bgm.mp3';

const BGM_VOLUME_KEY = 'moratorium_bgm_volume';
export const DEFAULT_BGM_VOLUME = 30;

function readVolume(key:string,fallback:number): number {
  try {
    const raw = window.localStorage.getItem(key);
    const value = raw === null ? NaN : Number(raw);
    return value >= 0 && value <= 100 ? value : fallback;
  } catch {
    return fallback;
  }
}

/** 음성 파일은 효과음보다 크게 녹음되어 있어 낮춰 튼다. */
const VOICE_LEVEL = 0.3;
/** At most this many effects sound at once; the oldest gives way. */
const MAX_VOICES = 12;
/** Procedural impact layers of one tier at most this often (ms), so a crowd struck at once stays one clean hit. */
const IMPACT_GAP_MS = 60;
const COMBAT_SOUNDS = ['hit', 'slash', 'magic', 'thud', 'stone', 'heal', 'bell'] as const satisfies readonly SoundId[];
/** the bright edge of a blow: filter, centre (Hz), Q, seconds, level */
const TRANSIENT: Record<CombatImpactStyle, { type: BiquadFilterType; hz: number; q: number; sec: number; level: number }> = {
  blade: { type: 'bandpass', hz: 4200, q: 2.5, sec: 0.01, level: 0.22 },
  magic: { type: 'highpass', hz: 5200, q: 0.7, sec: 0.014, level: 0.14 },
  arrow: { type: 'bandpass', hz: 2800, q: 4, sec: 0.006, level: 0.2 },
  holy: { type: 'bandpass', hz: 2400, q: 6, sec: 0.012, level: 0.16 },
  blunt: { type: 'lowpass', hz: 900, q: 0.8, sec: 0.014, level: 0.26 },
};
const IMPACT_TIER: Record<Exclude<HitFeelTier, 'dot'>, { body: number; speed: number; edge: number; sub: number; subSec: number; chimeSec: number }> = {
  light: { body: 0.8, speed: 1.05, edge: 0.7, sub: 0, subSec: 0, chimeSec: 0.055 },
  medium: { body: 0.95, speed: 1, edge: 0.85, sub: 0.18, subSec: 0.065, chimeSec: 0.065 },
  heavy: { body: 1.1, speed: 0.92, edge: 1, sub: 0.26, subSec: 0.09, chimeSec: 0.08 },
  finisher: { body: 1.2, speed: 0.86, edge: 1.15, sub: 0.34, subSec: 0.12, chimeSec: 0.095 },
};

/** `decodeAudioData` as a promise, also where old Safari only takes callbacks. */
function decode(ctx: AudioContext, bytes: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const maybe = ctx.decodeAudioData(bytes, resolve, reject) as Promise<AudioBuffer> | undefined;
    if (maybe && typeof maybe.then === 'function') maybe.then(resolve, reject);
  });
}

class AudioManager {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  private bgmGain: GainNode | null = null;
  private bgmVolume = readVolume(BGM_VOLUME_KEY,DEFAULT_BGM_VOLUME);
  private sfxEnabled = readStoredSfx();
  private silent = false;

  private ensureCtx(): AudioContext | null {
    if (!this.sfxEnabled || this.silent) return null;
    return this.openCtx();
  }

  private openCtx(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) { try { this.ctx = new Ctx(); } catch { return null; } }
    }
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Runs something whose sounds nobody should hear, like a fight in the background. */
  public silently(silent: boolean, run: () => void) {
    const before = this.silent;
    this.silent = before || silent;
    try {
      run();
    } finally {
      this.silent = before;
    }
  }

  /**
   * Starts the background music, which is always on. Browsers hold sound back until the player
   * touches the page, so every touch or key press tries again. That also brings it back after the
   * system interrupts it, such as for a phone call.
   */
  public startBgm(licensedUrl?: string) {
    if (this.bgm) return;
    const oggPlays = new Audio().canPlayType('audio/ogg; codecs=vorbis') !== '';
    const bgm = new Audio(licensedUrl && oggPlays ? licensedUrl : FALLBACK_BGM);
    bgm.loop = true;
    this.bgm = bgm;
    const play = () => {
      // iPhones ignore the element's own volume, so the music goes through a gain node.
      const ctx = this.openCtx();
      if (ctx && !this.bgmGain) {
        this.bgmGain = ctx.createGain();
        ctx.createMediaElementSource(bgm).connect(this.bgmGain).connect(ctx.destination);
        this.applyBgmVolume();
      }
      if (bgm.paused) bgm.play().catch(() => {});
    };
    this.applyBgmVolume();
    window.addEventListener('pointerdown', play, true);
    window.addEventListener('keydown', play, true);
    play();
  }

  /** 0 to 100. */
  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setBgmVolume(volume: number) {
    this.bgmVolume = Math.min(100, Math.max(0, Math.round(volume)));
    this.applyBgmVolume();
    try {
      window.localStorage.setItem(BGM_VOLUME_KEY, String(this.bgmVolume));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  private applyBgmVolume() {
    const level = this.bgmVolume / 100;
    if (this.bgmGain) this.bgmGain.gain.value = level;
    if (this.bgm) this.bgm.volume = this.bgmGain ? 1 : level;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public setSfxEnabled(enabled: boolean): boolean {
    this.sfxEnabled = enabled;
    if (!enabled) this.stopEffects();
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SFX_STORAGE_KEY, String(enabled));
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    return this.sfxEnabled;
  }

  public toggleSfx(): boolean {
    return this.setSfxEnabled(!this.sfxEnabled);
  }

  /** effects: through a gentle compressor so many blows at once do not clip */
  private sfxMaster?: GainNode;
  private sfxIn?: AudioNode;
  /** voices: straight out, never squashed by the effects' compressor */
  private voiceMaster?: GainNode;
  private sfxVolume=readVolume(SFX_VOLUME_KEY,DEFAULT_SFX_VOLUME);
  private buffers=new Map<SoundId,Promise<AudioBuffer | null>>();
  private active=new Set<AudioScheduledSourceNode>();
  private last=new Map<SoundId,number>();
  private generation=0;
  private impactLast=new Map<string,number>();
  /** the tier of the last impact body, so a heavier blow right after a light one is still heard */
  private lastBody={ rank:-1, at:-Infinity };
  private noise?: { ctx: AudioContext; buffer: AudioBuffer };

  public getSfxVolume() { return this.sfxVolume; }
  public setSfxVolume(volume:number) {
    this.sfxVolume=Math.max(0,Math.min(100,Math.round(volume)));
    if (!this.sfxVolume) this.stopEffects();
    for (const gain of [this.sfxMaster,this.voiceMaster]) if (gain) gain.gain.value=this.sfxVolume/100;
    try { window.localStorage.setItem(SFX_VOLUME_KEY,String(this.sfxVolume)); } catch { /* ephemeral */ }
  }

  private load(ctx:AudioContext,id:SoundId) {
    const cached=this.buffers.get(id);
    if (cached) return cached;
    const pending=fetch(soundPath(id)).then(response=>{
      if (!response.ok) throw new Error(String(response.status));
      return response.arrayBuffer();
    }).then(bytes=>decode(ctx,bytes)).catch(()=>{
      // Avoid retrying on every frame of an unavailable effect.
      setTimeout(()=>this.buffers.delete(id),30000);
      return null;
    });
    this.buffers.set(id,pending);
    return pending;
  }

  public warmUI() {
    const ctx=this.ensureCtx();
    if (!ctx || !this.sfxVolume) return;
    for (const id of ['click','menu','key1','key2','key3','erase'] as const) void this.load(ctx,id);
  }

  /** On entering a fight: the blows' sounds are decoded before the first one lands. */
  public warmCombat() {
    if (typeof window==='undefined' || !this.sfxVolume) return;
    const ctx=this.ensureCtx();
    if (!ctx || ctx.state==='closed') return;
    try {
      for (const id of COMBAT_SOUNDS) void this.load(ctx,id);
      this.noiseBuffer(ctx);
    } catch {
      // a browser that refuses: the sounds load on first use instead
    }
  }

  public play(id:SoundId, strength=1, speed=1) {
    if (!this.sfxVolume || strength<=0 || typeof document==='undefined' || document.hidden) return;
    const ctx=this.ensureCtx();
    if (!ctx) return;
    const [,level,gap,spread]=sounds[id];
    const now=performance.now();
    if (now-(this.last.get(id)??-Infinity)<gap) return;
    this.last.set(id,now);
    this.playSample(ctx,id,level*strength,speed*(1+spread*(Math.random()*2-1)),now);
  }

  /** Plays a loaded effect unless something newer of the same kind, or a stop, came in the meantime. */
  private playSample(ctx:AudioContext,id:SoundId,gainValue:number,rate:number,now:number) {
    const generation=this.generation;
    void this.load(ctx,id).then(buffer=>{
      if (!buffer || generation!==this.generation || !this.sfxEnabled || document.hidden ||
          this.last.get(id)!==now || performance.now()-now>450 || ctx.state==='closed') return;
      this.makeRoom();
      const source=ctx.createBufferSource(), gain=ctx.createGain();
      source.buffer=buffer;
      source.playbackRate.value=rate;
      gain.gain.value=gainValue;
      source.connect(gain).connect(this.output(ctx));
      this.track(source,gain);
      source.start();
    });
  }

  private makeRoom() {
    while (this.active.size>=MAX_VOICES) {
      const oldest=this.active.values().next().value;
      if (!oldest) return;
      this.active.delete(oldest);
      try { oldest.stop(); } catch { /* already over */ }
    }
  }

  private track(source:AudioScheduledSourceNode,...chain:AudioNode[]) {
    this.active.add(source);
    source.onended=()=>{
      this.active.delete(source);
      source.disconnect();
      for (const node of chain) node.disconnect();
    };
  }

  /** A tiny burst of white noise, made once per sound context and shared by every blow. */
  private noiseBuffer(ctx:AudioContext): AudioBuffer | null {
    if (this.noise?.ctx===ctx) return this.noise.buffer;
    if (typeof ctx.createBuffer!=='function') return null;
    const length=Math.max(1,Math.round(ctx.sampleRate*0.05));
    const buffer=ctx.createBuffer(1,length,ctx.sampleRate);
    const data=buffer.getChannelData(0);
    let seed=0x2f6b;
    for (let i=0;i<length;i++) {
      seed=(seed*1103515245+12345)&0x7fffffff;
      data[i]=seed/0x3fffffff-1;
    }
    this.noise={ ctx, buffer };
    return buffer;
  }

  /**
   * One blow landing: the recorded hit for its body, a short filtered click for its edge (by `style`), a falling
   * low thump for the heavier tiers, and a bright ping on a critical hit. Damage over time only ticks softly.
   */
  public playCombatImpact(tier:HitFeelTier, opts?:{ crit?:boolean; style?:CombatImpactStyle; targetCount?:number }) {
    if (!this.sfxEnabled || !this.sfxVolume || this.silent || typeof document==='undefined' || document.hidden) return;
    const ctx=this.ensureCtx();
    if (!ctx || ctx.state==='closed') return;
    const nowMs=performance.now();
    const crit=!!opts?.crit;
    const key=crit ? tier+'+crit' : tier;
    if (nowMs-(this.impactLast.get(key)??-Infinity)<IMPACT_GAP_MS) return;
    this.impactLast.set(key,nowMs);
    const count=opts?.targetCount??1;
    const many=count>=2 ? 1+Math.min(0.25,0.15+0.05*(count-2)) : 1;
    const style=opts?.style??'blade';
    try {
      const t=ctx.currentTime;
      if (tier==='dot') {
        this.noiseHit(ctx,t,'lowpass',1400,0.8,0.012,0.05);
        return;
      }
      const spec=IMPACT_TIER[tier];
      this.impactBody(ctx,tier,spec.body*many,spec.speed,nowMs);
      const edge=TRANSIENT[style];
      this.noiseHit(ctx,t,edge.type,edge.hz,edge.q,edge.sec,edge.level*spec.edge);
      if (spec.sub>0) this.subPunch(ctx,t,spec.sub*many,spec.subSec);
      if (crit) this.chime(ctx,t,spec.chimeSec);
    } catch {
      // a node this browser lacks: the blow is simply quieter
    }
  }

  /** The recorded hit, spaced like `play`, except that a heavier blow is never swallowed by a lighter one before it. */
  private impactBody(ctx:AudioContext,tier:HitFeelTier,strength:number,speed:number,now:number) {
    const [,level,gap,spread]=sounds.hit;
    const rank=tierRank(tier);
    const soon=now-(this.last.get('hit')??-Infinity)<gap;
    if (soon && !(rank>this.lastBody.rank && now-this.lastBody.at<gap)) return;
    this.last.set('hit',now);
    this.lastBody={ rank, at:now };
    this.playSample(ctx,'hit',Math.min(1,level*strength),speed*(1+spread*(Math.random()*2-1)),now);
  }

  private noiseHit(ctx:AudioContext,t:number,type:BiquadFilterType,hz:number,q:number,sec:number,level:number) {
    const buffer=this.noiseBuffer(ctx);
    if (!buffer || typeof ctx.createBiquadFilter!=='function') return;
    this.makeRoom();
    const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    source.buffer=buffer;
    filter.type=type;
    filter.frequency.value=hz;
    filter.Q.value=q;
    gain.gain.setValueAtTime(0.0001,t);
    gain.gain.linearRampToValueAtTime(Math.min(0.6,level),t+0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001,t+sec);
    source.connect(filter).connect(gain).connect(this.output(ctx));
    this.track(source,filter,gain);
    source.start(t);
    source.stop(t+sec+0.01);
  }

  private subPunch(ctx:AudioContext,t:number,level:number,sec:number) {
    if (typeof ctx.createOscillator!=='function') return;
    this.makeRoom();
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type='sine';
    osc.frequency.setValueAtTime(110,t);
    osc.frequency.exponentialRampToValueAtTime(42,t+sec);
    gain.gain.setValueAtTime(0.0001,t);
    gain.gain.exponentialRampToValueAtTime(Math.min(0.5,level),t+0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001,t+sec);
    osc.connect(gain).connect(this.output(ctx));
    this.track(osc,gain);
    osc.start(t);
    osc.stop(t+sec+0.01);
  }

  private chime(ctx:AudioContext,t:number,sec:number) {
    if (typeof ctx.createOscillator!=='function') return;
    for (const [hz,type,level] of [[880,'sine',0.06],[1320,'triangle',0.035]] as const) {
      this.makeRoom();
      const osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.type=type;
      osc.frequency.value=hz;
      gain.gain.setValueAtTime(0.0001,t);
      gain.gain.exponentialRampToValueAtTime(level,t+0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001,t+sec);
      osc.connect(gain).connect(this.output(ctx));
      this.track(osc,gain);
      osc.start(t);
      osc.stop(t+sec+0.01);
    }
  }

  private voiceUrls: Record<string, string> = {};
  private voiceBuffers = new Map<string, Promise<AudioBuffer>>();
  private voice: AudioBufferSourceNode | null = null;
  private voiceTurn = 0;

  /** 파일 이름(확장자 제외)별 음성 주소. 음원이 없는 빌드는 비어 있다. */
  public setVoices(urls: Record<string, string>) { this.voiceUrls = urls; }

  /** 효과음 설정을 따른다. 새 음성은 재생 중이던 음성을 끊는다. */
  public playVoice(name: string) {
    const turn = ++this.voiceTurn;
    this.voice?.stop();
    this.voice = null;
    const url = this.voiceUrls[name];
    if (!url || !this.sfxVolume || typeof document === 'undefined' || document.hidden) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    let pending = this.voiceBuffers.get(name);
    if (!pending) {
      pending = fetch(url).then((r) => r.arrayBuffer()).then((bytes) => decode(ctx, bytes));
      this.voiceBuffers.set(name, pending);
    }
    void pending.then((buffer) => {
      if (turn !== this.voiceTurn || !this.sfxEnabled || ctx.state === 'closed') return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = VOICE_LEVEL;
      source.connect(gain).connect(this.voiceOutput(ctx));
      this.voice = source;
      source.onended = () => { source.disconnect(); gain.disconnect(); if (this.voice === source) this.voice = null; };
      source.start();
    }).catch(() => { this.voiceBuffers.delete(name); });
  }

  /** Where effects go in: a compressor, then the volume, then out. Browsers without a compressor skip it. */
  private output(ctx: AudioContext): AudioNode {
    if (!this.sfxIn) {
      const master = ctx.createGain();
      master.gain.value = this.sfxVolume / 100;
      master.connect(ctx.destination);
      this.sfxMaster = master;
      this.sfxIn = master;
      if (typeof ctx.createDynamicsCompressor === 'function') {
        try {
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -10;
          comp.knee.value = 12;
          comp.ratio.value = 3;
          comp.attack.value = 0.003;
          comp.release.value = 0.12;
          comp.connect(master);
          this.sfxIn = comp;
        } catch {
          // straight to the volume
        }
      }
    }
    return this.sfxIn;
  }

  /** Voices: the same volume, but not through the effects' compressor. */
  private voiceOutput(ctx: AudioContext): GainNode {
    if (!this.voiceMaster) {
      this.voiceMaster = ctx.createGain();
      this.voiceMaster.gain.value = this.sfxVolume / 100;
      this.voiceMaster.connect(ctx.destination);
    }
    return this.voiceMaster;
  }

  public stopEffects() {
    this.generation++;
    this.voiceTurn++;
    this.voice?.stop();
    this.voice = null;
    for (const source of this.active) {
      try { source.stop(); } catch { /* already over */ }
    }
    this.active.clear();
    this.last.clear();
    this.impactLast.clear();
    this.lastBody = { rank: -1, at: -Infinity };
  }

  public playSlash() { this.play('slash'); }
  public playMagic() { this.play('magic'); }
  public playPetStroke(step:number,of:number) { this.play('pet',1,0.92+0.36*Math.min(step,of)/Math.max(1,of)); }
  public playStir() { this.play('stir'); }
  public playHeal() { this.play('heal'); }
  public playHit() { this.play('hit'); }
  public playThud(strength=1) { this.play('thud',strength); }
  /** A pet's little headbutt while gathering: a soft, higher thud. */
  public playPetBump() { this.play('thud',0.45,1.35); }
  public playCoin() { this.play('coin'); }
  public playMineHit() { this.play('pick'); }
  public playMineBreak() { this.play('stone'); }
  public playChopHit() { this.play('axe'); }
  public playChopBreak() { this.play('timber'); }
  public playSunsetBell() { this.play('bell'); }
}

export const audioManager = new AudioManager();
