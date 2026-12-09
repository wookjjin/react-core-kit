import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@core': path.resolve(import.meta.dirname, '../../packages/core/src'),
      '@headless': path.resolve(import.meta.dirname, '../../packages/headless/src'),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
