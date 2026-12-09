import type { Meta, StoryObj } from '@storybook/react-vite';
import { Separator } from './Separator';

const meta = {
  title: 'Layout & Dividers/Separator',
  component: Separator,
  args: {
    orientation: 'horizontal',
    decorative: false,
  },
  argTypes: {
    orientation: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
    },
  },
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const WithLabel: Story = {
  args: {
    label: '고급 보안 설정',
  },
};

export const VerticalToolbar: Story = {
  render: () => (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, height: 28 }}>
      <span>기간 필터</span>
      <Separator orientation="vertical" />
      <span>검색</span>
    </div>
  ),
};
