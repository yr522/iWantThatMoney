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

function readStoredBgmVolume(): number {
  try {
    const raw = window.localStorage.getItem(BGM_VOLUME_KEY);
    const value = raw === null ? NaN : Number(raw);
    return value >= 0 && value <= 100 ? value : DEFAULT_BGM_VOLUME;
  } catch {
    return DEFAULT_BGM_VOLUME;
  }
}

class AudioManager {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  private bgmGain: GainNode | null = null;
  private bgmVolume = readStoredBgmVolume();
  private sfxEnabled = readStoredSfx();
  private silent = false;

  private ensureCtx(): AudioContext | null {
    if (!this.sfxEnabled || this.silent) return null;
    return this.openCtx();
  }

  private openCtx(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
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

  public playSlash() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  }

  public playMagic() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  }

  /** One rub of a pat: a soft note that rises with every rub (`step` of `of`). */
  public playPetStroke(step: number, of: number) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 * 2 ** (Math.min(step, of) / Math.max(1, of)), t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  /** A turn of the spoon in a pot of warm milk. */
  public playStir() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(170, t + 0.14);
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  public playHeal() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = ctx.currentTime + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playHit() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  /** Something heavy set down on wood; `strength` 0..1. */
  public playThud(strength = 1) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const [type, from, to, loud, len] of [['sine', 120, 42, 0.34, 0.32], ['triangle', 310, 90, 0.12, 0.07]] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + len * 0.8);
      gain.gain.setValueAtTime(loud * strength, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + len);
    }
  }

  public playCoin() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = ctx.currentTime + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playMineHit() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.08);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
    // soft rocky click
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(140, t);
    click.frequency.exponentialRampToValueAtTime(60, t + 0.03);
    cg.gain.setValueAtTime(0.05, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    click.connect(cg).connect(ctx.destination);
    click.start(t);
    click.stop(t + 0.05);
  }

  public playMineBreak() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    // two-tone crunch
    [190, 120].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = t0 + i * 0.03;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.4, t + 0.08);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
    // crystal chime 587 -> 880 -> 1174 Hz
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = t0 + 0.04 + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  /** Warm woody axe chop: low thud + crisp bark snap (~0.09s). */
  public playChopHit() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.08);
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
    const snap = ctx.createOscillator();
    const sg = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(900, t);
    snap.frequency.exponentialRampToValueAtTime(240, t + 0.025);
    sg.gain.setValueAtTime(0.04, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    snap.connect(sg).connect(ctx.destination);
    snap.start(t);
    snap.stop(t + 0.04);
  }

  /** Timber crack + leafy chime 440 -> 659 -> 880 Hz (~0.24s). */
  public playChopBreak() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(150, t0);
    thump.frequency.exponentialRampToValueAtTime(55, t0 + 0.14);
    tg.gain.setValueAtTime(0.16, t0);
    tg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
    thump.connect(tg).connect(ctx.destination);
    thump.start(t0);
    thump.stop(t0 + 0.17);
    [440, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = t0 + 0.04 + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playSunsetBell() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(146.8, ctx.currentTime + 1.2);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.45);
  }
}

export const audioManager = new AudioManager();
