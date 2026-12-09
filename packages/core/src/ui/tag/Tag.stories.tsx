import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Tag } from './Tag';

const meta = {
  title: 'Feedback & Status/Tag',
  component: Tag,
  args: {
    label: '역할',
    children: '관리자',
    variant: 'primary',
    size: 'md',
    disabled: false,
    onRemove: fn(),
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['neutral', 'primary', 'success', 'warning', 'danger'],
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
    },
  },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FilterBar: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Tag label="검색" variant="neutral" onRemove={fn()}>
        minjun
      </Tag>
      <Tag label="역할" variant="primary" onRemove={fn()}>
        관리자
      </Tag>
      <Tag label="기간" variant="success" onRemove={fn()}>
        2026-12-01 ~ 2026-12-15
      </Tag>
    </div>
  ),
};
