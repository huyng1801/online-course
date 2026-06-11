import { cn } from '@/lib/utils';

export function LoadingState({
  label = 'Đang tải…',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center gap-3 py-16', className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span
        className="inline-block h-9 w-9 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600"
        aria-hidden="true"
      />
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}
