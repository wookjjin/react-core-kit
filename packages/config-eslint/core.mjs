import baseConfig, { createNoParentImportPattern } from './base.mjs';
import { createJsxA11yConfig, createReactHooksConfig } from './react.mjs';

const NO_PARENT_IMPORT = createNoParentImportPattern('@core/*');

const BASE_FORBIDDEN_PATTERNS = [
  NO_PARENT_IMPORT,
  {
    group: [
      '@repo/project',
      '@repo/project/*',
      'next',
      'next/*',
      '@repo/headless/src/*',
      '@headless/*',
    ],
    message: '@repo/core may only import public entrypoints from @repo/headless.',
  },
];

export default [
  ...baseConfig,
  createReactHooksConfig(['src/**/*.{ts,tsx}'], { enforceSetStateInEffect: true }),
  createJsxA11yConfig(['src/**/*.tsx']),
  {
    files: ['.storybook/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [NO_PARENT_IMPORT],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: BASE_FORBIDDEN_PATTERNS,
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
            ...BASE_FORBIDDEN_PATTERNS,
            {
              group: ['@repo/headless/http', '@repo/headless/http/*'],
              message: '@repo/core/ui must only consume @repo/headless/ui*, never @repo/headless/http.',
            },
          ],
        },
      ],
    },
  },
];
