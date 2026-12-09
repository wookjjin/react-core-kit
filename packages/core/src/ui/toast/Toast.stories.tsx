import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@core/ui/button';
import { ToastProvider, Toaster, useToast } from './Toast';

function ToastTriggers() {
  const { toast } = useToast();

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            variant: 'info',
            title: '이메일 복사 완료',
            description: 'hong@example.com을 클립보드에 복사했습니다.',
          })
        }
      >
        Info 토스트
      </Button>
      <Button
        variant="primary"
        onClick={() =>
          toast({
            variant: 'success',
            title: '권한이 변경되었습니다.',
            description: '김서연님의 권한을 관리자로 변경했습니다.',
          })
        }
      >
        Success 토스트
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            variant: 'warning',
            title: '결제 확인 필요',
            description: '등록된 카드의 유효기간을 확인하세요.',
          })
        }
      >
        Warning 토스트
      </Button>
      <Button
        variant="danger"
        onClick={() =>
          toast({
            variant: 'danger',
            title: '요청 실패',
            description: '네트워크 오류로 저장하지 못했습니다.',
            action: {
              label: '다시 시도',
              onClick: () => undefined,
            },
          })
        }
      >
        Danger 토스트
      </Button>
    </div>
  );
}

const meta = {
  title: 'Feedback & Display/Toast',
  component: Toaster,
  decorators: [
    (Story) => (
      <ToastProvider defaultDuration={4000} maxVisible={3}>
        <ToastTriggers />
        <Story />
      </ToastProvider>
    ),
  ],
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {};
