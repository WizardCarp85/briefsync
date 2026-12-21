type EmptyStateProps = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
      <Icon className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
      <p className="mt-3 text-[14px] font-medium text-[var(--text-primary)]">
        {title}
      </p>
      <p className="mx-auto mt-1 max-w-sm text-[13px] text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
