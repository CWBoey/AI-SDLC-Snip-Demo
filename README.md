# snip-cli

Zero-dependency Node.js CLI for the [Snip](../backend) URL shortener. Requires Node ≥ 18 (uses global `fetch`). No `npm install` needed.

## Commands

```
snip add <url>    Shorten a URL and print the short link
snip ls           List all short links (code / hits / url table)
snip open <code>  Open the original URL in your default browser
snip help         Show usage
```

## Run

```bash
node cli.js add https://example.com
node cli.js ls
node cli.js open Ab3xYz
```

Or link globally so the `snip` wrapper is on your PATH:

```bash
npm link        # Unix/macOS
npm link        # Windows (adds snip.cmd + snip.ps1)
```

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `SNIP_API` | `http://localhost:3000` | Backend base URL |

## Wrappers

| File | Platform |
|------|----------|
| `snip` | Unix / macOS (sh) |
| `snip.cmd` | Windows cmd |
| `snip.ps1` | PowerShell |
