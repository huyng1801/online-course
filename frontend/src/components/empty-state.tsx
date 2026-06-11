import Link from 'next/link';

export function EmptyState({
  title,
  hint,
  actionHref,
  actionLabel,
  icon,
}: {
  title: string;
  hint?: string;
  actionHref?: string;
  actionLabel?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon && <div className="text-3xl text-slate-300" aria-hidden="true">{icon}</div>}
      <p className="text-base font-semibold text-slate-700">{title}</p>
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn-primary mt-3">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
