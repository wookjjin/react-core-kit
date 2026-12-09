import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from './Avatar';

const SAMPLE_SVG_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2563eb"/><circle cx="32" cy="24" r="11" fill="#ffffff"/><path d="M14 54c3-10 11-15 18-15s15 5 18 15" fill="#ffffff"/></svg>',
  );

const meta = {
  title: 'Data & Navigation/Avatar',
  component: Avatar,
  args: {
    name: '김민준',
    size: 'md',
  },
  argTypes: {
    size: {
      control: 'inline-radio',
      options: ['xs', 'sm', 'md', 'lg'],
    },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};

export const WithImage: Story = {
  args: {
    name: 'Alice Kim',
    src: SAMPLE_SVG_AVATAR,
  },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Avatar name="Minjun Kim" size="xs" />
      <Avatar name="Seoyeon Park" size="sm" />
      <Avatar name="Jihoon Lee" size="md" />
      <Avatar name="Subin Choi" size="lg" />
    </div>
  ),
};
