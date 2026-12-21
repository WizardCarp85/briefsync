type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
};

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.06] pb-5">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-zinc-50">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-[14px] text-zinc-400">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
