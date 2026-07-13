import { join, resolve, sep } from "node:path";

const PORT = parseInt(process.env.PORT ?? "3000", 10);
const BASE_URL =
  process.env.BASE_URL ??
  (process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : `http://localhost:${PORT}`);
const PUBLIC_DIR = process.env.PUBLIC_DIR ? resolve(process.env.PUBLIC_DIR) : null;

const links = new Map();

const B62 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function randomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => B62[b % 62]).join("");
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

async function tryStatic(pathname) {
  if (!PUBLIC_DIR) return null;
  const filePath = resolve(join(PUBLIC_DIR, pathname === "/" ? "index.html" : pathname));
  // Prevent path traversal: resolved path must stay inside PUBLIC_DIR
  if (!filePath.startsWith(PUBLIC_DIR + sep) && filePath !== PUBLIC_DIR) return null;
  const file = Bun.file(filePath);
  if (await file.exists()) return new Response(file);
  return null;
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    const { pathname } = new URL(req.url);
    const method = req.method;

    // OPTIONS preflight for CORS
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // POST /api/links — create a short link
    if (method === "POST" && pathname === "/api/links") {
      let body;
      try {
        body = await req.json();
      } catch {
        return jsonResponse({ error: "Invalid JSON" }, 400);
      }
      const longUrl = body?.url;
      if (typeof longUrl !== "string") {
        return jsonResponse({ error: "url must be a valid http(s) URL" }, 400);
      }
      let parsed;
      try {
        parsed = new URL(longUrl);
      } catch {
        return jsonResponse({ error: "url must be a valid http(s) URL" }, 400);
      }
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return jsonResponse({ error: "url must be a valid http(s) URL" }, 400);
      }
      let code;
      do { code = randomCode(); } while (links.has(code));
      const link = {
        code,
        url: longUrl,
        shortUrl: `${BASE_URL}/${code}`,
        hits: 0,
        createdAt: new Date().toISOString(),
      };
      links.set(code, link);
      return jsonResponse(link, 201);
    }

    // GET /api/links — list all links
    if (method === "GET" && pathname === "/api/links") {
      return jsonResponse([...links.values()]);
    }

    // GET — static files and short-code redirects
    if (method === "GET") {
      // Static file takes priority over short codes
      const staticResp = await tryStatic(pathname);
      if (staticResp) return staticResp;

      if (pathname.length > 1) {
        const code = pathname.slice(1);
        const link = links.get(code);
        if (link) {
          link.hits++;
          return new Response(null, {
            status: 302,
            headers: { Location: link.url, ...CORS_HEADERS },
          });
        }
      }
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`Snip backend listening on :${PORT}  (${BASE_URL})`);
