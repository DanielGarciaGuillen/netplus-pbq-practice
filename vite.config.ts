import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const DIRNAME = dirname(fileURLToPath(new URL(import.meta.url)));

export default defineConfig({
  // GitHub Pages serves a project site from /<repo-name>/, not the domain root.
  base: process.env.GITHUB_PAGES ? "/netplus-pbq-practice/" : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(DIRNAME, "src"),
    },
  },
});
