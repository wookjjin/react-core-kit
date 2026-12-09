import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@core/ui/button';
import { Popover } from './Popover';

const meta = {
  title: 'Overlays/Popover',
  component: Popover,
  args: {
    title: '역할별 권한 안내',
    side: 'bottom',
    align: 'start',
    trigger: <Button variant="secondary">권한 안내</Button>,
    children: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span>관리자: 결제 및 전체 설정 제어</span>
        <span>매니저: 멤버 초대 및 권한 변경</span>
        <span>일반 멤버: 할당 프로젝트 참여</span>
      </div>
    ),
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
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AlignEnd: Story = {
  args: {
    align: 'end',
  },
  render: (args) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Popover {...args} />
    </div>
  ),
};
