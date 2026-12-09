import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from './Input';

const meta = {
  title: 'Forms/Input',
  component: Input,
  args: {
    placeholder: 'hong@example.com',
    size: 'md',
    invalid: false,
    disabled: false,
    'aria-label': '이메일 입력',
  },
  argTypes: {
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
    },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
  args: {
    size: 'sm',
    placeholder: '빠른 검색',
  },
};

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: 'invalid-email',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: 'readonly@example.com',
  },
};
