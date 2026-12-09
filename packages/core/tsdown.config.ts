import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/ui/index.ts', 'src/ui/*/index.ts', '!src/ui/_icons/**'],
  unbundle: true,
  format: 'esm',
  dts: true,
  sourcemap: true,
  clean: true,
  tsconfig: './tsconfig.build.json',
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime', /^@repo\/headless/],
  },
  css: {
    splitting: true,
    inject: true,
  },
  copy: [{ from: 'src/styles/tokens.css', to: 'dist' }],
});
