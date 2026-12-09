import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Breadcrumb } from './Breadcrumb';

describe('Breadcrumb (core RSC)', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders hierarchical links and marks final item with aria-current="page"', () => {
    render(
      <Breadcrumb
        ariaLabel="경로 탐색"
        items={[
          { label: '홈', href: '/' },
          { label: '사용자 관리', href: '/users' },
          { label: '김민준' },
        ]}
      />,
    );

    expect(screen.getByRole('navigation', { name: '경로 탐색' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '사용자 관리' })).toHaveAttribute('href', '/users');
    expect(screen.getByText('김민준')).toHaveAttribute('aria-current', 'page');
  });
});
