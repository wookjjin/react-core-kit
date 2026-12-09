import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Separator } from './Separator';

describe('Separator (core RSC)', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders horizontal/vertical separator roles and optional label', () => {
    const { rerender } = render(<Separator label="보안 설정" />);
    const sep = screen.getByRole('separator');
    expect(sep).toHaveAttribute('aria-orientation', 'horizontal');
    expect(screen.getByText('보안 설정')).toBeInTheDocument();

    rerender(<Separator orientation="vertical" />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');

    rerender(<Separator decorative />);
    expect(screen.queryByRole('separator')).toBeNull();
  });
});
