export type ConsoleTheme = 'light' | 'dark';
export type ThemeAppearance = 'light' | 'dark' | 'system';

export type ThemePrimaryId =
  | 'blue'
  | 'emerald'
  | 'indigo'
  | 'sky'
  | 'teal'
  | 'violet'
  | 'rose'
  | 'coral'
  | 'amber'
  | 'mono';

export type ThemeNeutralId = 'slate' | 'zinc' | 'gray' | 'stone' | 'neutral';
export type ThemeRadiusId = 'none' | 'sm' | 'md' | 'lg' | 'xl';
export type ThemeFontId = 'system' | 'humanist' | 'geometric' | 'serif' | 'mono';

export type ThemePresetId =
  | 'default'
  | 'mono'
  | 'cobalt'
  | 'sky'
  | 'emerald'
  | 'mint'
  | 'iris'
  | 'crimson'
  | 'coral'
  | 'sunset';

export interface ConsoleThemeConfig {
  mode: ThemeAppearance;
  primary: ThemePrimaryId;
  neutral: ThemeNeutralId;
  radius: ThemeRadiusId;
  font: ThemeFontId;
}

export interface ThemePresetDefinition {
  id: ThemePresetId;
  label: string;
  primary: ThemePrimaryId;
  neutral: ThemeNeutralId;
  radius: ThemeRadiusId;
  font: ThemeFontId;
  swatchToken: string;
}

export interface ThemeSwatchOption<T extends string> {
  id: T;
  label: string;
  swatchToken: string;
}

export interface ThemeValueOption<T extends string> {
  id: T;
  label: string;
  previewText?: string;
}

export const THEME_COOKIE_KEY = 'core-console-theme';
export const THEME_RESOLVED_COOKIE_KEY = 'core-console-theme-resolved';
export const THEME_PREFS_COOKIE_KEY = 'core-console-theme-prefs';

const THEME_COOKIE_MAX_AGE = 31_536_000;

export const DEFAULT_THEME_CONFIG: ConsoleThemeConfig = {
  mode: 'light',
  primary: 'blue',
  neutral: 'slate',
  radius: 'md',
  font: 'system',
};

export const THEME_PRESETS: ReadonlyArray<ThemePresetDefinition> = [
  {
    id: 'default',
    label: 'Default',
    primary: 'blue',
    neutral: 'slate',
    radius: 'md',
    font: 'system',
    swatchToken: '--theme-swatch-primary-blue',
  },
  {
    id: 'mono',
    label: 'Mono',
    primary: 'mono',
    neutral: 'neutral',
    radius: 'sm',
    font: 'system',
    swatchToken: '--theme-swatch-primary-mono',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    primary: 'indigo',
    neutral: 'slate',
    radius: 'md',
    font: 'geometric',
    swatchToken: '--theme-swatch-primary-indigo',
  },
  {
    id: 'sky',
    label: 'Sky',
    primary: 'sky',
    neutral: 'slate',
    radius: 'lg',
    font: 'humanist',
    swatchToken: '--theme-swatch-primary-sky',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    primary: 'emerald',
    neutral: 'slate',
    radius: 'sm',
    font: 'system',
    swatchToken: '--theme-swatch-primary-emerald',
  },
  {
    id: 'mint',
    label: 'Mint',
    primary: 'teal',
    neutral: 'zinc',
    radius: 'lg',
    font: 'humanist',
    swatchToken: '--theme-swatch-primary-teal',
  },
  {
    id: 'iris',
    label: 'Iris',
    primary: 'violet',
    neutral: 'zinc',
    radius: 'md',
    font: 'geometric',
    swatchToken: '--theme-swatch-primary-violet',
  },
  {
    id: 'crimson',
    label: 'Crimson',
    primary: 'rose',
    neutral: 'stone',
    radius: 'sm',
    font: 'system',
    swatchToken: '--theme-swatch-primary-rose',
  },
  {
    id: 'coral',
    label: 'Coral',
    primary: 'coral',
    neutral: 'stone',
    radius: 'lg',
    font: 'humanist',
    swatchToken: '--theme-swatch-primary-coral',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    primary: 'amber',
    neutral: 'stone',
    radius: 'md',
    font: 'serif',
    swatchToken: '--theme-swatch-primary-amber',
  },
];

