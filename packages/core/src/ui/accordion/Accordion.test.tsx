import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Accordion } from './Accordion';

const ITEMS = [
  {
    value: 'roles',
    title: '역할별 권한 범위',
    description: 'Admin · Manager · Member 정책',
    content: '관리자는 결제와 멤버 정지를 포함해 모든 설정을 제어합니다.',
  },
  {
    value: 'audit',
    title: '감사 로그 보관',
    content: '최근 90일간의 권한 변경 이력을 자동으로 기록합니다.',
  },
];

describe('Accordion (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('expands and collapses items on click', () => {
    render(<Accordion items={ITEMS} defaultValue="roles" />);

    const rolesBtn = screen.getByRole('button', { name: /역할별 권한 범위/ });
    const auditBtn = screen.getByRole('button', { name: /감사 로그 보관/ });

    expect(rolesBtn).toHaveAttribute('aria-expanded', 'true');
    expect(auditBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(auditBtn);
    expect(rolesBtn).toHaveAttribute('aria-expanded', 'false');
    expect(auditBtn).toHaveAttribute('aria-expanded', 'true');
  });
});
