import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '@core/ui/button';
import { AlertDialog } from './AlertDialog';

const meta = {
  title: 'Overlays/AlertDialog',
  component: AlertDialog,
  args: {
    title: '멤버 계정을 정지할까요?',
    description: '정지된 멤버는 다시 활성화하기 전까지 콘솔에 로그인할 수 없습니다.',
    cancelLabel: '취소',
    confirmLabel: '계정 정지',
    variant: 'danger',
    size: 'sm',
    trigger: <Button variant="danger">계정 정지</Button>,
    onConfirm: fn(),
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['danger', 'primary'],
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
    },
  },
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Destructive: Story = {};

export const PrimaryConfirmation: Story = {
  args: {
    variant: 'primary',
    title: '연간 결제로 전환할까요?',
    description: '즉시 20% 연간 할인이 다음 청구 주기부터 적용됩니다.',
    confirmLabel: '전환하기',
    trigger: <Button variant="primary">플랜 전환</Button>,
  },
};

export const FocusCancelAndConfirm: Story = {
  args: {
    onConfirm: fn(),
  },
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: '계정 정지' });

    await step('AlertDialog 열기 및 취소 버튼 초기 포커스 확인', async () => {
      await userEvent.click(trigger);
      const alertDialog = await screen.findByRole('alertdialog', {
        name: '멤버 계정을 정지할까요?',
      });
      const cancelBtn = within(alertDialog).getByRole('button', { name: '취소' });
      await waitFor(() => {
        expect(cancelBtn).toHaveFocus();
      });
    });

    await step('확인 버튼 클릭 시 onConfirm 호출 및 닫힘 확인', async () => {
      const alertDialog = screen.getByRole('alertdialog', {
        name: '멤버 계정을 정지할까요?',
      });
      const confirmBtn = within(alertDialog).getByRole('button', { name: '계정 정지' });
      await userEvent.click(confirmBtn);

      await waitFor(() => {
        expect(args.onConfirm).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });
    });
  },
};
