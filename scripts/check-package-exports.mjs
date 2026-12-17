import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..');
const PACKAGES = ['packages/headless', 'packages/core'];
const FORBIDDEN_TARBALL_PATTERNS = [
  /^package\/src\//,
  /\.test\.[cm]?[jt]sx?$/,
  /\.stories\.[cm]?[jt]sx?$/,
  /^package\/\.storybook\//,
];

function collectExportFileTargets(exportsField) {
  const targets = [];
  if (!exportsField || typeof exportsField !== 'object') {
    return targets;
  }

  for (const [subpath, entry] of Object.entries(exportsField)) {
    if (typeof entry === 'string') {
      targets.push({ subpath, path: entry });
      continue;
    }
    if (entry && typeof entry === 'object') {
      for (const conditionPath of Object.values(entry)) {
        if (typeof conditionPath === 'string') {
          targets.push({ subpath, path: conditionPath });
        }
      }
    }
  }
  return targets;
}

function verifyPackage(relDir) {
  const pkgDir = path.join(WORKSPACE_ROOT, relDir);
  const pkgJsonPath = path.join(pkgDir, 'package.json');
  const distDir = path.join(pkgDir, 'dist');

  if (!fs.existsSync(distDir)) {
    throw new Error(`${relDir}/dist does not exist. Run "pnpm build" before check:packages.`);
  }

  const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  const filesList = Array.isArray(pkgJson.files) ? pkgJson.files : [];
  if (!filesList.includes('dist')) {
    throw new Error(`${relDir}/package.json must declare "files": ["dist"].`);
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'react-core-kit-pack-'));
  try {
    const stageDir = path.join(tmpRoot, 'stage');
    const npmCacheDir = path.join(tmpRoot, 'npm-cache');
    fs.mkdirSync(stageDir);
    fs.mkdirSync(npmCacheDir);

    const stagedPkg = {
      ...pkgJson,
      version: pkgJson.version ?? '0.0.0',
    };
    fs.writeFileSync(path.join(stageDir, 'package.json'), JSON.stringify(stagedPkg, null, 2));
    fs.cpSync(distDir, path.join(stageDir, 'dist'), { recursive: true });

    execFileSync('npm', ['pack', '--pack-destination', tmpRoot], {
      cwd: stageDir,
      env: { ...process.env, npm_config_cache: npmCacheDir },
      stdio: 'pipe',
    });

    const tgzName = fs.readdirSync(tmpRoot).find((name) => name.endsWith('.tgz'));
    if (!tgzName) {
      throw new Error(`Failed to produce tarball for ${pkgJson.name}`);
    }
    const tgzPath = path.join(tmpRoot, tgzName);

    const tarEntriesRaw = execFileSync('tar', ['-tzf', tgzPath], { encoding: 'utf8' });
    const tarEntries = tarEntriesRaw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const tarSet = new Set(tarEntries);

    const leaked = tarEntries.filter((entry) =>
      FORBIDDEN_TARBALL_PATTERNS.some((pattern) => pattern.test(entry)),
    );
    if (leaked.length > 0) {
      throw new Error(
        `Forbidden source/test files found inside ${pkgJson.name} tarball:\n${leaked.join('\n')}`,
      );
    }

    const targets = collectExportFileTargets(pkgJson.exports);
    for (const target of targets) {
      const normalized = `package/${target.path.replace(/^\.\//, '')}`;
      if (!tarSet.has(normalized)) {
        throw new Error(
          `Missing exported file in ${pkgJson.name} tarball for "${target.subpath}": ${target.path}`,
        );
      }
    }

    const cssEntrypoints = Object.keys(pkgJson.exports ?? {}).filter((key) =>
      key.endsWith('.css'),
    );
    const attwArgs = ['exec', 'attw', tgzPath, '--profile', 'esm-only', '--format', 'ascii'];
    if (cssEntrypoints.length > 0) {
      attwArgs.push('--exclude-entrypoints', ...cssEntrypoints);
    }

    execFileSync('pnpm', attwArgs, {
      cwd: WORKSPACE_ROOT,
      env: { ...process.env, npm_config_cache: npmCacheDir },
      encoding: 'utf8',
      stdio: 'pipe',
    });

    const jsEntrypointsCount =
      Object.keys(pkgJson.exports ?? {}).length - cssEntrypoints.length;
    console.log(
      `[PASS] ${pkgJson.name}: tarball hygiene OK (${tarEntries.length} files), ${jsEntrypointsCount} ESM/DTS entrypoints verified via attw`,
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

for (const pkg of PACKAGES) {
  verifyPackage(pkg);
}
