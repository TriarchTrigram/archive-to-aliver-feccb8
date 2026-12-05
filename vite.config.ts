import { fileURLToPath } from "node:url";
import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { sourceTagger } from "./app/.stencil/vite/source-tagger";

export default defineConfig({
  build: {
    assetsDir: "static",
    reportCompressedSize: false,
    minify: process.env.NO_MINIFY === "1" ? false : "esbuild",
  },
  // `react-router-dom`: local dev might be inside another project and resolve the wrong react-router version.
  // `~` and `~stencil` mirror tsconfig `paths`: vite-tsconfig-paths drops the `external` flag the
  // Cloudflare plugin sets on .txt/.html/.sql imports, so an aliased one fails to load.
  resolve: {
    alias: {
      "react-router-dom": "react-router",
      "~stencil": fileURLToPath(new URL("./app/.stencil", import.meta.url)),
      "~": fileURLToPath(new URL("./app", import.meta.url)),
    },
    dedupe: ["react-router", "react", "react-dom"],
  },
  // Workaround: large SSR bundles break the Cloudflare plugin's manifest.
  // https://github.com/remix-run/react-router/issues/13226
  environments: {
    ssr: {
      build: {
        rollupOptions: {
          input: {
            "server-build": "virtual:react-router/server-build",
            index: "./workers/app.ts",
          },
        },
      },
    },
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
    sourceTagger({ enabled: process.env.STENCIL_SOURCE_TAGS === "1" }),
  ],
});
