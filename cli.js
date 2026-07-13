#!/usr/bin/env node
'use strict';

const BASE = (process.env.SNIP_API || 'http://localhost:3000').replace(/\/$/, '');
const [,, cmd, ...args] = process.argv;

function die(msg) {
  process.stderr.write(msg + '\n');
  process.exit(1);
}

function usage() {
  console.log(`Usage:
  snip add <url>    Shorten a URL and print the short link
  snip ls           List all short links
  snip open <code>  Open the original URL in your default browser
  snip help         Show this message

Environment:
  SNIP_API  Backend base URL (default: http://localhost:3000)`);
}

async function cmdAdd() {
  const url = args[0];
  if (!url) die('Usage: snip add <url>');

  let res;
  try {
    res = await fetch(`${BASE}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch (e) {
    die(`Cannot reach backend at ${BASE}: ${e.message}`);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    die(body.error || `Server error ${res.status}`);
  }

  const link = await res.json();
  console.log(link.shortUrl);
}

async function cmdLs() {
  let res;
  try {
    res = await fetch(`${BASE}/api/links`);
  } catch (e) {
    die(`Cannot reach backend at ${BASE}: ${e.message}`);
  }
  if (!res.ok) die(`Server error ${res.status}`);

  const links = await res.json();
  if (links.length === 0) { console.log('No links yet.'); return; }

  const cW = Math.max(4, ...links.map(l => l.code.length));
  const hW = Math.max(4, ...links.map(l => String(l.hits).length));

  console.log(`${'CODE'.padEnd(cW)}  ${'HITS'.padStart(hW)}  URL`);
  console.log(`${'─'.repeat(cW)}  ${'─'.repeat(hW)}  ${'─'.repeat(40)}`);
  for (const l of links) {
    console.log(`${l.code.padEnd(cW)}  ${String(l.hits).padStart(hW)}  ${l.url}`);
  }
}

async function cmdOpen() {
  const code = args[0];
  if (!code) die('Usage: snip open <code>');

  let res;
  try {
    res = await fetch(`${BASE}/${encodeURIComponent(code)}`, { redirect: 'manual' });
  } catch (e) {
    die(`Cannot reach backend at ${BASE}: ${e.message}`);
  }

  if (res.status === 404) die(`Unknown code: ${code}`);

  const location = res.headers.get('location');
  if (!location) die(`No redirect for code: ${code}`);

  const { spawn } = require('child_process');
  let child;
  if (process.platform === 'win32') {
    // Pass URL as a separate argument — avoids shell interpolation
    child = spawn('cmd.exe', ['/c', 'start', '', location],
                  { detached: true, stdio: 'ignore' });
  } else if (process.platform === 'darwin') {
    child = spawn('open', [location], { detached: true, stdio: 'ignore' });
  } else {
    child = spawn('xdg-open', [location], { detached: true, stdio: 'ignore' });
  }
  child.unref();
}

async function main() {
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    usage(); return;
  }
  if (cmd === 'add')  { await cmdAdd();  return; }
  if (cmd === 'ls')   { await cmdLs();   return; }
  if (cmd === 'open') { await cmdOpen(); return; }

  process.stderr.write(`Unknown command: ${cmd}\n\n`);
  usage();
  process.exit(1);
}

main().catch(e => {
  process.stderr.write((e.message || String(e)) + '\n');
  process.exit(1);
});
