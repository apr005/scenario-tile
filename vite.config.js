import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: "src/scenario-tile.js",
      formats: ["es"],
      fileName: () => "scenario-tile.js",
    },
    outDir: "dist",
    emptyOutDir: true,
    minify: false,
    sourcemap: true,
  },
});

