export function ProgressBar({ value, label = 'Tiến độ học' }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
    >
      <div className="h-full bg-brand-500 transition-all duration-500" style={{ width: `${v}%` }} />
    </div>
  );
}
