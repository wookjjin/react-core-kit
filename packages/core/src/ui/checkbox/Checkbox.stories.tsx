import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from './Checkbox';

const meta = {
  title: 'Forms/Checkbox',
  component: Checkbox,
  args: {
    label: '초대 권한 및 보안 정책에 동의합니다',
    disabled: false,
    invalid: false,
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Checked: Story = {
  args: {
    defaultChecked: true,
  },
};

export const Indeterminate: Story = {
  args: {
    checked: 'indeterminate',
    label: '일부 항목 선택됨',
  },
};

export const WithDescription: Story = {
  args: {
    description: '체크 시 워크스페이스 감사 로그에 기록됩니다.',
  },
};

export const Invalid: Story = {
  args: {
    invalid: true,
    description: '필수 동의 항목입니다.',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultChecked: true,
  },
};
