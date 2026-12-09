import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Alert } from './Alert';

describe('core/ui/alert', () => {
  it('renders semantic role, variant, flush attribute, and title/body', () => {
    const { rerender } = render(
      <Alert variant="danger" flush title="불러오기 실패">
        네트워크 오류가 발생했습니다.
      </Alert>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('data-variant', 'danger');
    expect(alert).toHaveAttribute('data-flush', '');
    expect(alert).toHaveTextContent('불러오기 실패');
    expect(alert).toHaveTextContent('네트워크 오류가 발생했습니다.');

    rerender(<Alert variant="info">안내 메시지입니다.</Alert>);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('data-variant', 'info');
    expect(status).not.toHaveAttribute('data-flush');
  });
});
