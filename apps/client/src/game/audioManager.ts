import { soundPath, sounds, type SoundId } from './sounds';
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

  private master?: GainNode;
  private sfxVolume=readVolume(SFX_VOLUME_KEY,DEFAULT_SFX_VOLUME);
  private buffers=new Map<SoundId,Promise<AudioBuffer | null>>();
  private active=new Set<AudioBufferSourceNode>();
  private last=new Map<SoundId,number>();
  private generation=0;

  public getSfxVolume() { return this.sfxVolume; }
  public setSfxVolume(volume:number) {
    this.sfxVolume=Math.max(0,Math.min(100,Math.round(volume)));
    if (!this.sfxVolume) this.stopEffects();
    if (this.master) this.master.gain.value=this.sfxVolume/100;
    try { window.localStorage.setItem(SFX_VOLUME_KEY,String(this.sfxVolume)); } catch { /* ephemeral */ }
  }

  private load(ctx:AudioContext,id:SoundId) {
    const cached=this.buffers.get(id);
    if (cached) return cached;
    const pending=fetch(soundPath(id)).then(response=>{
      if (!response.ok) throw new Error(String(response.status));
      return response.arrayBuffer();
    }).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>{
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

  public play(id:SoundId, strength=1, speed=1) {
    if (!this.sfxVolume || strength<=0 || typeof document==='undefined' || document.hidden) return;
    const ctx=this.ensureCtx();
    if (!ctx) return;
    const [,level,gap,spread]=sounds[id];
    const now=performance.now();
    if (now-(this.last.get(id)??-Infinity)<gap) return;
    this.last.set(id,now);
    const generation=this.generation;
    void this.load(ctx,id).then(buffer=>{
      if (!buffer || generation!==this.generation || !this.sfxEnabled || document.hidden ||
          this.last.get(id)!==now || performance.now()-now>450 || ctx.state==='closed') return;
      if (this.active.size>=12) {
        const oldest=this.active.values().next().value;
        if (oldest) {
          this.active.delete(oldest);
          oldest.stop();
        }
      }
      const source=ctx.createBufferSource(), gain=ctx.createGain();
      source.buffer=buffer;
      source.playbackRate.value=speed*(1+spread*(Math.random()*2-1));
      gain.gain.value=level*strength;
      source.connect(gain).connect(this.output(ctx));
      this.active.add(source);
      source.onended=()=>{this.active.delete(source); source.disconnect(); gain.disconnect();};
      source.start();
    });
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
      pending = fetch(url).then((r) => r.arrayBuffer()).then((bytes) => ctx.decodeAudioData(bytes));
      this.voiceBuffers.set(name, pending);
    }
    void pending.then((buffer) => {
      if (turn !== this.voiceTurn || !this.sfxEnabled || ctx.state === 'closed') return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = VOICE_LEVEL;
      source.connect(gain).connect(this.output(ctx));
      this.voice = source;
      source.onended = () => { source.disconnect(); gain.disconnect(); if (this.voice === source) this.voice = null; };
      source.start();
    }).catch(() => { this.voiceBuffers.delete(name); });
  }

  private output(ctx: AudioContext): GainNode {
    if (!this.master) {
      this.master = ctx.createGain();
      this.master.gain.value = this.sfxVolume / 100;
      this.master.connect(ctx.destination);
    }
    return this.master;
  }

  public stopEffects() {
    this.generation++;
    this.voiceTurn++;
    this.voice?.stop();
    this.voice = null;
    for (const source of this.active) source.stop();
    this.active.clear();
    this.last.clear();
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
