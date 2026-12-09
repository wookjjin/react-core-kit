'use client';

import { cloneElement, isValidElement } from 'react';
import type { HTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import { composeEventHandlers } from './composeEventHandlers';
import { composeRefs } from './composeRefs';

export interface SlotProps extends HTMLAttributes<HTMLElement> {
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
}

type AnyPropsRecord = Record<string, unknown>;

function mergeProps(slotProps: AnyPropsRecord, childProps: AnyPropsRecord): AnyPropsRecord {
  const merged: AnyPropsRecord = { ...childProps };

  for (const propName of Object.keys(slotProps)) {
    const slotValue = slotProps[propName];
    const childValue = childProps[propName];

    const isEventHandler = /^on[A-Z]/.test(propName);
    if (isEventHandler && typeof slotValue === 'function' && typeof childValue === 'function') {
      merged[propName] = composeEventHandlers(
        childValue as (event: { defaultPrevented?: boolean }) => void,
        slotValue as (event: { defaultPrevented?: boolean }) => void,
      );
    } else if (propName === 'style' && slotValue && childValue) {
      merged[propName] = {
        ...(slotValue as Record<string, unknown>),
        ...(childValue as Record<string, unknown>),
      };
    } else if (propName === 'className') {
      merged[propName] = [slotValue, childValue].filter(Boolean).join(' ') || undefined;
    } else if (slotValue !== undefined && childValue === undefined) {
      merged[propName] = slotValue;
    } else if (slotValue !== undefined && propName !== 'children' && propName !== 'ref') {
      merged[propName] = slotValue;
    }
  }

  return merged;
}

/** Merges parent primitive props onto its single child React element (Radix-style asChild). */
export function Slot({ children, ref, ...slotProps }: SlotProps) {
  if (!isValidElement(children)) {
    return null;
  }

  const child = children as ReactElement<AnyPropsRecord & { ref?: Ref<HTMLElement> }>;
  const childProps = child.props ?? {};
  const merged = mergeProps(slotProps, childProps);

  if (ref || childProps.ref) {
    merged.ref = composeRefs(ref, childProps.ref);
  }

  return cloneElement(child, merged);
}
