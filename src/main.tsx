import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initApiSimulator } from './apiSimulator.ts';

// Auto-activate the client-side simulator if running on Vercel, Github Pages, Netlify, or if the server is down
if (typeof window !== "undefined") {
  const host = window.location.hostname;
  const isVercel = host.includes("vercel") || host.includes("netlify") || host.includes("github.io");
  
  if (isVercel) {
    console.log("[USTALARUZ] Vercel/Static hosting detected. Activating client-side database mode...");
    initApiSimulator();
  } else {
    // If running elsewhere, try to probe the server. Fallback to simulator if offline.
    fetch("/api/announcements")
      .catch(() => {
        console.warn("[USTALARUZ] Express backend server is unreachable. Automatically falling back to client-side database simulator...");
        initApiSimulator();
      });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
