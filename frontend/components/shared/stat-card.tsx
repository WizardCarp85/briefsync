type StatAccent = "blue" | "amber" | "indigo" | "emerald";

const ACCENT_STYLES: Record<
  StatAccent,
  { glow: string; iconWrap: string; iconColor: string }
> = {
  blue: {
    glow: "from-blue-500/[0.10] via-transparent to-transparent",
    iconWrap: "bg-blue-500/10 border-blue-500/20",
    iconColor: "text-blue-400",
  },
  amber: {
    glow: "from-amber-500/[0.10] via-transparent to-transparent",
    iconWrap: "bg-amber-500/10 border-amber-500/20",
    iconColor: "text-amber-400",
  },
  indigo: {
    glow: "from-indigo-500/[0.10] via-transparent to-transparent",
    iconWrap: "bg-indigo-500/10 border-indigo-500/20",
    iconColor: "text-indigo-400",
  },
  emerald: {
    glow: "from-emerald-500/[0.10] via-transparent to-transparent",
    iconWrap: "bg-emerald-500/10 border-emerald-500/20",
    iconColor: "text-emerald-400",
  },
};

type StatCardProps = {
  label: string;
  value: number | string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: StatAccent;
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "blue",
}: StatCardProps) {
  const styles = ACCENT_STYLES[accent];
  return (
    <div className="obsidian-card-interactive relative overflow-hidden p-5">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${styles.glow}`}
      />
      <div className="relative flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          {label}
        </p>
        {Icon && (
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${styles.iconWrap}`}
          >
            <Icon className={`h-3.5 w-3.5 ${styles.iconColor}`} />
          </span>
        )}
      </div>
      <p className="relative mt-3 font-mono text-[30px] font-semibold tracking-tight text-zinc-50 leading-none">
        {value}
      </p>
      {hint && (
        <p className="relative mt-2.5 text-[12px] text-zinc-400">{hint}</p>
      )}
    </div>
  );
}
