import React, { useEffect, useRef } from 'react';
import { FrameCounter, takeFrame } from '../game/frameRate';

/** Writes into the page directly, so the number itself never makes React draw again. */
export const FpsMeter: React.FC<{ screen: string }> = ({ screen }) => {
  const number = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const counter = new FrameCounter();
    let frame = 0;
    takeFrame();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const fps = counter.tick(now, takeFrame());
      if (fps !== null && number.current) number.current.textContent = String(fps);
    };
    const onVisibility = () => counter.reset();
    document.addEventListener('visibilitychange', onVisibility);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  return (
    <div className="fps-meter ui-panel" data-screen={screen} aria-hidden="true">
      <span ref={number}>–</span> FPS
    </div>
  );
};
