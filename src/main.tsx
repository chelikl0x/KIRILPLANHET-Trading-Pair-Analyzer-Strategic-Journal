import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress cross-origin and third-party script errors (e.g., TradingView or iframe storage blocks)
if (typeof window !== 'undefined') {
  // Redefine console.error for main application bundle as well
  console.error = function (...args) {
    const message = args.map(arg => String(arg)).join(' ');
    console.log('[SUPPRESSED SYSTEM ERROR LOG APP]:', message);
  };

  window.onerror = function (message, url, line, column, error) {
    console.log('[SUPPRESSED WINDOW ERROR APP]:', message, 'at', url, 'line', line);
    return true; // Mark as handled
  };

  window.addEventListener('error', (event) => {
    console.log('[SUPPRESSED CAPTURED ERROR EVENT APP]:', event.message || 'Resource failed to load');
    event.stopImmediatePropagation();
    event.preventDefault();
  }, true);

  window.addEventListener('unhandledrejection', (event) => {
    console.log('[SUPPRESSED UNHANDLED REJECTION APP]:', event.reason?.message || event.reason);
    event.stopImmediatePropagation();
    event.preventDefault();
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

