import { Button } from './Button';
import { AlertTriangleIcon } from './icons';

export interface ErrorMessageProps {
  title?: string;
  message: string;
  /** Shown only for officer/debug views — never pass technical codes for citizens. */
  referenceId?: string;
  retryLabel?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorMessage({
  title = 'Could not complete this request',
  message,
  referenceId,
  retryLabel = 'Retry safely',
  onRetry,
  className = '',
}: ErrorMessageProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={[
        'rounded-[16px] bg-[#fde8e8] border border-[#b42318]/25 p-4 space-y-3 text-[#b42318]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start gap-3">
        <AlertTriangleIcon className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="space-y-1 min-w-0">
          <p className="text-[15px] font-semibold leading-[1.45]">{title}</p>
          <p className="text-[14px] leading-[1.5] text-[#7e1911] wrap-anywhere">{message}</p>
          {referenceId && (
            <p className="text-[12px] font-mono text-[#7e1911]/90 tabular">
              Reference: {referenceId}
            </p>
          )}
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry} className="border-[#b42318]/30 text-[#b42318]">
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
