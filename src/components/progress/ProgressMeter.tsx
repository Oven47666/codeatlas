import { cn } from '@/lib/cn';

/**
 * 三层进度条：最浅 = 看过，中间 = 读完，实色 = 完成。三个数都按同一个总数折算，
 * 因此一眼能看出“看了多少、真正学完多少”。
 */
const TONES = {
  accent: ['bg-accent/25', 'bg-accent/55', 'bg-accent'],
  mvp: ['bg-mvp/25', 'bg-mvp/55', 'bg-mvp'],
  full: ['bg-full/25', 'bg-full/55', 'bg-full'],
} as const;

export function ProgressMeter({
  total,
  opened,
  readThrough,
  completed,
  tone = 'accent',
  className,
}: {
  total: number;
  opened: number;
  readThrough: number;
  completed: number;
  /** 路线图用路线色（最小要求 = 绿、全知识 = 紫），其余地方用强调色。 */
  tone?: keyof typeof TONES;
  className?: string;
}) {
  const [openedClass, readClass, completedClass] = TONES[tone];
  const width = (count: number): string => `${total === 0 ? 0 : Math.min(100, (count / total) * 100)}%`;
  return (
    <span
      aria-hidden
      className={cn('relative block h-1.5 overflow-hidden rounded-full bg-subtle', className)}
    >
      <span className={cn('absolute inset-y-0 left-0 rounded-full', openedClass)} style={{ width: width(opened) }} />
      <span className={cn('absolute inset-y-0 left-0 rounded-full', readClass)} style={{ width: width(readThrough) }} />
      <span className={cn('absolute inset-y-0 left-0 rounded-full', completedClass)} style={{ width: width(completed) }} />
    </span>
  );
}

/** 与 ProgressMeter 配套的文字说明，例如“看过 5 · 读完 2 · 完成 1 / 20”。 */
export function describeProgress({
  total,
  opened,
  readThrough,
  completed,
}: {
  total: number;
  opened: number;
  readThrough: number;
  completed: number;
}): string {
  return `看过 ${opened} · 读完 ${readThrough} · 完成 ${completed} / ${total}`;
}
