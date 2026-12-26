const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const root = fs.existsSync(path.join(__dirname, "dist"))
  ? path.join(__dirname, "dist")
  : path.join(__dirname, "..", "dist");
const { handler } = require(path.join(root, "..", "api", "mock.cjs"));
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".png": "image/png",
};
http
  .createServer((req, res) => {
    try {
      const url = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
      if (url.startsWith("/api/v1/")) return handler(req, res, url.slice(7));
      if (url === "/openapi.json") {
        res.setHeader("Content-Type", "application/json");
        return res.end(
          fs.readFileSync(path.join(root, "..", "api", "openapi.json")),
        );
      }
      const file = path.resolve(
        root,
        url === "/erp" || url === "/erp/"
          ? "index.html"
          : "." + url + (url.endsWith("/") ? "index.html" : ""),
      );
      if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile())
        throw Error();
      res.setHeader(
        "Content-Type",
        mime[path.extname(file)] || "application/octet-stream",
      );
      fs.createReadStream(file)
        .on("error", () => res.destroy())
        .pipe(res);
    } catch {
      res.writeHead(404);
      res.end();
    }
  })
  .listen(4181, "127.0.0.1", () =>
    console.log("Open http://127.0.0.1:4181/   Ctrl+C to stop"),
  );
