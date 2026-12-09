'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Textarea } from './Textarea';

describe('core/ui/textarea', () => {
  it('renders resize/invalid attributes and handles multiline typing', async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="초대 메시지" resize="none" invalid rows={4} />);

    const textarea = screen.getByRole('textbox', { name: '초대 메시지' });
    expect(textarea).toHaveAttribute('data-resize', 'none');
    expect(textarea).toHaveAttribute('data-invalid', '');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');

    await user.type(textarea, '환영합니다.');
    expect(textarea).toHaveValue('환영합니다.');
  });
});
