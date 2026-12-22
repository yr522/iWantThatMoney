import { useEffect, useState } from 'react';
import type { HuntSession } from '../hunt/huntSession';

/** 「mm:ss」, from an hour on 「h:mm:ss」. */
export function formatHuntTime(sec: number): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(sec / 3600);
  const rest = `${two(Math.floor(sec / 60) % 60)}:${two(sec % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}

/** How long the hunt in the background has been going on. Redraws by itself, so the plaza around it does not. */
export function HuntTime({ hunt }: { hunt: HuntSession }) {
  const [sec, setSec] = useState(hunt.activeSec);
  useEffect(() => {
    const show = () => setSec(hunt.activeSec);
    show();
    const id = window.setInterval(show, 250);
    return () => window.clearInterval(id);
  }, [hunt]);
  return <span className="tabular-nums">{formatHuntTime(sec)}</span>;
}

/** Says for a moment why something does not work, over whatever window is open. A new object shows it again. */
export function HuntRefusal({ notice }: { notice: { text: string } | null }) {
  const [shown, setShown] = useState(notice);
  useEffect(() => {
    setShown(notice);
    if (!notice) return;
    const id = window.setTimeout(() => setShown(null), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-[90] flex justify-center px-4">
      {shown && (
        <p className="rounded-[var(--ui-radius)] border border-ui-line-strong bg-ui-panel-solid px-4 py-2.5 text-center text-sm font-bold text-ui-text shadow-lg">
          {shown.text}
        </p>
      )}
    </div>
  );
}
