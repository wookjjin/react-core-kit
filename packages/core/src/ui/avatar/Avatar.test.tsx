import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders initials fallback when src is omitted or fails to load', () => {
    render(
      <div>
        <Avatar name="Alice Kim" size="sm" />
        <Avatar src="https://invalid.example/avatar.png" name="박서연" />
      </div>,
    );

    expect(screen.getByText('AK')).toBeInTheDocument();

    const img = screen.getByRole('img', { name: '박서연' });
    fireEvent.error(img);
    expect(screen.getByText('박서')).toBeInTheDocument();
  });
});
