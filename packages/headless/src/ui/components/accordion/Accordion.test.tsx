'use client';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Accordion } from './Accordion';

describe('Accordion (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('toggles single collapsible panels and skips disabled items during arrow navigation', () => {
    render(
      <Accordion.Root type="single" defaultValue="sec">
        <Accordion.Item value="sec">
          <Accordion.Header>
            <Accordion.Trigger>Security</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>SSO and MFA settings</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="locked" disabled>
          <Accordion.Header>
            <Accordion.Trigger>Locked</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>Disabled content</Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="audit">
          <Accordion.Header>
            <Accordion.Trigger>Audit</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>Log retention</Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>,
    );

    const secBtn = screen.getByRole('button', { name: 'Security' });
    const auditBtn = screen.getByRole('button', { name: 'Audit' });

    expect(secBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('SSO and MFA settings')).toBeVisible();

    fireEvent.click(auditBtn);
    expect(secBtn).toHaveAttribute('aria-expanded', 'false');
    expect(auditBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(auditBtn);
    expect(auditBtn).toHaveAttribute('aria-expanded', 'false');

    secBtn.focus();
    fireEvent.keyDown(secBtn, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(auditBtn);

    fireEvent.keyDown(auditBtn, { key: 'Home' });
    expect(document.activeElement).toBe(secBtn);
  });

  it('supports multiple open items independently and respects collapsible=false', () => {
    render(
      <div>
        <Accordion.Root type="multiple" defaultValue={['a', 'b']}>
          <Accordion.Item value="a">
            <Accordion.Header>
              <Accordion.Trigger>Panel A</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>Body A</Accordion.Content>
          </Accordion.Item>
          <Accordion.Item value="b">
            <Accordion.Header>
              <Accordion.Trigger>Panel B</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>Body B</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
        <Accordion.Root type="single" collapsible={false} defaultValue="fixed">
          <Accordion.Item value="fixed">
            <Accordion.Header>
              <Accordion.Trigger>Fixed</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>Always open</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      </div>,
    );

    const panelA = screen.getByRole('button', { name: 'Panel A' });
    const panelB = screen.getByRole('button', { name: 'Panel B' });
    expect(panelA).toHaveAttribute('aria-expanded', 'true');
    expect(panelB).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(panelA);
    expect(panelA).toHaveAttribute('aria-expanded', 'false');
    expect(panelB).toHaveAttribute('aria-expanded', 'true');

    const fixedBtn = screen.getByRole('button', { name: 'Fixed' });
    fireEvent.click(fixedBtn);
    expect(fixedBtn).toHaveAttribute('aria-expanded', 'true');
  });
});
