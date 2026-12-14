import { RequestError } from "./database.js";

export const basePath = "/chess-project-management/";
const localAddress = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const localHost = new Set(["localhost", "127.0.0.1", "[::1]"]);

async function readJson(req) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
    throw new RequestError(415, "Expected a JSON request.");
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 12 * 1024 * 1024)
      throw new RequestError(
        413,
        "This change is too large to save in one request.",
      );
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw new RequestError(400, "Invalid JSON.");
  }
}

export function api(database, { development = false } = {}) {
  return async (req, res, next) => {
    const path = req.url.split("?")[0];
    if (!path.startsWith(basePath + "api/")) return next();
    res.setHeader("Cache-Control", "no-store");
    const reply = (status, payload) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(payload));
    };
    try {
      if (
        development &&
        (!localAddress.has(req.socket.remoteAddress) ||
          !localHost.has(new URL("http://" + req.headers.host).hostname))
      ) {
        throw new RequestError(
          403,
          "The development API is available on localhost.",
        );
      }
      if (path !== basePath + "api/workspace")
        return reply(404, { error: "Unknown endpoint." });
      const canManageSupport = development || Boolean(
        process.env.KELLY_PROXY_USER && req.headers["x-forwarded-user"] === process.env.KELLY_PROXY_USER
      );
      if (req.method === "GET") {
        const snapshot = await database.read(
          req.headers["if-none-match"]?.replaceAll('"', ""),
        );
        if (!snapshot) {
          res.writeHead(304);
          return res.end();
        }
        res.setHeader("ETag", '"' + snapshot.revision + '"');
        return reply(200, { ...snapshot, canManageSupport });
      }
      if (req.method === "PATCH") {
        const origin = req.headers.origin;
        if (
          req.headers["sec-fetch-site"] === "cross-site" ||
          (origin && new URL(origin).host !== req.headers.host)
        ) {
          throw new RequestError(403, "Use the dashboard to submit changes.");
        }
        const body = await readJson(req);
        if (body?.changes?.support && !canManageSupport)
          throw new RequestError(403, "Only Kelly Nygren can edit the support roster.");
        if (body?.changes?.detectors && !canManageSupport)
          throw new RequestError(403, "Only Kelly Nygren can edit the detector list.");
        return reply(200, await database.write(body));
      }
      res.setHeader("Allow", "GET, PATCH");
      reply(405, { error: "Unsupported method." });
    } catch (error) {
      if (!(error instanceof RequestError))
        console.error(
          "Workspace request failed:",
          error.name,
          error.code ?? "",
        );
      reply(error.status ?? 503, {
        error:
          error instanceof RequestError
            ? error.message
            : "The dashboard database is unavailable.",
      });
    }
  };
}
