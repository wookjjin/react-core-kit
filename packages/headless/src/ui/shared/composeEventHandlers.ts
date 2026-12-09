'use client';

export interface ComposeEventHandlersOptions {
  /** Skip ourHandler if originalHandler called event.preventDefault(). Defaults to true. */
  checkForDefaultPrevented?: boolean;
}

/** Composes consumer and internal event handlers while respecting defaultPrevented. */
export function composeEventHandlers<E extends { defaultPrevented?: boolean }>(
  originalEventHandler?: (event: E) => void,
  ourEventHandler?: (event: E) => void,
  { checkForDefaultPrevented = true }: ComposeEventHandlersOptions = {},
): (event: E) => void {
  return (event: E) => {
    originalEventHandler?.(event);

    if (!checkForDefaultPrevented || !event.defaultPrevented) {
      ourEventHandler?.(event);
    }
  };
}
