import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Log current version
console.log('[App] Version:', window.APP_VERSION ?? 'dev');

// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((registration) => {
      console.log('[SW] Registered:', registration.scope);

      // Check for updates immediately
      registration.update();

      // Listen for new SW waiting
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('[SW] New version installed, update available');
            }
          });
        }
      });
    }).catch((err) => {
      console.log('[SW] Registration failed:', err);
    });
  });
}

createRoot(document.getElementById("root")!).render(<App />);
