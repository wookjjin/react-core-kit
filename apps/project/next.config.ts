import path from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

const workspaceRoot = path.resolve(
  typeof __dirname !== 'undefined' ? __dirname : process.cwd(),
  '../..',
);

export default function createNextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    output: 'standalone',
    outputFileTracingRoot: workspaceRoot,
    transpilePackages: ['@repo/headless', '@repo/core'],
    turbopack: {
      root: workspaceRoot,
    },
  };
}
