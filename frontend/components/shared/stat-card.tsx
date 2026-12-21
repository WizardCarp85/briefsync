type StatCardProps = {
  label: string;
  value: number | string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
};

export function StatCard({ label, value, hint, icon: Icon }: StatCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </p>
        {Icon && <Icon className="h-4 w-4 text-[var(--text-muted)]" />}
      </div>
      <p className="mt-2 text-[28px] font-semibold tracking-tight text-[var(--text-primary)] leading-none">
        {value}
      </p>
      {hint && (
        <p className="mt-2 text-[12px] text-[var(--text-secondary)]">{hint}</p>
      )}
    </div>
  );
}
