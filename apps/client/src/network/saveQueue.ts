/**
 * Sends character saves one at a time, in order. An unanswered save is repeated unchanged with the same
 * saveId, so the server applies it once; newer progress waits behind it. Nothing here touches the DOM.
 */

export interface PendingSave<T> {
  saveId: string;
  data: T;
}

/** Progress the server has not confirmed. Kept on the device so a refresh does not lose it. */
export interface Unsaved<T> {
  version: number;
  sending?: PendingSave<T>;
  latest?: T;
  /** When this progress was made, by this device's clock. Missing in notes of older versions. */
  at?: number;
}

/**
 * How much of the time since the server last heard from the character was really spent away. Progress that waited on the
 * device already includes everything up to the moment it was made; counting that again would pay it twice.
 */
export function timeAwaySince(offlineSec: number, unsavedAt: number | undefined, now = Date.now()): number {
  return unsavedAt ? Math.min(offlineSec, Math.max(0, (now - unsavedAt) / 1000)) : offlineSec;
}

export type SaveStatus =
  | 'saved'
  /** The server cannot be reached; retrying. */
  | 'waiting'
  /** The server refused this state as invalid; the next change is tried again. */
  | 'rejected'
  /** Another tab, a sign-out or a newer save: this tab must not save any more. */
  | 'stopped';

interface Options<T> {
  version: number;
  restored?: Unsaved<T>;
  /** Resolves with the new version. */
  send: (save: PendingSave<T> & { version: number }) => Promise<number>;
  isTransient: (err: unknown) => boolean;
  isRejected: (err: unknown) => boolean;
  persist: (unsaved: Unsaved<T> | null) => void;
  onStatus: (status: SaveStatus, err?: unknown) => void;
  delayMs?: number;
  retryMs?: number[];
}

export class SaveQueue<T> {
  private version: number;
  private sending?: PendingSave<T>;
  private latest?: T;
  private at?: number;
  private lastJson = '';
  private running: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** When `timer` should have run. */
  private dueAt = 0;
  private paceMs: number;
  private failures = 0;
  private held = false;
  private exclusivePending = false;
  private stopped: { err: unknown } | null = null;
  /** Progress the server found invalid. Not stored until a later save succeeds. */
  private refused: PendingSave<T> & { err: unknown } | null = null;

  constructor(private readonly opts: Options<T>) {
    this.version = opts.version;
    this.paceMs = opts.delayMs ?? 1000;
    if (opts.restored) {
      this.sending = opts.restored.sending;
      this.latest = opts.restored.latest;
      this.at = opts.restored.at;
    }
  }

  schedule(data: T) {
    if (this.stopped) return;
    const json = JSON.stringify(data);
    if (json === this.lastJson) return;
    this.lastJson = json;
    this.latest = data;
    this.at = Date.now();
    this.persist();
    // Throttled rather than debounced: constant changes must still be saved. A retry in progress keeps its own pace.
    if (!this.timer && !this.running) this.arm(this.paceMs);
  }

  /** Resolves once everything scheduled so far is stored; rejects on the first failure. */
  async flush(): Promise<void> {
    if (this.stopped) throw this.stopped.err;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.running ??= this.drain().finally(() => (this.running = null));
    await this.running;
    if (!this.held && (this.sending || this.latest !== undefined)) return this.flush();
    if (this.refused) throw this.refused.err;
  }

  /** Time between saves while changes keep coming. What is waiting is stored on the device meanwhile. */
  setPace(ms: number) {
    this.paceMs = ms;
    if (this.timer && !this.failures && this.dueAt > Date.now() + ms) this.arm(ms);
  }

  /** Runs a save whose time has come. For pages in the background, whose timers may be up to a minute late. */
  saveIfDue() {
    if (this.timer && Date.now() >= this.dueAt) this.onTimer();
  }

  /** An action that replaces the character is under way. */
  get isBusy(): boolean {
    return this.held || this.exclusivePending;
  }

  /** Tries now, e.g. when the connection is back or the page is being hidden. Failures show up in the status. */
  saveSoon() {
    if (!this.stopped && !this.held && (this.sending || this.latest !== undefined)) this.flush().catch(() => {});
  }

