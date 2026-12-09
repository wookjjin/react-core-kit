import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '@core/ui/button';
import { CommandPalette } from './CommandPalette';

const COMMAND_ITEMS = [
  {
    id: 'users',
    label: '팀 멤버 관리',
    description: '/users 화면으로 이동',
    group: '페이지 이동',
    shortcut: 'G U',
    keywords: ['members', 'team'],
    onSelect: fn(),
  },
  {
    id: 'billing',
    label: '구독 및 청구',
    description: '/billing 화면으로 이동',
    group: '페이지 이동',
    shortcut: 'G B',
    keywords: ['invoice', 'plan'],
    onSelect: fn(),
  },
  {
    id: 'invite',
    label: '새 멤버 초대',
    description: '워크스페이스 초대 모달 열기',
    group: '빠른 작업',
    shortcut: 'C I',
    onSelect: fn(),
  },
];

const meta = {
  title: 'Overlays/CommandPalette',
  component: CommandPalette,
  args: {
    items: COMMAND_ITEMS,
    enableShortcut: true,
  },
  render: (args) => {
    function Demo() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <Button variant="secondary" onClick={() => setOpen(true)}>
            명령 팔레트 열기 (⌘K)
          </Button>
          <CommandPalette {...args} open={open} onOpenChange={setOpen} />
        </div>
      );
    }
    return <Demo />;
  },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const isolatedCommandItems = [
  {
    id: 'users',
    label: '팀 멤버 관리',
    description: '/users 화면으로 이동',
    group: '페이지 이동',
    shortcut: 'G U',
    keywords: ['members', 'team'],
    onSelect: fn(),
  },
  {
    id: 'billing',
    label: '구독 및 청구',
    description: '/billing 화면으로 이동',
    group: '페이지 이동',
    shortcut: 'G B',
    keywords: ['invoice', 'plan'],
    onSelect: fn(),
  },
];

export const SearchAndExecuteCommand: Story = {
  args: {
    items: isolatedCommandItems,
  },
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);
    const billingSpy = args.items[1]?.onSelect;

    await step('명령 팔레트 열기 및 키워드 필터링', async () => {
      await userEvent.click(canvas.getByRole('button', { name: '명령 팔레트 열기 (⌘K)' }));
      const searchInput = await screen.findByRole('combobox', { name: '빠른 명령 팔레트' });
      await userEvent.type(searchInput, '청구');

      await waitFor(() => {
        expect(screen.getByRole('option', { name: /구독 및 청구/ })).toBeInTheDocument();
        expect(screen.queryByRole('option', { name: /팀 멤버 관리/ })).not.toBeInTheDocument();
      });
    });

    await step('항목 선택 시 onSelect 실행 및 팔레트 닫힘', async () => {
      await userEvent.click(screen.getByRole('option', { name: /구독 및 청구/ }));

      await waitFor(() => {
        expect(billingSpy).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  },
};
