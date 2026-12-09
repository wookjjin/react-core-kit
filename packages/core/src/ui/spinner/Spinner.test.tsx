import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Spinner } from './Spinner';

describe('Spinner (core RSC)', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders accessible status role with hidden or visible label', () => {
    const { rerender } = render(<Spinner label="데이터 동기화 중" />);
    expect(screen.getByRole('status', { name: '데이터 동기화 중' })).toBeInTheDocument();

    rerender(<Spinner label="불러오는 중..." showLabel size="lg" />);
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중...');
  });
});
