import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const assets = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/board.css", ["board.css", "text/css; charset=utf-8"]],
  ["/board.mjs", ["board.mjs", "text/javascript; charset=utf-8"]],
  ["/csv.mjs", ["csv.mjs", "text/javascript; charset=utf-8"]],
  ["/volunteer-coverage.mjs", ["volunteer-coverage.mjs", "text/javascript; charset=utf-8"]],
]);

const port = Number(process.argv[2] ?? 4175);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Enter a port number between 1 and 65535.");
  process.exitCode = 1;
} else {
  const server = createServer(async (request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const asset = assets.get(request.url?.split("?", 1)[0]);
    if (!asset) {
      response.writeHead(404).end();
      return;
    }
    const [file, contentType] = asset;
    try {
      const content = await readFile(new URL(file, import.meta.url));
      response.writeHead(200, { "Content-Type": contentType, "Cache-Control": "no-store" });
      response.end(request.method === "HEAD" ? undefined : content);
    } catch {
      response.writeHead(500).end("Preview file unavailable.");
    }
  });
  server.on("error", (error) => {
    console.error(error.code === "EADDRINUSE" ? `Port ${port} is in use. Try another port.` : error.message);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => console.log(`Volunteer Coverage is available at http://127.0.0.1:${port}`));
}
