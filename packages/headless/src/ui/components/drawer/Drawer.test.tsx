'use client';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Drawer } from './Drawer';

describe('Drawer (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens with data-side attribute, closes on Escape and outside click, and restores focus', () => {
    render(
      <div>
        <button type="button">Outside</button>
        <Drawer.Root side="left">
          <Drawer.Trigger>Open details</Drawer.Trigger>
          <Drawer.Portal disabled>
            <Drawer.Overlay />
            <Drawer.Content>
              <Drawer.Title>Member details</Drawer.Title>
              <Drawer.Description>Inspect account history.</Drawer.Description>
              <Drawer.Close>Close</Drawer.Close>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      </div>,
    );

    const trigger = screen.getByRole('button', { name: 'Open details' });
    trigger.focus();
    fireEvent.click(trigger);

    const panel = screen.getByRole('dialog');
    expect(panel).toHaveAttribute('data-side', 'left');
    expect(panel).toHaveAttribute('aria-modal', 'true');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
