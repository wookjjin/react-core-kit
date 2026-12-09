import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from './Combobox';

const OPTIONS = [
  { value: 'platform', label: 'Platform' },
  { value: 'billing', label: 'Billing' },
  { value: 'security', label: 'Security' },
];

describe('Combobox (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('filters options and renders multi-select chips that can be removed', () => {
    const onValueChange = vi.fn();
    render(
      <Combobox
        multiple
        ariaLabel="담당 팀"
        options={OPTIONS}
        defaultValue={['platform']}
        onValueChange={onValueChange}
      />,
    );

    expect(screen.getByRole('button', { name: 'Remove Platform' })).toBeInTheDocument();

    const input = screen.getByRole('combobox', { name: '담당 팀' });
    fireEvent.change(input, { target: { value: 'bil' } });

    fireEvent.click(screen.getByRole('option', { name: 'Billing' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['platform', 'billing']);
    expect(screen.getByRole('button', { name: 'Remove Billing' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Platform' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['billing']);
  });
});
