import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from '@core/ui/input';
import { Select } from '@core/ui/select';
import { Textarea } from '@core/ui/textarea';
import { Field } from './Field';

const meta = {
  title: 'Forms/Field',
  component: Field,
  args: {
    label: '업무용 이메일',
    description: '회사 도메인 이메일 주소를 입력하세요.',
    required: true,
    disabled: false,
    error: undefined,
    children: <Input type="email" placeholder="hong@example.com" />,
  },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithInput: Story = {};

export const WithError: Story = {
  args: {
    error: '올바른 이메일 주소를 입력해 주세요.',
    children: <Input type="email" defaultValue="hong@" />,
  },
};

export const WithSelectAndTextarea: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 360 }}>
      <Field label="역할" description="초대 수락 직후 적용되는 기본 권한입니다.">
        <Select
          ariaLabel="역할"
          defaultValue="member"
          options={[
            { value: 'admin', label: '관리자' },
            { value: 'manager', label: '매니저' },
            { value: 'member', label: '일반 멤버' },
          ]}
        />
      </Field>
      <Field label="초대 메시지" description="선택 사항입니다.">
        <Textarea rows={3} placeholder="팀에 합류하신 것을 환영합니다." />
      </Field>
    </div>
  ),
};

export const Disabled: Story = {
  args: {
    disabled: true,
    children: <Input defaultValue="locked@example.com" />,
  },
};
