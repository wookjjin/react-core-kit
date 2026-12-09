import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stepper } from './Stepper';

const ONBOARDING_STEPS = [
  { id: 'plan', title: '요금제 선택', description: 'Pro 또는 Enterprise' },
  { id: 'payment', title: '결제 정보 입력', description: '청구 담당자 확인' },
  { id: 'confirm', title: '설정 완료', description: '워크스페이스 활성화' },
];

const meta = {
  title: 'Data & Navigation/Stepper',
  component: Stepper,
  args: {
    steps: ONBOARDING_STEPS,
    currentStep: 1,
    orientation: 'horizontal',
  },
  argTypes: {
    orientation: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
    },
    currentStep: {
      control: { type: 'number', min: 0, max: 3 },
    },
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = {
  args: {
    orientation: 'vertical',
    currentStep: 2,
  },
};
