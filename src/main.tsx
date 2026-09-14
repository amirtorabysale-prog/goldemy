import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
// قلم‌ها از خودِ سایت — نه Google Fonts (توضیح در index.html).
import '@fontsource-variable/vazirmatn';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './index.css';
import {initSentry} from './lib/sentry';

// هرچه زودتر — بدون VITE_SENTRY_DSN کاملاً بی‌اثر است (src/lib/sentry.ts).
initSentry();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
