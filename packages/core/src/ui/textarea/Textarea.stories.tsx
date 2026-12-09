import type { Meta, StoryObj } from '@storybook/react-vite';
import { Textarea } from './Textarea';

const meta = {
  title: 'Forms/Textarea',
  component: Textarea,
  args: {
    placeholder: '초대 메일 본문에 함께 포함할 메시지를 입력하세요.',
    rows: 3,
    resize: 'vertical',
    invalid: false,
    disabled: false,
    'aria-label': '초대 메시지',
  },
  argTypes: {
    resize: {
      control: 'inline-radio',
      options: ['vertical', 'none', 'both'],
    },
  },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: '너무 짧음',
  },
};

export const NoResize: Story = {
  args: {
    resize: 'none',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: '수정할 수 없는 안내 문구입니다.',
  },
};
