import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: [
    'src/http/index.ts',
    'src/ui/index.ts',
    'src/ui/shared/index.ts',
    'src/ui/components/*/index.ts',
  ],
  unbundle: true,
  format: 'esm',
  dts: true,
  sourcemap: true,
  clean: true,
  tsconfig: './tsconfig.build.json',
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime'],
  },
});
