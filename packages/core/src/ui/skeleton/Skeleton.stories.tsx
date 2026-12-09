import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from './Skeleton';

const meta = {
  title: 'Feedback & Display/Skeleton',
  component: Skeleton,
  args: {
    variant: 'text',
    lines: 3,
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['text', 'rect', 'circle'],
    },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextLines: Story = {};

export const Rect: Story = {
  args: {
    variant: 'rect',
    width: 180,
    height: 44,
    lines: 1,
  },
};

export const Circle: Story = {
  args: {
    variant: 'circle',
    width: 40,
    height: 40,
    lines: 1,
  },
};

export const TableRowCard: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: 360 }}>
      <Skeleton variant="circle" width={36} height={36} />
      <div style={{ flex: 1 }}>
        <Skeleton variant="text" lines={2} />
      </div>
    </div>
  ),
};
