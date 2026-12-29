import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

// Lightweight client error reporting to the game server (no external service).
let lastErrorReportAt = 0;
function reportClientError(message, source) {
  const now = Date.now();
  if (now - lastErrorReportAt < 10000) return;
  lastErrorReportAt = now;
  try {
    fetch('/api/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: String(message || '').slice(0, 300), source }),
      keepalive: true
    }).catch(() => {});
  } catch {}
}
window.addEventListener('error', (e) => reportClientError(e.message, 'window'));
window.addEventListener('unhandledrejection', (e) => reportClientError(e.reason?.message || e.reason, 'promise'));
window.__reportClientError = reportClientError;

// Android WebView in the Capacitor app draws edge-to-edge but reports
// env(safe-area-inset-*) as 0, so headers slid under the status bar and
// bottom buttons under the navigation bar. Mark native runs so CSS can
// apply a real fallback inset (see index.css .native-app).
try {
  if (window.Capacitor?.isNativePlatform?.()) {
    document.documentElement.classList.add('native-app');
  }
} catch {}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
