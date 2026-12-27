import { audioManager } from './audioManager';

// Install once per document, including the standalone cooking preview.
export function installUiSounds() {
  const listeners = new AbortController();
  const opts = { capture:true, signal:listeners.signal };
  for (const event of ['pointerdown','keydown']) {
    document.addEventListener(event,()=>audioManager.warmUI(),{...opts,once:true});
  }
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) audioManager.stopEffects();
  },opts);
  document.addEventListener('click',event=>{
    if (!(event.target instanceof Element)) return;
    const button=event.target.closest('button,[role="button"],[role="tab"],[role="switch"]');
    if (!button || button.matches(':disabled,[aria-disabled="true"],[data-silent]')) return;
    if (button.matches('.mail-envelope')) audioManager.play('letter');
    else if (button.matches('[aria-label$="닫기"],.rt-back,.ql-control')) audioManager.play('close');
    else if (button.closest('.shop-tabs,.ql-periods,.rt-tabs') || button.matches('[role="tab"]')) audioManager.play('page');
    else if (button.matches('.ph-menu-btn') || button.closest('nav')) audioManager.play('menu');
    else audioManager.play('click',0.78);
  },opts);
  let key=0,last=-Infinity;
  document.addEventListener('input',event=>{
    if (!(event instanceof InputEvent) || !(event.target instanceof HTMLElement)) return;
    if (!event.target.matches('textarea,input[type="text"],input:not([type]),input[type="search"],[contenteditable="true"]')) return;
    if (event.target.closest('[data-silent],[autocomplete="one-time-code"]')) return;
    // IME updates can fire in pairs. Use input type only, never read user text.
    const now=performance.now();
    if (now-last<54) return;
    last=now;
    key=(key+1+Math.floor(Math.random()*2))%3;
    audioManager.play(event.inputType.startsWith('delete')?'erase':(['key1','key2','key3'] as const)[key]);
  },opts);
  return ()=>listeners.abort();
}
