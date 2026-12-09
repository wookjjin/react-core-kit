import type { Meta, StoryObj } from '@storybook/react-vite';
import { Select } from './Select';

const ROLE_OPTIONS = [
  { value: 'admin', label: '관리자' },
  { value: 'manager', label: '매니저' },
  { value: 'member', label: '일반 멤버' },
] as const;

const meta = {
  title: 'Overlays/Select',
  component: Select,
  args: {
    ariaLabel: '역할 선택',
    defaultValue: 'member',
    disabled: false,
    invalid: false,
    options: ROLE_OPTIONS,
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithDisabledOption: Story = {
  args: {
    options: [
      { value: 'admin', label: '관리자', disabled: true },
      { value: 'manager', label: '매니저' },
      { value: 'member', label: '일반 멤버' },
    ],
  },
};

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: undefined,
    placeholder: '역할을 선택하세요',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};
