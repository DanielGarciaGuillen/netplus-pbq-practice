import react from "@vitejs/plugin-react";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const DIRNAME = dirname(fileURLToPath(new URL(import.meta.url)));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": resolve(DIRNAME, "src"),
    },
  },
  test: {
    environment: "happy-dom",
    css: { include: /.+/ },
    clearMocks: true,
  },
});
