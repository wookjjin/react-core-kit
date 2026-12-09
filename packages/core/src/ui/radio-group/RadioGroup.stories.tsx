import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioGroup } from './RadioGroup';

const ROLE_OPTIONS = [
  { value: 'member', label: '일반 멤버', description: '할당된 프로젝트 조회 및 참여' },
  { value: 'manager', label: '매니저', description: '팀 멤버 초대 및 권한 변경 가능' },
  { value: 'admin', label: '관리자', description: '결제·멤버·워크스페이스 설정 전체 제어' },
] as const;

const meta = {
  title: 'Forms/RadioGroup',
  component: RadioGroup,
  args: {
    ariaLabel: '초대 역할',
    defaultValue: 'member',
    orientation: 'vertical',
    disabled: false,
    invalid: false,
    options: ROLE_OPTIONS,
  },
  argTypes: {
    orientation: {
      control: 'inline-radio',
      options: ['vertical', 'horizontal'],
    },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vertical: Story = {};

export const Horizontal: Story = {
  args: {
    orientation: 'horizontal',
  },
};

export const WithDisabledOption: Story = {
  args: {
    options: [
      { value: 'member', label: '일반 멤버' },
      { value: 'manager', label: '매니저 (상위 플랜 전용)', disabled: true },
      { value: 'admin', label: '관리자' },
    ],
  },
};

export const Invalid: Story = {
  args: {
    invalid: true,
  },
};
