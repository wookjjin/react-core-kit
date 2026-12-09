'use client';

import type { HTMLAttributes } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type {
  FileUploadDropzoneProps,
  FileUploadInputProps,
  FileUploadRootProps,
  FileUploadTriggerProps,
  UseFileUploadReturn,
} from './fileUpload.types';
import { useFileUpload } from './useFileUpload';

const [FileUploadProvider, useFileUploadContext] =
  createStrictContext<UseFileUploadReturn>('FileUpload.Root');

function FileUploadRoot({
  children,
  className,
  ...options
}: FileUploadRootProps) {
  const state = useFileUpload(options);
  return (
    <FileUploadProvider value={state}>
      <div className={className}>{children}</div>
    </FileUploadProvider>
  );
}

function FileUploadDropzone({ asChild = false, children, ...props }: FileUploadDropzoneProps) {
  const { getDropzoneProps } = useFileUploadContext('FileUpload.Dropzone');
  const dropzoneProps = getDropzoneProps(props);

  if (asChild) {
    return <Slot {...(dropzoneProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <div {...dropzoneProps}>{children}</div>;
}

function FileUploadInput(props: FileUploadInputProps) {
  const { inputRef, getInputProps } = useFileUploadContext('FileUpload.Input');
  const inputProps = getInputProps(props);
  return <input ref={composeRefs(inputRef)} {...inputProps} />;
}

function FileUploadTrigger({ asChild = false, children, ...props }: FileUploadTriggerProps) {
  const { getTriggerProps } = useFileUploadContext('FileUpload.Trigger');
  const triggerProps = getTriggerProps(props);

  if (asChild) {
    return <Slot {...(triggerProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <button {...triggerProps}>{children}</button>;
}

/**
 * Unstyled Compound FileUpload primitives with drag-and-drop, accept/size/count validation,
 * keyboard accessibility, and Field ARIA integration.
 */
export const FileUpload = {
  Root: FileUploadRoot,
  Dropzone: FileUploadDropzone,
  Input: FileUploadInput,
  Trigger: FileUploadTrigger,
};
