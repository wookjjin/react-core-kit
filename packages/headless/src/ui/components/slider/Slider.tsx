'use client';

import type { HTMLAttributes } from 'react';
import { Slot } from '@headless/ui/shared/Slot';
import { composeRefs } from '@headless/ui/shared/composeRefs';
import { createStrictContext } from '@headless/ui/shared/createStrictContext';
import type {
  SliderRangeProps,
  SliderRootProps,
  SliderThumbProps,
  SliderTrackProps,
  UseSliderReturn,
} from './slider.types';
import { useSlider } from './useSlider';

const [SliderProvider, useSliderContext] = createStrictContext<UseSliderReturn>('Slider.Root');

function SliderRoot({ children, className, ...options }: SliderRootProps) {
  const state = useSlider(options);
  return (
    <SliderProvider value={state}>
      <div
        className={className}
        data-disabled={state.disabled ? '' : undefined}
        data-invalid={state.invalid ? '' : undefined}
      >
        {children}
      </div>
    </SliderProvider>
  );
}

function SliderTrack({ asChild = false, children, ...props }: SliderTrackProps) {
  const { trackRef, getTrackProps } = useSliderContext('Slider.Track');
  const trackProps = {
    ...getTrackProps(props),
    ref: composeRefs(trackRef),
  };

  if (asChild) {
    return <Slot {...(trackProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <div {...trackProps}>{children}</div>;
}

function SliderRange({ asChild = false, children, ...props }: SliderRangeProps) {
  const { getRangeProps } = useSliderContext('Slider.Range');
  const rangeProps = getRangeProps(props);

  if (asChild) {
    return <Slot {...rangeProps}>{children}</Slot>;
  }
  return <div {...rangeProps}>{children}</div>;
}

function SliderThumb({ asChild = false, children, ...props }: SliderThumbProps) {
  const { thumbRef, getThumbProps } = useSliderContext('Slider.Thumb');
  const thumbProps = {
    ...getThumbProps(props),
    ref: composeRefs(thumbRef),
  };

  if (asChild) {
    return <Slot {...(thumbProps as HTMLAttributes<HTMLElement>)}>{children}</Slot>;
  }
  return <div {...thumbProps}>{children}</div>;
}

/**
 * Unstyled Compound Slider primitives with `role="slider"`, pointer drag tracking,
 * Arrow/PageUp/PageDown/Home/End keyboard controls, and Field ARIA binding.
 */
export const Slider = {
  Root: SliderRoot,
  Track: SliderTrack,
  Range: SliderRange,
  Thumb: SliderThumb,
};
