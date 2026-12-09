'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

describe('core/ui/select', () => {
  it('displays initial option label before opening and portals listbox outside container', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <div data-testid="table-clip-box" style={{ overflow: 'hidden' }}>
        <Select
          ariaLabel="권한"
          defaultValue="member"
          onValueChange={onValueChange}
          options={[
            { value: 'admin', label: '관리자' },
            { value: 'member', label: '일반 멤버' },
          ]}
        />
      </div>,
    );

    const trigger = screen.getByRole('combobox', { name: '권한' });
    expect(trigger).toHaveTextContent('일반 멤버');

    await user.click(trigger);

    const listbox = screen.getByRole('listbox');
    expect(screen.getByTestId('table-clip-box')).not.toContainElement(listbox);

    const adminOption = screen.getByRole('option', { name: '관리자' });
    await user.click(adminOption);

    expect(onValueChange).toHaveBeenCalledWith('admin');
    expect(trigger).toHaveTextContent('관리자');
  });
});
