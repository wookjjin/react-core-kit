import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Stepper } from './Stepper';

const STEPS = [
  { id: 'org', title: '워크스페이스 정보', description: '기본 도메인 설정' },
  { id: 'billing', title: '결제 수단 등록', description: '카드 또는 계좌' },
  { id: 'invite', title: '팀원 초대', description: '권한 배정' },
];

describe('Stepper (core RSC)', () => {
  afterEach(() => {
    cleanup();
  });

  it('marks current step with aria-current="step" and tracks complete/upcoming states', () => {
    render(<Stepper steps={STEPS} currentStep={1} />);

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveAttribute('data-status', 'complete');
    expect(items[1]).toHaveAttribute('data-status', 'current');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[2]).toHaveAttribute('data-status', 'upcoming');
  });
});
