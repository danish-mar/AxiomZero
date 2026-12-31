import type { ReactNode } from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={[
        'ax-glass rounded-[16px] border border-[#dce5ee] px-5 py-8 text-center flex flex-col items-center gap-3',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {icon && (
        <div className="w-12 h-12 rounded-full bg-[#eef3f7] text-[#526579] flex items-center justify-center">
          {icon}
        </div>
      )}
      <div className="space-y-1 max-w-xs">
        <h3 className="text-[16px] font-bold text-[#0f1f30] leading-[1.45]">{title}</h3>
        <p className="text-[14px] text-[#526579] leading-[1.5]">{description}</p>
      </div>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
