import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { OnlineGate } from './components/OnlineGate';
import { ONLINE } from './network/online';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{ONLINE ? <OnlineGate /> : <App />}</React.StrictMode>,
);
