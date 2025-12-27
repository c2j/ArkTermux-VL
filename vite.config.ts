import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 1420,
    strictPort: true,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Externalize Tauri API - it will be available in Tauri environment
  optimizeDeps: {
    exclude: ["@tauri-apps/api"],
  },
  build: {
    rollupOptions: {
      external: ["@tauri-apps/api"],
    },
  },
}));
