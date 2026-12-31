import type { ReactNode } from 'react';

export interface BottomNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badgeCount?: number;
  /** Visually emphasizes the primary citizen action (e.g., New Complaint). */
  prominent?: boolean;
}

export interface BottomNavProps {
  items: BottomNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
  /** Set false when rendering inside an embedded preview frame. */
  fixed?: boolean;
}

export function BottomNav({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Primary navigation',
  fixed = true,
}: BottomNavProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={[
        fixed ? 'fixed bottom-0 inset-x-0 z-30' : 'relative shrink-0 z-20',
        'safe-bottom ax-glass border-t border-[#dce5ee]',
      ].join(' ')}
    >
      <div className="max-w-2xl mx-auto flex items-stretch px-1 py-1 gap-0.5">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={[
                'ax-focus ax-press flex-1 min-w-0 min-h-[56px] px-1 py-1.5 rounded-[12px] flex flex-col items-center justify-center gap-1 cursor-pointer',
                item.prominent && !active
                  ? 'text-[#1f6b56]'
                  : active
                    ? 'text-[#1f6b56] bg-[#e6f4ee]/80'
                    : 'text-[#526579] hover:bg-[#f4f7fa]',
              ].join(' ')}
            >
              <span className="relative flex items-center justify-center">
                {item.prominent ? (
                  <span
                    className={[
                      'w-8 h-8 rounded-full flex items-center justify-center',
                      active ? 'bg-[#1f6b56] text-white' : 'bg-[#1f6b56] text-white',
                    ].join(' ')}
                  >
                    {item.icon}
                  </span>
                ) : (
                  item.icon
                )}
                {item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <span className="tabular absolute -top-1.5 -right-2.5 ring-2 ring-white min-w-[18px] h-[18px] px-1 rounded-full bg-[#b42318] text-white text-[10px] font-bold flex items-center justify-center">
                    {item.badgeCount > 99 ? '99+' : item.badgeCount}
                  </span>
                )}
              </span>
              <span
                className={[
                  'text-[11.5px] leading-[1.3] text-center wrap-anywhere',
                  active || item.prominent ? 'font-bold' : 'font-semibold',
                ].join(' ')}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
