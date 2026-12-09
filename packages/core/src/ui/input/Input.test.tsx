'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Input } from './Input';

describe('core/ui/input', () => {
  it('renders size/invalid attributes and accepts user input', async () => {
    const user = userEvent.setup();
    render(<Input aria-label="이름" size="sm" invalid placeholder="홍길동" />);

    const input = screen.getByRole('textbox', { name: '이름' });
    expect(input).toHaveAttribute('data-size', 'sm');
    expect(input).toHaveAttribute('data-invalid', '');
    expect(input).toHaveAttribute('aria-invalid', 'true');

    await user.type(input, '김철수');
    expect(input).toHaveValue('김철수');
  });
});
