import baseConfig, { createNoParentImportPattern } from './base.mjs';
import { createJsxA11yConfig, createReactHooksConfig } from './react.mjs';

const NO_PARENT_IMPORT = createNoParentImportPattern('@headless/*');

const BASE_FORBIDDEN_PACKAGES = [
  '@repo/core',
  '@repo/core/*',
  '@core/*',
  '@repo/project',
  '@repo/project/*',
  'next',
  'next/*',
];

const STYLE_PATTERNS = ['*.css', '*.module.css', '*.scss', '*.sass', '*.less', '**/*.css', '**/*.module.css', '**/*.scss', '**/*.sass', '**/*.less'];

export default [
  ...baseConfig,
  createReactHooksConfig(['src/ui/**/*.{ts,tsx}']),
  createJsxA11yConfig(['src/ui/**/*.tsx']),
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            NO_PARENT_IMPORT,
            {
              group: BASE_FORBIDDEN_PACKAGES,
              message: '@repo/headless must remain independent of design systems and frameworks.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            NO_PARENT_IMPORT,
            {
              group: BASE_FORBIDDEN_PACKAGES,
              message: '@repo/headless must remain independent of design systems and frameworks.',
            },
            {
              group: STYLE_PATTERNS,
              message: '@repo/headless/ui must remain completely style-free (no CSS imports).',
            },
            {
              group: [
                '@headless/http',
                '@headless/http/*',
                '../http',
                '../http/*',
                '**/http',
                '**/http/**',
              ],
              message: '@repo/headless/ui must remain decoupled from @repo/headless/http.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/ui/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            NO_PARENT_IMPORT,
            {
              group: BASE_FORBIDDEN_PACKAGES,
              message: '@repo/headless must remain independent of design systems and frameworks.',
            },
            {
              group: STYLE_PATTERNS,
              message: '@repo/headless/ui must remain completely style-free (no CSS imports).',
            },
            {
              group: [
                '@headless/http',
                '@headless/http/*',
                '../http',
                '../http/*',
                '**/http',
                '**/http/**',
              ],
              message: '@repo/headless/ui must remain decoupled from @repo/headless/http.',
            },
            {
              group: [
                '@headless/ui/components',
                '@headless/ui/components/*',
                '../components',
                '../components/*',
                '**/components',
                '**/components/**',
              ],
              message: '@repo/headless/ui/shared utilities must never depend on components.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/http/**/*.{ts,tsx}'],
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
                ...BASE_FORBIDDEN_PACKAGES,
              ],
              message: '@repo/headless/http must remain pure TypeScript with zero React/Next dependencies.',
            },
            {
              group: ['@headless/ui', '@headless/ui/*', '../ui', '../ui/*', '**/ui', '**/ui/**'],
              message: '@repo/headless/http must remain decoupled from @repo/headless/ui.',
            },
          ],
        },
      ],
    },
  },
];
