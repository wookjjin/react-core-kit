#!/usr/bin/env node

import { spawn } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const DEV_MODES = [
  {
    id: 'app',
    aliases: ['1', 'app', 'local', 'next', 'project'],
    label: '로컬 앱 (Next.js)',
    detail: '@repo/project (+ @repo/headless, @repo/core watch)  http://localhost:3000',
    command: 'pnpm',
    args: ['exec', 'turbo', 'run', 'dev', '--filter=@repo/project...'],
  },
  {
    id: 'storybook',
    aliases: ['2', 'storybook', 'sb', 'core'],
    label: '스토리북 (Storybook)',
    detail: '@repo/core     http://localhost:6006',
    command: 'pnpm',
    args: ['--filter', '@repo/core', 'storybook'],
  },
  {
    id: 'all',
    aliases: ['3', 'all', 'both', 'full'],
    label: '로컬 앱 + 스토리북',
    detail: '@repo/project + @repo/core  :3000 & :6006',
    command: 'pnpm',
    args: ['exec', 'turbo', 'run', 'dev', 'storybook'],
  },
];

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  hideCursor: '\x1b[?25l',
  showCursor: '\x1b[?25h',
};

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Resolves a CLI token or interactive input against configured dev modes.
 * @param {string} rawInput
 */
function findMode(rawInput) {
  const normalized = rawInput.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  return DEV_MODES.find((mode) => mode.aliases.includes(normalized)) ?? null;
}

/**
 * Formats usage instructions for CLI help and validation errors.
 */
function formatUsage() {
  return [
    '사용법: pnpm dev [모드] [옵션]',
    '',
    '실행 모드:',
    '  1, app        로컬 앱만 실행 (@repo/project, http://localhost:3000)',
    '  2, storybook  스토리북만 실행 (@repo/core, http://localhost:6006)',
    '  3, all        로컬 앱 + 스토리북 동시 실행 (:3000 & :6006)',
    '',
    '옵션:',
    '  -h, --help    도움말 출력',
    '  --dry-run     실제 서버를 띄우지 않고 실행될 명령어만 출력',
    '',
    '예시:',
    '  pnpm dev                인터랙티브 메뉴에서 실행 모드 선택',
    '  pnpm dev app            Next.js 로컬 앱만 바로 실행',
    '  pnpm dev storybook      Storybook만 바로 실행',
    '  pnpm dev all            Next.js + Storybook 함께 실행',
    '  pnpm dev:all            프리셋 스크립트로 함께 실행',
  ].join('\n');
}

/**
 * Parses CLI arguments, stripping standalone `--` separators injected by pnpm.
 * @param {string[]} rawArgs
 */
function parseCliArgs(rawArgs) {
  const args = rawArgs.filter((arg) => arg !== '--');
  let help = false;
  let dryRun = false;
  let modeToken = null;

  for (const arg of args) {
    if (arg === '-h' || arg === '--help') {
      help = true;
      continue;
    }
    if (arg === '--dry-run') {
      dryRun = true;
      continue;
    }

    const candidate = arg.startsWith('--') ? arg.slice(2) : arg;
    const matched = findMode(candidate);
    if (!matched) {
      throw new Error(`알 수 없는 옵션 또는 실행 모드입니다: "${arg}"`);
    }
    if (modeToken && modeToken.id !== matched.id) {
      throw new Error(
        `실행 모드는 하나만 지정할 수 있습니다: "${modeToken.id}", "${matched.id}"`,
      );
    }
    modeToken = matched;
  }

  return { help, dryRun, mode: modeToken };
}

/**
 * Prompts the user to pick a dev mode using raw TTY arrow/shortcut navigation.
 */
function promptModeInteractive() {
  return new Promise((resolve) => {
    let selectedIndex = 0;
    let renderedLines = 0;
    let settled = false;

    const buildMenuLines = () => {
      const header = `${ANSI.bold}실행할 개발 서버를 선택하세요${ANSI.reset} ${ANSI.dim}(↑/↓ 이동 · Enter 선택 · 1-3 단축키 · q/Esc 취소)${ANSI.reset}`;
      const rows = DEV_MODES.map((mode, index) => {
        const number = index + 1;
        const active = index === selectedIndex;
        const pointer = active ? `${ANSI.cyan}❯${ANSI.reset}` : ' ';
        const label = active ? `${ANSI.cyan}${ANSI.bold}${mode.label}${ANSI.reset}` : mode.label;
        return `  ${pointer} ${number}. ${label}  ${ANSI.dim}${mode.detail}${ANSI.reset}`;
      });
      return [header, ...rows];
    };

    const render = () => {
      const lines = buildMenuLines();
      if (renderedLines > 0) {
        process.stdout.write(`\x1b[${renderedLines}A\x1b[0J`);
      }
      process.stdout.write(`${lines.join('\n')}\n`);
      renderedLines = lines.length;
    };

    const cleanup = () => {
      process.stdin.off('keypress', onKeypress);
      if (process.stdin.isTTY) {
        process.stdin.setRawMode(false);
      }
      process.stdin.pause();
      process.stdout.write(ANSI.showCursor);
    };

    const finish = (mode) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      resolve(mode);
    };

    const onKeypress = (str, key) => {
      if (key?.ctrl && key.name === 'c') {
        process.stdout.write('\n');
        finish(null);
        return;
      }

      if (key?.name === 'escape' || str === 'q' || str === 'Q') {
        process.stdout.write('\n');
        finish(null);
        return;
      }

      if (key?.name === 'up' || str === 'k') {
        selectedIndex = (selectedIndex - 1 + DEV_MODES.length) % DEV_MODES.length;
        render();
        return;
      }

      if (key?.name === 'down' || str === 'j') {
        selectedIndex = (selectedIndex + 1) % DEV_MODES.length;
        render();
        return;
      }

      if (key?.name === 'return' || key?.name === 'enter') {
        process.stdout.write('\n');
        finish(DEV_MODES[selectedIndex]);
        return;
      }

      if (str && ['1', '2', '3'].includes(str)) {
        const index = Number(str) - 1;
        selectedIndex = index;
        render();
        process.stdout.write('\n');
        finish(DEV_MODES[index]);
      }
    };

    process.stdout.write(ANSI.hideCursor);
    readline.emitKeypressEvents(process.stdin);
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(true);
    }
    process.stdin.resume();
    process.stdin.on('keypress', onKeypress);
    render();
  });
}