export const THEME_PRIMARY_OPTIONS: ReadonlyArray<ThemeSwatchOption<ThemePrimaryId>> = [
  { id: 'blue', label: 'Blue', swatchToken: '--theme-swatch-primary-blue' },
  { id: 'emerald', label: 'Emerald', swatchToken: '--theme-swatch-primary-emerald' },
  { id: 'indigo', label: 'Indigo', swatchToken: '--theme-swatch-primary-indigo' },
  { id: 'sky', label: 'Sky', swatchToken: '--theme-swatch-primary-sky' },
  { id: 'teal', label: 'Teal', swatchToken: '--theme-swatch-primary-teal' },
  { id: 'violet', label: 'Violet', swatchToken: '--theme-swatch-primary-violet' },
  { id: 'rose', label: 'Rose', swatchToken: '--theme-swatch-primary-rose' },
  { id: 'coral', label: 'Coral', swatchToken: '--theme-swatch-primary-coral' },
  { id: 'amber', label: 'Amber', swatchToken: '--theme-swatch-primary-amber' },
  { id: 'mono', label: 'Mono', swatchToken: '--theme-swatch-primary-mono' },
];

export const THEME_NEUTRAL_OPTIONS: ReadonlyArray<ThemeSwatchOption<ThemeNeutralId>> = [
  { id: 'slate', label: 'Slate', swatchToken: '--theme-swatch-neutral-slate' },
  { id: 'zinc', label: 'Zinc', swatchToken: '--theme-swatch-neutral-zinc' },
  { id: 'gray', label: 'Gray', swatchToken: '--theme-swatch-neutral-gray' },
  { id: 'stone', label: 'Stone', swatchToken: '--theme-swatch-neutral-stone' },
  { id: 'neutral', label: 'Neutral', swatchToken: '--theme-swatch-neutral-neutral' },
];

export const THEME_RADIUS_OPTIONS: ReadonlyArray<ThemeValueOption<ThemeRadiusId>> = [
  { id: 'none', label: '0rem', previewText: '직각' },
  { id: 'sm', label: '0.25rem', previewText: '좁음' },
  { id: 'md', label: '0.375rem', previewText: '기본' },
  { id: 'lg', label: '0.625rem', previewText: '둥글게' },
  { id: 'xl', label: '0.875rem', previewText: '더 둥글게' },
];

