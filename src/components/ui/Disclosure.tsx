import { ChevronRight } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * 可折叠区块：思考提示、参考答案、DeepDive 等“默认收起”的内容共用。
 * 收起时内容不渲染进 DOM 之外的可访问树（hidden），展开状态由 aria-expanded 告知读屏软件。
 */
export function Disclosure({
  summary,
  defaultOpen = false,
  children,
  className,
  summaryClassName,
  bodyClassName,
  aside,
}: {
  summary: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
  summaryClassName?: string;
  bodyClassName?: string;
  /** 标题行右侧的附加信息。 */
  aside?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((value) => !value)}
        className={cn('flex w-full items-center gap-2 text-left', summaryClassName)}
      >
        <ChevronRight
          size={16}
          aria-hidden
          className={cn('shrink-0 text-ink-faint transition-transform duration-150', open && 'rotate-90')}
        />
        <span className="min-w-0 flex-1">{summary}</span>
        {aside}
      </button>
      <div id={bodyId} hidden={!open} className={bodyClassName}>
        {children}
      </div>
    </div>
  );
}
