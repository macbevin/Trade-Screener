import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

if (typeof window !== 'undefined' && window.localStorage) {
  const AUTH_TOKEN_KEY = 'tv_auth_token_v1';
  try {
    if (!window.localStorage.getItem(AUTH_TOKEN_KEY)) {
      const keysToClear: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith('tv_')) keysToClear.push(k);
      }
      keysToClear.forEach((k) => window.localStorage.removeItem(k));
    }
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (
        this === window.localStorage &&
        key.startsWith('tv_') &&
        key !== AUTH_TOKEN_KEY &&
        !this.getItem(AUTH_TOKEN_KEY)
      ) {
        return;
      }
      return origSetItem.call(this, key, value);
    };
  } catch {}
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

if (import.meta.env.PROD && typeof window !== 'undefined') {
  window.addEventListener(
    'keydown',
    (e) => {
      const key = (e.key || '').toLowerCase();
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        ((e.ctrlKey || e.metaKey) && key === 'u')
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
