/** Requests to the private server. Paths are relative: Vite (dev) and the hosting proxy serve both from one origin. */

export class RequestError extends Error {
  constructor(
    /** 0 when no usable answer arrived. */
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }

  /** The same request may succeed later; the server may or may not have processed it. */
  get transient(): boolean {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }
}

/** A free-tier server needs up to a minute to wake up. */
const TIMEOUT_MS = 70_000;

export async function api<T>(path: string, body?: unknown, timeoutMs = TIMEOUT_MS): Promise<T> {
  let status = 0;
  let data: unknown;
  try {
    const res = await fetch(path, {
      ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    status = res.status;
    data = await res.json();
    if (res.ok) return data as T;
  } catch {
    // No connection, timeout, or a hosting error page instead of JSON.
    throw new RequestError(status >= 500 ? status : 0, 'unreachable', '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  const { error, message } = data as { error?: string; message?: string };
  throw new RequestError(status, error ?? 'unknown', message ?? '요청을 처리하지 못했어요.');
}

export const isTransient = (err: unknown): boolean => err instanceof RequestError && err.transient;
export const messageOf = (err: unknown): string =>
  err instanceof RequestError ? err.message : '처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
