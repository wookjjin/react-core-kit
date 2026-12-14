'use client';

import { createRef, useRef, useState } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Portal } from './Portal';
import { Slot } from './Slot';
import { composeEventHandlers } from './composeEventHandlers';
import { createStrictContext } from './createStrictContext';
import { useDismissableLayer } from './useDismissableLayer';
import { computeFloatingPosition, useFloatingPosition } from './useFloatingPosition';
import { useFocusTrap } from './useFocusTrap';

describe('headless/ui/shared', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  it('Slot merges className, style, refs, and event handlers while respecting defaultPrevented', async () => {
    const user = userEvent.setup();
    const slotRef = createRef<HTMLElement>();
    const childRef = createRef<HTMLButtonElement>();
    const parentClick = vi.fn();

    render(
      <Slot
        ref={slotRef}
        className="parent-cls"
        style={{ color: 'red', padding: 4 }}
        onClick={parentClick}
      >
        <button
          ref={childRef}
          className="child-cls"
          style={{ color: 'blue' }}
          onClick={(e) => {
            e.preventDefault();
          }}
        >
          Click
        </button>
      </Slot>,
    );

    const button = screen.getByRole('button', { name: 'Click' });
    expect(button).toHaveClass('parent-cls', 'child-cls');
    expect(button).toHaveStyle({ color: 'rgb(0, 0, 255)', padding: '4px' });
    expect(slotRef.current).toBe(button);
    expect(childRef.current).toBe(button);

    await user.click(button);
    expect(parentClick).not.toHaveBeenCalled();
  });

  it('composeEventHandlers executes internal handler unless defaultPrevented', () => {
    const ourHandler = vi.fn();
    const composed = composeEventHandlers<{ defaultPrevented: boolean }>(
      (e) => {
        e.defaultPrevented = true;
      },
      ourHandler,
    );

    composed({ defaultPrevented: false });
    expect(ourHandler).not.toHaveBeenCalled();
  });

  it('Portal renders into target container and renders inline when disabled', () => {
    const target = document.createElement('div');
    target.setAttribute('data-testid', 'portal-target');
    document.body.appendChild(target);

    const { rerender } = render(
      <div data-testid="host">
        <Portal container={target}>
          <span>Portaled</span>
        </Portal>
      </div>,
    );

    expect(target).toHaveTextContent('Portaled');
    expect(screen.getByTestId('host')).not.toHaveTextContent('Portaled');

    rerender(
      <div data-testid="host">
        <Portal container={target} disabled>
          <span>Inline</span>
        </Portal>
      </div>,
    );

    expect(screen.getByTestId('host')).toHaveTextContent('Inline');
    target.remove();
  });

  it('useDismissableLayer dismisses on outside click and Escape', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    function LayerExample() {
      const ref = useRef<HTMLDivElement | null>(null);
      useDismissableLayer({ enabled: true, containerRef: ref, onDismiss });
      return (
        <div>
          <div ref={ref} data-testid="inside">
            Inside
          </div>
          <button type="button">Outside</button>
        </div>
      );
    }

    render(<LayerExample />);

    await user.click(screen.getByTestId('inside'));
    expect(onDismiss).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it('useDismissableLayer only dismisses the topmost active layer in nested overlays', async () => {
    const user = userEvent.setup();

    function NestedLayers() {
      const [outerOpen, setOuterOpen] = useState(true);
      const [innerOpen, setInnerOpen] = useState(true);
      const outerRef = useRef<HTMLDivElement | null>(null);
      const innerRef = useRef<HTMLDivElement | null>(null);

      useDismissableLayer({
        enabled: outerOpen,
        containerRef: outerRef,
        onDismiss: () => setOuterOpen(false),
      });
      useDismissableLayer({
        enabled: innerOpen,
        containerRef: innerRef,
        onDismiss: () => setInnerOpen(false),
      });

      return (
        <div>
          {outerOpen && (
            <div ref={outerRef} data-testid="outer">
              Outer
              {innerOpen && (
                <div ref={innerRef} data-testid="inner">
                  Inner
                </div>
              )}
            </div>
          )}
          <button type="button">Outside</button>
        </div>
      );
    }

    render(<NestedLayers />);
    expect(screen.getByTestId('outer')).toBeInTheDocument();
    expect(screen.getByTestId('inner')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('inner')).not.toBeInTheDocument();
    expect(screen.getByTestId('outer')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByTestId('outer')).not.toBeInTheDocument();
  });

  it('useFocusTrap cycles Tab within container and restores previous focus on close', async () => {
    const user = userEvent.setup();

    function TrapExample() {
      const [open, setOpen] = useState(false);
      const trapRef = useRef<HTMLDivElement | null>(null);
      useFocusTrap({ active: open, containerRef: trapRef });

      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          {open && (
            <div ref={trapRef}>
              <button type="button">First</button>
              <button type="button" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
          )}
        </div>
      );
    }

    render(<TrapExample />);
    const openBtn = screen.getByRole('button', { name: 'Open' });
    openBtn.focus();
    await user.click(openBtn);

    const firstBtn = screen.getByRole('button', { name: 'First' });
    const closeBtn = screen.getByRole('button', { name: 'Close' });
    expect(firstBtn).toHaveFocus();

    await user.tab();
    expect(closeBtn).toHaveFocus();

    await user.tab();
    expect(firstBtn).toHaveFocus();

    await user.tab({ shift: true });
    expect(closeBtn).toHaveFocus();

    await user.click(closeBtn);
    expect(openBtn).toHaveFocus();
  });

  it('useFocusTrap skips hidden/inert elements and respects initialFocusRef', async () => {
    const user = userEvent.setup();

    function VisibilityTrapExample() {
      const trapRef = useRef<HTMLDivElement | null>(null);
      const preferredRef = useRef<HTMLButtonElement | null>(null);
      useFocusTrap({
        active: true,
        containerRef: trapRef,
        initialFocusRef: preferredRef,
      });

      return (
        <div ref={trapRef}>
          <button type="button" hidden>
            Hidden Attr
          </button>
          <button type="button" style={{ display: 'none' }}>
            Display None
          </button>
          <button type="button" style={{ visibility: 'hidden' }}>
            Visibility Hidden
          </button>
          <div aria-hidden="true">
            <button type="button">Ancestor Aria Hidden</button>
          </div>
          <div inert>
            <button type="button">Inert Child</button>
          </div>
          <button type="button">Visible First</button>
          <button type="button" ref={preferredRef}>
            Preferred Second
          </button>
        </div>
      );
    }

    render(<VisibilityTrapExample />);

    const visibleFirst = screen.getByRole('button', { name: 'Visible First' });
    const preferredSecond = screen.getByRole('button', { name: 'Preferred Second' });

    expect(preferredSecond).toHaveFocus();

    await user.tab();
    expect(visibleFirst).toHaveFocus();

    await user.tab();
    expect(preferredSecond).toHaveFocus();
  });

  it('createStrictContext throws helpful error outside Provider', () => {
    const [, useStrict] = createStrictContext<{ id: string }>('DemoContext');

    function BrokenConsumer() {
      useStrict('DemoConsumer');
      return null;
    }

    expect(() => render(<BrokenConsumer />)).toThrow(
      '<DemoConsumer> must be rendered inside <DemoContext>.',
    );
  });

  it('computeFloatingPosition flips vertically, aligns horizontally, clamps to viewport, and matches anchor width', () => {
    const anchorNearBottom = {
      top: 520,
      bottom: 560,
      left: 760,
      right: 840,
      width: 80,
      height: 40,
    } as DOMRect;

    const flippedTop = computeFloatingPosition({
      anchorRect: anchorNearBottom,
      contentWidth: 200,
      contentHeight: 140,
      viewportWidth: 860,
      viewportHeight: 600,
      side: 'bottom',
      align: 'end',
      sideOffset: 8,
    });

    expect(flippedTop).toEqual({
      top: 372,
      left: 640,
      side: 'top',
      minWidth: undefined,
    });

    const anchorNearTop = {
      top: 12,
      bottom: 44,
      left: 20,
      right: 120,
      width: 100,
      height: 32,
    } as DOMRect;

    const flippedBottomCentered = computeFloatingPosition({
      anchorRect: anchorNearTop,
      contentWidth: 200,
      contentHeight: 120,
      viewportWidth: 800,
      viewportHeight: 600,
      side: 'top',
      align: 'center',
      sideOffset: 6,
    });

    // Centered left would be 20 + 50 - 100 = -30 -> clamped to viewportPadding (8)
    expect(flippedBottomCentered).toEqual({
      top: 50,
      left: 8,
      side: 'bottom',
      minWidth: undefined,
    });

    const matchedWidth = computeFloatingPosition({
      anchorRect: anchorNearTop,
      contentWidth: 60,
      contentHeight: 80,
      viewportWidth: 800,
      viewportHeight: 600,
      side: 'bottom',
      align: 'start',
      sideOffset: 4,
      matchAnchorWidth: true,
    });

    expect(matchedWidth).toEqual({
      top: 48,
      left: 20,
      side: 'bottom',
      minWidth: 100,
    });
  });

  it('useFloatingPosition updates coordinates via ResizeObserver and window resize', () => {
    let resizeCallback: ResizeObserverCallback | null = null;
    const observeSpy = vi.fn();
    const disconnectSpy = vi.fn();

    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        resizeCallback = cb;
      }
      observe = observeSpy;
      unobserve = vi.fn();
      disconnect = disconnectSpy;
    }

    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    let anchorTop = 100;
    function FloatingDemo() {
      const anchorRef = useRef<HTMLButtonElement | null>(null);
      const contentRef = useRef<HTMLDivElement | null>(null);
      const floating = useFloatingPosition({
        enabled: true,
        anchorRef,
        contentRef,
        side: 'bottom',
        align: 'start',
        sideOffset: 6,
      });

      return (
        <div>
          <button
            ref={(el) => {
              anchorRef.current = el;
              if (el) {
                el.getBoundingClientRect = () =>
                  ({
                    top: anchorTop,
                    bottom: anchorTop + 34,
                    left: 40,
                    right: 160,
                    width: 120,
                    height: 34,
                  }) as DOMRect;
              }
            }}
            type="button"
          >
            Anchor
          </button>
          <div ref={contentRef} data-testid="floating-box" style={floating.style}>
            Content
          </div>
        </div>
      );
    }

    const { unmount } = render(<FloatingDemo />);
    const box = screen.getByTestId('floating-box');
    expect(box).toHaveStyle({ position: 'fixed', top: '140px', left: '40px' });
    expect(observeSpy).toHaveBeenCalledTimes(2);

    anchorTop = 220;
    act(() => {
      resizeCallback?.([], {} as ResizeObserver);
    });
    expect(box).toHaveStyle({ top: '260px', left: '40px' });

    unmount();
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });
});
