import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';
import { applyTheme, readStoredTheme, resolveTheme } from './lib/theme';

applyTheme(resolveTheme(readStoredTheme(), window.matchMedia('(prefers-color-scheme: dark)').matches));

if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

const container = document.getElementById('root');
if (!container) throw new Error('Не найден контейнер #root');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
