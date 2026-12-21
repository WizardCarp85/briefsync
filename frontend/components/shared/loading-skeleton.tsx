export function LoadingSkeleton({ className = "h-4 w-full" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[var(--bg-elevated)] ${className}`}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
          >
            <LoadingSkeleton className="h-3 w-24" />
            <LoadingSkeleton className="mt-3 h-7 w-14" />
            <LoadingSkeleton className="mt-3 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
        <LoadingSkeleton className="h-4 w-40" />
        {[1, 2, 3].map((row) => (
          <LoadingSkeleton key={row} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
