import path from 'node:path';
import { createProjectEslintConfig } from '@repo/config-eslint/project';

export default createProjectEslintConfig({
  rootPath: import.meta.dirname,
  tsconfigPath: path.resolve(import.meta.dirname, 'tsconfig.json'),
});
