import type { ReactNode } from 'react';
import { AlertTriangleIcon, CheckCircleIcon, CloseIcon, ShieldIcon } from './icons';

export type BannerTone = 'info' | 'success' | 'warning' | 'danger';

export interface NotificationBannerProps {
  tone: BannerTone;
  title?: string;
  message: string;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const TONE_STYLES: Record<BannerTone, { wrap: string; icon: ReactNode; role: 'status' | 'alert' }> = {
  info: {
    wrap: 'bg-[#e8f0f9] border-[#2a578a]/25 text-[#1f446d]',
    icon: <ShieldIcon className="w-5 h-5 text-[#2a578a] shrink-0" />,
    role: 'status',
  },
  success: {
    wrap: 'bg-[#e6f4ee] border-[#1f6b56]/25 text-[#175242]',
    icon: <CheckCircleIcon className="w-5 h-5 text-[#1f6b56] shrink-0" />,
    role: 'status',
  },
  warning: {
    wrap: 'bg-[#fef3dc] border-[#924f04]/30 text-[#924f04]',
    icon: <AlertTriangleIcon className="w-5 h-5 text-[#924f04] shrink-0" />,
    role: 'status',
  },
  danger: {
    wrap: 'bg-[#fde8e8] border-[#b42318]/30 text-[#b42318]',
    icon: <AlertTriangleIcon className="w-5 h-5 text-[#b42318] shrink-0" />,
    role: 'alert',
  },
};

export function NotificationBanner({
  tone,
  title,
  message,
  action,
  onDismiss,
  className = '',
}: NotificationBannerProps) {
  const cfg = TONE_STYLES[tone];
  return (
    <div
      role={cfg.role}
      aria-live={cfg.role === 'alert' ? 'assertive' : 'polite'}
      className={[
        'rounded-[12px] border px-3.5 py-3 flex items-start gap-3 text-[14px] leading-[1.5]',
        cfg.wrap,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="mt-0.5">{cfg.icon}</div>
      <div className="flex-1 min-w-0 space-y-1.5">
        {title && <p className="font-semibold leading-[1.4]">{title}</p>}
        <p className="wrap-anywhere">{message}</p>
        {action && <div className="pt-1">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ax-focus shrink-0 min-w-[36px] min-h-[36px] -mr-1.5 -mt-1 rounded-[8px] flex items-center justify-center hover:bg-black/5 cursor-pointer"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
