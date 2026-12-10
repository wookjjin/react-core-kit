import fs from 'node:fs/promises';
import path from 'node:path';
import { bundleAsync } from 'lightningcss';
import { defineConfig } from 'tsdown';

const LIGHTNING_TARGETS = {
  chrome: 100 << 16,
  safari: 15 << 16,
  firefox: 100 << 16,
};

export default defineConfig({
  entry: ['src/ui/index.ts', 'src/ui/*/index.ts', '!src/ui/_icons/**'],
  unbundle: true,
  format: 'esm',
  dts: true,
  sourcemap: true,
  clean: true,
  tsconfig: './tsconfig.build.json',
  inputOptions: {
    onwarn(warning, defaultHandler) {
      if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return;
      defaultHandler(warning);
    },
  },
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime', /^@repo\/headless/],
  },
  css: {
    transformer: 'lightningcss',
    splitting: false,
    inject: false,
    fileName: 'styles.css',
    minify: true,
    target: ['chrome100', 'safari15', 'firefox100'],
    modules: {
      hashPrefix: 'core',
    },
  },
  hooks: {
    'build:done': async () => {
      const tokensSrc = path.resolve(import.meta.dirname, 'src/styles/tokens.css');
      const tokensOut = path.resolve(import.meta.dirname, 'dist/tokens.css');
      const { code } = await bundleAsync({
        filename: tokensSrc,
        minify: true,
        targets: LIGHTNING_TARGETS,
      });
      await fs.writeFile(tokensOut, code);
    },
  },
});
