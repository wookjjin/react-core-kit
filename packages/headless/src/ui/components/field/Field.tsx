'use client';

import { useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type {
  FieldContextValue,
  FieldControlProps,
  FieldDescriptionProps,
  FieldErrorProps,
  FieldLabelProps,
  FieldRootProps,
} from './field.types';
import { buildDescribedBy } from './useField';

const [FieldProvider, useFieldContext, FieldContext] =
  createStrictContext<FieldContextValue>('Field.Root');

/** Returns the enclosing Field context when inside <Field.Root>, or null when standalone. */
export function useOptionalFieldContext(): FieldContextValue | null {
  return useContext(FieldContext);
}

function FieldRoot({
  id,
  invalid = false,
  disabled = false,
  required = false,
  asChild = false,
  children,
  ...props
}: FieldRootProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const labelId = `${controlId}-label`;
  const descriptionId = `${controlId}-description`;
  const errorId = `${controlId}-error`;

  const [descriptionCount, setDescriptionCount] = useState(0);
  const [errorCount, setErrorCount] = useState(0);

  const registerDescription = useCallback(() => {
    setDescriptionCount((count) => count + 1);
    return () => {
      setDescriptionCount((count) => Math.max(0, count - 1));
    };
  }, []);

  const registerError = useCallback(() => {
    setErrorCount((count) => count + 1);
    return () => {
      setErrorCount((count) => Math.max(0, count - 1));
    };
  }, []);

  const describedBy = useMemo(
    () =>
      buildDescribedBy([
        descriptionCount > 0 ? descriptionId : undefined,
        errorCount > 0 ? errorId : undefined,
      ]),
    [descriptionCount, descriptionId, errorCount, errorId],
  );

  const contextValue = useMemo<FieldContextValue>(
    () => ({
      controlId,
      labelId,
      descriptionId,
      errorId,
      invalid,
      disabled,
      required,
      describedBy,
      registerDescription,
      registerError,
    }),
    [
      controlId,
      describedBy,
      descriptionId,
      disabled,
      errorId,
      invalid,
      labelId,
      registerDescription,
      registerError,
      required,
    ],
  );

  const rootProps = {
    ...props,
    'data-invalid': invalid ? '' : undefined,
    'data-disabled': disabled ? '' : undefined,
    'data-required': required ? '' : undefined,
  };

  return (
    <FieldProvider value={contextValue}>
      {asChild ? (
        <Slot {...(rootProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>
      ) : (
        <div {...rootProps}>{children}</div>
      )}
    </FieldProvider>
  );
}

function FieldLabel({ asChild = false, children, ...props }: FieldLabelProps) {
  const ctx = useFieldContext('Field.Label');

  const labelProps = {
    ...props,
    id: props.id ?? ctx.labelId,
    htmlFor: props.htmlFor ?? ctx.controlId,
    'data-invalid': ctx.invalid ? '' : undefined,
    'data-disabled': ctx.disabled ? '' : undefined,
    'data-required': ctx.required ? '' : undefined,
  };

  if (asChild) {
    return <Slot {...(labelProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <label {...labelProps}>{children}</label>;
}

function FieldControl({ children, ref, ...props }: FieldControlProps) {
  const ctx = useFieldContext('Field.Control');

  const controlProps: HTMLAttributes<HTMLElement> & {
    disabled?: boolean;
    'data-invalid'?: '';
    'data-disabled'?: '';
  } = {
    ...props,
    id: props.id ?? ctx.controlId,
    'aria-describedby': buildDescribedBy([props['aria-describedby'], ctx.describedBy]),
    'aria-invalid': ctx.invalid ? true : undefined,
    'aria-required': ctx.required ? true : undefined,
    'data-invalid': ctx.invalid ? '' : undefined,
    'data-disabled': ctx.disabled ? '' : undefined,
    ...(ctx.disabled ? { disabled: true } : {}),
  };

  return (
    <Slot ref={ref} {...controlProps}>
      {children}
    </Slot>
  );
}

function FieldDescription({ asChild = false, children, ...props }: FieldDescriptionProps) {
  const ctx = useFieldContext('Field.Description');
  const { registerDescription } = ctx;

  useEffect(() => registerDescription(), [registerDescription]);

  const descriptionProps = {
    ...props,
    id: props.id ?? ctx.descriptionId,
    'data-disabled': ctx.disabled ? '' : undefined,
  };

  if (asChild) {
    return <Slot {...(descriptionProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <p {...descriptionProps}>{children}</p>;
}

function FieldError({ asChild = false, forceMount = false, children, ...props }: FieldErrorProps) {
  const ctx = useFieldContext('Field.Error');
  const { registerError } = ctx;
  const isVisible = ctx.invalid || forceMount;

  useEffect(() => {
    if (!isVisible) return;
    return registerError();
  }, [isVisible, registerError]);

  if (!isVisible) {
    return null;
  }

  const errorProps = {
    ...props,
    id: props.id ?? ctx.errorId,
    role: props.role ?? ('alert' as const),
    'aria-live': props['aria-live'] ?? ('polite' as const),
    'data-invalid': '',
  };

  if (asChild) {
    return <Slot {...(errorProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }

  return <p {...errorProps}>{children}</p>;
}

/** Unstyled Compound Field primitives for automatic label, description, and error ARIA wiring. */
export const Field = {
  Root: FieldRoot,
  Label: FieldLabel,
  Control: FieldControl,
  Description: FieldDescription,
  Error: FieldError,
};
