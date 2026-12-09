import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '@core/ui/badge';
import { Button } from '@core/ui/button';
import { Tooltip } from './Tooltip';

const meta = {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  args: {
    content: '현재 워크스페이스에 정상 접근 중입니다.',
    side: 'top',
    align: 'center',
    delayDuration: 150,
    children: <Button variant="secondary">마우스를 올려보세요</Button>,
  },
  argTypes: {
    side: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
    },
    align: {
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
    },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <div style={{ paddingTop: 28, display: 'inline-block' }}>
      <Tooltip {...args} />
    </div>
  ),
};

export const OnBadge: Story = {
  args: {
    children: <Badge variant="success">활성</Badge>,
  },
  render: (args) => (
    <div style={{ paddingTop: 28, display: 'inline-block' }}>
      <Tooltip {...args} />
    </div>
  ),
};

export const BottomPlacement: Story = {
  args: {
    side: 'bottom',
    content: '아래 방향으로 배치된 툴팁입니다.',
  },
};
