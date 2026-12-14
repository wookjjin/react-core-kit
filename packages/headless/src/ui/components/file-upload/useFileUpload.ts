'use client';

import { useCallback, useRef, useState } from 'react';
import type {
  ButtonHTMLAttributes,
  ChangeEvent,
  DragEvent,
  HTMLAttributes,
  InputHTMLAttributes,
  KeyboardEvent,
} from 'react';
import { composeEventHandlers } from '@headless/ui/shared/composeEventHandlers';
import { useControllableState } from '@headless/ui/shared/useControllableState';
import { useOptionalFieldContext } from '@headless/ui/components/field/Field';
import { validateFiles } from './fileValidation';
import type { FileRejection } from './fileValidation';
import type { UseFileUploadOptions, UseFileUploadReturn } from './fileUpload.types';

/**
 * Headless FileUpload hook providing drag-and-drop depth tracking, extension/MIME/size/count
 * validation, Field integration, and controllable file state.
 */
export function useFileUpload({
  files: filesProp,
  defaultFiles = [],
  onFilesChange,
  onReject,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  disabled: disabledProp,
  invalid: invalidProp,
}: UseFileUploadOptions = {}): UseFileUploadReturn {
  const field = useOptionalFieldContext();
  const disabled = Boolean(disabledProp ?? field?.disabled ?? false);
  const invalid = Boolean(invalidProp ?? field?.invalid ?? false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [rejections, setRejections] = useState<FileRejection[]>([]);

  const [files, setFiles] = useControllableState<File[]>({
    prop: filesProp ? [...filesProp] : undefined,
    defaultProp: [...defaultFiles],
    onChange: onFilesChange,
  });

  const openFileDialog = useCallback(() => {
    if (disabled) return;
    inputRef.current?.click();
  }, [disabled]);

  const addFiles = useCallback(
    (incomingList: FileList | ReadonlyArray<File>) => {
      if (disabled) return;
      const incoming = Array.from(incomingList);
      if (incoming.length === 0) return;

      const effectiveIncoming = multiple ? incoming : incoming.slice(0, 1);
      const existingCount = multiple ? files.length : 0;

      const { accepted, rejected } = validateFiles({
        incoming: effectiveIncoming,
        existingCount,
        accept,
        maxSize,
        maxFiles: multiple ? maxFiles : 1,
      });

      setRejections(rejected);
      if (rejected.length > 0) {
        onReject?.(rejected);
      }

      if (accepted.length > 0) {
        setFiles(multiple ? [...files, ...accepted] : accepted.slice(0, 1));
      }
    },
    [accept, disabled, files, maxFiles, maxSize, multiple, onReject, setFiles],
  );

  const removeFile = useCallback(
    (index: number) => {
      if (disabled) return;
      setFiles(files.filter((_, idx) => idx !== index));
      setRejections([]);
    },
    [disabled, files, setFiles],
  );

  const clearFiles = useCallback(() => {
    if (disabled) return;
    setFiles([]);
    setRejections([]);
  }, [disabled, setFiles]);

  const getDropzoneProps = useCallback(
    (userProps: HTMLAttributes<HTMLDivElement> = {}) => ({
      ...userProps,
      id: userProps.id ?? field?.controlId,
      role: 'button' as const,
      tabIndex: (disabled ? -1 : (userProps.tabIndex ?? 0)) as 0 | -1,
      'aria-disabled': disabled ? (true as const) : undefined,
      'aria-invalid': invalid ? (true as const) : undefined,
      'aria-labelledby':
        'aria-labelledby' in userProps
          ? userProps['aria-labelledby']
          : userProps['aria-label']
            ? undefined
            : field?.labelId,
      'aria-describedby': userProps['aria-describedby'] ?? field?.describedBy,
      'data-dragging': isDragging ? ('' as const) : undefined,
      'data-disabled': disabled ? ('' as const) : undefined,
      'data-invalid': invalid ? ('' as const) : undefined,
      onClick: composeEventHandlers(userProps.onClick, () => {
        openFileDialog();
      }),
      onKeyDown: composeEventHandlers(userProps.onKeyDown, (event: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openFileDialog();
        }
      }),
      onDragEnter: composeEventHandlers(userProps.onDragEnter, (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        if (disabled) return;
        dragDepthRef.current += 1;
        setIsDragging(true);
      }),
      onDragOver: composeEventHandlers(userProps.onDragOver, (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
      }),
      onDragLeave: composeEventHandlers(userProps.onDragLeave, (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) {
          setIsDragging(false);
        }
      }),
      onDrop: composeEventHandlers(userProps.onDrop, (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        dragDepthRef.current = 0;
        setIsDragging(false);
        if (disabled) return;
        const dropped = event.dataTransfer?.files;
        if (dropped && dropped.length > 0) {
          addFiles(dropped);
        }
      }),
    }),
    [addFiles, disabled, field?.controlId, field?.describedBy, field?.labelId, invalid, isDragging, openFileDialog],
  );

  const getInputProps = useCallback(
    (userProps: InputHTMLAttributes<HTMLInputElement> = {}) => ({
      ...userProps,
      type: 'file' as const,
      accept: userProps.accept ?? accept,
      multiple: userProps.multiple ?? multiple,
      disabled: disabled || Boolean(userProps.disabled),
      tabIndex: -1,
      style: { display: 'none', ...userProps.style },
      onChange: composeEventHandlers(
        userProps.onChange,
        (event: ChangeEvent<HTMLInputElement>) => {
          const picked = event.target.files;
          if (picked && picked.length > 0) {
            addFiles(picked);
          }
          event.target.value = '';
        },
      ),
    }),
    [accept, addFiles, disabled, multiple],
  );

  const getTriggerProps = useCallback(
    (userProps: ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      ...userProps,
      type: 'button' as const,
      disabled: disabled || Boolean(userProps.disabled),
      onClick: composeEventHandlers(userProps.onClick, () => {
        openFileDialog();
      }),
    }),
    [disabled, openFileDialog],
  );

  return {
    files,
    rejections,
    isDragging,
    disabled,
    invalid,
    inputRef,
    openFileDialog,
    addFiles,
    removeFile,
    clearFiles,
    getDropzoneProps,
    getInputProps,
    getTriggerProps,
  };
}
