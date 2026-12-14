#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import zlib from 'node:zlib';

const ROOT_DIR = process.cwd();

const BUDGETS = [
  {
    label: '@repo/core styles.css',
    kind: 'file',
    target: 'packages/core/dist/styles.css',
    maxRawBytes: 72 * 1024,
    maxGzipBytes: 12 * 1024,
  },
  {
    label: '@repo/core tokens.css',
    kind: 'file',
    target: 'packages/core/dist/tokens.css',
    maxRawBytes: 4 * 1024,
    maxGzipBytes: 1.5 * 1024,
  },
  {
    label: '@repo/core dist/*.mjs',
    kind: 'dir-mjs',
    target: 'packages/core/dist',
    maxRawBytes: 155 * 1024,
    maxGzipBytes: 58 * 1024,
  },
  {
    label: '@repo/headless dist/*.mjs',
    kind: 'dir-mjs',
    target: 'packages/headless/dist',
    maxRawBytes: 325 * 1024,
    maxGzipBytes: 100 * 1024,
  },
];

function measureFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Built artifact not found: ${path.relative(ROOT_DIR, filePath)}. Run build first.`);
  }
  const buf = fs.readFileSync(filePath);
  return {
    rawBytes: buf.length,
    gzipBytes: zlib.gzipSync(buf).length,
    count: 1,
  };
}

function measureDirMjs(dirPath) {
  if (!fs.existsSync(dirPath)) {
    throw new Error(`Built directory not found: ${path.relative(ROOT_DIR, dirPath)}. Run build first.`);
  }
  let rawBytes = 0;
  let gzipBytes = 0;
  let count = 0;

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith('.mjs')) {
        const buf = fs.readFileSync(full);
        rawBytes += buf.length;
        gzipBytes += zlib.gzipSync(buf).length;
        count += 1;
      }
    }
  };

  walk(dirPath);
  if (count === 0) {
    throw new Error(`No .mjs artifacts found under ${path.relative(ROOT_DIR, dirPath)}.`);
  }
  return { rawBytes, gzipBytes, count };
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function main() {
  const failures = [];
  console.log('Bundle Size Budget Report:');

  for (const budget of BUDGETS) {
    const absTarget = path.join(ROOT_DIR, budget.target);
    const stats =
      budget.kind === 'file' ? measureFile(absTarget) : measureDirMjs(absTarget);

    const rawOk = stats.rawBytes <= budget.maxRawBytes;
    const gzipOk = stats.gzipBytes <= budget.maxGzipBytes;
    const status = rawOk && gzipOk ? 'PASS' : 'FAIL';

    const filesNote = budget.kind === 'dir-mjs' ? ` (${stats.count} files)` : '';
    console.log(
      `  [${status}] ${budget.label}${filesNote}: raw ${formatKb(stats.rawBytes)} / ${formatKb(budget.maxRawBytes)}, gzip ${formatKb(stats.gzipBytes)} / ${formatKb(budget.maxGzipBytes)}`,
    );

    if (!rawOk) {
      failures.push(
        `${budget.label} raw size ${formatKb(stats.rawBytes)} exceeds budget ${formatKb(budget.maxRawBytes)}`,
      );
    }
    if (!gzipOk) {
      failures.push(
        `${budget.label} gzip size ${formatKb(stats.gzipBytes)} exceeds budget ${formatKb(budget.maxGzipBytes)}`,
      );
    }
  }

  if (failures.length > 0) {
    console.error('\nBundle budget check failed:');
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }
}

main();
