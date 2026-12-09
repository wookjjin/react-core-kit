import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SearchInput } from './SearchInput';

describe('SearchInput (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('clears value on clear button click and Escape key', () => {
    const onValueChange = vi.fn();
    const onClear = vi.fn();

    render(
      <SearchInput
        aria-label="멤버 검색"
        defaultValue="김민준"
        onValueChange={onValueChange}
        onClear={onClear}
        clearLabel="검색어 지우기"
      />,
    );

    const input = screen.getByRole('searchbox', { name: '멤버 검색' }) as HTMLInputElement;
    expect(input.value).toBe('김민준');

    fireEvent.click(screen.getByRole('button', { name: '검색어 지우기' }));
    expect(input.value).toBe('');
    expect(onValueChange).toHaveBeenLastCalledWith('');
    expect(onClear).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: 'billing' } });
    expect(input.value).toBe('billing');

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('');
    expect(onClear).toHaveBeenCalledTimes(2);
  });
});
