'use client';

import { useCallback, useId } from 'react';
import type { HTMLAttributes, LabelHTMLAttributes } from 'react';
import type { UseFieldOptions, UseFieldReturn } from './field.types';

export function buildDescribedBy(ids: ReadonlyArray<string | undefined>): string | undefined {
  const tokens = Array.from(
    new Set(
      ids
        .flatMap((value) => (value ? value.split(/\s+/) : []))
        .map((token) => token.trim())
        .filter(Boolean),
    ),
  );
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

/** Provides accessible IDs and ARIA attribute getters for a form field without coupling to markup. */
export function useField(options: UseFieldOptions = {}): UseFieldReturn {
  const {
    id,
    invalid = false,
    disabled = false,
    required = false,
    hasDescription = false,
    hasError,
  } = options;

  const generatedId = useId();
  const controlId = id ?? generatedId;
  const labelId = `${controlId}-label`;
  const descriptionId = `${controlId}-description`;
  const errorId = `${controlId}-error`;
  const showErrorInDescribedBy = hasError ?? invalid;

  const describedBy = buildDescribedBy([
    hasDescription ? descriptionId : undefined,
    showErrorInDescribedBy ? errorId : undefined,
  ]);

  const getLabelProps = useCallback(
    <T extends LabelHTMLAttributes<HTMLLabelElement>>(props?: T) => {
      return {
        ...props,
        id: props?.id ?? labelId,
        htmlFor: props?.htmlFor ?? controlId,
        'data-invalid': invalid ? '' : undefined,
        'data-disabled': disabled ? '' : undefined,
        'data-required': required ? '' : undefined,
      } as T & {
        id: string;
        htmlFor: string;
        'data-invalid'?: '';
        'data-disabled'?: '';
        'data-required'?: '';
      };
    },
    [controlId, disabled, invalid, labelId, required],
  );

  const getControlProps = useCallback(
    <T extends HTMLAttributes<HTMLElement>>(props?: T) => {
      return {
        ...props,
        id: props?.id ?? controlId,
        'aria-describedby': buildDescribedBy([props?.['aria-describedby'], describedBy]),
        'aria-invalid': invalid ? (true as const) : undefined,
        'aria-required': required ? (true as const) : undefined,
        'data-invalid': invalid ? '' : undefined,
        'data-disabled': disabled ? '' : undefined,
      } as T & {
        id: string;
        'aria-describedby'?: string;
        'aria-invalid'?: true;
        'aria-required'?: true;
        'data-invalid'?: '';
        'data-disabled'?: '';
      };
    },
    [controlId, describedBy, disabled, invalid, required],
  );

  const getDescriptionProps = useCallback(
    <T extends HTMLAttributes<HTMLParagraphElement>>(props?: T) => {
      return {
        ...props,
        id: props?.id ?? descriptionId,
        'data-disabled': disabled ? '' : undefined,
      } as T & {
        id: string;
        'data-disabled'?: '';
      };
    },
    [descriptionId, disabled],
  );

  const getErrorProps = useCallback(
    <T extends HTMLAttributes<HTMLParagraphElement>>(props?: T) => {
      return {
        ...props,
        id: props?.id ?? errorId,
        role: props?.role ?? 'alert',
        'aria-live': props?.['aria-live'] ?? 'polite',
        'data-invalid': '' as const,
      } as T & {
        id: string;
        role: string;
        'aria-live': 'off' | 'polite' | 'assertive';
        'data-invalid': '';
      };
    },
    [errorId],
  );

  return {
    controlId,
    labelId,
    descriptionId,
    errorId,
    invalid,
    disabled,
    required,
    describedBy,
    getLabelProps,
    getControlProps,
    getDescriptionProps,
    getErrorProps,
  };
}
