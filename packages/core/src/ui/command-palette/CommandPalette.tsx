'use client';

import { useId, useMemo } from 'react';
import { CommandPalette as HeadlessCommandPalette } from '@repo/headless/ui/command-palette';
import { SearchIcon } from '@core/ui/_icons/Icons';
import styles from './CommandPalette.module.css';

export interface CoreCommandItem {
  id: string;
  label: string;
  group?: string;
  description?: string;
  shortcut?: string;
  keywords?: ReadonlyArray<string>;
  disabled?: boolean;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  items: ReadonlyArray<CoreCommandItem>;
  placeholder?: string;
  emptyMessage?: string;
  enableShortcut?: boolean;
  shortcutKey?: string;
  ariaLabel?: string;
}

/**
 * Global Cmd/Ctrl+K quick command palette built on @repo/headless/ui/command-palette.
 */
export function CommandPalette({
  open,
  defaultOpen,
  onOpenChange,
  items,
  placeholder = '페이지 이동 또는 명령 검색...',
  emptyMessage = '일치하는 명령이 없습니다.',
  enableShortcut = true,
  shortcutKey = 'k',
  ariaLabel = '빠른 명령 팔레트',
}: CommandPaletteProps) {
  const inputId = useId();
  const groupedItems = useMemo(() => {
    const groups = new Map<string, CoreCommandItem[]>();
    for (const item of items) {
      const key = item.group ?? '일반';
      const existing = groups.get(key) ?? [];
      existing.push(item);
      groups.set(key, existing);
    }
    return Array.from(groups.entries());
  }, [items]);

  return (
    <HeadlessCommandPalette.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      enableShortcut={enableShortcut}
      shortcutKey={shortcutKey}
    >
      <HeadlessCommandPalette.Portal>
        <HeadlessCommandPalette.Overlay className={styles.overlay} />
        <HeadlessCommandPalette.Content aria-label={ariaLabel} className={styles.content}>
          <div className={styles.header}>
            <SearchIcon className={styles.searchIcon} />
            <HeadlessCommandPalette.Input
              id={inputId}
              name="command-palette-search"
              aria-label={ariaLabel}
              placeholder={placeholder}
              className={styles.input}
            />
            <kbd className={styles.kbd}>ESC</kbd>
          </div>

          <HeadlessCommandPalette.List className={styles.list}>
            {groupedItems.map(([groupName, groupEntries]) => (
              <HeadlessCommandPalette.Group
                key={groupName}
                heading={groupName}
                name={groupName}
                className={styles.group}
              >
                {groupEntries.map((item) => (
                  <HeadlessCommandPalette.Item
                    key={item.id}
                    value={item.id}
                    label={item.label}
                    keywords={item.keywords}
                    group={groupName}
                    disabled={item.disabled}
                    onSelect={item.onSelect}
                    className={styles.item}
                  >
                    <div className={styles.itemMeta}>
                      <span className={styles.itemLabel}>{item.label}</span>
                      {item.description ? (
                        <span className={styles.itemDesc}>{item.description}</span>
                      ) : null}
                    </div>
                    {item.shortcut ? <kbd className={styles.kbd}>{item.shortcut}</kbd> : null}
                  </HeadlessCommandPalette.Item>
                ))}
              </HeadlessCommandPalette.Group>
            ))}
            <HeadlessCommandPalette.Empty className={styles.empty}>
              {emptyMessage}
            </HeadlessCommandPalette.Empty>
          </HeadlessCommandPalette.List>
        </HeadlessCommandPalette.Content>
      </HeadlessCommandPalette.Portal>
    </HeadlessCommandPalette.Root>
  );
}
