import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-outline';
export type ButtonSize = 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#1f6b56] text-white border border-transparent hover:bg-[#195847]',
  secondary: 'bg-[#0f1f30] text-white border border-transparent hover:bg-[#162b42]',
  outline: 'bg-white/65 text-[#0f1f30] border border-[#c1cedc] hover:bg-[#f4f7fa]',
  ghost: 'bg-transparent text-[#0f1f30] border border-transparent hover:bg-[#eef3f7]',
  danger: 'bg-[#b42318] text-white border border-transparent hover:bg-[#931c13]',
  'danger-outline': 'bg-white/65 text-[#b42318] border border-[#b42318]/45 hover:bg-[#fde8e8]/60',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[48px] px-4 py-2.5 text-[15px] rounded-[12px] gap-2',
  lg: 'min-h-[52px] px-5 py-3 text-[16px] rounded-[14px] gap-2.5',
  icon: 'min-h-[48px] min-w-[48px] p-2.5 rounded-[12px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        'ax-press ax-focus inline-flex items-center justify-center font-semibold leading-[1.3] select-none cursor-pointer',
        'disabled:opacity-55 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {loading ? (
        <span
          className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0"
          aria-hidden="true"
        />
      ) : (
        leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>
      )}
      {children}
      {!loading && rightIcon && <span className="shrink-0 flex items-center">{rightIcon}</span>}
    </button>
  );
}
