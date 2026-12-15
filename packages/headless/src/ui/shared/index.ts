'use client';

export { assignRef, composeRefs } from './composeRefs';

export { composeEventHandlers } from './composeEventHandlers';
export type { ComposeEventHandlersOptions } from './composeEventHandlers';

export { createStrictContext } from './createStrictContext';

export { useControllableState } from './useControllableState';
export type { UseControllableStateParams } from './useControllableState';

export { useDismissableLayer } from './useDismissableLayer';
export type { UseDismissableLayerOptions } from './useDismissableLayer';

export { useFocusTrap } from './useFocusTrap';
export type { UseFocusTrapOptions } from './useFocusTrap';

export { Slot } from './Slot';
export type { SlotProps } from './Slot';

export { Portal } from './Portal';
export type { PortalProps } from './Portal';

export { computeFloatingPosition, useFloatingPosition } from './useFloatingPosition';
export type {
  ComputeFloatingPositionParams,
  FloatingAlign,
  FloatingCoords,
  FloatingSide,
  UseFloatingPositionOptions,
  UseFloatingPositionReturn,
} from './useFloatingPosition';

export { useVirtualList } from './useVirtualList';
export type {
  UseVirtualListOptions,
  UseVirtualListReturn,
  VirtualItem,
} from './useVirtualList';
