import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pagination } from './Pagination';

const meta = {
  title: 'Data & Navigation/Pagination',
  component: Pagination,
  args: {
    defaultPage: 1,
    totalPages: 5,
    siblingCount: 1,
    boundaryCount: 1,
    flush: false,
    summary: '총 25명 · 1 / 5 페이지',
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithEllipsis: Story = {
  args: {
    defaultPage: 6,
    totalPages: 14,
    summary: '총 140건 · 6 / 14 페이지',
  },
};

export const FlushWithSummary: Story = {
  args: {
    flush: true,
    defaultPage: 3,
    totalPages: 10,
    summary: '총 50명 · 3 / 10 페이지',
  },
};