  /**
   * Runs a server action that replaces the character. Saves are finished first and held meanwhile. The action must be
   * repeatable: it is retried until its outcome is known, because saving on a wrong assumption would be refused.
   */
  async exclusive<R>(action: (version: number) => Promise<{ version: number; result: R }>): Promise<R> {
    if (this.held || this.exclusivePending) throw new Error('busy');
    this.exclusivePending = true;
    try {
      await this.flush();
      this.held = true;
      for (let failures = 0; ; failures++) {
        if (this.stopped) throw (this.stopped as { err: unknown }).err;
        try {
          const { version, result } = await action(this.version);
          // Replaced meanwhile: the new tab already plays on with this outcome.
          if (this.stopped) throw (this.stopped as { err: unknown }).err;
          const versionChanged = version !== this.version;
          this.version = version;
          // Built on the character from before the action; saving it would undo the action.
          // When version did not change (e.g. idempotent claim), keep any queued progress for immediate flush.
          if (versionChanged) {
            this.latest = undefined;
            this.lastJson = '';
          }
          this.report('saved');
          return result;
        } catch (err) {
          if (this.stopped || !this.opts.isTransient(err)) throw err;
          this.report('waiting', err);
          await new Promise((resolve) => setTimeout(resolve, this.backoff(failures)));
        }
      }
    } finally {
      this.held = false;
      this.exclusivePending = false;
      this.persist();
      if (this.latest !== undefined && !this.stopped) this.arm(0);
    }
  }

  stop(err: unknown) {
    if (this.stopped) return;
    this.stopped = { err };
    clearTimeout(this.timer);
    this.timer = undefined;
    this.opts.onStatus('stopped', err);
  }

  /** `once`: one save, and what came meanwhile waits for its turn. */
  private async drain(once = false) {
    while (!this.stopped && !this.held) {
      if (!this.sending) {
        if (this.latest === undefined) break;
        this.sending = { saveId: crypto.randomUUID(), data: this.latest };
        this.latest = undefined;
        // Stored before it is sent: after a refresh the same saveId has to be repeated.
        this.persist();
      }
      try {
        this.version = await this.opts.send({ ...this.sending, version: this.version });
      } catch (err) {
        if (this.stopped) throw err;
        if (this.opts.isTransient(err)) {
          this.arm(this.backoff(this.failures++));
          this.report('waiting', err);
        } else if (this.opts.isRejected(err)) {
          this.refused = { ...this.sending, err };
          this.sending = undefined;
          this.persist();
          this.report('rejected', err);
          if (this.latest !== undefined) this.arm(this.paceMs);
        } else {
          this.stop(err);
        }
        throw err;
      }
      this.failures = 0;
      this.sending = undefined;
      this.refused = null;
      this.persist();
      this.report('saved');
      if (once) break;
    }
  }

  private report(status: SaveStatus, err?: unknown) {
    if (!this.stopped) this.opts.onStatus(status, err);
  }

  private arm(ms: number) {
    clearTimeout(this.timer);
    this.dueAt = Date.now() + ms;
    this.timer = setTimeout(() => this.onTimer(), ms);
  }

  private onTimer() {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.stopped || this.held || this.running || !(this.sending || this.latest !== undefined)) return;
    this.running = this.drain(true)
      .catch(() => {}) // shows up in the status
      .finally(() => {
        this.running = null;
        if (this.latest !== undefined && !this.timer && !this.stopped && !this.held) this.arm(this.paceMs);
      });
  }

  private backoff(failures: number) {
    const steps = this.opts.retryMs ?? [1000, 2000, 5000, 10_000, 20_000];
    return steps[Math.min(failures, steps.length - 1)];
  }

  private persist() {
    if (this.held) return;
    const { version, sending } = this;
    // Refused progress is older than anything being sent, so it must never be replayed after it.
    const latest = this.latest ?? (sending ? undefined : this.refused?.data);
    this.opts.persist(sending || latest !== undefined ? { version, sending, latest, at: this.at } : null);
  }
}
