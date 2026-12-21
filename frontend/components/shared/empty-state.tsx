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
    <div className="obsidian-card p-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03]">
        <Icon className="h-5 w-5 text-zinc-400" />
      </div>
      <p className="mt-3.5 text-[14px] font-medium text-zinc-100">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[13px] text-zinc-400">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
