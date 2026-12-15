// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyThemeConfigToDocument,
  applyWithoutTransitions,
  buildThemeCssSnippet,
  DEFAULT_THEME_CONFIG,
  findMatchingPreset,
  isDefaultThemeConfig,
  parseThemeConfigFromCookies,
  serializeThemePrefs,
} from './consoleTheme';

describe('consoleTheme', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-theme-mode');
    document.documentElement.removeAttribute('data-primary');
    document.documentElement.removeAttribute('data-neutral');
    document.documentElement.removeAttribute('data-radius');
    document.documentElement.removeAttribute('data-font');
    document.documentElement.removeAttribute('data-theme-switching');
  });

  it('parses legacy theme-only cookies safely without losing defaults', () => {
    expect(parseThemeConfigFromCookies('dark', undefined, undefined)).toEqual({
      config: { ...DEFAULT_THEME_CONFIG, mode: 'dark' },
      resolvedTheme: 'dark',
    });

    expect(parseThemeConfigFromCookies('invalid', 'bogus.bad.weird.x', 'light')).toEqual({
      config: DEFAULT_THEME_CONFIG,
      resolvedTheme: 'light',
    });

    expect(parseThemeConfigFromCookies('system', 'emerald.zinc.lg.humanist', 'dark')).toEqual({
      config: {
        mode: 'system',
        primary: 'emerald',
        neutral: 'zinc',
        radius: 'lg',
        font: 'humanist',
      },
      resolvedTheme: 'dark',
    });
  });

  it('matches curated presets and serializes prefs deterministically', () => {
    expect(isDefaultThemeConfig(DEFAULT_THEME_CONFIG)).toBe(true);
    expect(findMatchingPreset(DEFAULT_THEME_CONFIG)).toBe('default');
    expect(
      findMatchingPreset({
        mode: 'dark',
        primary: 'rose',
        neutral: 'stone',
        radius: 'sm',
        font: 'system',
      }),
    ).toBe('crimson');
    expect(
      findMatchingPreset({
        mode: 'light',
        primary: 'rose',
        neutral: 'slate',
        radius: 'xl',
        font: 'mono',
      }),
    ).toBeNull();
    expect(serializeThemePrefs(DEFAULT_THEME_CONFIG)).toBe('blue.slate.md.system');
  });

  it('suppresses CSS transitions synchronously and removes data-theme-switching after double rAF', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    let observedAttrInside = false;
    applyWithoutTransitions(() => {
      observedAttrInside = document.documentElement.hasAttribute('data-theme-switching');
      document.documentElement.dataset.theme = 'dark';
    });

    expect(observedAttrInside).toBe(true);
    expect(document.documentElement.hasAttribute('data-theme-switching')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark');

    frames[0]?.(16);
    expect(document.documentElement.hasAttribute('data-theme-switching')).toBe(true);
    frames[1]?.(32);
    expect(document.documentElement.hasAttribute('data-theme-switching')).toBe(false);
  });

  it('applies dataset attributes, cookies, and generates CSS snippet', () => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });

    const config = {
      mode: 'dark' as const,
      primary: 'emerald' as const,
      neutral: 'zinc' as const,
      radius: 'lg' as const,
      font: 'humanist' as const,
    };

    const resolved = applyThemeConfigToDocument(config);
    expect(resolved).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.themeMode).toBe('dark');
    expect(document.documentElement.dataset.primary).toBe('emerald');
    expect(document.documentElement.dataset.neutral).toBe('zinc');
    expect(document.documentElement.dataset.radius).toBe('lg');
    expect(document.documentElement.dataset.font).toBe('humanist');
    expect(document.documentElement.hasAttribute('data-theme-switching')).toBe(false);

    const snippet = buildThemeCssSnippet(config);
    expect(snippet).toContain('--core-primary: #047857;');
    expect(snippet).toContain('--core-radius-lg: 16px;');
  });
});
