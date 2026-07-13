# Snip

A tiny URL shortener demonstrating a **git-submodule architecture**: one superproject
(`main`) whose three app layers each live on their own branch of this same repository,
pinned as submodules.

```
snip-demo/
├── backend/    ← branch: backend   (Bun server, zero npm deps)
├── frontend/   ← branch: frontend  (Angular 19 standalone app)
└── cli/        ← branch: cli       (Node ≥18 CLI, zero npm deps)
```

---

## API contract

All traffic goes through the Bun server on `:3000`.

| Method | Path | Body / Response |
|--------|------|-----------------|
| `POST` | `/api/links` | `{ "url": "https://…" }` → `201 { code, url, shortUrl, hits, createdAt }` · `400` on bad input |
| `GET`  | `/api/links` | `200` array of all links |
| `GET`  | `/:code` | `302` redirect (+1 hit) · `404` if unknown |

---

## Branch / submodule layout

| Submodule path | Branch | Stack |
|----------------|--------|-------|
| `backend/` | `backend` | Bun 1.x · `server.js` · zero npm deps · in-memory `Map` |
| `frontend/` | `frontend` | Angular 19 · standalone component · signals · HttpClient |
| `cli/` | `cli` | Node ≥18 · CommonJS · global `fetch` · zero npm deps |

Each folder is a **separate branch** of this repo, mounted here as a submodule.
A plain `git clone` leaves them **empty** — always use `--recurse-submodules`.

---

## Clone

```bash
git clone -b main --recurse-submodules https://github.com/CWBoey/AI-SDLC-Snip-Demo
```

`-b main` is required because the repo's GitHub default branch is not `main`.  
Without `--recurse-submodules` the `backend/`, `frontend/`, and `cli/` folders are **empty**.

If you already cloned without the flags:

```bash
git checkout main
git submodule update --init --recursive
```

---

## Run

**Backend** (API on `:3000`):
```bash
cd backend
bun start
```

**Frontend** (dev server on `:4200`, needs backend running):
```bash
cd frontend
npm install
npx ng serve
```

**CLI** (talks to `:3000`):
```bash
cd cli
node cli.js add https://example.com   # shorten a URL
node cli.js ls                        # list all links
node cli.js open <code>               # open in browser
# Override backend: SNIP_API=https://my-api.example.com node cli.js ls
```

---

## Bundle / release

The `bundle` branch is **generated output** — do not hand-edit it.

`scripts/build-bundle.mjs` (Node, zero deps) assembles a single deployable package:
`backend/server.js` + `cli/cli.js` + the Angular build output served as static files
+ `.env`, `package.json`, `Dockerfile`, `.dockerignore`, `railway.json`.

```bash
# Regenerate locally (commits inside bundle/ + bumps superproject pointer):
node scripts/build-bundle.mjs

# Regenerate and publish:
node scripts/build-bundle.mjs --push

# Run the assembled bundle (serves UI + API on :3000):
cd bundle && bun start
```

The script is idempotent — re-running it when nothing changed produces no new commit.

---

## Update workflow

Changes flow in two commits: one *inside* the submodule, one in the superproject.

1. **Edit inside the submodule** and push its branch:
   ```bash
   cd backend          # (or frontend / cli)
   # … make changes …
   git add -A
   git commit -m "fix: ..."
   git push            # pushes to the backend branch on origin
   ```

2. **Bump the pointer** in the superproject so `main` tracks the new commit:
   ```bash
   cd ..               # back to snip-demo root
   git submodule update --remote backend
   git add backend
   git commit -m "chore: bump backend pointer"
   git push
   ```

Without step 2, `main` still pins the old commit and anyone cloning gets stale code.
