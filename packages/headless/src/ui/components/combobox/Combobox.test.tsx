'use client';

import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Field } from '@headless/ui/components/field/Field';
import { Combobox } from './Combobox';

const OPTIONS = [
  { value: 'eng', label: 'Engineering' },
  { value: 'design', label: 'Design' },
  { value: 'ops', label: 'Operations', disabled: true },
  { value: 'sales', label: 'Sales' },
];

describe('Combobox (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('filters options as user types, navigates with keyboard, and selects in single mode', () => {
    const onValueChange = vi.fn();
    render(
      <Field.Root>
        <Field.Label>Team</Field.Label>
        <Combobox.Root onValueChange={onValueChange}>
          <Combobox.Input placeholder="Search team" />
          <Combobox.Trigger aria-label="Toggle options" />
          <Combobox.Portal disabled>
            <Combobox.Content>
              {OPTIONS.map((opt) => (
                <Combobox.Item key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </Combobox.Item>
              ))}
              <Combobox.Empty>No matching team</Combobox.Empty>
            </Combobox.Content>
          </Combobox.Portal>
        </Combobox.Root>
      </Field.Root>,
    );

    const input = screen.getByRole('combobox', { name: 'Team' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 's' } });

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Design' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Sales' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Engineering' })).toBeNull();

    // Operations is disabled so ArrowDown from Design should skip to Sales
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: 'Sales' })).toHaveAttribute('data-highlighted', '');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith('sales');
    expect(input.value).toBe('Sales');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('supports multiple selection while keeping listbox open and renders Empty when unmatched', () => {
    function MultiDemo() {
      const [values, setValues] = useState<string[]>(['eng']);
      return (
        <Combobox.Root
          multiple
          value={values}
          onValueChange={(next) => setValues(Array.isArray(next) ? next : [next])}
        >
          <Combobox.Input aria-label="Teams" />
          <Combobox.Trigger aria-label="Toggle" />
          <Combobox.Portal disabled>
            <Combobox.Content>
              {OPTIONS.map((opt) => (
                <Combobox.Item key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </Combobox.Item>
              ))}
              <Combobox.Empty>Empty</Combobox.Empty>
            </Combobox.Content>
          </Combobox.Portal>
        </Combobox.Root>
      );
    }

    render(<MultiDemo />);

    const input = screen.getByRole('combobox', { name: 'Teams' });
    fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

    const listbox = screen.getByRole('listbox');
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    expect(screen.getByRole('option', { name: 'Engineering' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    fireEvent.click(screen.getByRole('option', { name: 'Design' }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Design' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(screen.getByText('Empty')).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
