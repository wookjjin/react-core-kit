'use client';

import { useFileUpload } from '@repo/headless/ui/file-upload';
import type { FileRejection, FileRejectionReason } from '@repo/headless/ui/file-upload';
import { CloseIcon, UploadIcon } from '@core/ui/_icons/Icons';
import styles from './FileUpload.module.css';

export type { FileRejection, FileRejectionReason } from '@repo/headless/ui/file-upload';

export interface FileUploadProps {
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
  title?: string;
  description?: string;
  removeLabel?: string;
  className?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

const REJECTION_MESSAGES: Record<FileRejectionReason, string> = {
  'invalid-type': '허용되지 않는 파일 형식입니다.',
  'file-too-large': '파일 용량이 제한을 초과했습니다.',
  'too-many-files': '업로드 가능한 최대 파일 수를 초과했습니다.',
};

/**
 * Drag-and-drop FileUpload control built on @repo/headless/ui/file-upload with accept/size/count
 * validation feedback and Field ARIA integration.
 */
export function FileUpload({
  files: filesProp,
  defaultFiles,
  onFilesChange,
  onReject,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  disabled: disabledProp,
  invalid: invalidProp,
  title = '파일을 끌어놓거나 클릭해서 선택하세요',
  description,
  removeLabel = '파일 제거',
  className,
}: FileUploadProps) {
  const {
    files,
    rejections,
    inputRef,
    removeFile,
    getDropzoneProps,
    getInputProps,
  } = useFileUpload({
    files: filesProp,
    defaultFiles,
    onFilesChange,
    onReject,
    accept,
    maxSize,
    maxFiles,
    multiple,
    disabled: disabledProp,
    invalid: invalidProp,
  });

  const helperParts: string[] = [];
  if (accept) helperParts.push(accept);
  if (maxSize !== undefined) helperParts.push(`최대 ${formatBytes(maxSize)}`);
  if (maxFiles !== undefined) helperParts.push(`${maxFiles}개 이하`);
  const resolvedDescription = description ?? (helperParts.join(' · ') || undefined);

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <div {...getDropzoneProps({ className: styles.dropzone, 'aria-labelledby': undefined })}>
        <input ref={inputRef} {...getInputProps()} />
        <span className={styles.iconBadge} aria-hidden="true">
          <UploadIcon />
        </span>
        <span className={styles.title}>{title}</span>
        {resolvedDescription ? (
          <span className={styles.description}>{resolvedDescription}</span>
        ) : null}
      </div>

      {rejections.length > 0 ? (
        <p role="alert" className={styles.error}>
          {rejections
            .map((entry) => `${entry.file.name}: ${REJECTION_MESSAGES[entry.reason]}`)
            .join(' · ')}
        </p>
      ) : null}

      {files.length > 0 ? (
        <ul className={styles.fileList}>
          {files.map((file, index) => (
            <li key={`${file.name}-${file.size}-${index}`} className={styles.fileItem}>
              <span className={styles.fileName}>{file.name}</span>
              <span className={styles.fileMeta}>
                <span className={styles.fileSize}>{formatBytes(file.size)}</span>
                <button
                  type="button"
                  className={styles.removeBtn}
                  aria-label={`${file.name} ${removeLabel}`}
                  onClick={() => removeFile(index)}
                >
                  <CloseIcon />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
