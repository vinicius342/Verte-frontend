import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  root: path.resolve(__dirname, "landing"),
  plugins: [tailwindcss()],
  build: { outDir: path.resolve(__dirname, "dist-landing"), emptyOutDir: true },
  server: { port: 5174 },
});
