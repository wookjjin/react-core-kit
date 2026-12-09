#!/usr/bin/env node

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STANDALONE_DIR = path.join(PROJECT_DIR, '.next', 'standalone');
const SERVER_ENTRY = path.join(STANDALONE_DIR, 'apps', 'project', 'server.js');
const STATIC_SRC = path.join(PROJECT_DIR, '.next', 'static');
const STATIC_DEST = path.join(STANDALONE_DIR, 'apps', 'project', '.next', 'static');

if (!fs.existsSync(SERVER_ENTRY)) {
  process.stderr.write(
    `Standalone server entry not found at ${SERVER_ENTRY}.\nRun "pnpm --filter @repo/project build" first.\n`,
  );
  process.exit(1);
}

if (fs.existsSync(STATIC_SRC)) {
  fs.cpSync(STATIC_SRC, STATIC_DEST, { recursive: true, force: true });
}

const child = spawn(process.execPath, [SERVER_ENTRY], {
  cwd: STANDALONE_DIR,
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: process.env.PORT ?? '3100',
    HOSTNAME: process.env.HOSTNAME ?? '127.0.0.1',
  },
});

const forwardSignal = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
