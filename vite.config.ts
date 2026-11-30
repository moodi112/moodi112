import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

const plugins = [react(), tailwindcss()];

export default defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vendor: React core — always needed, cache-stable
          if (id.includes("node_modules/react/") || id.includes("node_modules/react-dom/")) {
            return "vendor-react";
          }
          // Vendor: Radix UI primitives — shared across many components
          if (id.includes("node_modules/@radix-ui/")) {
            return "vendor-radix";
          }
          // Vendor: framer-motion — used only on Calendar and About pages (lazy)
          if (id.includes("node_modules/framer-motion/")) {
            return "vendor-motion";
          }
          // Vendor: recharts — used only in AdminAnalytics (lazy)
          if (id.includes("node_modules/recharts/") || id.includes("node_modules/d3-")) {
            return "vendor-charts";
          }
          // Vendor: @zxing — used only in AdminQRScanner (lazy)
          if (id.includes("node_modules/@zxing/")) {
            return "vendor-zxing";
          }
          // Vendor: date-fns — used by Calendar (lazy)
          if (id.includes("node_modules/date-fns/")) {
            return "vendor-dates";
          }
          // Vendor: remaining node_modules
          if (id.includes("node_modules/")) {
            return "vendor";
          }
        },
      },
    },
  },
  server: {
    host: true,
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
