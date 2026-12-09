'use client';

import { useEffect, useState } from 'react';
import type { HTMLAttributes, Ref } from 'react';
import styles from './Avatar.module.css';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: AvatarSize;
  ref?: Ref<HTMLSpanElement>;
}

function getInitials(name?: string): string {
  const trimmed = name?.trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? '';
    const last = parts[parts.length - 1]?.[0] ?? '';
    return `${first}${last}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

/** Circular user avatar with image rendering and automatic initials fallback on missing or failed image load. */
export function Avatar({
  src,
  alt,
  name,
  size = 'md',
  className,
  ref,
  ...props
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [src]);

  const showImage = Boolean(src) && failedSrc !== src;
  const label = alt ?? name ?? 'User avatar';
  const initials = getInitials(name ?? alt);

  return (
    <span
      ref={ref}
      className={[styles.avatar, styles[size], className].filter(Boolean).join(' ')}
      data-size={size}
      aria-label={!showImage ? label : undefined}
      role={!showImage ? 'img' : undefined}
      {...props}
    >
      {showImage && src ? (
        <img
          src={src}
          alt={label}
          className={styles.image}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className={styles.initials} aria-hidden="true">
          {initials}
        </span>
      )}
    </span>
  );
}
