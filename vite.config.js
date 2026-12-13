import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import react from "@vitejs/plugin-react";
import { openDatabase } from "./server/database.js";
import { api, basePath } from "./server/http.js";

function localApi(server) {
  if (server.config.mode === "pages") return;
  const { MONGODB_URI } = parseEnv(
    readFileSync(".env.development.local", "utf8"),
  );
  const database = openDatabase(MONGODB_URI, { examples: true });
  server.middlewares.use(api(database, { development: true }));
  server.httpServer?.once("close", () => database.close());
}

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    {
      name: "local-workspace-api",
      configureServer: localApi,
      configurePreviewServer: localApi,
    },
  ],
});
