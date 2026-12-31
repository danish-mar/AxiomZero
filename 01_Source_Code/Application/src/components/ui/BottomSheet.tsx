import { useEffect, useId, useRef, type ReactNode } from 'react';
import { registerOverlay } from '../../navigation/overlayStack';
import { CloseIcon } from './icons';

export interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function BottomSheet({ open, title, onClose, children, footer }: BottomSheetProps) {
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const unregister = registerOverlay(`sheet-${titleId}`, () => onCloseRef.current());

    const focusTimer = setTimeout(() => {
      headingRef.current?.focus({ preventScroll: true });
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const focusable = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (e.shiftKey && (document.activeElement === first || document.activeElement === headingRef.current)) {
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
  }, [open, titleId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--ax-scrim)] flex items-end justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-2xl max-h-[88dvh] ax-glass-strong rounded-t-[20px] border-t border-[#dce5ee] shadow-[var(--ax-shadow-elevated)] flex flex-col safe-bottom"
      >
        <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#c1cedc]" />
        </div>
        <div className="px-4 pb-3 pt-1 flex items-center justify-between gap-2 border-b border-[#dce5ee]">
          <h2 ref={headingRef} tabIndex={-1} id={titleId} className="text-[17px] font-bold text-[#0f1f30] leading-[1.4]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="ax-focus min-w-[44px] min-h-[44px] -mr-1.5 rounded-[10px] flex items-center justify-center text-[#526579] hover:bg-[#eef3f7] cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="px-4 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-4 py-3 border-t border-[#dce5ee]">{footer}</div>
        )}
      </div>
    </div>
  );
}
