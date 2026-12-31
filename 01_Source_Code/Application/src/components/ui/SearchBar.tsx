import { CloseIcon, FilterIcon, SearchIcon } from './icons';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  onFilterClick?: () => void;
  activeFilterCount?: number;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search complaints',
  ariaLabel = 'Search complaints',
  onFilterClick,
  activeFilterCount = 0,
}: SearchBarProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1 min-w-0">
        <SearchIcon className="w-4 h-4 text-[#526579] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="ax-focus w-full min-h-[48px] rounded-[12px] bg-white/65 border border-[#c1cedc] focus:border-[#1f6b56] pl-10 pr-10 py-2.5 text-[15px] leading-[1.45] text-[#0f1f30] placeholder:text-[#526579]"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="ax-focus absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] rounded-[8px] flex items-center justify-center text-[#526579] hover:bg-[#eef3f7] cursor-pointer"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        )}
      </div>
      {onFilterClick && (
        <button
          type="button"
          onClick={onFilterClick}
          aria-label={`Filters${activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ''}`}
          className="ax-focus ax-press relative min-w-[48px] min-h-[48px] rounded-[12px] bg-white/65 border border-[#c1cedc] flex items-center justify-center text-[#0f1f30] hover:bg-[#f4f7fa] cursor-pointer shrink-0"
        >
          <FilterIcon className="w-5 h-5" />
          {activeFilterCount > 0 && (
            <span className="tabular absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1f6b56] text-white text-[10px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
