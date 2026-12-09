import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

const meta = {
  title: 'Feedback & Display/Badge',
  component: Badge,
  args: {
    variant: 'neutral',
    children: '대기',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['neutral', 'success', 'warning', 'danger'],
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
      <Badge variant="neutral">기본</Badge>
      <Badge variant="success">활성</Badge>
      <Badge variant="warning">초대됨</Badge>
      <Badge variant="danger">정지</Badge>
    </div>
  ),
};

export const Neutral: Story = {
  args: { variant: 'neutral', children: '기본' },
};

export const Success: Story = {
  args: { variant: 'success', children: '활성' },
};

export const Warning: Story = {
  args: { variant: 'warning', children: '초대됨' },
};

export const Danger: Story = {
  args: { variant: 'danger', children: '정지' },
};
