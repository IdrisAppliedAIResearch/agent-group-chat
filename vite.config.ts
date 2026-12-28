import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// esbuild passes large files through the temp folder, and some Windows setups do not let it delete them there.
const temp = path.resolve(__dirname, "node_modules/.temp");
fs.mkdirSync(temp, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.TMPDIR = temp;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const configuredBase = env.VITE_PUBLIC_BASE_PATH || "/group/";
  const base = configuredBase.endsWith("/") ? configuredBase : `${configuredBase}/`;

  return {
    base,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        // WA UI registry imports use the shadcn-style @ alias.
        "@": path.resolve(__dirname, "src/vendor/wa-ui"),
      },
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
    },
  };
});
