export function ErrorState({
  title = 'Không tải được dữ liệu',
  hint,
  onRetry,
}: {
  title?: string;
  hint?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center" role="alert">
      <p className="text-base font-semibold text-rose-700">{title}</p>
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-3">
          Thử lại
        </button>
      )}
    </div>
  );
}
