import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Tabs, type CoreTabItem } from './Tabs';

const TAB_ITEMS: CoreTabItem[] = [
  { value: 'all', label: '전체 (12)', content: <p style={{ margin: 0 }}>전체 청구 내역 12건</p> },
  {
    value: 'paid',
    label: '결제 완료 (9)',
    content: <p style={{ margin: 0 }}>결제가 정상 완료된 9건</p>,
  },
  {
    value: 'pending',
    label: '결제 대기 (2)',
    content: <p style={{ margin: 0 }}>입금 및 승인 대기 2건</p>,
  },
  {
    value: 'overdue',
    label: '연체 (1)',
    content: <p style={{ margin: 0 }}>결제 수단 확인 필요 1건</p>,
  },
];

const meta = {
  title: 'Data & Navigation/Tabs',
  component: Tabs,
  args: {
    ariaLabel: '결제 상태 필터',
    variant: 'underline',
    flush: false,
    orientation: 'horizontal',
    defaultValue: 'all',
    items: TAB_ITEMS,
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['underline', 'pill'],
    },
    orientation: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
    },
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Underline: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const paidTab = canvas.getByRole('tab', { name: '결제 완료 (9)' });
    await userEvent.click(paidTab);
    await expect(paidTab).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('결제가 정상 완료된 9건');
  },
};

export const Pill: Story = {
  args: {
    variant: 'pill',
  },
};

export const Flush: Story = {
  args: {
    flush: true,
  },
};

export const Vertical: Story = {
  args: {
    orientation: 'vertical',
  },
};
