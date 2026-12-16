import boundaries from 'eslint-plugin-boundaries';
import baseConfig, { createNoParentImportPattern } from './base.mjs';
import { createJsxA11yConfig, createReactHooksConfig } from './react.mjs';

const NO_PARENT_IMPORT = createNoParentImportPattern('@/*');

const el = (type, feature) => ({
  element: feature ? { type, captured: { feature } } : { type },
});

const fl = (category, feature) => ({
  file: feature ? { categories: category, captured: { feature } } : { categories: category },
});

const FROM_EL_FEATURE = '{{from.element.captured.feature}}';
const FROM_FILE_FEATURE = '{{from.file.captured.feature}}';

export function createProjectEslintConfig({ rootPath, tsconfigPath }) {
  return [
    ...baseConfig,
    createReactHooksConfig(['src/**/*.{ts,tsx}'], { enforceSetStateInEffect: true }),
    createJsxA11yConfig(['src/**/*.tsx']),
    {
      files: ['src/**/*.{ts,tsx}'],
      plugins: {
        boundaries,
      },
      settings: {
        'boundaries/root-path': rootPath,
        'boundaries/include': ['src/**/*'],
        'import/resolver': {
          typescript: {
            alwaysTryTypes: true,
            project: tsconfigPath,
          },
        },
        'boundaries/elements': [
          { type: 'app-route', pattern: 'src/app' },
          { type: 'app-proxy', pattern: 'src/proxy.ts', mode: 'file' },
          { type: 'shared-request', pattern: 'src/shared/request' },
          { type: 'shared-ui', pattern: 'src/shared/ui' },
          { type: 'shared-lib', pattern: 'src/shared/lib' },
          { type: 'shared-styles', pattern: 'src/shared/styles' },
          { type: 'feature-page', pattern: 'src/features/*/page', capture: ['feature'] },
          { type: 'feature-components', pattern: 'src/features/*/components', capture: ['feature'] },
          { type: 'feature-hooks', pattern: 'src/features/*/hooks', capture: ['feature'] },
          { type: 'feature-service', pattern: 'src/features/*/service', capture: ['feature'] },
          { type: 'feature-api', pattern: 'src/features/*/api', capture: ['feature'] },
          { type: 'feature-model', pattern: 'src/features/*/model', capture: ['feature'] },
        ],
        'boundaries/files': [
          { category: 'shared-request-server', pattern: 'src/shared/request/server.ts' },
          { category: 'shared-request-client', pattern: 'src/shared/request/client.ts' },
          {
            category: 'feature-test',
            pattern: 'src/features/*/**/*.test.{ts,tsx}',
            capture: ['feature'],
          },
          {
            category: 'feature-public',
            pattern: 'src/features/*/index.ts',
            capture: ['feature'],
          },
          {
            category: 'feature-client-page',
            pattern: 'src/features/*/page/*.client.tsx',
            capture: ['feature'],
          },
          {
            category: 'feature-rsc-page',
            pattern: 'src/features/*/page/*.tsx',
            capture: ['feature'],
          },
        ],
      },
      rules: {
        ...boundaries.configs.strict.rules,
        'boundaries/no-ignored-dependencies': 'off',
        'boundaries/no-private': 'off',
        'boundaries/dependencies': [
          'error',
          {
            default: 'disallow',
            message:
              'Architecture boundary violation: "{{from.element.type}}" is not allowed to import "{{to.element.type}}".',
            policies: [
              {
                from: [el('app-route')],
                allow: [
                  { to: fl('feature-public') },
                  { to: el('shared-ui') },
                  { to: el('shared-lib') },
                  { to: el('shared-styles') },
                  { to: el('app-route') },
                ],
              },
              {
                from: [fl('shared-request-server')],
                allow: [{ to: el('shared-lib') }],
              },
              {
                from: [fl('shared-request-client')],
                allow: [{ to: el('shared-lib') }],
              },
              {
                from: [el('shared-ui')],
                allow: [
                  { to: el('shared-ui') },
                  { to: el('shared-lib') },
                  { to: el('shared-styles') },
                ],
              },
              {
                from: [el('shared-lib')],
                allow: [{ to: el('shared-lib') }],
              },
              {
                from: [fl('feature-public')],
                allow: [
                  { to: fl('feature-rsc-page', FROM_FILE_FEATURE) },
                  { to: fl('feature-client-page', FROM_FILE_FEATURE) },
                ],
              },
              {
                from: [fl('feature-rsc-page')],
                allow: [
                  { to: el('feature-components', FROM_FILE_FEATURE) },
                  { to: el('feature-service', FROM_FILE_FEATURE) },
                  { to: el('feature-model', FROM_FILE_FEATURE) },
                  { to: fl('shared-request-server') },
                  { to: el('shared-ui') },
                  { to: el('shared-lib') },
                ],
              },
              {
                from: [fl('feature-client-page')],
                disallow: [
                  { to: fl('shared-request-server') },
                  { to: el('feature-service', FROM_FILE_FEATURE) },
                ],
                allow: [
                  { to: el('feature-components', FROM_FILE_FEATURE) },
                  { to: el('feature-hooks', FROM_FILE_FEATURE) },
                  { to: el('feature-model', FROM_FILE_FEATURE) },
                  { to: el('shared-ui') },
                  { to: el('shared-lib') },
                ],
              },
              {
                from: [el('feature-components')],
                allow: [
                  { to: el('feature-components', FROM_EL_FEATURE) },
                  { to: el('feature-hooks', FROM_EL_FEATURE) },
                  { to: el('feature-model', FROM_EL_FEATURE) },
                  { to: el('shared-ui') },
                  { to: el('shared-lib') },
                ],
              },
              {
                from: [el('feature-hooks')],
                allow: [
                  { to: el('feature-service', FROM_EL_FEATURE) },
                  { to: el('feature-model', FROM_EL_FEATURE) },
                  { to: fl('shared-request-client') },
                  { to: el('shared-lib') },
                ],
              },
              {
                from: [el('feature-service')],
                allow: [
                  { to: el('feature-api', FROM_EL_FEATURE) },
                  { to: el('feature-model', FROM_EL_FEATURE) },
                  { to: el('shared-lib') },
                ],
              },
              {
                from: [el('feature-api')],
                allow: [{ to: el('feature-model', FROM_EL_FEATURE) }],
              },
              {
                from: [el('feature-model')],
                allow: [{ to: el('feature-model', FROM_EL_FEATURE) }],
              },
              {
                from: [fl('feature-test')],
                allow: [
                  { to: el('feature-service', FROM_FILE_FEATURE) },
                  { to: el('feature-api', FROM_FILE_FEATURE) },
                  { to: el('feature-model', FROM_FILE_FEATURE) },
                  { to: el('feature-hooks', FROM_FILE_FEATURE) },
                  { to: el('feature-components', FROM_FILE_FEATURE) },
                  { to: fl('feature-rsc-page', FROM_FILE_FEATURE) },
                  { to: fl('feature-client-page', FROM_FILE_FEATURE) },
                  { to: el('shared-lib') },
                ],
              },
            ],
          },
        ],
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              NO_PARENT_IMPORT,
              {
                group: ['@repo/headless/src/*', '@repo/core/src/*', '@core/*', '@headless/*'],
                message: 'Import packages only through their public package.json exports.',
              },
            ],
          },
        ],
      },
    },
    {
      files: [
        'src/features/*/service/**/*.{ts,tsx}',
        'src/features/*/api/**/*.{ts,tsx}',
        'src/features/*/model/**/*.{ts,tsx}',
      ],
      ignores: ['**/*.test.{ts,tsx}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              NO_PARENT_IMPORT,
              {
                group: [
                  'react',
                  'react/*',
                  'react-dom',
                  'react-dom/*',
                  'next',
                  'next/*',
                  '@repo/core',
                  '@repo/core/*',
                  '@repo/headless/ui',
                  '@repo/headless/ui/*',
                  '@repo/headless/src/*',
                  '@repo/core/src/*',
                  '@core/*',
                  '@headless/*',
                ],
                message:
                  'service/, api/, and model/ layers must remain pure TypeScript with no React, Next.js, or UI dependencies.',
              },
            ],
          },
        ],
      },
    },
    {
      // Stageshow faux-UI animation kit manages imperative stage lifecycles.
      files: ['src/features/product-demo/components/kit/**/*.{ts,tsx}'],
      rules: {
        'react-hooks/exhaustive-deps': 'off',
        'react-hooks/set-state-in-effect': 'off',
      },
    },
  ];
}
