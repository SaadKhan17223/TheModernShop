import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { previews } from "./scripts/previews";

export default defineConfig({
  plugins: [react(), previews()],
  build: { chunkSizeWarningLimit: 800 },
});
