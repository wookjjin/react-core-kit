import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { Field } from '@core/ui/field';
import { DatePicker, DateRangePicker } from './DatePicker';

const meta = {
  title: 'Forms/DatePicker',
  component: DatePicker,
  args: {
    placeholder: '날짜 선택',
    defaultValue: '2026-12-08',
    clearable: true,
    disabled: false,
    onValueChange: fn(),
  },
  render: (args) => (
    <div style={{ maxWidth: 260 }}>
      <Field label="결제 기준일">
        <DatePicker {...args} />
      </Field>
    </div>
  ),
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleDate: Story = {};

export const RangePicker: Story = {
  render: () => (
    <div style={{ maxWidth: 300 }}>
      <Field label="청구 기간 조회">
        <DateRangePicker
          defaultValue={{ start: '2026-12-01', end: '2026-12-15' }}
          onValueChange={fn()}
        />
      </Field>
    </div>
  ),
};

export const RangeWithPresets: Story = {
  render: () => (
    <div style={{ maxWidth: 300 }}>
      <Field label="청구 기간 프리셋">
        <DateRangePicker
          defaultValue={{ start: '2026-12-09', end: '2026-12-15' }}
          presets={[
            {
              id: 'last-7d',
              label: '최근 7일',
              range: { start: '2026-12-09', end: '2026-12-15' },
            },
            {
              id: 'this-month',
              label: '이번 달',
              range: { start: '2026-12-01', end: '2026-12-31' },
            },
          ]}
          onValueChange={fn()}
        />
      </Field>
    </div>
  ),
};

export const SelectAndClearDate: Story = {
  args: {
    defaultValue: '2026-12-08',
    clearable: true,
    onValueChange: fn(),
  },
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('캘린더 팝오버 열기 및 날짜 선택', async () => {
      const trigger = canvas.getByRole('button', { name: /결제 기준일/ });
      await userEvent.click(trigger);

      const grid = await screen.findByRole('grid');
      const dayBtn = within(grid).getByRole('button', { name: '2026-12-15' });
      await userEvent.click(dayBtn);

      await waitFor(() => {
        expect(trigger).toHaveTextContent('2026-12-15');
        expect(args.onValueChange).toHaveBeenLastCalledWith('2026-12-15');
      });
    });

    await step('초기화 버튼으로 날짜 비우기', async () => {
      const clearBtn = canvas.getByRole('button', { name: '날짜 초기화' });
      await userEvent.click(clearBtn);

      await waitFor(() => {
        const trigger = canvas.getByRole('button', { name: /결제 기준일/ });
        expect(trigger).toHaveTextContent('날짜 선택');
        expect(args.onValueChange).toHaveBeenLastCalledWith(null);
      });
    });
  },
};
