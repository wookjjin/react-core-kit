import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { Badge } from '@core/ui/badge';
import { Button } from '@core/ui/button';
import { Drawer } from './Drawer';

const meta = {
  title: 'Overlays/Drawer',
  component: Drawer,
  args: {
    side: 'right',
    size: 'md',
    title: '멤버 상세 정보',
    description: '계정 상태, 역할 및 최근 로그인 이력을 확인합니다.',
    trigger: <Button variant="secondary">상세 패널 열기</Button>,
    children: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>상태</span>
          <Badge variant="success">Active</Badge>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>이메일</span>
          <span>minjun@example.com</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>최근 접속</span>
          <span>2026-12-08 14:22</span>
        </div>
      </div>
    ),
    footer: <Button variant="secondary">닫기</Button>,
  },
  argTypes: {
    side: {
      control: 'inline-radio',
      options: ['right', 'left', 'top', 'bottom'],
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
    },
  },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const RightDetail: Story = {};

export const LeftNavigation: Story = {
  args: {
    side: 'left',
    size: 'sm',
    title: '필터 옵션',
  },
};

export const OpenAndDismissDrawer: Story = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: '상세 패널 열기' });

    await step('상세 패널 열기 및 내용 확인', async () => {
      await userEvent.click(trigger);
      const dialog = await screen.findByRole('dialog', { name: '멤버 상세 정보' });
      expect(within(dialog).getByText('minjun@example.com')).toBeInTheDocument();
    });

    await step('닫기 버튼 클릭으로 패널 닫기 및 포커스 복원', async () => {
      const dialog = screen.getByRole('dialog', { name: '멤버 상세 정보' });
      await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
    });
  },
};
