import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { Field } from '@core/ui/field';
import { Combobox } from './Combobox';

const TEAM_OPTIONS = [
  { value: 'platform', label: 'Platform Engineering' },
  { value: 'product', label: 'Product Design' },
  { value: 'billing', label: 'Billing Operations' },
  { value: 'security', label: 'Trust & Security' },
  { value: 'growth', label: 'Enterprise Growth', disabled: true },
];

const meta = {
  title: 'Forms/Combobox',
  component: Combobox,
  args: {
    options: TEAM_OPTIONS,
    placeholder: '부서 또는 팀 검색...',
    emptyMessage: '일치하는 부서가 없습니다.',
    multiple: false,
    disabled: false,
    onValueChange: fn(),
  },
  render: (args) => (
    <div style={{ maxWidth: 340 }}>
      <Field label="소속 부서">
        <Combobox {...args} />
      </Field>
    </div>
  ),
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = {
  args: {
    defaultValue: 'platform',
  },
};

export const Multiple: Story = {
  args: {
    multiple: true,
    defaultValue: ['platform', 'security'],
    placeholder: '태그 추가 검색...',
  },
};

export const FilterAndSelectMultiple: Story = {
  args: {
    multiple: true,
    defaultValue: ['platform'],
    placeholder: '태그 추가 검색...',
    onValueChange: fn(),
  },
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');

    await step('검색어로 필터링 후 항목 추가 선택', async () => {
      await userEvent.click(input);
      await userEvent.type(input, 'Security');
      const option = await screen.findByRole('option', { name: 'Trust & Security' });
      await userEvent.click(option);

      await waitFor(() => {
        expect(
          canvas.getByRole('button', { name: 'Remove Trust & Security' }),
        ).toBeInTheDocument();
        expect(args.onValueChange).toHaveBeenLastCalledWith(['platform', 'security']);
      });
    });

    await step('칩 제거 버튼으로 기존 항목 해제', async () => {
      const removePlatformBtn = canvas.getByRole('button', {
        name: 'Remove Platform Engineering',
      });
      await userEvent.click(removePlatformBtn);

      await waitFor(() => {
        expect(
          canvas.queryByRole('button', { name: 'Remove Platform Engineering' }),
        ).not.toBeInTheDocument();
        expect(args.onValueChange).toHaveBeenLastCalledWith(['security']);
      });
    });
  },
};
