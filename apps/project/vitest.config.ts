import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: [
        'src/app/api/**/*.ts',
        'src/features/*/service/**/*.ts',
        'src/shared/lib/**/*.ts',
      ],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/index.ts',
        'src/app/api/_db/repositories.pg.ts',
        'src/app/api/_db/schema.pg.ts',
      ],
      reporter: ['text', 'json-summary'],
      thresholds: {
        statements: 65,
        branches: 60,
        functions: 70,
        lines: 70,
      },
    },
  },
});
