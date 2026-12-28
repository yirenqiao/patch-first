import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Relative addresses, so that the same build runs on GitHub Pages, in the container and from any folder of a web server.
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: { environment: "jsdom", globals: true, setupFiles: "src/setup.ts", include: ["src/**/*.test.{ts,tsx}"] },
});
