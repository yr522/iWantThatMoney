import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { OnlineGate } from './components/OnlineGate';
import { installCursors } from './cursors';
import { preloadUiImages } from './game/preload';
import { ONLINE } from './network/online';
import './index.css';

installCursors();
preloadUiImages();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{ONLINE ? <OnlineGate /> : <App />}</React.StrictMode>,
);
