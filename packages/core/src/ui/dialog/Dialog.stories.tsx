import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '@core/ui/button';
import { Field } from '@core/ui/field';
import { Input } from '@core/ui/input';
import { Dialog } from './Dialog';

const meta = {
  title: 'Overlays/Dialog',
  component: Dialog,
  args: {
    title: '새 멤버 초대',
    description: '초대할 멤버의 이름과 이메일을 입력하세요.',
    size: 'md',
    trigger: <Button variant="primary">모달 열기</Button>,
    children: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="이름" required>
          <Input placeholder="홍길동" />
        </Field>
        <Field label="이메일" required>
          <Input type="email" placeholder="hong@example.com" />
        </Field>
      </div>
    ),
    footer: (
      <>
        <Button variant="secondary">취소</Button>
        <Button variant="primary">초대 보내기</Button>
      </>
    ),
  },
  argTypes: {
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
    },
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
  args: {
    size: 'sm',
    title: '간단 확인',
    description: '선택한 작업을 계속 진행할까요?',
    children: <p style={{ margin: 0 }}>변경 사항이 즉시 적용됩니다.</p>,
  },
};

export const Large: Story = {
  args: {
    size: 'lg',
    title: '워크스페이스 정책 설정',
  },
};

export const OpenAndCloseInteraction: Story = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: '모달 열기' });

    await step('트리거 클릭으로 모달 열기', async () => {
      await userEvent.click(trigger);
      const dialog = await screen.findByRole('dialog', { name: '새 멤버 초대' });
      expect(dialog).toHaveAccessibleDescription('초대할 멤버의 이름과 이메일을 입력하세요.');
    });

    await step('폼 입력 후 Escape로 닫기 및 포커스 복원', async () => {
      const dialog = screen.getByRole('dialog', { name: '새 멤버 초대' });
      const nameInput = within(dialog).getByRole('textbox', { name: /이름/ });
      await userEvent.type(nameInput, '김서연');
      expect(nameInput).toHaveValue('김서연');

      await userEvent.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
    });
  },
};
