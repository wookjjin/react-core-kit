import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@core/ui/button';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'Feedback & Display/EmptyState',
  component: EmptyState,
  args: {
    title: '등록된 멤버가 없습니다.',
    description: '우측 상단의 멤버 초대 버튼을 눌러 팀원을 추가해 보세요.',
    compact: false,
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Compact: Story = {
  args: {
    compact: true,
    title: '조건에 해당하는 항목이 없습니다.',
    description: '다른 상태 탭을 선택해 확인하세요.',
  },
};

export const WithAction: Story = {
  args: {
    compact: true,
    title: '검색 결과가 없습니다.',
    description: '필터를 초기화하면 전체 목록을 다시 볼 수 있습니다.',
    action: (
      <Button variant="secondary" size="sm">
        필터 초기화
      </Button>
    ),
  },
};
