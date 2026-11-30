import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import lookup from "./api/lookup.js";
import health from "./api/health.js";
import cron from "./api/cron-health.js";
import { recordCanary } from "./lib/canary-status.js";

const publicFile = fileURLToPath(new URL("./public/index.html", import.meta.url));
export function createApp() {
  return createServer(async (req, res) => {
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (body) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(body)); return res; };
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      if (path === "/api/health" && req.method === "GET") return health(req, res);
      if (path === "/api/cron-health" && req.method === "GET") return await cron(req, res);
      if (path === "/api/lookup") {
        if (req.method === "POST") {
          if (!req.headers["content-type"]?.startsWith("application/json")) return res.status(415).json({ error: "JSON required." });
          let size = 0; const chunks = [];
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 2048) return res.status(413).json({ error: "Request too large." });
            chunks.push(chunk);
          }
          req.body = Buffer.concat(chunks).toString("utf8");
        }
        return await lookup(req, res);
      }
      if (path === "/" && req.method === "GET") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>PSN Account ID</title></head><body style="margin:0">' + await readFile(publicFile, "utf8") + '</body></html>');
        return;
      }
      res.status(404).json({ error: "Not found." });
    } catch {
      console.error("Request failed");
      if (!res.headersSent) res.status(500).json({ error: "Service unavailable." });
      else res.end();
    }
  });
}

async function runCanary() {
  let code = 500;
  const res = { status(n) { code=n; return this; }, json() { return this; } };
  try {
    await cron({ headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }, res);
  } catch { code = 500; }
  recordCanary(code === 200);
  console.log(JSON.stringify({ event: "canary", status: code, checkedAt: new Date().toISOString() }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = createApp();
  app.requestTimeout = 15000;
  app.headersTimeout = 10000;
  app.listen(Number(process.env.PORT || 8795), process.env.HOST || "127.0.0.1", () => {
    console.log("PSN lookup listening");
    runCanary();
    setInterval(runCanary, 6 * 60 * 60 * 1000).unref();
  });
  const stop = () => app.close(() => process.exit(0));
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
