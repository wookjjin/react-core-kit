'use client';

import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Tabs } from './Tabs';

describe('headless/ui/tabs', () => {
  it('switches panels via click and roving arrow/Home/End navigation while skipping disabled tabs', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Tabs.Root defaultValue="all" onValueChange={onValueChange}>
        <Tabs.List aria-label="상태 필터">
          <Tabs.Trigger value="all">전체</Tabs.Trigger>
          <Tabs.Trigger value="paid" disabled>
            결제 완료
          </Tabs.Trigger>
          <Tabs.Trigger value="pending">결제 대기</Tabs.Trigger>
          <Tabs.Trigger value="overdue">연체</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="all">전체 패널</Tabs.Content>
        <Tabs.Content value="paid">완료 패널</Tabs.Content>
        <Tabs.Content value="pending">대기 패널</Tabs.Content>
        <Tabs.Content value="overdue">연체 패널</Tabs.Content>
      </Tabs.Root>,
    );

    const allTab = screen.getByRole('tab', { name: '전체' });
    const paidTab = screen.getByRole('tab', { name: '결제 완료' });
    const pendingTab = screen.getByRole('tab', { name: '결제 대기' });
    const overdueTab = screen.getByRole('tab', { name: '연체' });

    expect(allTab).toHaveAttribute('aria-selected', 'true');
    expect(allTab).toHaveAttribute('tabindex', '0');
    expect(pendingTab).toHaveAttribute('tabindex', '-1');
    expect(paidTab).toHaveAttribute('data-disabled', '');
    expect(screen.getByRole('tabpanel', { name: '전체' })).toHaveTextContent('전체 패널');
    expect(screen.queryByText('대기 패널')).not.toBeInTheDocument();

    allTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(pendingTab).toHaveFocus();
    expect(pendingTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: '결제 대기' })).toHaveTextContent('대기 패널');
    expect(onValueChange).toHaveBeenLastCalledWith('pending');

    await user.keyboard('{End}');
    expect(overdueTab).toHaveFocus();
    expect(overdueTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowRight}');
    expect(allTab).toHaveFocus();
    expect(allTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowLeft}');
    expect(overdueTab).toHaveFocus();

    await user.keyboard('{Home}');
    expect(allTab).toHaveFocus();
  });

  it('supports vertical orientation, manual activation mode, controlled value, asChild, and strict context', async () => {
    const user = userEvent.setup();

    function ControlledManualTabs() {
      const [tab, setTab] = useState('one');
      return (
        <Tabs.Root
          value={tab}
          onValueChange={setTab}
          orientation="vertical"
          activationMode="manual"
        >
          <Tabs.List aria-label="세로 탭">
            <Tabs.Trigger value="one">첫 번째</Tabs.Trigger>
            <Tabs.Trigger value="two" asChild>
              <button type="button" data-testid="custom-tab">
                두 번째
              </button>
            </Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="one">콘텐츠 1</Tabs.Content>
          <Tabs.Content value="two">콘텐츠 2</Tabs.Content>
        </Tabs.Root>
      );
    }

    render(<ControlledManualTabs />);

    const tablist = screen.getByRole('tablist', { name: '세로 탭' });
    expect(tablist).toHaveAttribute('aria-orientation', 'vertical');

    const first = screen.getByRole('tab', { name: '첫 번째' });
    const second = screen.getByTestId('custom-tab');

    first.focus();
    await user.keyboard('{ArrowDown}');
    expect(second).toHaveFocus();
    // Manual mode moves focus without activating until Enter/Space/click
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('콘텐츠 1')).toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(second).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('콘텐츠 2')).toBeInTheDocument();

    expect(() => render(<Tabs.Trigger value="orphan">고아 탭</Tabs.Trigger>)).toThrow(
      '<Tabs.Trigger> must be rendered inside <Tabs.Root>.',
    );
  });
});
