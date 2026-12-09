import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export function createNoParentImportPattern(aliasHint) {
  return {
    group: ['..', '../*', '../**'],
    message: `상위 상대 경로(../) 대신 경로 별칭(${aliasHint})을 사용하세요.`,
  };
}

export const baseConfig = [
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/.next-dev/**',
      '**/dist/**',
      '**/storybook-static/**',
      '**/.turbo/**',
      '**/playwright-report/**',
      '**/test-results/**',
      'next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
];

export default baseConfig;
