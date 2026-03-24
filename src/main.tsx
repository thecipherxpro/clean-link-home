import { createRoot } from 'react-dom/client';
import App from "./App.tsx";
import "./index.css";
// Register global resetApp() for console debugging
import "@/lib/pwa-reset";

// Log current version
console.log('[App] Version:', window.APP_VERSION ?? 'dev');

// SW is auto-registered by vite-plugin-pwa (registerType: "autoUpdate")
// It handles skipWaiting + clientsClaim automatically

createRoot(document.getElementById("root")!).render(<App />);
