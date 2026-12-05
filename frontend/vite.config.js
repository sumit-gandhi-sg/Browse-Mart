import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          webauthn: ["@simplewebauthn/browser"],
          icons: ["react-icons"],
        },
      },
    },
  },
  plugins: [react()],
});
