import type { ReactNode } from "react";

interface PageHeaderProps {
  /** Narrow uppercase label, as on the printed sheet. */
  label: string;
  /** Optional large value next to the label (a count, a scale). */
  value?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  /** The page's main action, shown to the right. */
  action?: ReactNode;
}

/** Page top in the logged-in part: the sheet's label with a large blue value, then the heading. */
const PageHeader = ({ label, value, title, text, action }: PageHeaderProps) => (
  <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div className="min-w-0 space-y-3">
      <p className="flex items-baseline gap-3">
        <span className="label-narrow text-sm">{label}</span>
        {value !== undefined && (
          <span className="text-4xl font-semibold leading-none tabular-nums text-primary">{value}</span>
        )}
      </p>
      <h1 className="text-[clamp(1.9rem,2.6vw,2.75rem)] font-semibold leading-[1.08] tracking-tight">{title}</h1>
      {text && <p className="max-w-xl text-lg leading-relaxed text-foreground/75">{text}</p>}
    </div>
    {action}
  </div>
);

export default PageHeader;
