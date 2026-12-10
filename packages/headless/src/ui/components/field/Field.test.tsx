'use client';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Field, useOptionalFieldContext } from './Field';
import { useField } from './useField';

describe('headless/ui/field', () => {
  it('wires label, description, and error ARIA attributes when invalid and omits error when valid', () => {
    const { rerender } = render(
      <Field.Root required disabled={false} invalid={false}>
        <Field.Label>이메일</Field.Label>
        <Field.Control>
          <input type="email" />
        </Field.Control>
        <Field.Description>업무용 이메일을 입력하세요.</Field.Description>
        <Field.Error>이메일 형식이 올바르지 않습니다.</Field.Error>
      </Field.Root>,
    );

    const input = screen.getByRole('textbox', { name: '이메일' });
    const label = screen.getByText('이메일');
    const description = screen.getByText('업무용 이메일을 입력하세요.');

    expect(label).toHaveAttribute('for', input.id);
    expect(label).toHaveAttribute('data-required', '');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAccessibleDescription('업무용 이메일을 입력하세요.');
    expect(description).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    rerender(
      <Field.Root required disabled invalid>
        <Field.Label>이메일</Field.Label>
        <Field.Control>
          <input type="email" />
        </Field.Control>
        <Field.Description>업무용 이메일을 입력하세요.</Field.Description>
        <Field.Error>이메일 형식이 올바르지 않습니다.</Field.Error>
      </Field.Root>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('이메일 형식이 올바르지 않습니다.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('data-invalid', '');
    expect(input).toHaveAttribute('data-disabled', '');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('aria-describedby', `${description.id} ${alert.id}`);
  });

  it('supports forceMount on Field.Error and renders alert immediately', () => {
    render(
      <Field.Root invalid={false}>
        <Field.Label>닉네임</Field.Label>
        <Field.Control>
          <input type="text" />
        </Field.Control>
        <Field.Error forceMount>안내 문구</Field.Error>
      </Field.Root>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('안내 문구');
    expect(screen.getByRole('textbox', { name: '닉네임' })).toHaveAttribute('aria-describedby', alert.id);
  });

  it('returns null from useOptionalFieldContext outside Field.Root and context inside', () => {
    function ContextProbe() {
      const ctx = useOptionalFieldContext();
      return <span data-testid="probe">{ctx ? ctx.controlId : 'none'}</span>;
    }

    const { rerender } = render(<ContextProbe />);
    expect(screen.getByTestId('probe')).toHaveTextContent('none');

    rerender(
      <Field.Root id="custom-field">
        <ContextProbe />
      </Field.Root>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('custom-field');
  });

  it('throws strict context error when Field.Label is rendered outside Field.Root', () => {
    expect(() => render(<Field.Label>고아 라벨</Field.Label>)).toThrow(
      '<Field.Label> must be rendered inside <Field.Root>.',
    );
  });

  it('useField hook builds consistent IDs and ARIA getters', () => {
    function HookField() {
      const field = useField({
        id: 'hook-name',
        invalid: true,
        required: true,
        hasDescription: true,
      });

      const { htmlFor, ...labelProps } = field.getLabelProps();

      return (
        <div>
          <label htmlFor={htmlFor} {...labelProps}>
            이름
          </label>
          <input {...field.getControlProps()} />
          <p {...field.getDescriptionProps()}>실명을 입력하세요.</p>
          <p {...field.getErrorProps()}>필수 입력입니다.</p>
        </div>
      );
    }

    render(<HookField />);
    const input = screen.getByRole('textbox', { name: '이름' });
    expect(input).toHaveAttribute('id', 'hook-name');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAttribute(
      'aria-describedby',
      'hook-name-description hook-name-error',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('필수 입력입니다.');
  });
});
