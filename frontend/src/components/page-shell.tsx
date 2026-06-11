import { cn } from '@/lib/utils';

export function PageShell({
  title,
  subtitle,
  children,
  className,
  testId,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <div className={cn('section-shell py-10', className)} data-testid={testId}>
      <header className="mb-8">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </header>
      {children}
    </div>
  );
}
