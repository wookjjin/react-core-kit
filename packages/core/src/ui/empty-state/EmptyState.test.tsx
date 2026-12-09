import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

describe('core/ui/empty-state', () => {
  it('renders title, description, compact attribute, and optional action slot', () => {
    render(
      <EmptyState
        compact
        data-testid="empty"
        title="조건에 해당하는 멤버가 없습니다."
        description="필터를 초기화해 보세요."
        action={<button type="button">초기화</button>}
      />,
    );

    expect(screen.getByTestId('empty')).toHaveAttribute('data-compact', '');
    expect(screen.getByText('조건에 해당하는 멤버가 없습니다.')).toBeInTheDocument();
    expect(screen.getByText('필터를 초기화해 보세요.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '초기화' })).toBeInTheDocument();
  });
});
