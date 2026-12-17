import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..');
const KEBAB_NAME_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export function validateKebabName(name) {
  const trimmed = String(name ?? '').trim();
  if (!KEBAB_NAME_PATTERN.test(trimmed)) {
    throw new Error(
      `Invalid kebab-case name "${name}". Expected lowercase segments separated by single hyphens (e.g., "audit-export" or "status-pill").`,
    );
  }
  return trimmed;
}

export function toPascalCase(kebabName) {
  return validateKebabName(kebabName)
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function toCamelCase(kebabName) {
  const pascal = toPascalCase(kebabName);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export function parseArgs(argv) {
  const positionals = [];
  let dryRun = false;

  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }

  const [kind, rawName] = positionals;
  if (kind !== 'feature' && kind !== 'component') {
    throw new Error(
      'Usage: node scripts/generate.mjs <feature|component> <kebab-name> [--dry-run]',
    );
  }
  if (!rawName) {
    throw new Error(
      `Missing name. Usage: node scripts/generate.mjs ${kind} <kebab-name> [--dry-run]`,
    );
  }

  return {
    kind,
    name: validateKebabName(rawName),
    dryRun,
  };
}

export function planFeatureFiles(rawName) {
  const name = validateKebabName(rawName);
  const pascal = toPascalCase(name);
  const camel = toCamelCase(name);
  const baseDir = `apps/project/src/features/${name}`;

  const files = [
    {
      path: `${baseDir}/index.ts`,
      content: `export { ${pascal}Page } from './page/${pascal}Page';\n`,
    },
    {
      path: `${baseDir}/model/${camel}.types.ts`,
      content: `export interface ${pascal}ItemDto {
  id: string;
  label: string;
  updated_at?: string;
}

export interface ${pascal}Item {
  id: string;
  label: string;
  updatedAtLabel: string;
}

export type ${pascal}ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: string; message: string };
`,
    },
    {
      path: `${baseDir}/api/${camel}.api.ts`,
      content: `import type { HttpClientInterface } from '@repo/headless/http';
import type { ${pascal}ItemDto } from '@/features/${name}/model/${camel}.types';

/** Pure DI API adapter for ${name}. */
export function create${pascal}Api(http: HttpClientInterface) {
  return {
    list: () => http.get<${pascal}ItemDto[]>('/${name}'),
  };
}
`,
    },
    {
      path: `${baseDir}/service/${camel}.service.ts`,
      content: `import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import { formatDate } from '@/shared/lib';
import { create${pascal}Api } from '@/features/${name}/api/${camel}.api';
import type {
  ${pascal}Item,
  ${pascal}ItemDto,
  ${pascal}ServiceResult,
} from '@/features/${name}/model/${camel}.types';

function extractHttpError(
  error: unknown,
  fallbackMessage: string,
): { errorCode: string; message: string } {
  if (error instanceof HttpError) {
    const body = error.body as { code?: unknown; message?: unknown } | undefined;
    return {
      errorCode: typeof body?.code === 'string' && body.code ? body.code : \`HTTP_\${error.status}\`,
      message: typeof body?.message === 'string' && body.message ? body.message : fallbackMessage,
    };
  }
  return {
    errorCode: 'NETWORK_ERROR',
    message: error instanceof Error && error.message ? error.message : fallbackMessage,
  };
}

export function to${pascal}Item(dto: ${pascal}ItemDto): ${pascal}Item {
  return {
    id: dto.id,
    label: dto.label || '-',
    updatedAtLabel: dto.updated_at ? formatDate(dto.updated_at) : '-',
  };
}

/** Pure domain service normalizing DTOs and HTTP failures for ${name}. */
export function create${pascal}Service(http: HttpClientInterface) {
  const api = create${pascal}Api(http);

  return {
    async listItems(): Promise<${pascal}ServiceResult<${pascal}Item[]>> {
      try {
        const dtos = await api.list();
        return {
          ok: true,
          data: dtos.map(to${pascal}Item),
        };
      } catch (error) {
        return {
          ok: false,
          ...extractHttpError(error, '데이터를 불러오는 데 실패했습니다.'),
        };
      }
    },
  };
}
`,
    },
    {
      path: `${baseDir}/service/${camel}.service.test.ts`,
      content: `import { describe, expect, it, vi } from 'vitest';
import { HttpError, type HttpClientInterface } from '@repo/headless/http';
import { create${pascal}Service } from './${camel}.service';

describe('${camel}.service', () => {
  it('maps ${pascal}ItemDto records into domain items', async () => {
    const http: HttpClientInterface = {
      get: vi.fn().mockResolvedValue([
        { id: 'item_1', label: '샘플 항목', updated_at: '2026-12-16T09:00:00.000Z' },
      ]),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    };

    const result = await create${pascal}Service(http).listItems();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(1);
      expect(result.data[0]?.id).toBe('item_1');
    }
  });

  it('normalizes HttpError into ${pascal}ServiceResult error object', async () => {
    const http: HttpClientInterface = {
      get: vi.fn().mockRejectedValue(
        new HttpError({
          status: 500,
          statusText: 'Internal Server Error',
          url: '/api/${name}',
          body: { code: 'SERVER_ERROR', message: '서버 오류가 발생했습니다.' },
        }),
      ),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    };

    const result = await create${pascal}Service(http).listItems();
    expect(result).toEqual({
      ok: false,
      errorCode: 'SERVER_ERROR',
      message: '서버 오류가 발생했습니다.',
    });
  });
});
`,
    },
    {
      path: `${baseDir}/hooks/use${pascal}.ts`,
      content: `'use client';

import { useCallback, useMemo, useState } from 'react';
import { clientRequest } from '@/shared/request/client';
import type { ${pascal}Item } from '@/features/${name}/model/${camel}.types';
import { create${pascal}Service } from '@/features/${name}/service/${camel}.service';

export function use${pascal}(initialItems: ${pascal}Item[], initialError: string | null) {
  const [items, setItems] = useState<${pascal}Item[]>(initialItems);
  const [error, setError] = useState<string | null>(initialError);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const service = useMemo(() => create${pascal}Service(clientRequest), []);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    const result = await service.listItems();
    if (result.ok) {
      setItems(result.data);
    } else {
      setError(result.message);
    }
    setIsRefreshing(false);
  }, [service]);

  return {
    items,
    error,
    isRefreshing,
    refresh,
  };
}
`,
    },
    {
      path: `${baseDir}/components/${pascal}View.module.css`,
      content: `.section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.title {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--core-text-strong);
}

.card {
  border: 1px solid var(--core-border);
  border-radius: var(--core-radius-lg);
  background-color: var(--core-surface);
  padding: 20px;
}

.list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid var(--core-border-subtle);
  border-radius: var(--core-radius-md);
  color: var(--core-text);
  font-size: 14px;
}

.meta {
  color: var(--core-text-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
`,
    },
    {
      path: `${baseDir}/components/${pascal}View.tsx`,
      content: `'use client';

import { Alert, Button, EmptyState } from '@repo/core/ui';
import { use${pascal} } from '@/features/${name}/hooks/use${pascal}';
import type { ${pascal}Item } from '@/features/${name}/model/${camel}.types';
import styles from './${pascal}View.module.css';

export interface ${pascal}ViewProps {
  initialItems: ${pascal}Item[];
  initialError: string | null;
}

export function ${pascal}View({ initialItems, initialError }: ${pascal}ViewProps) {
  const { items, error, isRefreshing, refresh } = use${pascal}(initialItems, initialError);

  return (
    <section className={styles.section} aria-labelledby="${name}-title">
      <header className={styles.header}>
        <h1 id="${name}-title" className={styles.title}>
          ${pascal}
        </h1>
        <Button variant="secondary" size="sm" loading={isRefreshing} onClick={refresh}>
          새로고침
        </Button>
      </header>

      {error ? (
        <Alert variant="danger" title="조회 오류">
          {error}
        </Alert>
      ) : null}

      <div className={styles.card}>
        {items.length === 0 ? (
          <EmptyState
            compact
            title="표시할 항목이 없습니다"
            description="새로운 데이터를 추가하거나 새로고침해 보세요."
          />
        ) : (
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.id} className={styles.row}>
                <span>{item.label}</span>
                <span className={styles.meta}>{item.updatedAtLabel}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
`,
    },
    {
      path: `${baseDir}/page/${pascal}Page.tsx`,
      content: `import { getServerRequest } from '@/shared/request/server';
import { ${pascal}View } from '@/features/${name}/components/${pascal}View';
import { create${pascal}Service } from '@/features/${name}/service/${camel}.service';

/** RSC entry point: loads initial ${name} data via isolated per-request HttpClient. */
export async function ${pascal}Page() {
  const serverRequest = await getServerRequest();
  const result = await create${pascal}Service(serverRequest).listItems();

  return (
    <${pascal}View
      initialItems={result.ok ? result.data : []}
      initialError={result.ok ? null : result.message}
    />
  );
}
`,
    },
  ];

  return { baseDir, files };
}

export function planComponentFiles(rawName) {
  const name = validateKebabName(rawName);
  const pascal = toPascalCase(name);
  const baseDir = `packages/core/src/ui/${name}`;

  const files = [
    {
      path: `${baseDir}/${pascal}.module.css`,
      content: `.root {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--core-radius-md);
  border: 1px solid var(--core-border);
  font-family: var(--core-font-sans);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
}

.root:focus-visible {
  outline: 2px solid var(--core-primary);
  outline-offset: 2px;
}

.neutral {
  background-color: var(--core-surface);
  color: var(--core-text);
}

.primary {
  background-color: var(--core-primary-soft);
  border-color: var(--core-primary);
  color: var(--core-primary-text);
}
`,
    },
    {
      path: `${baseDir}/${pascal}.tsx`,
      content: `import type { HTMLAttributes, ReactNode, Ref } from 'react';
import styles from './${pascal}.module.css';

export type ${pascal}Variant = 'neutral' | 'primary';

export interface ${pascal}Props extends HTMLAttributes<HTMLDivElement> {
  variant?: ${pascal}Variant;
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/** ${pascal} UI component styled via @repo/core semantic CSS variables. */
export function ${pascal}({
  variant = 'neutral',
  className,
  children,
  ref,
  ...props
}: ${pascal}Props) {
  const classes = [styles.root, styles[variant], className].filter(Boolean).join(' ');
  return (
    <div ref={ref} className={classes} data-variant={variant} {...props}>
      {children}
    </div>
  );
}
`,
    },
    {
      path: `${baseDir}/${pascal}.stories.tsx`,
      content: `import type { Meta, StoryObj } from '@storybook/react-vite';
import { ${pascal} } from './${pascal}';

const meta = {
  title: 'Components/${pascal}',
  component: ${pascal},
  args: {
    variant: 'neutral',
    children: '${pascal}',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['neutral', 'primary'],
    },
  },
} satisfies Meta<typeof ${pascal}>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Primary: Story = {
  args: {
    variant: 'primary',
    children: '${pascal} Primary',
  },
};
`,
    },
    {
      path: `${baseDir}/${pascal}.test.tsx`,
      content: `import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ${pascal} } from './${pascal}';

describe('core/ui/${name}', () => {
  it('renders variant attribute and forwards custom className', () => {
    render(
      <${pascal} variant="primary" className="custom-${name}">
        샘플
      </${pascal}>,
    );

    const element = screen.getByText('샘플');
    expect(element).toHaveAttribute('data-variant', 'primary');
    expect(element).toHaveClass('custom-${name}');
  });
});
`,
    },
    {
      path: `${baseDir}/index.ts`,
      content: `export { ${pascal} } from './${pascal}';
export type { ${pascal}Props, ${pascal}Variant } from './${pascal}';
`,
    },
  ];

  return { baseDir, files };
}

export function updateCoreUiIndexSource(source, rawName) {
  const name = validateKebabName(rawName);
  const pascal = toPascalCase(name);
  if (source.includes(`'./${name}'`)) {
    throw new Error(`packages/core/src/ui/index.ts already exports './${name}'.`);
  }

  const normalized = source.trim();
  const blocks = normalized
    .split(/\n\n+/)
    .map((block) => block.trim())
    .filter(Boolean);

  const newBlock = `export { ${pascal} } from './${name}';\nexport type { ${pascal}Props, ${pascal}Variant } from './${name}';`;

  const extractDirName = (block) => {
    const match = /from '\.\/([^']+)';/.exec(block);
    return match ? match[1] : block;
  };

  blocks.push(newBlock);
  blocks.sort((a, b) => extractDirName(a).localeCompare(extractDirName(b)));

  return `${blocks.join('\n\n')}\n`;
}