export const THEME_FONT_OPTIONS: ReadonlyArray<ThemeValueOption<ThemeFontId>> = [
  { id: 'system', label: 'System Sans' },
  { id: 'humanist', label: 'Humanist' },
  { id: 'geometric', label: 'Geometric' },
  { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Monospace' },
];

const VALID_MODES = new Set<ThemeAppearance>(['light', 'dark', 'system']);
const VALID_PRIMARIES = new Set<ThemePrimaryId>(THEME_PRIMARY_OPTIONS.map((opt) => opt.id));
const VALID_NEUTRALS = new Set<ThemeNeutralId>(THEME_NEUTRAL_OPTIONS.map((opt) => opt.id));
const VALID_RADII = new Set<ThemeRadiusId>(THEME_RADIUS_OPTIONS.map((opt) => opt.id));
const VALID_FONTS = new Set<ThemeFontId>(THEME_FONT_OPTIONS.map((opt) => opt.id));

const PRIMARY_CSS_SNIPPETS: Record<ThemePrimaryId, { light: string; hover: string }> = {
  blue: { light: '#2563eb', hover: '#1d4ed8' },
  emerald: { light: '#047857', hover: '#065f46' },
  indigo: { light: '#4f46e5', hover: '#4338ca' },
  sky: { light: '#0369a1', hover: '#075985' },
  teal: { light: '#0f766e', hover: '#115e59' },
  violet: { light: '#7c3aed', hover: '#6d28d9' },
  rose: { light: '#be123c', hover: '#9f1239' },
  coral: { light: '#c2410c', hover: '#9a3412' },
  amber: { light: '#b45309', hover: '#92400e' },
  mono: { light: '#18181b', hover: '#27272a' },
};

const RADIUS_CSS_SNIPPETS: Record<
  ThemeRadiusId,
  { xs: string; sm: string; md: string; lg: string }
> = {
  none: { xs: '0px', sm: '0px', md: '0px', lg: '0px' },
  sm: { xs: '2px', sm: '4px', md: '8px', lg: '10px' },
  md: { xs: '4px', sm: '6px', md: '10px', lg: '12px' },
  lg: { xs: '6px', sm: '10px', md: '14px', lg: '16px' },
  xl: { xs: '8px', sm: '14px', md: '18px', lg: '20px' },
};

let pendingTransitionFrameA: number | null = null;
let pendingTransitionFrameB: number | null = null;

/** Matches active token values against curated presets, returning null when customized individually. */
export function findMatchingPreset(config: ConsoleThemeConfig): ThemePresetId | null {
  const found = THEME_PRESETS.find(
    (preset) =>
      preset.primary === config.primary &&
      preset.neutral === config.neutral &&
      preset.radius === config.radius &&
      preset.font === config.font,
  );
  return found ? found.id : null;
}

export function isDefaultThemeConfig(config: ConsoleThemeConfig): boolean {
  return (
    config.mode === DEFAULT_THEME_CONFIG.mode &&
    config.primary === DEFAULT_THEME_CONFIG.primary &&
    config.neutral === DEFAULT_THEME_CONFIG.neutral &&
    config.radius === DEFAULT_THEME_CONFIG.radius &&
    config.font === DEFAULT_THEME_CONFIG.font
  );
}

export function serializeThemePrefs(config: ConsoleThemeConfig): string {
  return `${config.primary}.${config.neutral}.${config.radius}.${config.font}`;
}

/** Parses SSR cookies into normalized theme config and Zero-FOUC resolved theme. */
export function parseThemeConfigFromCookies(
  themeCookie?: string | null,
  prefsCookie?: string | null,
  resolvedCookie?: string | null,
): { config: ConsoleThemeConfig; resolvedTheme: ConsoleTheme } {
  const mode: ThemeAppearance =
    themeCookie && VALID_MODES.has(themeCookie as ThemeAppearance)
      ? (themeCookie as ThemeAppearance)
      : DEFAULT_THEME_CONFIG.mode;

  let primary = DEFAULT_THEME_CONFIG.primary;
  let neutral = DEFAULT_THEME_CONFIG.neutral;
  let radius = DEFAULT_THEME_CONFIG.radius;
  let font = DEFAULT_THEME_CONFIG.font;

  if (prefsCookie) {
    const [rawPrimary, rawNeutral, rawRadius, rawFont] = prefsCookie.split('.');
    if (rawPrimary && VALID_PRIMARIES.has(rawPrimary as ThemePrimaryId)) {
      primary = rawPrimary as ThemePrimaryId;
    }
    if (rawNeutral && VALID_NEUTRALS.has(rawNeutral as ThemeNeutralId)) {
      neutral = rawNeutral as ThemeNeutralId;
    }
    if (rawRadius && VALID_RADII.has(rawRadius as ThemeRadiusId)) {
      radius = rawRadius as ThemeRadiusId;
    }
    if (rawFont && VALID_FONTS.has(rawFont as ThemeFontId)) {
      font = rawFont as ThemeFontId;
    }
  }

  let resolvedTheme: ConsoleTheme = 'light';
  if (mode === 'dark') {
    resolvedTheme = 'dark';
  } else if (mode === 'system' && resolvedCookie === 'dark') {
    resolvedTheme = 'dark';
  }

  return {
    config: { mode, primary, neutral, radius, font },
    resolvedTheme,
  };
}

/** Resolves effective light/dark appearance, inspecting prefers-color-scheme in browser. */
export function resolveAppearance(mode: ThemeAppearance): ConsoleTheme {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

/**
 * Suppresses CSS color transitions across the document during theme flips,
 * forcing a synchronous style flush so backgrounds and controls repaint in the same frame.
 */
export function applyWithoutTransitions(apply: () => void): void {
  if (typeof document === 'undefined') {
    apply();
    return;
  }

  const root = document.documentElement;

  if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    if (pendingTransitionFrameA !== null) {
      window.cancelAnimationFrame(pendingTransitionFrameA);
      pendingTransitionFrameA = null;
    }
    if (pendingTransitionFrameB !== null) {
      window.cancelAnimationFrame(pendingTransitionFrameB);
      pendingTransitionFrameB = null;
    }
  }

  root.setAttribute('data-theme-switching', '');
  apply();
  // Flush computed styles while transitions are disabled so all surfaces & inputs commit together.
  void root.offsetHeight;

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    pendingTransitionFrameA = window.requestAnimationFrame(() => {
      pendingTransitionFrameA = null;
      pendingTransitionFrameB = window.requestAnimationFrame(() => {
        pendingTransitionFrameB = null;
        root.removeAttribute('data-theme-switching');
      });
    });
  } else {
    root.removeAttribute('data-theme-switching');
  }
}

