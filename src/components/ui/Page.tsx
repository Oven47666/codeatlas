import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

const SITE_NAME = 'CodeAtlas';

export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} 编程学习知识库`;
  }, [title]);
}

/** 页面主体容器：统一内边距与最大宽度。 */
export function PageContainer({ children, className, wide = false }: { children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <div className={cn('mx-auto w-full px-4 pt-8 pb-24 sm:px-8 lg:pt-10', wide ? 'max-w-6xl' : 'max-w-4xl', className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  meta,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** 标题上方的徽章行。 */
  meta?: ReactNode;
  /** 标题右侧（窄屏在下方）的操作区。 */
  actions?: ReactNode;
}) {
  return (
    <header className="relative isolate mb-8 flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
      <div
        className="contour-field"
        aria-hidden
        style={
          {
            inset: '-2.5rem -2rem 0 -2rem',
            '--contour-size': '1000px 600px',
            '--contour-position': 'right -80px top -120px',
            '--contour-fade': 'radial-gradient(ellipse 60% 100% at 100% 0%, #000 20%, transparent 70%)',
          } as CSSProperties
        }
      />
      <div className="min-w-0">
        {meta && <div className="mb-3 flex flex-wrap items-center gap-2">{meta}</div>}
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[34px]">{title}</h1>
        {description && <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-6 py-10 text-center">
      <p className="text-[15px] font-medium text-ink">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-ink-muted">{children}</div>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** 筛选栏中的一组下拉选择。 */
export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-8 rounded-md border border-line bg-surface px-2 text-[13px] text-ink hover:border-line-strong"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** 关键词输入（聚合页绑定 ?q=）。 */
export function KeywordInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="h-8 w-full min-w-0 rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink placeholder:text-ink-faint hover:border-line-strong sm:w-56"
    />
  );
}
