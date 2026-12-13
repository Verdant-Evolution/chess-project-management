import { createServer } from "node:http";
import sirv from "sirv";
import { openDatabase } from "./database.js";
import { api, basePath } from "./http.js";

const database = openDatabase(process.env.MONGODB_URI, { tls: true });
const assets = sirv("dist", { etag: true });
const workspace = api(database);
await database.ready();
const server = createServer(async (req, res) => {
  if (req.url === "/healthz") {
    try {
      await database.ping();
      res.writeHead(200);
    } catch {
      res.writeHead(503);
    }
    return res.end();
  }
  // The private ingress must strip incoming identity headers, authenticate and
  // authorize portal editors, then supply this header on every forwarded request.
  if (!req.headers["x-forwarded-user"]) {
    res.writeHead(403);
    return res.end();
  }
  workspace(req, res, () => {
    if (req.url === "/") {
      res.writeHead(302, { Location: basePath });
      return res.end();
    }
    if (!req.url.startsWith(basePath)) {
      res.writeHead(404);
      return res.end();
    }
    req.url = "/" + req.url.slice(basePath.length);
    assets(req, res);
  });
});
server.listen(
  Number(process.env.PORT ?? 3000),
  process.env.HOST ?? "127.0.0.1",
);
function stop() {
  server.close(() => database.close());
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
