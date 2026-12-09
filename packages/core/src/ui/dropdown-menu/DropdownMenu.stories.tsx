import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Button } from '@core/ui/button';
import { DropdownMenu } from './DropdownMenu';

const meta = {
  title: 'Overlays/DropdownMenu',
  component: DropdownMenu,
  args: {
    align: 'start',
    side: 'bottom',
    ariaLabel: '멤버 작업',
    items: [
      { id: 'copy', label: '이메일 복사', onSelect: fn() },
      { id: 'promote', label: '관리자로 전환', onSelect: fn() },
      { id: 'resend', label: '초대 메일 재전송 (비활성)', disabled: true, onSelect: fn() },
      { id: 'remove', label: '권한 해제', danger: true, separatorBefore: true, onSelect: fn() },
    ],
  },
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultRowActions: Story = {};

export const CustomTrigger: Story = {
  args: {
    trigger: <Button variant="secondary">작업 메뉴</Button>,
  },
};
