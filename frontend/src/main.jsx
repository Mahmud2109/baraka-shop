import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initAnalytics } from './utils/analytics';
import App from './App';

initAnalytics();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
