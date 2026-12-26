import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Render (and other hosts) provide a $PORT to bind and require 0.0.0.0.
// Locally we keep 127.0.0.1:5173 so the Windows "localhost resolves to ::1
// first" quirk does not stall requests.
const isHosted = Boolean(process.env.PORT);

export default defineConfig({
  // Fast Refresh off: it injects an inline module preamble that some browsers
  // never execute (the page then fails with "can't detect preamble" and stays
  // blank). Turning it off makes edits do a normal full reload — the app runs
  // the same and always boots.
  plugins: [react({ fastRefresh: false })],
  server: {
    host: isHosted ? "0.0.0.0" : "127.0.0.1",
    port: Number(process.env.PORT) || 5173,
    strictPort: false,
    allowedHosts: true,
    // The browser calls /api on the page's own address; Vite passes it to Flask.
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  preview: {
    host: isHosted ? "0.0.0.0" : "127.0.0.1",
    port: Number(process.env.PORT) || 4173,
    allowedHosts: true,
  },
});
