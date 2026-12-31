export interface FilterChipOption {
  id: string;
  label: string;
  count?: number;
}

export interface FilterChipsProps {
  options: FilterChipOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

export function FilterChips({
  options,
  selectedId,
  onSelect,
  ariaLabel = 'Filter options',
}: FilterChipsProps) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
    >
      {options.map((opt) => {
        const active = opt.id === selectedId;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(opt.id)}
            className={[
              'ax-focus ax-press shrink-0 min-h-[44px] px-3.5 py-2 rounded-full border text-[13.5px] leading-[1.35] whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer',
              active
                ? 'bg-[#0f1f30] border-[#0f1f30] text-white font-semibold'
                : 'bg-white/65 border-[#c1cedc] text-[#33465a] font-medium hover:bg-[#f4f7fa]',
            ].join(' ')}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={[
                  'tabular text-[11.5px] px-1.5 py-0.5 rounded-full',
                  active ? 'bg-white/20 text-white' : 'bg-[#eef3f7] text-[#526579]',
                ].join(' ')}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
