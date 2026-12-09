import path from 'node:path';
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: (viteConfig) => {
    const existingAlias = viteConfig.resolve?.alias;
    const aliasArray = Array.isArray(existingAlias)
      ? existingAlias
      : Object.entries(existingAlias ?? {}).map(([find, replacement]) => ({
          find,
          replacement,
        }));

    return {
      ...viteConfig,
      css: {
        ...viteConfig.css,
        transformer: 'lightningcss',
      },
      resolve: {
        ...viteConfig.resolve,
        alias: [
          ...aliasArray,
          { find: '@core', replacement: path.resolve(import.meta.dirname, '../src') },
          { find: '@headless', replacement: path.resolve(import.meta.dirname, '../../headless/src') },
        ],
      },
    };
  },
};

export default config;
