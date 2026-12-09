import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Field } from '@core/ui/field';
import { FileUpload } from './FileUpload';

const meta = {
  title: 'Forms/FileUpload',
  component: FileUpload,
  args: {
    accept: '.csv,.xlsx',
    maxSize: 2 * 1024 * 1024,
    maxFiles: 3,
    multiple: true,
    onFilesChange: fn(),
    onReject: fn(),
  },
  render: (args) => (
    <div style={{ maxWidth: 440 }}>
      <Field label="멤버 일괄 초대 CSV">
        <FileUpload {...args} />
      </Field>
    </div>
  ),
} satisfies Meta<typeof FileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
