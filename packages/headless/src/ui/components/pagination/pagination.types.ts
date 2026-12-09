'use client';

import type { ButtonHTMLAttributes } from 'react';

export type PaginationItem =
  | { type: 'page'; page: number; isCurrent: boolean }
  | { type: 'ellipsis'; key: 'start-ellipsis' | 'end-ellipsis' };

export interface UsePaginationOptions {
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  totalPages: number;
  siblingCount?: number;
  boundaryCount?: number;
}

export interface UsePaginationReturn {
  page: number;
  totalPages: number;
  items: PaginationItem[];
  canPrev: boolean;
  canNext: boolean;
  goToPage: (targetPage: number) => void;
  prevPage: () => void;
  nextPage: () => void;
  getPageButtonProps: (
    targetPage: number,
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
    'aria-current'?: 'page';
    'data-active'?: '';
  };
  getPrevButtonProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
  };
  getNextButtonProps: (
    props?: ButtonHTMLAttributes<HTMLButtonElement>,
  ) => ButtonHTMLAttributes<HTMLButtonElement> & {
    type: 'button';
  };
}
