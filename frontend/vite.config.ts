import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The backend has no CORS middleware (backend/app/main.py), so in dev the
// browser talks to Vite and Vite forwards /api/* to FastAPI. The frontend
// therefore calls /api/analyze, which the proxy rewrites to /analyze.
const BACKEND = process.env.SOURCERY_BACKEND_URL ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: BACKEND,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
