import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Standalone Vite build for Vercel. The Muse version of Owlget was
// bundled by the space SDK (Bun.build + its Tailwind plugin); this config
// reproduces that with the standard Vite equivalents:
//   • @vitejs/plugin-react — JSX/React fast-refresh in dev, SWC-free
//     production transform.
//   • @tailwindcss/vite — Tailwind v4, which compiles the
//     `@import "tailwindcss"` in src/theme.css (plus the safe-area
//     plugin it imports) exactly like the SDK build did.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) return "vendor";
        },
      },
    },
  },
});
