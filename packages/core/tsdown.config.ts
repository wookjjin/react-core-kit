import fs from 'node:fs/promises';
import path from 'node:path';
import { bundleAsync, transform } from 'lightningcss';
import { defineConfig } from 'tsdown';

const LIGHTNING_TARGETS = {
  chrome: 100 << 16,
  safari: 15 << 16,
  firefox: 100 << 16,
};

const LAYER_ORDER_DECLARATION = '@layer core.tokens, core.components;';

function wrapAndMinifyCssLayer(filename: string, layerName: string, rawCss: string): Uint8Array {
  const layered = `${LAYER_ORDER_DECLARATION}\n@layer ${layerName} {\n${rawCss}\n}\n`;
  const { code } = transform({
    filename,
    code: Buffer.from(layered),
    minify: true,
    targets: LIGHTNING_TARGETS,
  });
  return code;
}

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
      const { code: bundledTokens } = await bundleAsync({
        filename: tokensSrc,
        minify: true,
        targets: LIGHTNING_TARGETS,
      });
      await fs.writeFile(
        tokensOut,
        wrapAndMinifyCssLayer('tokens.css', 'core.tokens', bundledTokens.toString()),
      );

      const stylesOut = path.resolve(import.meta.dirname, 'dist/styles.css');
      const rawStyles = await fs.readFile(stylesOut, 'utf8');
      await fs.writeFile(
        stylesOut,
        wrapAndMinifyCssLayer('styles.css', 'core.components', rawStyles),
      );
    },
  },
});
