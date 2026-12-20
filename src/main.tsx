import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Google Maps Demo Key quota / auth failure detection (Case A requirement)
const notifyMapsQuotaExceeded = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const win = window as Window & { gm_authFailure?: () => void };
win.gm_authFailure = () => {
  notifyMapsQuotaExceeded();
};

const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  originalConsoleError(...args);
  const joined = args
    .map((item) => (typeof item === 'string' ? item : item instanceof Error ? item.message : ''))
    .join(' ');
  if (/OverQuotaMapError|QuotaExceededError|RESOURCE_EXHAUSTED/i.test(joined)) {
    notifyMapsQuotaExceeded();
  }
};

createRoot(document.getElementById('root')!).render(<App />);
