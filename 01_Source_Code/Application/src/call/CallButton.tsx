import type { ReactNode } from 'react';

const TONES = {
  toggle: 'w-[60px] h-[60px] bg-white/65 border-white/90 text-[#0f1f30]',
  large: 'w-[72px] h-[72px] bg-white/65 border-white/90 text-[#0f1f30]',
  start: 'w-[72px] h-[72px] bg-[#1f6b56] border-white/40 text-white',
  end: 'w-[72px] h-[72px] bg-[#b42318] border-white/40 text-white',
};

export interface CallButtonProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  tone?: keyof typeof TONES;
  /** Set for on/off buttons only. */
  pressed?: boolean;
  disabled?: boolean;
  hasPopup?: boolean;
}

/** Round phone-dialer button with its label underneath. */
export function CallButton({ label, icon, onClick, tone = 'toggle', pressed, disabled = false, hasPopup }: CallButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...(pressed === undefined ? {} : { 'aria-pressed': pressed })}
      {...(hasPopup ? { 'aria-haspopup': 'dialog' as const } : {})}
      className="ax-focus ax-press min-w-[76px] rounded-[18px] flex flex-col items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
    >
      <span
        className={[
          'rounded-full border flex items-center justify-center shadow-[var(--ax-shadow-elevated)]',
          TONES[tone],
          pressed ? '!bg-[#0f1f30] !text-white' : '',
        ].join(' ')}
      >
        {icon}
      </span>
      <span className="text-[13px] font-semibold leading-[1.35] text-center">{label}</span>
    </button>
  );
}
