#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT_DIR = process.cwd();
const DESIGN_MD_PATH = path.join(ROOT_DIR, 'DESIGN.md');
const TOKENS_CSS_PATH = path.join(ROOT_DIR, 'packages/core/src/styles/tokens.css');

function normalizeCssValue(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function unquoteYaml(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseDesignFrontmatter(markdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown);
  if (!match) {
    throw new Error('DESIGN.md is missing YAML frontmatter (--- ... ---).');
  }

  const lines = match[1].split(/\r?\n/);
  const colors = {};
  const rounded = {};
  let section = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const topMatch = /^([a-zA-Z0-9_-]+):\s*$/.exec(line);
    if (topMatch) {
      section = topMatch[1];
      continue;
    }

    if (/^[a-zA-Z0-9_-]+:\s+\S/.test(line)) {
      section = null;
      continue;
    }

    if (section === 'colors' || section === 'rounded') {
      const entryMatch = /^\s{2}([a-zA-Z0-9_-]+):\s*(.+?)\s*$/.exec(line);
      if (entryMatch) {
        const key = entryMatch[1];
        const value = unquoteYaml(entryMatch[2]);
        if (section === 'colors') colors[key] = value;
        else rounded[key] = value;
      }
    }
  }

  return { colors, rounded };
}

function parseTokensCss(css) {
  const allTokens = new Map();
  const rootTokens = new Map();

  const rootMatch = /:root\s*\{([\s\S]*?)\}/.exec(css);
  if (!rootMatch) {
    throw new Error('Could not locate :root block in tokens.css.');
  }

  const declRegex = /(--core-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  for (const match of rootMatch[1].matchAll(declRegex)) {
    rootTokens.set(match[1], match[2].trim());
  }

  for (const match of css.matchAll(declRegex)) {
    allTokens.set(match[1], match[2].trim());
  }

  return { rootTokens, allTokens };
}

function collectFiles(dir, predicate, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, predicate, results);
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results;
}

function stripCssComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
}

function main() {
  const designMd = fs.readFileSync(DESIGN_MD_PATH, 'utf8');
  const tokensCss = fs.readFileSync(TOKENS_CSS_PATH, 'utf8');

  const { colors, rounded } = parseDesignFrontmatter(designMd);
  const { rootTokens, allTokens } = parseTokensCss(tokensCss);

  const errors = [];

  for (const [key, expectedRaw] of Object.entries(colors)) {
    const cssVar = `--core-${key}`;
    const actualRaw = rootTokens.get(cssVar);
    if (!actualRaw) {
      errors.push(`[parity] DESIGN.md colors.${key} is missing ${cssVar} in tokens.css :root.`);
    } else if (normalizeCssValue(actualRaw) !== normalizeCssValue(expectedRaw)) {
      errors.push(
        `[parity] ${cssVar} mismatch: DESIGN.md="${expectedRaw}" vs tokens.css="${actualRaw}".`,
      );
    }
  }

  for (const [key, expectedRaw] of Object.entries(rounded)) {
    const cssVar = `--core-radius-${key}`;
    const actualRaw = rootTokens.get(cssVar);
    if (!actualRaw) {
      errors.push(`[parity] DESIGN.md rounded.${key} is missing ${cssVar} in tokens.css :root.`);
    } else if (normalizeCssValue(actualRaw) !== normalizeCssValue(expectedRaw)) {
      errors.push(
        `[parity] ${cssVar} mismatch: DESIGN.md="${expectedRaw}" vs tokens.css="${actualRaw}".`,
      );
    }
  }

  const scanRoots = [
    path.join(ROOT_DIR, 'packages/core/src'),
    path.join(ROOT_DIR, 'apps/project/src'),
  ];

  const cssAndTsxFiles = scanRoots.flatMap((dir) =>
    collectFiles(dir, (file) => file.endsWith('.css') || file.endsWith('.tsx')),
  );

  const varRefRegex = /var\(\s*(--core-[a-z0-9-]+)\s*[,)]/g;
  for (const file of cssAndTsxFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT_DIR, file);
    for (const match of content.matchAll(varRefRegex)) {
      const tokenName = match[1];
      if (!allTokens.has(tokenName)) {
        errors.push(`[undefined-token] ${rel} references undefined token ${tokenName}.`);
      }
    }
  }

  const moduleCssRoots = [
    path.join(ROOT_DIR, 'packages/core/src/ui'),
    path.join(ROOT_DIR, 'apps/project/src'),
  ];
  const moduleCssFiles = moduleCssRoots.flatMap((dir) =>
    collectFiles(dir, (file) => file.endsWith('.module.css')),
  );

  const hexRegex = /#[0-9a-fA-F]{3,8}\b/g;
  for (const file of moduleCssFiles) {
    const stripped = stripCssComments(fs.readFileSync(file, 'utf8'));
    const rel = path.relative(ROOT_DIR, file);
    const lines = stripped.split(/\r?\n/);
    lines.forEach((lineText, idx) => {
      const matches = lineText.match(hexRegex);
      if (matches) {
        errors.push(
          `[raw-hex] ${rel}:${idx + 1} contains literal hex color(s): ${matches.join(', ')}. Use var(--core-*) tokens instead.`,
        );
      }
    });
  }

  if (errors.length > 0) {
    console.error(`Design token check failed with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `DESIGN.md <-> tokens.css parity OK (${Object.keys(colors).length} colors, ${Object.keys(rounded).length} radii), ${cssAndTsxFiles.length} CSS/TSX & ${moduleCssFiles.length} *.module.css files scanned, 0 violations.`,
  );
}

main();
