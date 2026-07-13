#!/usr/bin/env node
/**
 * scripts/build-bundle.mjs
 *
 * Regenerates bundle/ from the source submodules.
 * Every commit step is guarded — the script is a safe no-op when nothing changed.
 *
 * Usage:
 *   node scripts/build-bundle.mjs           # assemble + commit locally
 *   node scripts/build-bundle.mjs --push    # also push bundle branch and main
 */

import { spawnSync }                                              from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join }                                          from 'node:path';
import { fileURLToPath }                                          from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT      = join(__dirname, '..');
const PUSH      = process.argv.includes('--push');

// ─── helpers ─────────────────────────────────────────────────────────────────

/**
 * Run a shell command, inherit stdio, and abort on failure.
 * shell:true makes npm / npx / git work on Windows without .cmd suffixes.
 */
function run(cmd, { cwd = ROOT } = {}) {
  console.log(`  $ ${cmd}`);
  const r = spawnSync(cmd, { shell: true, stdio: 'inherit', cwd });
  if (r.status !== 0) {
    process.stderr.write(`\nERROR: command failed (exit ${r.status}): ${cmd}\n`);
    process.exit(1);
  }
}

/** Returns true when there are staged changes relative to HEAD in `cwd`. */
function hasStagedChanges(cwd) {
  // git diff --cached --quiet exits 1 when staged changes exist, 0 when clean.
  return spawnSync('git diff --cached --quiet', { shell: true, cwd }).status !== 0;
}

// ─── 1. Update source submodules to their branch tips ────────────────────────

console.log('\n[1/5] Updating submodules (backend, frontend, cli) …');
run('git submodule update --init --remote backend frontend cli');

// ─── 2. Build the frontend ───────────────────────────────────────────────────

console.log('\n[2/5] Building frontend …');
const frontendDir = join(ROOT, 'frontend');

// npm must go through a shell on Windows (handled by shell:true above).
run('npm install', { cwd: frontendDir });
run('npx ng build', { cwd: frontendDir });

const browserDir = join(frontendDir, 'dist', 'snip-frontend', 'browser');
if (!existsSync(join(browserDir, 'index.html'))) {
  process.stderr.write('ERROR: frontend/dist/snip-frontend/browser/index.html is missing!\n');
  process.exit(1);
}
console.log('  ✓ browser build present');

// ─── 3. Assemble bundle/ ─────────────────────────────────────────────────────

console.log('\n[3/5] Assembling bundle/ …');
const bundleDir = join(ROOT, 'bundle');

// server.js and cli.js — verbatim copies
writeFileSync(join(bundleDir, 'server.js'), readFileSync(join(ROOT, 'backend', 'server.js')));
writeFileSync(join(bundleDir, 'cli.js'),    readFileSync(join(ROOT, 'cli',     'cli.js')));

// public/ — replace entirely with the fresh Angular build output
const publicDir = join(bundleDir, 'public');
if (existsSync(publicDir)) rmSync(publicDir, { recursive: true, force: true });
cpSync(browserDir, publicDir, { recursive: true });

// .env — tells server.js to also serve the static UI (Bun auto-loads .env)
writeFileSync(join(bundleDir, '.env'), 'PUBLIC_DIR=./public\n');

// package.json — deliberately NO "type" field so cli.js runs under plain node
writeFileSync(
  join(bundleDir, 'package.json'),
  JSON.stringify(
    { name: 'snip-bundle', version: '1.0.0', scripts: { start: 'bun server.js' } },
    null, 2
  ) + '\n'
);

// Dockerfile
writeFileSync(join(bundleDir, 'Dockerfile'), [
  'FROM oven/bun:1-alpine',
  'WORKDIR /app',
  'COPY . .',
  'ENV PORT=3000',
  'EXPOSE 3000',
  'CMD bun server.js',
  '',
].join('\n'));

// .dockerignore
writeFileSync(join(bundleDir, '.dockerignore'), 'node_modules\n.git\n');

// railway.json — tells Railway to build with the Dockerfile
writeFileSync(
  join(bundleDir, 'railway.json'),
  JSON.stringify(
    { build: { builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile' } },
    null, 2
  ) + '\n'
);

console.log('  ✓ bundle assembled');

// ─── 4. Commit inside bundle/ (guarded) ──────────────────────────────────────

console.log('\n[4/5] Committing bundle/ …');
run('git add -A', { cwd: bundleDir });

if (hasStagedChanges(bundleDir)) {
  run('git commit -m "chore: regenerate bundle"', { cwd: bundleDir });
  console.log('  ✓ committed');
} else {
  console.log('  → nothing to commit in bundle/');
}

// Push regardless when --push — pushes pending commits even if nothing new this run.
// Submodule checkouts are detached HEAD, so name the target branch explicitly.
if (PUSH) {
  run('git push origin HEAD:bundle', { cwd: bundleDir });
  console.log('  ✓ bundle branch pushed');
}

// ─── 5. Bump submodule pointers in superproject (guarded) ────────────────────

console.log('\n[5/5] Bumping submodule pointers in superproject …');
run('git add backend frontend cli bundle');

if (hasStagedChanges(ROOT)) {
  run('git commit -m "chore: bump submodule pointers"');
  console.log('  ✓ superproject committed');
} else {
  console.log('  → nothing to commit in superproject');
}

if (PUSH) {
  run('git push');
  console.log('  ✓ main pushed');
}

// ─── done ─────────────────────────────────────────────────────────────────────

console.log('\n✓ Done.');
if (!PUSH) console.log('  Tip: run with --push to publish.');
