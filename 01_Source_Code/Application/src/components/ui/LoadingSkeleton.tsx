export interface LoadingSkeletonProps {
  variant?: 'card' | 'kpi' | 'line';
  count?: number;
  label?: string;
}

export function LoadingSkeleton({
  variant = 'card',
  count = 1,
  label = 'Loading content',
}: LoadingSkeletonProps) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => {
        if (variant === 'line') {
          return <div key={idx} className="ax-skeleton h-4 rounded-[6px] w-full" />;
        }
        if (variant === 'kpi') {
          return (
            <div
              key={idx}
              className="ax-glass rounded-[12px] border border-[#dce5ee] p-4 space-y-2.5"
            >
              <div className="ax-skeleton h-3.5 w-24 rounded-[6px]" />
              <div className="ax-skeleton h-7 w-16 rounded-[8px]" />
              <div className="ax-skeleton h-3 w-32 rounded-[6px]" />
            </div>
          );
        }
        return (
          <div
            key={idx}
            className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3"
          >
            <div className="flex justify-between gap-3">
              <div className="ax-skeleton h-4 w-24 rounded-[6px]" />
              <div className="ax-skeleton h-5 w-28 rounded-full" />
            </div>
            <div className="ax-skeleton h-4 w-4/5 rounded-[6px]" />
            <div className="ax-skeleton h-3.5 w-1/2 rounded-[6px]" />
          </div>
        );
      })}
      <span className="sr-only">{label}</span>
    </div>
  );
}
