import type { ReactNode } from 'react';
import { AxiomLogoIcon, BackIcon } from './icons';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showLogo?: boolean;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: ReactNode;
  /** Set false when rendering inside an embedded preview frame. */
  useSafeArea?: boolean;
}

export function AppHeader({
  title,
  subtitle,
  showLogo = false,
  onBack,
  backLabel = 'Go back',
  rightSlot,
  useSafeArea = true,
}: AppHeaderProps) {
  return (
    <header
      className={[
        useSafeArea ? 'safe-top sticky top-0 z-30' : 'relative',
        'ax-glass-dark text-white border-b border-white/10',
      ].join(' ')}
    >
      <div className="max-w-2xl mx-auto px-3 min-h-[56px] py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              className="ax-focus min-w-[48px] min-h-[48px] -ml-1.5 rounded-[12px] flex items-center justify-center text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <BackIcon className="w-5 h-5" />
            </button>
          )}
          {showLogo && !onBack && (
            <span className="shrink-0 pl-1">
              <AxiomLogoIcon className="w-6 h-6" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-[16px] font-bold tracking-[0.02em] leading-[1.35] truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[12px] text-slate-300 leading-[1.35] truncate">{subtitle}</p>
            )}
          </div>
        </div>
        {rightSlot && <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div>}
      </div>
    </header>
  );
}
