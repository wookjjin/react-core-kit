import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  parseArgs,
  planComponentFiles,
  planFeatureFiles,
  toCamelCase,
  toPascalCase,
  updateCorePackageJsonSource,
  updateCoreUiIndexSource,
  validateKebabName,
} from './generate.mjs';

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..');

describe('scripts/generate.mjs', () => {
  it('validates kebab-case names and converts to PascalCase/camelCase', () => {
    assert.equal(validateKebabName('audit-export'), 'audit-export');
    assert.equal(toPascalCase('audit-export'), 'AuditExport');
    assert.equal(toCamelCase('audit-export'), 'auditExport');

    assert.throws(() => validateKebabName('AuditExport'), /Invalid kebab-case name/);
    assert.throws(() => validateKebabName('audit_export'), /Invalid kebab-case name/);
    assert.throws(() => validateKebabName('audit--export'), /Invalid kebab-case name/);
  });

  it('parses CLI arguments and rejects invalid flags/kinds', () => {
    assert.deepEqual(parseArgs(['feature', 'audit-export', '--dry-run']), {
      kind: 'feature',
      name: 'audit-export',
      dryRun: true,
    });
    assert.throws(() => parseArgs(['unknown', 'foo']), /Usage:/);
    assert.throws(() => parseArgs(['component']), /Missing name/);
  });

  it('plans a 6-layer feature slice with zero parent relative imports or literal hex/rgb colors', () => {
    const plan = planFeatureFiles('audit-export');
    assert.equal(plan.files.length, 9);

    const paths = plan.files.map((f) => f.path);
    assert.ok(paths.includes('apps/project/src/features/audit-export/index.ts'));
    assert.ok(paths.includes('apps/project/src/features/audit-export/model/auditExport.types.ts'));
    assert.ok(paths.includes('apps/project/src/features/audit-export/api/auditExport.api.ts'));
    assert.ok(
      paths.includes('apps/project/src/features/audit-export/service/auditExport.service.ts'),
    );
    assert.ok(
      paths.includes('apps/project/src/features/audit-export/service/auditExport.service.test.ts'),
    );
    assert.ok(paths.includes('apps/project/src/features/audit-export/hooks/useAuditExport.ts'));
    assert.ok(
      paths.includes('apps/project/src/features/audit-export/components/AuditExportView.tsx'),
    );
    assert.ok(
      paths.includes(
        'apps/project/src/features/audit-export/components/AuditExportView.module.css',
      ),
    );
    assert.ok(paths.includes('apps/project/src/features/audit-export/page/AuditExportPage.tsx'));

    for (const file of plan.files) {
      assert.doesNotMatch(file.content, /\.\.\//, `${file.path} must not use ../ imports`);
      assert.doesNotMatch(
        file.content,
        /#[0-9a-fA-F]{3,8}\b|rgba?\(/,
        `${file.path} must use semantic CSS variables only`,
      );
    }
  });

  it('plans a @repo/core component with stories, tests, CSS tokens, and alphabetical exports', () => {
    const plan = planComponentFiles('status-pill');
    assert.equal(plan.files.length, 5);

    for (const file of plan.files) {
      assert.doesNotMatch(file.content, /\.\.\//, `${file.path} must not use ../ imports`);
      assert.doesNotMatch(
        file.content,
        /#[0-9a-fA-F]{3,8}\b|rgba?\(/,
        `${file.path} must use semantic CSS variables only`,
      );
    }

    const updatedIndex = updateCoreUiIndexSource(
      fs.readFileSync(path.join(WORKSPACE_ROOT, 'packages/core/src/ui/index.ts'), 'utf8'),
      'status-pill',
    );
    assert.match(updatedIndex, /export \{ StatusPill \} from '\.\/status-pill';/);
    assert.ok(
      updatedIndex.indexOf("./status-pill'") > updatedIndex.indexOf("./spinner'") &&
        updatedIndex.indexOf("./status-pill'") < updatedIndex.indexOf("./stepper'"),
      'export block should be inserted alphabetically',
    );

    const updatedPkgRaw = updateCorePackageJsonSource(
      fs.readFileSync(path.join(WORKSPACE_ROOT, 'packages/core/package.json'), 'utf8'),
      'status-pill',
    );
    const updatedPkg = JSON.parse(updatedPkgRaw);
    const exportKeys = Object.keys(updatedPkg.exports);
    assert.equal(updatedPkg.exports['./ui/status-pill'].default, './dist/status-pill/index.mjs');
    assert.equal(exportKeys[exportKeys.length - 2], './styles.css');
    assert.equal(exportKeys[exportKeys.length - 1], './tokens.css');
  });

  it('supports CLI --dry-run without modifying the filesystem', () => {
    const featureOut = execFileSync(
      process.execPath,
      ['scripts/generate.mjs', 'feature', 'sample-audit', '--dry-run'],
      { cwd: WORKSPACE_ROOT, encoding: 'utf8' },
    );
    assert.match(featureOut, /CREATE apps\/project\/src\/features\/sample-audit\/index\.ts/);
    assert.equal(
      fs.existsSync(path.join(WORKSPACE_ROOT, 'apps/project/src/features/sample-audit')),
      false,
    );

    const compOut = execFileSync(
      process.execPath,
      ['scripts/generate.mjs', 'component', 'sample-chip', '--dry-run'],
      { cwd: WORKSPACE_ROOT, encoding: 'utf8' },
    );
    assert.match(compOut, /CREATE packages\/core\/src\/ui\/sample-chip\/SampleChip\.tsx/);
    assert.match(compOut, /UPDATE packages\/core\/package\.json/);
    assert.equal(
      fs.existsSync(path.join(WORKSPACE_ROOT, 'packages/core/src/ui/sample-chip')),
      false,
    );
  });
});
