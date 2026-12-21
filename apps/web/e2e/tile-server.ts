import { createServer } from "node:http";

/**
 * PS §11 / ADR-007: tests and the performance run never call a tile provider. Every
 * /{z}/{x}/{y}.png is the same light 256×256 PNG. Port from TILE_PORT (default 8099).
 */
const TILE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAQAAAAEAAQMAAABmvDolAAAAA1BMVEXy8vLxDGIrAAAAH0lEQVRo3u3BAQ0AAADCoPdPbQ43oAAAAAAAAAAAvg0hAAABmmDh1QAAAABJRU5ErkJggg==",
  "base64",
);
const port = Number(process.env.TILE_PORT ?? 8099);

createServer((req, res) => {
  if (req.method === "GET" && /^\/\d+\/\d+\/\d+\.png$/.test(req.url ?? "")) {
    res.writeHead(200, {
      "content-type": "image/png",
      "cache-control": "public, max-age=86400",
      "access-control-allow-origin": "*",
    });
    res.end(TILE);
    return;
  }
  res.writeHead(req.url === "/" ? 200 : 404, { "content-type": "text/plain" });
  res.end(req.url === "/" ? "blank tile server" : "not found");
}).listen(port, "127.0.0.1", () => console.log(`blank tiles on http://127.0.0.1:${port}`));
