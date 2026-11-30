// Local, synthetic demonstration only. Never uses Sony credentials or production APIs.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { formatAccountId } from "../packages/converter/index.js";
const markup = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const app = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.url === "/" && req.method === "GET") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end('<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>PSN Account ID — synthetic demo</title></head><body style="margin:0;background:#eef3fb"><p style="margin:0;padding:18px;text-align:center;font:600 14px system-ui;background:#fff2c7;color:#553f00">DEMO · Synthetic account and results · No Sony connection · Try ExamplePlayer</p>' + markup + '</body></html>');
  } else if (req.url === "/api/lookup" && req.method === "POST") {
    const chunks = []; let size = 0;
    for await (const chunk of req) { size += chunk.length; if (size > 2048) { res.writeHead(413); res.end(); return; } chunks.push(chunk); }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch { res.writeHead(400); res.end(); return; }
    res.setHeader("Content-Type", "application/json");
    if (body.username !== "ExamplePlayer") { res.writeHead(404); res.end(JSON.stringify({ error: "This demo only accepts ExamplePlayer. No real lookup is made." })); return; }
    res.end(JSON.stringify({ onlineId: "ExamplePlayer", accountId: "1", ...formatAccountId("1") }));
  } else { res.writeHead(404); res.end(); }
});
app.listen(8801, "127.0.0.1", () => console.log("Synthetic demo: http://127.0.0.1:8801"));
