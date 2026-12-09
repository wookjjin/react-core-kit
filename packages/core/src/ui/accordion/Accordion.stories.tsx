import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Accordion } from './Accordion';

const POLICY_ITEMS = [
  {
    value: 'access',
    title: '접근 제어 및 SSO',
    description: 'SAML 2.0 및 도메인 강제 인증',
    content: '워크스페이스 소유자는 모든 멤버에게 2단계 인증과 SSO 로그인을 필수 적용할 수 있습니다.',
  },
  {
    value: 'billing',
    title: '청구서 발행 및 세금계산서',
    description: '매월 1일 자동 발행 · 부가세 포함',
    content: '등록된 청구 이메일로 인보이스 PDF가 자동 발송되며 연체 시 7일간 유예 기간이 부여됩니다.',
  },
  {
    value: 'retention',
    title: '감사 로그 보존 정책',
    description: 'Enterprise 전용 확장 옵션',
    content: '기본 90일 보존되며 Enterprise 요금제에서는 최대 365일까지 내보낼 수 있습니다.',
    disabled: true,
  },
];

const meta = {
  title: 'Data & Navigation/Accordion',
  component: Accordion,
  args: {
    items: POLICY_ITEMS,
    type: 'single',
    collapsible: true,
    variant: 'bordered',
    defaultValue: 'access',
    onValueChange: fn(),
  },
  argTypes: {
    type: {
      control: 'inline-radio',
      options: ['single', 'multiple'],
    },
    variant: {
      control: 'inline-radio',
      options: ['bordered', 'flush'],
    },
  },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BorderedSingle: Story = {};

export const MultipleFlush: Story = {
  args: {
    type: 'multiple',
    variant: 'flush',
    defaultValue: ['access', 'billing'],
  },
};
