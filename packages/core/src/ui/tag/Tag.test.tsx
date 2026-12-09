import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tag } from './Tag';

describe('Tag (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders prefix label, value, and triggers onRemove when remove button is clicked', () => {
    const onRemove = vi.fn();
    render(
      <Tag label="역할" variant="primary" onRemove={onRemove}>
        관리자
      </Tag>,
    );

    expect(screen.getByText('역할:')).toBeInTheDocument();
    expect(screen.getByText('관리자')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '역할 필터 제거' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
