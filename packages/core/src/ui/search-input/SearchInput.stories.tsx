import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { SearchInput } from './SearchInput';

const meta = {
  title: 'Forms/SearchInput',
  component: SearchInput,
  args: {
    placeholder: '이름 또는 이메일로 검색',
    size: 'md',
    disabled: false,
    onValueChange: fn(),
    onClear: fn(),
  },
  argTypes: {
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
    },
  },
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithValue: Story = {
  args: {
    defaultValue: 'minjun@example.com',
  },
};

export const SmallToolbar: Story = {
  args: {
    size: 'sm',
    placeholder: '계정·청구서 검색',
  },
};
