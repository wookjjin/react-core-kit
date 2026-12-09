import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './Alert';

const meta = {
  title: 'Feedback & Display/Alert',
  component: Alert,
  args: {
    variant: 'info',
    title: '안내',
    flush: false,
    children: '변경된 역할 권한은 다음 요청부터 즉시 반영됩니다.',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['info', 'success', 'warning', 'danger'],
    },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Alert variant="info" title="안내">
        워크스페이스 기본 설정이 업데이트되었습니다.
      </Alert>
      <Alert variant="success" title="완료">
        새 멤버 3명이 정상적으로 초대되었습니다.
      </Alert>
      <Alert variant="warning" title="주의">
        무료 체험 기간이 3일 남았습니다.
      </Alert>
      <Alert variant="danger" title="오류">
        요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요.
      </Alert>
    </div>
  ),
};

export const Info: Story = {
  args: { variant: 'info' },
};

export const Success: Story = {
  args: { variant: 'success', title: '저장 완료' },
};

export const Warning: Story = {
  args: { variant: 'warning', title: '결제 확인 필요' },
};

export const Danger: Story = {
  args: { variant: 'danger', title: '불러오기 실패' },
};

export const FlushBanner: Story = {
  args: {
    variant: 'danger',
    flush: true,
    title: undefined,
    children: '서버 연결이 원활하지 않습니다. 다시 시도해 주세요.',
  },
};
