import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        entryFileNames: "assistant.js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
});
