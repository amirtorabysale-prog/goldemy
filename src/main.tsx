import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initSentry} from './lib/sentry';

// هرچه زودتر — بدون VITE_SENTRY_DSN کاملاً بی‌اثر است (src/lib/sentry.ts).
initSentry();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
