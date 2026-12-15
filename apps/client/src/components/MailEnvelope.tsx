import { useEffect, useRef, useState } from 'react';
import closedEnvelope from '../assets/mail/envelope-closed.webp';
import openEnvelope from '../assets/mail/envelope-open.webp';
import '../styles/mail-envelope.css';

const OPEN_MS = 2400;
const SEAL = new URL('./assets/ui/quest-ledger/wax.webp', document.baseURI).href;
const SPARKS = [[-37, -14], [-19, -29], [6, -34], [32, -22], [39, 8], [22, 29], [-22, 24]];

export function MailEnvelope({ paper, onOpen }: { paper: string; onOpen: () => void }) {
  const [opening, setOpening] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const open = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onOpen();
      return;
    }
    setOpening(true);
    timer.current = window.setTimeout(onOpen, OPEN_MS);
  };

  return (
    <div className="mail-envelope-pane rounded-[var(--ui-radius)] border border-ui-line-strong bg-ui-panel-solid">
      <button
        type="button"
        disabled={opening}
        className={`mail-envelope ${opening ? 'is-opening' : ''}`}
        style={{ '--mail-paper': paper, '--mail-open-duration': `${OPEN_MS}ms` } as React.CSSProperties}
        onClick={open}
        aria-label="봉투 열기"
      >
        <span className="mail-envelope-art" aria-hidden="true">
          <img className="mail-envelope-closed" src={closedEnvelope} alt="" draggable={false} />
          <img className="mail-envelope-open" src={openEnvelope} alt="" draggable={false} />
          <span className="mail-envelope-paper" />
          <span className="mail-envelope-pocket" style={{ backgroundImage: `url(${openEnvelope})` }} />
          <img className="mail-envelope-seal" src={SEAL} alt="" draggable={false} />
          <span className="mail-envelope-sparks">
            {SPARKS.map(([x, y]) => <i key={x} style={{ '--x': `${x}px`, '--y': `${y}px` } as React.CSSProperties} />)}
          </span>
        </span>
        <span className="mail-envelope-hint">눌러서 편지 열기</span>
      </button>
    </div>
  );
}
