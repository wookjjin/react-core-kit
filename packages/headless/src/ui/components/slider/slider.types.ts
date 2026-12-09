'use client';

import type { HTMLAttributes, ReactNode, RefObject } from 'react';

export interface UseSliderOptions {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  ariaValueText?: string;
}

export interface UseSliderReturn {
  value: number;
  min: number;
  max: number;
  step: number;
  percent: number;
  disabled: boolean;
  invalid: boolean;
  trackRef: RefObject<HTMLDivElement | null>;
  thumbRef: RefObject<HTMLDivElement | null>;
  setValue: (next: number) => void;
  getTrackProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement> & {
    'data-disabled'?: '';
  };
  getRangeProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement>;
  getThumbProps: (props?: HTMLAttributes<HTMLDivElement>) => HTMLAttributes<HTMLDivElement> & {
    role: 'slider';
    tabIndex: 0 | -1;
    'aria-valuemin': number;
    'aria-valuemax': number;
    'aria-valuenow': number;
    'data-disabled'?: '';
  };
}

export interface SliderRootProps extends UseSliderOptions {
  children: ReactNode;
  className?: string;
}

export interface SliderTrackProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface SliderRangeProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export interface SliderThumbProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}
