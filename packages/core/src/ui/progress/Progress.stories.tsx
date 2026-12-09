import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress } from './Progress';

const meta = {
  title: 'Feedback & Status/Progress',
  component: Progress,
  args: {
    label: '워크스페이스 좌석 사용률',
    value: 14,
    max: 20,
    valueText: '14 / 20석 (70%)',
    variant: 'primary',
    size: 'md',
    indeterminate: false,
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['primary', 'success', 'warning', 'danger'],
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
    },
  },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WarningQuota: Story = {
  args: {
    label: 'API 월간 호출량',
    value: 88,
    max: 100,
    valueText: '88%',
    variant: 'warning',
  },
};

export const Indeterminate: Story = {
  args: {
    label: '백업 내보내기 진행 중',
    valueText: undefined,
    indeterminate: true,
  },
};
