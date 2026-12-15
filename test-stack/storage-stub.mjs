// test-stack/storage-stub.mjs
// Just enough of Supabase Storage for `semi publish` and the site: upload an
// object, and serve it back at its public address. Objects live in memory.
import http from "node:http";

function filePart(body, contentType) {
  // supabase-js sends a Buffer as the raw body, but a Blob as multipart/form-data.
  const m = /multipart\/form-data;\s*boundary=(.+)$/i.exec(contentType ?? "");
  if (!m) return { bytes: body, type: contentType ?? "application/octet-stream" };
  const boundary = Buffer.from(`--${m[1]}`);
  let start = 0;
  for (;;) {
    const at = body.indexOf(boundary, start);
    if (at === -1) break;
    const next = body.indexOf(boundary, at + boundary.length);
    if (next === -1) break;
    const part = body.subarray(at + boundary.length, next);
    const split = part.indexOf("\r\n\r\n");
    const head = part.subarray(0, split).toString();
    if (/filename=|name=""/i.test(head)) {
      const type = /content-type:\s*([^\r\n]+)/i.exec(head)?.[1] ?? "application/octet-stream";
      return { bytes: part.subarray(split + 4, part.length - 2), type };
    }
    start = next;
  }
  return { bytes: body, type: "application/octet-stream" };
}

/** Starts the stub on a free port of 127.0.0.1. */
export async function startStorageStub() {
  const objects = new Map(); // "bucket/path" -> { bytes, type }
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://stub");
    const upload = /^\/storage\/v1\/object\/(?!public\/)([^/]+)\/(.+)$/.exec(url.pathname);
    const pub = /^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/.exec(url.pathname);
    if (upload && (req.method === "POST" || req.method === "PUT")) {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        const key = `${upload[1]}/${decodeURIComponent(upload[2])}`;
        if (objects.has(key) && req.headers["x-upsert"] !== "true") {
          res.writeHead(409, { "content-type": "application/json" });
          return res.end(JSON.stringify({ statusCode: "409", error: "Duplicate", message: "The resource already exists" }));
        }
        const { bytes, type } = filePart(Buffer.concat(chunks), req.headers["content-type"]);
        objects.set(key, { bytes, type });
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ Key: key, Id: key }));
      });
      return;
    }
    if (pub && (req.method === "GET" || req.method === "HEAD")) {
      const found = objects.get(`${pub[1]}/${decodeURIComponent(pub[2])}`);
      if (!found) {
        res.writeHead(404, { "content-type": "application/json" });
        return res.end(JSON.stringify({ statusCode: "404", error: "not_found", message: "Object not found" }));
      }
      res.writeHead(200, { "content-type": found.type, "content-length": found.bytes.length, "cache-control": "no-store" });
      return res.end(req.method === "HEAD" ? undefined : found.bytes);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, port: server.address().port, objects, close: () => new Promise((r) => server.close(r)) };
}
