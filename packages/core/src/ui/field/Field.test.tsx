'use client';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from '@core/ui/input';
import { RadioGroup } from '@core/ui/radio-group';
import { Select } from '@core/ui/select';
import { Textarea } from '@core/ui/textarea';
import { Field } from './Field';

describe('core/ui/field', () => {
  it('connects label, description, and error to Input, Textarea, and Select automatically', () => {
    render(
      <div>
        <Field label="이름" required description="실명을 입력하세요." error="이름이 필요합니다.">
          <Input placeholder="홍길동" />
        </Field>
        <Field label="소개" error="소개가 너무 짧습니다.">
          <Textarea />
        </Field>
        <Field label="역할" error="역할을 선택하세요.">
          <Select
            ariaLabel="역할"
            options={[
              { value: 'member', label: '일반 멤버' },
              { value: 'admin', label: '관리자' },
            ]}
            defaultValue="member"
          />
        </Field>
      </div>,
    );

    const nameInput = screen.getByRole('textbox', { name: '이름' });
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAttribute('data-invalid', '');
    expect(nameInput).toHaveAccessibleDescription('실명을 입력하세요. 이름이 필요합니다.');

    const textarea = screen.getByRole('textbox', { name: '소개' });
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAccessibleDescription('소개가 너무 짧습니다.');

    const selectTrigger = screen.getByRole('combobox', { name: '역할' });
    expect(selectTrigger).toHaveAttribute('aria-invalid', 'true');
    expect(selectTrigger).toHaveAttribute('data-invalid', '');
    expect(selectTrigger).toHaveAccessibleDescription('역할을 선택하세요.');
  });

  it('connects span label to RadioGroup via aria-labelledby without label-for mismatch', () => {
    const { container } = render(
      <Field label="초대 역할" labelAs="span" description="기본 권한입니다.">
        <RadioGroup
          options={[
            { value: 'member', label: '일반 멤버' },
            { value: 'admin', label: '관리자' },
          ]}
          defaultValue="member"
        />
      </Field>,
    );

    const radiogroup = screen.getByRole('radiogroup', { name: '초대 역할' });
    expect(radiogroup).toHaveAccessibleDescription('기본 권한입니다.');
    expect(container.querySelector(`label[for="${radiogroup.id}"]`)).toBeNull();
  });
});
