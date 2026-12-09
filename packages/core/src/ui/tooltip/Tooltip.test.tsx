'use client';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from '@core/ui/badge';
import { Tooltip } from './Tooltip';

describe('core/ui/tooltip', () => {
  it('shows tooltip content on hover over Badge child and hides on mouse leave', () => {
    render(
      <Tooltip content="현재 워크스페이스에 정상 접근 중입니다." delayDuration={0} disablePortal>
        <Badge variant="success">활성</Badge>
      </Tooltip>,
    );

    const badge = screen.getByText('활성');
    fireEvent.mouseEnter(badge);

    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent('현재 워크스페이스에 정상 접근 중입니다.');
    expect(badge).toHaveAttribute('aria-describedby', tip.id);

    fireEvent.mouseLeave(badge);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
