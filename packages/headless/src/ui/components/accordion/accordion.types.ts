'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, RefObject } from 'react';

export type AccordionType = 'single' | 'multiple';

export interface UseAccordionOptions {
  type?: AccordionType;
  collapsible?: boolean;
  value?: string | ReadonlyArray<string>;
  defaultValue?: string | ReadonlyArray<string>;
  onValueChange?: (value: string | string[]) => void;
  disabled?: boolean;
}

export interface UseAccordionReturn {
  openValues: string[];
  isItemOpen: (itemValue: string) => boolean;
  toggleItem: (itemValue: string, itemDisabled?: boolean) => void;
  registerTrigger: (itemValue: string, el: HTMLButtonElement | null) => void;
  getRootProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement>;
  getTriggerProps: (
    itemValue: string,
    options?: {
      disabled?: boolean;
      props?: ButtonHTMLAttributes<HTMLButtonElement>;
      ref?: RefObject<HTMLButtonElement | null>;
    },
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    'aria-expanded': boolean;
    'data-state': 'open' | 'closed';
    'data-disabled'?: '';
  };
  getContentProps: (
    itemValue: string,
    options?: {
      disabled?: boolean;
      props?: HTMLAttributes<HTMLDivElement>;
    },
  ) => HTMLAttributes<HTMLDivElement> & {
    role: 'region';
    hidden: boolean;
    'data-state': 'open' | 'closed';
    'data-disabled'?: '';
  };
}

export interface AccordionRootProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  type?: AccordionType;
  collapsible?: boolean;
  value?: string | ReadonlyArray<string>;
  defaultValue?: string | ReadonlyArray<string>;
  onValueChange?: (value: string | string[]) => void;
  disabled?: boolean;
}

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  disabled?: boolean;
  asChild?: boolean;
}

export interface AccordionHeaderProps extends HTMLAttributes<HTMLHeadingElement> {
  asChild?: boolean;
}

export interface AccordionTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}
