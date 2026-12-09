import type { HTMLAttributes, ReactNode } from 'react';
import { CheckIcon } from '@core/ui/_icons/Icons';
import styles from './Stepper.module.css';

export type StepperOrientation = 'horizontal' | 'vertical';

export interface CoreStepItem {
  id: string;
  title: ReactNode;
  description?: ReactNode;
}

export interface StepperProps extends HTMLAttributes<HTMLElement> {
  steps: ReadonlyArray<CoreStepItem>;
  currentStep: number;
  orientation?: StepperOrientation;
  ariaLabel?: string;
}

/** RSC-safe multi-step progress indicator using `<ol>` / `<li>` and `aria-current="step"`. */
export function Stepper({
  steps,
  currentStep,
  orientation = 'horizontal',
  ariaLabel = '진행 단계',
  className,
  ...props
}: StepperProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={[styles.nav, styles[orientation], className].filter(Boolean).join(' ')}
      {...props}
    >
      <ol className={styles.list}>
        {steps.map((step, index) => {
          const status =
            index < currentStep ? 'complete' : index === currentStep ? 'current' : 'upcoming';
          const isLast = index === steps.length - 1;

          return (
            <li
              key={step.id}
              className={styles.step}
              data-status={status}
              aria-current={status === 'current' ? 'step' : undefined}
            >
              <div className={styles.indicatorRow}>
                <span className={styles.indicator} aria-hidden="true">
                  {status === 'complete' ? <CheckIcon /> : index + 1}
                </span>
                {!isLast ? <span className={styles.connector} aria-hidden="true" /> : null}
              </div>
              <div className={styles.textWrap}>
                <span className={styles.title}>{step.title}</span>
                {step.description ? (
                  <span className={styles.description}>{step.description}</span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
