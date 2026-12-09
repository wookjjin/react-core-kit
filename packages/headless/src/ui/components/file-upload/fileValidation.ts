'use client';

export type FileRejectionReason = 'invalid-type' | 'file-too-large' | 'too-many-files';

export interface FileRejection {
  file: File;
  reason: FileRejectionReason;
}

export interface ValidateFilesOptions {
  incoming: ReadonlyArray<File>;
  existingCount: number;
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
}

export interface ValidateFilesResult {
  accepted: File[];
  rejected: FileRejection[];
}

export function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const tokens = accept
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) return true;

  const fileName = file.name.toLowerCase();
  const fileType = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token === '*/*') return true;
    if (token.startsWith('.')) {
      return fileName.endsWith(token);
    }
    if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1);
      return fileType.startsWith(prefix);
    }
    return fileType === token;
  });
}

export function validateFiles({
  incoming,
  existingCount,
  accept,
  maxSize,
  maxFiles,
}: ValidateFilesOptions): ValidateFilesResult {
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];

  for (const file of incoming) {
    if (!matchesAccept(file, accept)) {
      rejected.push({ file, reason: 'invalid-type' });
      continue;
    }
    if (maxSize !== undefined && file.size > maxSize) {
      rejected.push({ file, reason: 'file-too-large' });
      continue;
    }
    if (maxFiles !== undefined && existingCount + accepted.length >= maxFiles) {
      rejected.push({ file, reason: 'too-many-files' });
      continue;
    }
    accepted.push(file);
  }

  return { accepted, rejected };
}