/**
 * Fallback prompt for non-TTY/piped execution.
 */
function promptModeNonInteractive() {
  return new Promise((resolve, reject) => {
    const lines = [
      '실행할 개발 서버 번호 또는 이름을 입력하세요:',
      ...DEV_MODES.map((mode, index) => `  ${index + 1}. ${mode.label} (${mode.detail})`),
    ];
    process.stdout.write(`${lines.join('\n')}\n선택 [1-3 / app / storybook / all]: `);

    const rl = readline.createInterface({
      input: process.stdin,
      crlfDelay: Infinity,
    });

    let answered = false;

    rl.once('line', (line) => {
      answered = true;
      rl.close();
      const matched = findMode(line);
      if (!matched) {
        reject(new Error(`유효하지 않은 선택입니다: "${line.trim()}"`));
        return;
      }
      resolve(matched);
    });

    rl.once('close', () => {
      if (!answered) {
        reject(new Error('입력이 비어 있어 실행 모드를 선택하지 못했습니다.'));
      }
    });
  });
}

/**
 * Resolves the mode from CLI args or an interactive/non-TTY prompt.
 * @param {{ mode: (typeof DEV_MODES)[number] | null }} parsed
 */
async function resolveTargetMode(parsed) {
  if (parsed.mode) {
    return parsed.mode;
  }
  if (process.stdin.isTTY && process.stdout.isTTY) {
    return promptModeInteractive();
  }
  return promptModeNonInteractive();
}

/**
 * Prints the selected server details and spawns the target command cleanly.
 * @param {(typeof DEV_MODES)[number]} mode
 * @param {boolean} dryRun
 */
function runSelectedMode(mode, dryRun) {
  const fullCommand = `${mode.command} ${mode.args.join(' ')}`;

  if (dryRun) {
    process.stdout.write(
      [
        `[dry-run] 모드: ${mode.id} (${mode.label})`,
        `[dry-run] 대상: ${mode.detail}`,
        `[dry-run] 실행: ${fullCommand}`,
        `[dry-run] 경로: ${ROOT_DIR}`,
      ].join('\n') + '\n',
    );
    return;
  }

  process.stdout.write(
    `${ANSI.green}▶${ANSI.reset} ${ANSI.bold}${mode.label}${ANSI.reset} ${ANSI.dim}(${mode.detail})${ANSI.reset}\n${ANSI.dim}$ ${fullCommand}${ANSI.reset}\n\n`,
  );

  const child = spawn(mode.command, mode.args, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: process.env,
    shell: process.platform === 'win32',
  });

  const handleSigint = () => {
    if (!process.stdin.isTTY && child.exitCode === null) {
      child.kill('SIGINT');
    }
  };

  const handleSigterm = () => {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
    }
  };

  process.on('SIGINT', handleSigint);
  process.on('SIGTERM', handleSigterm);

  child.on('error', (error) => {
    process.off('SIGINT', handleSigint);
    process.off('SIGTERM', handleSigterm);
    process.stderr.write(`개발 서버 실행 실패: ${error.message}\n`);
    process.exit(1);
  });

  child.on('exit', (code, signal) => {
    process.off('SIGINT', handleSigint);
    process.off('SIGTERM', handleSigterm);
    process.exit(code ?? (signal ? 128 : 0));
  });
}

async function main() {
  let parsed;
  try {
    parsed = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n\n${formatUsage()}\n`);
    process.exit(1);
  }

  if (parsed.help) {
    process.stdout.write(`${formatUsage()}\n`);
    return;
  }

  let selectedMode;
  try {
    selectedMode = await resolveTargetMode(parsed);
  } catch (error) {
    process.stderr.write(`${error.message}\n\n${formatUsage()}\n`);
    process.exit(1);
  }

  if (!selectedMode) {
    process.stdout.write('개발 서버 실행을 취소했습니다.\n');
    return;
  }

  runSelectedMode(selectedMode, parsed.dryRun);
}

main().catch((error) => {
  process.stderr.write(`예기치 못한 오류가 발생했습니다: ${error.message}\n`);
  process.exit(1);
});
