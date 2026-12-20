import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Installed-app support: cache the game for offline play (production builds only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // When a new version takes over, reload once so the player sees it straight away.
  // Progress is in LocalStorage, so nothing is lost.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => reg.update())
      .catch(() => {
        // Not fatal: the game still runs online without offline support.
      });
  });
  // An installed app is often resumed rather than reopened: check for updates whenever it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then((reg) => reg?.update());
  });
}

