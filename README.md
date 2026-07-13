# snip-backend

Tiny URL shortener backend built with [Bun](https://bun.sh). Zero npm dependencies; links are stored in an in-memory `Map` and reset on restart — intentional by design.

## API

| Method | Path | Body / Response |
|--------|------|-----------------|
| `POST` | `/api/links` | `{ "url": "https://…" }` → `201 { code, url, shortUrl, hits, createdAt }` · `400` on invalid JSON or non-http(s) URL |
| `GET`  | `/api/links` | `200` array of all links |
| `GET`  | `/:code` | `302` redirect to original URL (+1 hit) · `404` if unknown |

## Run

```bash
bun start      # production
bun run dev    # auto-reload on file changes
```

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Port to listen on |
| `BASE_URL` | `http://localhost:PORT` | Origin used to build `shortUrl` values |
| `RAILWAY_PUBLIC_DOMAIN` | — | Used as `https://$RAILWAY_PUBLIC_DOMAIN` when `BASE_URL` is unset |
| `PUBLIC_DIR` | — | When set, serve static files from this directory (`/` → `index.html`); a matching file always wins over a short code |

## Notes

- Codes are 6 random base-62 characters (`[A-Za-z0-9]`).
- Full CORS support including `OPTIONS` preflight — safe to call from any browser origin.
- No database, no persistence — restarting the server clears all links.
