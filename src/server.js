// Minimal server: serves the page and one endpoint. No accounts, no database,
// nothing stored - the photo is read in memory and dropped.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { readPrescription } from "./adapter.js";
import { normaliseRead } from "./schema.js";
import { split, summary } from "./guardrail.js";

const PORT = Number(process.env.PORT || 8099);
const MAX_BYTES = 8 * 1024 * 1024;

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BYTES) throw new Error("image too large");
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
      const html = await readFile(new URL("../public/index.html", import.meta.url));
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(html);
    }
    if (req.method === "POST" && req.url === "/api/read") {
      const payload = JSON.parse(await body(req));
      if (!payload.imageBase64) {
        res.writeHead(400, { "content-type": "application/json" });
        return res.end(JSON.stringify({ error: "no image" }));
      }
      const model = await readPrescription({
        imageBase64: payload.imageBase64,
        mimeType: payload.mimeType || "image/jpeg",
      });
      const read = normaliseRead(JSON.parse(model.raw || "{}"));
      const result = split(read);
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({
        provider: model.provider,
        model: model.model,
        summary: summary(read),
        shown: result.shown,
        ask: result.ask,
        notes: read.notes,
      }));
    }
    res.writeHead(404).end("not found");
  } catch (err) {
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: String(err.message || err) }));
  }
});

server.listen(PORT, () => console.log(`prescription-reader on http://localhost:${PORT}`));
