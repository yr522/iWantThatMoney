import React, { useLayoutEffect, useRef, useState } from 'react';
import { MEGAPHONE_SHOW_MS, type MegaphoneCall } from '@moratorium/shared';

/** What a GM calls out to the whole server: one line on a dark band over everything (styles/megaphone.css). */
export const MegaphoneBand: React.FC<{ call: Pick<MegaphoneCall, 'name' | 'text'>; preview?: boolean }> = ({ call, preview = false }) => {
  const lineRef = useRef<HTMLDivElement>(null);
  /** How much of the line does not fit; it then slides past once. */
  const [over, setOver] = useState(0);
  const { name, text } = call;

  useLayoutEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    const measure = () => setOver(Math.max(0, el.scrollWidth - el.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [name, text]);

  return (
    <div
      className={`mega-band ${preview ? 'is-preview' : ''} ${over ? 'is-long' : ''}`}
      role={preview ? undefined : 'status'}
      style={{ '--mega-show': `${MEGAPHONE_SHOW_MS}ms`, '--mega-over': `${-over}px` } as React.CSSProperties}
    >
      <div ref={lineRef} className="mega-line">
        <span><b>{name}</b>: {text}</span>
      </div>
    </div>
  );
};