/** Applies theme attributes to `<html>`, suppresses 1-beat transition lag, and persists cookies/localStorage. */
export function applyThemeConfigToDocument(
  config: ConsoleThemeConfig,
  options: { skipTransition?: boolean } = {},
): ConsoleTheme {
  const resolved = resolveAppearance(config.mode);

  const commit = () => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.themeMode = config.mode;
    root.dataset.primary = config.primary;
    root.dataset.neutral = config.neutral;
    root.dataset.radius = config.radius;
    root.dataset.font = config.font;
  };

  if (options.skipTransition ?? true) {
    applyWithoutTransitions(commit);
  } else {
    commit();
  }

  if (typeof document !== 'undefined') {
    document.cookie = `${THEME_COOKIE_KEY}=${config.mode}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
    document.cookie = `${THEME_RESOLVED_COOKIE_KEY}=${resolved}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
    document.cookie = `${THEME_PREFS_COOKIE_KEY}=${encodeURIComponent(serializeThemePrefs(config))}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_COOKIE_KEY, config.mode);
      window.localStorage.setItem(THEME_PREFS_COOKIE_KEY, serializeThemePrefs(config));
    } catch {
      // Ignore storage write errors in restricted browsing contexts.
    }
  }

  return resolved;
}

/** Formats active tokens as copyable CSS variable overrides for external consumers. */
export function buildThemeCssSnippet(config: ConsoleThemeConfig): string {
  const presetId = findMatchingPreset(config);
  const primary = PRIMARY_CSS_SNIPPETS[config.primary];
  const radius = RADIUS_CSS_SNIPPETS[config.radius];

  const lines = [
    `/* Core Console Theme (${presetId ?? 'custom'} · ${config.mode}) */`,
    ':root {',
    `  --core-primary: ${primary.light};`,
    `  --core-primary-hover: ${primary.hover};`,
    `  --core-radius-xs: ${radius.xs};`,
    `  --core-radius-sm: ${radius.sm};`,
    `  --core-radius-md: ${radius.md};`,
    `  --core-radius-lg: ${radius.lg};`,
    `  /* neutral: ${config.neutral} · font: ${config.font} */`,
    '}',
  ];

  return lines.join('\n');
}
