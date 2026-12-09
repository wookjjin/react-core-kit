'use client';

import type { ReactElement, ReactNode } from 'react';
import {
  Tooltip as HeadlessTooltip,
  type TooltipAlign,
  type TooltipSide,
} from '@repo/headless/ui/tooltip';
import styles from './Tooltip.module.css';

export interface TooltipProps {
  content: ReactNode;
  side?: TooltipSide;
  align?: TooltipAlign;
  sideOffset?: number;
  delayDuration?: number;
  disabled?: boolean;
  disablePortal?: boolean;
  children: ReactElement;
}

/** Styled Tooltip wrapper attaching hover/focus tooltip content to a single ReactElement child. */
export function Tooltip({
  content,
  side = 'top',
  align = 'center',
  sideOffset = 6,
  delayDuration = 200,
  disabled = false,
  disablePortal = false,
  children,
}: TooltipProps) {
  return (
    <HeadlessTooltip.Root delayDuration={delayDuration} disabled={disabled}>
      <HeadlessTooltip.Trigger asChild>{children}</HeadlessTooltip.Trigger>
      <HeadlessTooltip.Portal disabled={disablePortal}>
        <HeadlessTooltip.Content side={side} align={align} sideOffset={sideOffset} className={styles.content}>
          {content}
        </HeadlessTooltip.Content>
      </HeadlessTooltip.Portal>
    </HeadlessTooltip.Root>
  );
}
