import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ISegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
}

/** 单选分段控件（键盘可用：Tab 聚焦，方向键切换由原生 radio 提供）。 */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  size = 'md',
  className,
}: {
  /** 无障碍名称（不显示）。 */
  label: string;
  value: T;
  options: readonly ISegmentOption<T>[];
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex shrink-0 rounded-full bg-subtle p-[3px]', className)}
    >
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            title={option.title}
            className={cn(
              'relative cursor-pointer rounded-full font-medium whitespace-nowrap transition-[color,background-color,box-shadow] duration-200 select-none',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent',
              size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3.5 py-1 text-[13px]',
              checked ? 'bg-surface text-ink shadow-control' : 'text-ink-muted hover:text-ink',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
