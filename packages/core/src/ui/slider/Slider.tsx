'use client';

import { useSlider } from '@repo/headless/ui/slider';
import { composeRefs } from '@repo/headless/ui/shared';
import styles from './Slider.module.css';

export interface SliderProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  disabled?: boolean;
  invalid?: boolean;
  label?: string;
  formatValue?: (value: number) => string;
  showMinMax?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Numeric range Slider built on @repo/headless/ui/slider with pointer drag, keyboard controls,
 * and Field ARIA binding.
 */
export function Slider({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  disabled,
  invalid,
  label,
  formatValue = (val) => String(val),
  showMinMax = false,
  ariaLabel,
  className,
}: SliderProps) {
  const {
    value,
    min: resolvedMin,
    max: resolvedMax,
    disabled: resolvedDisabled,
    invalid: resolvedInvalid,
    trackRef,
    thumbRef,
    getTrackProps,
    getRangeProps,
    getThumbProps,
  } = useSlider({
    value: valueProp,
    defaultValue,
    onValueChange,
    onValueCommit,
    min,
    max,
    step,
    largeStep,
    disabled,
    invalid,
    ariaLabel: ariaLabel ?? label,
    ariaValueText: formatValue(valueProp ?? defaultValue ?? min),
  });

  const formattedValue = formatValue(value);

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(' ')}
      data-disabled={resolvedDisabled ? '' : undefined}
      data-invalid={resolvedInvalid ? '' : undefined}
    >
      {label ? (
        <div className={styles.header}>
          <span className={styles.label}>{label}</span>
          <span className={styles.valueText}>{formattedValue}</span>
        </div>
      ) : null}
      <div
        {...getTrackProps({ className: styles.track })}
        ref={composeRefs(trackRef)}
      >
        <div {...getRangeProps({ className: styles.range })} />
        <div
          {...getThumbProps({
            className: styles.thumb,
            'aria-valuetext': formattedValue,
          })}
          ref={composeRefs(thumbRef)}
        />
      </div>
      {showMinMax ? (
        <div className={styles.bounds} aria-hidden="true">
          <span>{formatValue(resolvedMin)}</span>
          <span>{formatValue(resolvedMax)}</span>
        </div>
      ) : null}
    </div>
  );
}
