import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './Skeleton';

describe('core/ui/skeleton', () => {
  it('renders single circle/rect variants and multi-line text stacks', () => {
    const { container } = render(
      <div>
        <Skeleton variant="circle" width={36} height={36} ariaLabel="아바타 로딩 중" />
        <Skeleton variant="text" lines={3} data-testid="text-stack" />
      </div>,
    );

    const avatar = screen.getByRole('status', { name: '아바타 로딩 중' });
    expect(avatar).toHaveAttribute('data-variant', 'circle');

    const stack = screen.getByTestId('text-stack');
    expect(stack.querySelectorAll('span')).toHaveLength(3);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });
});
