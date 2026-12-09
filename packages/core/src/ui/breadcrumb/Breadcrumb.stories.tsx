import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumb } from './Breadcrumb';

const meta = {
  title: 'Data & Navigation/Breadcrumb',
  component: Breadcrumb,
  args: {
    items: [
      { label: '홈', href: '#home' },
      { label: '청구·결제', href: '#billing' },
      { label: '인보이스 #INV-2026-12' },
    ],
  },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TwoLevel: Story = {
  args: {
    items: [
      { label: '멤버 디렉토리', href: '#users' },
      { label: '김민준' },
    ],
  },
};
