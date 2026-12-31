import { useEffect, useId, useRef } from 'react';
import { registerOverlay } from '../../navigation/overlayStack';
import { Button } from './Button';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Optional middle safe action (e.g. "Keep draft & go back" alongside "Continue editing"). */
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  tone?: 'primary' | 'danger';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  secondaryAction,
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const unregister = registerOverlay(`confirm-${titleId}`, onCancel);

    // Focus first button inside dialog
    const focusTimer = setTimeout(() => {
      const first = dialogRef.current?.querySelector<HTMLElement>('button:not([disabled])');
      first?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      unregister();
      document.removeEventListener('keydown', onKeyDown);
      previousFocus.current?.focus();
    };
  }, [open, onCancel, titleId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--ax-scrim)] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-sm ax-glass-strong rounded-[20px] border border-[#dce5ee] p-5 space-y-4 shadow-[var(--ax-shadow-elevated)]"
      >
        <div className="space-y-1.5">
          <h2 id={titleId} className="text-[18px] font-bold text-[#0f1f30] leading-[1.4]">
            {title}
          </h2>
          <p id={descId} className="text-[14.5px] text-[#526579] leading-[1.5]">
            {description}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button
            variant={secondaryAction ? 'primary' : 'outline'}
            fullWidth
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          {secondaryAction && (
            <Button
              variant="outline"
              fullWidth
              onClick={secondaryAction.onClick}
              disabled={loading}
            >
              {secondaryAction.label}
            </Button>
          )}
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            fullWidth
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
