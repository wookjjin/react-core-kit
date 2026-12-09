'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSelect, type HeadlessSelectOption } from '@repo/headless/ui/select';
import { Portal } from '@repo/headless/ui/shared';
import styles from './ProjectPillSelect.module.css';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface ProjectPillSelectProps<T extends string = string> {
  label: string;
  options: ReadonlyArray<HeadlessSelectOption<T>>;
  value: T;
  onValueChange: (value: T) => void;
}

/** Project-specific pill select built from @repo/headless/ui/select with clamped Portal listbox. */
export function ProjectPillSelect<T extends string = string>({
  label,
  options,
  value,
  onValueChange,
}: ProjectPillSelectProps<T>) {
  const listboxRef = useRef<HTMLUListElement | null>(null);
  const ignoreRefs = useMemo(() => [listboxRef], []);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 8 });

  const {
    open,
    selectedOption,
    containerRef,
    getTriggerProps,
    getListboxProps,
    getOptionProps,
  } = useSelect({
    options,
    value,
    onValueChange,
    ignoreRefs,
  });

  useIsomorphicLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const triggerEl = containerRef.current;
      if (!triggerEl) return;

      const rect = triggerEl.getBoundingClientRect();
      const listboxWidth = listboxRef.current?.offsetWidth ?? 170;
      const rawLeft = rect.right - listboxWidth;
      const maxLeft = Math.max(8, window.innerWidth - listboxWidth - 8);
      const left = Math.min(Math.max(8, rawLeft), maxLeft);

      setCoords({
        top: rect.bottom + 6,
        left,
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, { capture: true, passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, { capture: true });
    };
  }, [containerRef, open]);

  return (
    <div ref={containerRef} className={styles.root}>
      <button {...getTriggerProps({ className: styles.trigger, 'aria-label': label })}>
        <span>
          {label}: {selectedOption?.label ?? value}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={styles.chevron}
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      {open && (
        <Portal>
          <ul
            ref={listboxRef}
            {...getListboxProps({
              className: styles.listbox,
              style: { top: coords.top, left: coords.left },
            })}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                {...getOptionProps(option, index, { className: styles.option })}
              >
                {option.label}
              </li>
            ))}
          </ul>
        </Portal>
      )}
    </div>
  );
}
