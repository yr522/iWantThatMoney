import { installUiSounds } from './game/uiSounds';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { OnlineGate } from './components/OnlineGate';
import { installCursors } from './cursors';
import { audioManager } from './game/audioManager';
import { prepareTown } from './game/preload';
import { ONLINE } from './network/online';
import './index.css';

// The bought music is not in the public repository (assets/sounds/ is ignored), so a build made
// without the file, such as the public demo, plays the old tune.
const bought = import.meta.glob<string>('../../../assets/sounds/BGM/*.ogg', { eager: true, query: '?url', import: 'default' });

// 음성도 같은 이유로 저장소에 없다.
const voices = import.meta.glob<string>('../../../assets/sounds/voice/*.wav', { eager: true, query: '?url', import: 'default' });
audioManager.setVoices(Object.fromEntries(Object.entries(voices).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4).normalize('NFC'), url])));

installCursors();
const removeSounds=installUiSounds();
if(import.meta.hot) import.meta.hot.dispose(removeSounds);
audioManager.startBgm(Object.values(bought)[0]);
void prepareTown();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{ONLINE ? <OnlineGate /> : <App />}</React.StrictMode>,
);
