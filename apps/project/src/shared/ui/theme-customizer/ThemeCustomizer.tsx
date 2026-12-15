'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Contrast,
  Copy,
  Flame,
  Flower2,
  Gem,
  Leaf,
  Monitor,
  Moon,
  Paintbrush,
  Palette,
  RotateCcw,
  Shell,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  SquareRoundCorner,
  Sun,
  Sunrise,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { Popover as HeadlessPopover } from '@repo/headless/ui/popover';
import {
  buildThemeCssSnippet,
  findMatchingPreset,
  isDefaultThemeConfig,
  resolveAppearance,
  THEME_FONT_OPTIONS,
  THEME_NEUTRAL_OPTIONS,
  THEME_PRESETS,
  THEME_PRIMARY_OPTIONS,
  THEME_RADIUS_OPTIONS,
  type ConsoleTheme,
  type ConsoleThemeConfig,
  type ThemeAppearance,
  type ThemePresetId,
} from '@/shared/lib';
import styles from './ThemeCustomizer.module.css';

export interface ThemeCustomizerProps {
  config: ConsoleThemeConfig;
  resolvedTheme: ConsoleTheme;
  onChange: (next: ConsoleThemeConfig) => void;
  onReset: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

type SubmenuSection = 'preset' | 'primary' | 'neutral' | 'font' | 'radius';

const SUBMENU_TITLES: Record<SubmenuSection, string> = {
  preset: '테마 프리셋',
  primary: 'Primary 강조색',
  neutral: 'Neutral 배경 톤',
  font: '서체 스타일',
  radius: '모서리 반경',
};

const MODE_LABELS: Record<ThemeAppearance, string> = {
  light: '라이트',
  dark: '다크',
  system: '시스템',
};

const PRESET_ICON_MAP: Record<ThemePresetId, LucideIcon> = {
  default: Sparkles,
  mono: Contrast,
  cobalt: Gem,
  sky: CloudSun,
  emerald: Leaf,
  mint: Sprout,
  iris: Flower2,
  crimson: Flame,
  coral: Shell,
  sunset: Sunrise,
};

function renderPresetIcon(presetId: ThemePresetId | null) {
  const IconComponent = presetId ? PRESET_ICON_MAP[presetId] : SlidersHorizontal;
  return (
    <IconComponent
      size={13}
      strokeWidth={1.8}
      aria-hidden="true"
      className={styles.presetIcon}
    />
  );
}

function renderModeIcon(mode: ThemeAppearance) {
  if (mode === 'light') {
    return <Sun size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />;
  }
  if (mode === 'dark') {
    return <Moon size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />;
  }
  return <Monitor size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />;
}

function swatchVarStyle(tokenName: string): CSSProperties {
  return { '--swatch-color': `var(${tokenName})` } as CSSProperties;
}

/**
 * Palette-triggered Theme Customizer popover providing zero-lag appearance switching,
 * curated presets with distinct Lucide icons, and individual token customization.
 */
export function ThemeCustomizer({
  config,
  resolvedTheme,
  onChange,
  onReset,
  open: openProp,
  onOpenChange,
}: ThemeCustomizerProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<SubmenuSection | null>(null);
  const [copiedCss, setCopiedCss] = useState(false);

  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : internalOpen;

  const setOpen = (next: boolean) => {
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
    if (!next) {
      setActiveSubmenu(null);
      setCopiedCss(false);
    }
  };

  useEffect(() => {
    if (config.mode !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => {
      if (resolveAppearance('system') !== resolvedTheme) {
        onChange({ ...config, mode: 'system' });
      }
    };
    media.addEventListener('change', handleMediaChange);
    return () => media.removeEventListener('change', handleMediaChange);
  }, [config, onChange, resolvedTheme]);

  useEffect(() => {
    if (!copiedCss) return;
    const timer = window.setTimeout(() => setCopiedCss(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedCss]);

  const activePresetId = findMatchingPreset(config);
  const activePreset = THEME_PRESETS.find((preset) => preset.id === activePresetId);
  const activePrimary =
    THEME_PRIMARY_OPTIONS.find((opt) => opt.id === config.primary) ?? {
      id: 'blue' as const,
      label: 'Blue',
      swatchToken: '--theme-swatch-primary-blue',
    };
  const activeNeutral =
    THEME_NEUTRAL_OPTIONS.find((opt) => opt.id === config.neutral) ?? {
      id: 'slate' as const,
      label: 'Slate',
      swatchToken: '--theme-swatch-neutral-slate',
    };
  const activeFont =
    THEME_FONT_OPTIONS.find((opt) => opt.id === config.font) ?? {
      id: 'system' as const,
      label: 'System Sans',
    };
  const activeRadius =
    THEME_RADIUS_OPTIONS.find((opt) => opt.id === config.radius) ?? {
      id: 'md' as const,
      label: '0.375rem',
    };

  const isDefault = isDefaultThemeConfig(config);

  const toggleSubmenu = (section: SubmenuSection) => {
    setActiveSubmenu((prev) => (prev === section ? null : section));
  };

  const handleCopyCss = () => {
    const snippet = buildThemeCssSnippet(config);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(snippet).catch(() => undefined);
    }
    setCopiedCss(true);
  };

  return (
    <HeadlessPopover.Root open={open} onOpenChange={setOpen}>
      <HeadlessPopover.Trigger
        className={styles.triggerBtn}
        aria-label="테마 설정"
        title="테마 커스터마이저"
        data-customized={!isDefault ? '' : undefined}
      >
        <Palette size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
        <span className={styles.triggerAccentDot} aria-hidden="true" />
      </HeadlessPopover.Trigger>

      <HeadlessPopover.Portal>
        <HeadlessPopover.Content
          align="end"
          side="bottom"
          sideOffset={6}
          className={styles.popover}
        >
          <div
            className={styles.shell}
            data-has-submenu={activeSubmenu ? '' : undefined}
          >
            <div className={styles.mainPanel}>
              <div className={styles.sectionBlock}>
                <button
                  type="button"
                  className={styles.presetRowBtn}
                  aria-expanded={activeSubmenu === 'preset'}
                  data-active={activeSubmenu === 'preset' ? '' : undefined}
                  onClick={() => toggleSubmenu('preset')}
                >
                  <span className={styles.rowLeft}>
                    <span
                      className={styles.presetBadge}
                      style={swatchVarStyle(activePrimary.swatchToken)}
                    >
                      {renderPresetIcon(activePresetId)}
                    </span>
                    <span className={styles.presetTitle}>
                      {activePreset ? activePreset.label : 'Custom'}
                    </span>
                  </span>
                  <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" className={styles.chevron} />
                </button>
              </div>

              <div className={styles.divider} />

              <div className={styles.sectionBlock}>
                <button
                  type="button"
                  className={styles.menuRowBtn}
                  aria-expanded={activeSubmenu === 'primary'}
                  data-active={activeSubmenu === 'primary' ? '' : undefined}
                  onClick={() => toggleSubmenu('primary')}
                >
                  <span className={styles.rowLeft}>
                    <Paintbrush size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                    <span className={styles.rowLabel}>Primary</span>
                  </span>
                  <span className={styles.rowRight}>
                    <span
                      className={styles.swatchDot}
                      style={swatchVarStyle(activePrimary.swatchToken)}
                    />
                    <span className={styles.rowValue}>{activePrimary.label}</span>
                    <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" className={styles.chevron} />
                  </span>
                </button>

                <button
                  type="button"
                  className={styles.menuRowBtn}
                  aria-expanded={activeSubmenu === 'neutral'}
                  data-active={activeSubmenu === 'neutral' ? '' : undefined}
                  onClick={() => toggleSubmenu('neutral')}
                >
                  <span className={styles.rowLeft}>
                    <Contrast size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                    <span className={styles.rowLabel}>Neutral</span>
                  </span>
                  <span className={styles.rowRight}>
                    <span
                      className={styles.swatchDot}
                      style={swatchVarStyle(activeNeutral.swatchToken)}
                    />
                    <span className={styles.rowValue}>{activeNeutral.label}</span>
                    <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" className={styles.chevron} />
                  </span>
                </button>

                <button
                  type="button"
                  className={styles.menuRowBtn}
                  aria-expanded={activeSubmenu === 'font'}
                  data-active={activeSubmenu === 'font' ? '' : undefined}
                  onClick={() => toggleSubmenu('font')}
                >
                  <span className={styles.rowLeft}>
                    <Type size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                    <span className={styles.rowLabel}>Font</span>
                  </span>
                  <span className={styles.rowRight}>
                    <span className={styles.rowValue}>{activeFont.label}</span>
                    <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" className={styles.chevron} />
                  </span>
                </button>

                <button
                  type="button"
                  className={styles.menuRowBtn}
                  aria-expanded={activeSubmenu === 'radius'}
                  data-active={activeSubmenu === 'radius' ? '' : undefined}
                  onClick={() => toggleSubmenu('radius')}
                >
                  <span className={styles.rowLeft}>
                    <SquareRoundCorner size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                    <span className={styles.rowLabel}>Radius</span>
                  </span>
                  <span className={styles.rowRight}>
                    <span className={styles.rowValue}>{activeRadius.label}</span>
                    <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" className={styles.chevron} />
                  </span>
                </button>
              </div>

              <div className={styles.divider} />

              <div className={styles.modeRow}>
                <span className={styles.rowLeft}>
                  {renderModeIcon(config.mode)}
                  <span className={styles.rowLabel}>{MODE_LABELS[config.mode]}</span>
                </span>
                <div className={styles.modeGroup} role="radiogroup" aria-label="화면 모드">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={config.mode === 'light'}
                    aria-label="라이트 모드"
                    title="라이트 모드"
                    className={styles.modeBtn}
                    data-selected={config.mode === 'light' ? '' : undefined}
                    onClick={() => onChange({ ...config, mode: 'light' })}
                  >
                    <Sun size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={config.mode === 'dark'}
                    aria-label="다크 모드"
                    title="다크 모드"
                    className={styles.modeBtn}
                    data-selected={config.mode === 'dark' ? '' : undefined}
                    onClick={() => onChange({ ...config, mode: 'dark' })}
                  >
                    <Moon size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={config.mode === 'system'}
                    aria-label="시스템 모드"
                    title="시스템 설정 따름"
                    className={styles.modeBtn}
                    data-selected={config.mode === 'system' ? '' : undefined}
                    onClick={() => onChange({ ...config, mode: 'system' })}
                  >
                    <Monitor size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                  </button>
                </div>
              </div>

              <div className={styles.divider} />

              <div className={styles.footerActions}>
                <button
                  type="button"
                  className={styles.footerActionBtn}
                  onClick={handleCopyCss}
                >
                  {copiedCss ? (
                    <Check size={14} strokeWidth={1.8} aria-hidden="true" className={styles.checkIcon} />
                  ) : (
                    <Copy size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                  )}
                  <span>{copiedCss ? 'CSS 복사됨' : 'CSS 복사'}</span>
                </button>
                <button
                  type="button"
                  className={styles.footerResetBtn}
                  disabled={isDefault}
                  onClick={() => {
                    onReset();
                    setActiveSubmenu(null);
                  }}
                >
                  <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                  <span>초기화</span>
                </button>
              </div>
            </div>

            {activeSubmenu ? (
              <div
                className={styles.subPanel}
                role="region"
                aria-label={SUBMENU_TITLES[activeSubmenu]}
              >
                <div className={styles.subHeader}>
                  <button
                    type="button"
                    className={styles.subBackBtn}
                    aria-label="이전 메뉴로"
                    onClick={() => setActiveSubmenu(null)}
                  >
                    <ChevronLeft size={14} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
                  </button>
                  <span className={styles.subTitle}>{SUBMENU_TITLES[activeSubmenu]}</span>
                </div>
                <div className={styles.subList}>
                  {activeSubmenu === 'preset'
                    ? THEME_PRESETS.map((preset) => {
                        const selected = activePresetId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            className={styles.optionBtn}
                            aria-pressed={selected}
                            data-selected={selected ? '' : undefined}
                            onClick={() =>
                              onChange({
                                ...config,
                                primary: preset.primary,
                                neutral: preset.neutral,
                                radius: preset.radius,
                                font: preset.font,
                              })
                            }
                          >
                            <span className={styles.rowLeft}>
                              <span
                                className={styles.presetBadge}
                                style={swatchVarStyle(preset.swatchToken)}
                              >
                                {renderPresetIcon(preset.id)}
                              </span>
                              <span className={styles.optionLabel}>{preset.label}</span>
                            </span>
                            {selected ? (
                              <Check size={14} strokeWidth={1.85} aria-hidden="true" className={styles.checkIcon} />
                            ) : null}
                          </button>
                        );
                      })
                    : null}

                  {activeSubmenu === 'primary'
                    ? THEME_PRIMARY_OPTIONS.map((opt) => {
                        const selected = config.primary === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={styles.optionBtn}
                            aria-pressed={selected}
                            data-selected={selected ? '' : undefined}
                            onClick={() => onChange({ ...config, primary: opt.id })}
                          >
                            <span className={styles.rowLeft}>
                              <span
                                className={styles.swatchDot}
                                style={swatchVarStyle(opt.swatchToken)}
                              />
                              <span className={styles.optionLabel}>{opt.label}</span>
                            </span>
                            {selected ? (
                              <Check size={14} strokeWidth={1.85} aria-hidden="true" className={styles.checkIcon} />
                            ) : null}
                          </button>
                        );
                      })
                    : null}

                  {activeSubmenu === 'neutral'
                    ? THEME_NEUTRAL_OPTIONS.map((opt) => {
                        const selected = config.neutral === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={styles.optionBtn}
                            aria-pressed={selected}
                            data-selected={selected ? '' : undefined}
                            onClick={() => onChange({ ...config, neutral: opt.id })}
                          >
                            <span className={styles.rowLeft}>
                              <span
                                className={styles.swatchDot}
                                style={swatchVarStyle(opt.swatchToken)}
                              />
                              <span className={styles.optionLabel}>{opt.label}</span>
                            </span>
                            {selected ? (
                              <Check size={14} strokeWidth={1.85} aria-hidden="true" className={styles.checkIcon} />
                            ) : null}
                          </button>
                        );
                      })
                    : null}

                  {activeSubmenu === 'font'
                    ? THEME_FONT_OPTIONS.map((opt) => {
                        const selected = config.font === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={styles.optionBtn}
                            aria-pressed={selected}
                            data-selected={selected ? '' : undefined}
                            onClick={() => onChange({ ...config, font: opt.id })}
                          >
                            <span className={styles.rowLeft}>
                              <span className={styles.fontSample} data-font-sample={opt.id}>
                                Aa
                              </span>
                              <span className={styles.optionLabel}>{opt.label}</span>
                            </span>
                            {selected ? (
                              <Check size={14} strokeWidth={1.85} aria-hidden="true" className={styles.checkIcon} />
                            ) : null}
                          </button>
                        );
                      })
                    : null}

                  {activeSubmenu === 'radius'
                    ? THEME_RADIUS_OPTIONS.map((opt) => {
                        const selected = config.radius === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={styles.optionBtn}
                            aria-pressed={selected}
                            data-selected={selected ? '' : undefined}
                            onClick={() => onChange({ ...config, radius: opt.id })}
                          >
                            <span className={styles.rowLeft}>
                              <span
                                className={styles.radiusSample}
                                data-radius-sample={opt.id}
                              />
                              <span className={styles.optionLabel}>{opt.label}</span>
                              {opt.previewText ? (
                                <span className={styles.optionHint}>{opt.previewText}</span>
                              ) : null}
                            </span>
                            {selected ? (
                              <Check size={14} strokeWidth={1.85} aria-hidden="true" className={styles.checkIcon} />
                            ) : null}
                          </button>
                        );
                      })
                    : null}
                </div>
              </div>
            ) : null}
          </div>
        </HeadlessPopover.Content>
      </HeadlessPopover.Portal>
    </HeadlessPopover.Root>
  );
}
