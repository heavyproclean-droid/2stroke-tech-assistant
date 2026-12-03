import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8"
};

export function createLocalServer({ root = projectRoot, host = "127.0.0.1", port = 8000 } = {}) {
  const safeRoot = resolve(root);
  const server = createServer((request, response) => {
    if (request.method !== "GET") {
      response.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" }).end("Method not allowed");
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url || "/", `http://${host}`).pathname);
    } catch {
      response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }).end("Invalid URL");
      return;
    }
    if (pathname === "/") pathname = "/index.html";
    const target = resolve(safeRoot, `.${pathname}`);
    if (!target.startsWith(`${safeRoot}${sep}`)) {
      response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }).end("Forbidden");
      return;
    }

    const file = createReadStream(target);
    file.on("error", () => {
      if (!response.headersSent) response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
    });
    response.setHeader("Content-Type", contentTypes[extname(target).toLocaleLowerCase()] || "application/octet-stream");
    response.setHeader("Cache-Control", "no-cache");
    file.pipe(response);
  });
  server.listen(port, host);
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createLocalServer();
  server.once("listening", () => console.log("2-Stroke Tech Assistant: http://localhost:8000"));
}
