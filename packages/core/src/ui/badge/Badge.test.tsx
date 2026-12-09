import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('core/ui/badge', () => {
  it('renders variant attribute and custom className', () => {
    render(
      <Badge variant="success" className="custom-badge">
        활성
      </Badge>,
    );

    const badge = screen.getByText('활성');
    expect(badge).toHaveAttribute('data-variant', 'success');
    expect(badge).toHaveClass('custom-badge');
  });
});
