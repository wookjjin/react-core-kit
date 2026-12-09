'use client';

import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  RefObject,
} from 'react';
import type { FileRejection } from './fileValidation';

export interface UseFileUploadOptions {
  files?: ReadonlyArray<File>;
  defaultFiles?: ReadonlyArray<File>;
  onFilesChange?: (files: File[]) => void;
  onReject?: (rejections: FileRejection[]) => void;
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}

export interface UseFileUploadReturn {
  files: File[];
  rejections: FileRejection[];
  isDragging: boolean;
  disabled: boolean;
  invalid: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  openFileDialog: () => void;
  addFiles: (incoming: FileList | ReadonlyArray<File>) => void;
  removeFile: (index: number) => void;
  clearFiles: () => void;
  getDropzoneProps: (
    props?: HTMLAttributes<HTMLDivElement>,
  ) => HTMLAttributes<HTMLDivElement> & {
    role: 'button';
    tabIndex: 0 | -1;
    'aria-disabled'?: true;
    'aria-invalid'?: true;
    'data-dragging'?: '';
    'data-disabled'?: '';
    'data-invalid'?: '';
  };
  getInputProps: (
    props?: InputHTMLAttributes<HTMLInputElement>,
  ) => InputHTMLAttributes<HTMLInputElement> & {
    type: 'file';
  };
  getTriggerProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    disabled: boolean;
  };
}

export interface FileUploadRootProps extends UseFileUploadOptions {
  children: ReactNode;
  className?: string;
}

export interface FileUploadDropzoneProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

export type FileUploadInputProps = InputHTMLAttributes<HTMLInputElement>;

export interface FileUploadTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}
