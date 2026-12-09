'use client';

import {
  Toast as HeadlessToast,
  useToast,
  type ToastInput,
  type ToastProviderProps,
  type ToastRecord,
  type ToastVariant,
  type UseToastReturn,
} from '@repo/headless/ui/toast';
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseIcon,
  InfoIcon,
} from '@core/ui/_icons/Icons';
import styles from './Toast.module.css';

export { useToast };
export type { ToastInput, ToastProviderProps, ToastRecord, ToastVariant, UseToastReturn };

export interface ToasterProps {
  label?: string;
  disablePortal?: boolean;
}

const TOAST_ICONS: Record<ToastVariant, typeof InfoIcon> = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: AlertTriangleIcon,
  danger: AlertCircleIcon,
};

/** Provides toast queue state and keyboard Escape dismissal for descendants. */
export function ToastProvider({
  children,
  defaultDuration = 4000,
  maxVisible = 3,
}: ToastProviderProps) {
  return (
    <HeadlessToast.Provider defaultDuration={defaultDuration} maxVisible={maxVisible}>
      {children}
    </HeadlessToast.Provider>
  );
}

/** Styled floating toast stack rendered in a clamped bottom-right / mobile bottom viewport. */
export function Toaster({ label = '알림', disablePortal = false }: ToasterProps) {
  const { toasts } = useToast();

  return (
    <HeadlessToast.Viewport
      label={label}
      disablePortal={disablePortal}
      className={styles.viewport}
    >
      {toasts.map((item) => {
        const Icon = TOAST_ICONS[item.variant];
        return (
          <HeadlessToast.Root
            key={item.id}
            toastId={item.id}
            variant={item.variant}
            duration={item.duration}
            className={styles.toast}
          >
            <span className={styles.icon} aria-hidden="true">
              <Icon />
            </span>
            <div className={styles.body}>
              {item.title !== undefined && (
                <HeadlessToast.Title className={styles.title}>{item.title}</HeadlessToast.Title>
              )}
              {item.description !== undefined && (
                <HeadlessToast.Description className={styles.description}>
                  {item.description}
                </HeadlessToast.Description>
              )}
              {item.action && (
                <div className={styles.actions}>
                  <HeadlessToast.Action
                    className={styles.actionBtn}
                    onClick={item.action.onClick}
                  >
                    {item.action.label}
                  </HeadlessToast.Action>
                </div>
              )}
            </div>
            <HeadlessToast.Close className={styles.closeBtn} aria-label="닫기">
              <CloseIcon />
            </HeadlessToast.Close>
          </HeadlessToast.Root>
        );
      })}
    </HeadlessToast.Viewport>
  );
}