export function updateCorePackageJsonSource(source, rawName) {
  const name = validateKebabName(rawName);
  const subpath = `./ui/${name}`;
  const pkg = JSON.parse(source);
  const existingExports = pkg.exports ?? {};
  if (existingExports[subpath]) {
    throw new Error(`packages/core/package.json already defines export "${subpath}".`);
  }

  const uiEntries = [];
  const assetEntries = [];

  for (const [key, value] of Object.entries(existingExports)) {
    if (key.endsWith('.css')) {
      assetEntries.push([key, value]);
    } else if (key !== './ui') {
      uiEntries.push([key, value]);
    }
  }

  uiEntries.push([
    subpath,
    {
      types: `./dist/${name}/index.d.mts`,
      default: `./dist/${name}/index.mjs`,
    },
  ]);
  uiEntries.sort(([a], [b]) => a.localeCompare(b));

  const nextExports = {};
  if (existingExports['./ui']) {
    nextExports['./ui'] = existingExports['./ui'];
  }
  for (const [key, value] of uiEntries) {
    nextExports[key] = value;
  }
  for (const [key, value] of assetEntries) {
    nextExports[key] = value;
  }

  pkg.exports = nextExports;
  return `${JSON.stringify(pkg, null, 2)}\n`;
}

export function runCli(argv = process.argv.slice(2), rootDir = WORKSPACE_ROOT) {
  const { kind, name, dryRun } = parseArgs(argv);
  const plan = kind === 'feature' ? planFeatureFiles(name) : planComponentFiles(name);
  const targetDirAbs = path.join(rootDir, plan.baseDir);

  if (fs.existsSync(targetDirAbs)) {
    throw new Error(`Target directory already exists: ${plan.baseDir}`);
  }

  const pendingEdits = [];
  if (kind === 'component') {
    const uiIndexRel = 'packages/core/src/ui/index.ts';
    const pkgJsonRel = 'packages/core/package.json';
    const uiIndexAbs = path.join(rootDir, uiIndexRel);
    const pkgJsonAbs = path.join(rootDir, pkgJsonRel);

    pendingEdits.push({
      path: uiIndexRel,
      content: updateCoreUiIndexSource(fs.readFileSync(uiIndexAbs, 'utf8'), name),
    });
    pendingEdits.push({
      path: pkgJsonRel,
      content: updateCorePackageJsonSource(fs.readFileSync(pkgJsonAbs, 'utf8'), name),
    });
  }

  if (dryRun) {
    console.log(`[dry-run] Would generate ${kind} "${name}" in ${plan.baseDir}:`);
    for (const file of plan.files) {
      console.log(`  CREATE ${file.path}`);
    }
    for (const edit of pendingEdits) {
      console.log(`  UPDATE ${edit.path}`);
    }
    return { created: plan.files.map((f) => f.path), updated: pendingEdits.map((e) => e.path) };
  }

  for (const file of plan.files) {
    const absPath = path.join(rootDir, file.path);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, file.content, 'utf8');
    console.log(`CREATE ${file.path}`);
  }
  for (const edit of pendingEdits) {
    const absPath = path.join(rootDir, edit.path);
    fs.writeFileSync(absPath, edit.content, 'utf8');
    console.log(`UPDATE ${edit.path}`);
  }

  return { created: plan.files.map((f) => f.path), updated: pendingEdits.map((e) => e.path) };
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  try {
    runCli();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
