'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from 'react';

export type TabsOrientation = 'horizontal' | 'vertical';
export type TabsActivationMode = 'automatic' | 'manual';

export interface UseTabsOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: TabsOrientation;
  activationMode?: TabsActivationMode;
  loop?: boolean;
}

export interface UseTabsReturn {
  value: string | undefined;
  setValue: (next: string) => void;
  orientation: TabsOrientation;
  activationMode: TabsActivationMode;
  loop: boolean;
  getTriggerId: (tabValue: string) => string;
  getContentId: (tabValue: string) => string;
  getListProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement> & {
    role: 'tablist';
    'aria-orientation': TabsOrientation;
    'data-orientation': TabsOrientation;
  };
  getTriggerProps: (
    tabValue: string,
    options?: { disabled?: boolean },
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    role: 'tab';
    id: string;
    'aria-selected': boolean;
    'aria-controls'?: string;
    tabIndex: number;
    'data-state': 'active' | 'inactive';
    'data-orientation': TabsOrientation;
    'data-disabled'?: '';
  };
  getContentProps: (
    tabValue: string,
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    role: 'tabpanel';
    id: string;
    'aria-labelledby': string;
    tabIndex: number;
    hidden: boolean;
    'data-state': 'active' | 'inactive';
    'data-orientation': TabsOrientation;
  };
}

export interface TabsRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'>,
    UseTabsOptions {
  asChild?: boolean;
  children?: ReactNode;
}

export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  disabled?: boolean;
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  forceMount?: boolean;
  asChild?: boolean;
}
