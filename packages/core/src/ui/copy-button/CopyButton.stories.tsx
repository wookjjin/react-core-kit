import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { CopyButton } from './CopyButton';

const meta = {
  title: 'Actions/CopyButton',
  component: CopyButton,
  args: {
    value: 'sk_live_core_9f8e7d6c5b4a',
    label: 'API 키 복사',
    copiedLabel: '복사됨',
    showLabel: true,
    variant: 'secondary',
    size: 'sm',
    onCopied: fn(),
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['ghost', 'secondary'],
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
    },
  },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithLabel: Story = {};

export const IconOnly: Story = {
  args: {
    showLabel: false,
    variant: 'ghost',
  },
};
