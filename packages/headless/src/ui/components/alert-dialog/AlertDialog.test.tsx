'use client';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AlertDialog } from './AlertDialog';

describe('AlertDialog (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders role="alertdialog", focuses Cancel first, and ignores outside clicks by default', () => {
    const onConfirm = vi.fn();
    render(
      <div>
        <button type="button">Outside target</button>
        <AlertDialog.Root>
          <AlertDialog.Trigger>Delete</AlertDialog.Trigger>
          <AlertDialog.Portal disabled>
            <AlertDialog.Overlay data-testid="overlay" />
            <AlertDialog.Content>
              <AlertDialog.Title>Delete workspace?</AlertDialog.Title>
              <AlertDialog.Description>This action cannot be undone.</AlertDialog.Description>
              <AlertDialog.Action onClick={onConfirm}>Confirm delete</AlertDialog.Action>
              <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </div>,
    );

    const trigger = screen.getByRole('button', { name: 'Delete' });
    fireEvent.click(trigger);

    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby');
    expect(dialog).toHaveAttribute('aria-describedby');

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancelBtn);

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside target' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('closes on Escape and restores focus to trigger', () => {
    render(
      <AlertDialog.Root>
        <AlertDialog.Trigger>Revoke</AlertDialog.Trigger>
        <AlertDialog.Portal disabled>
          <AlertDialog.Content>
            <AlertDialog.Title>Revoke key</AlertDialog.Title>
            <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>,
    );

    const trigger = screen.getByRole('button', { name: 'Revoke' });
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
