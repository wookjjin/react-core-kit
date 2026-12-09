import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Slider } from './Slider';

const meta = {
  title: 'Forms/Slider',
  component: Slider,
  args: {
    label: '좌석 사용 경고 임계값',
    min: 50,
    max: 100,
    step: 5,
    defaultValue: 80,
    showMinMax: true,
    disabled: false,
    formatValue: (val: number) => `${val}%`,
    onValueChange: fn(),
  },
  render: (args) => (
    <div style={{ maxWidth: 340 }}>
      <Slider {...args} />
    </div>
  ),
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SeatCount: Story = {
  args: {
    label: '할당 좌석 수',
    min: 5,
    max: 100,
    step: 5,
    defaultValue: 25,
    formatValue: (val: number) => `${val}석`,
  },
};
