import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// خادم التطوير يعمل على المنفذ 5173، وخادم Go لا يسمح بغير هذا الأصل (CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
