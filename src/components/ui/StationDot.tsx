import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { LESSON_STATUS_LABELS } from '@/lib/labels';
import type { LessonStatus } from '@/types';

/**
 * 学习轨道上的“站点”：未开始 = 空心圆，学习中 = 半实心，已完成 = 实心带勾。
 * 颜色由知识点级别决定（核心 = 翡翠绿、进阶 = 紫、生态库 = 琥珀），在目录树与路线页中保持一致。
 */
export function StationDot({
  status,
  color,
  size = 14,
  className,
}: {
  status: LessonStatus;
  color: string;
  size?: number;
  className?: string;
}) {
  const style: CSSProperties = {
    width: size,
    height: size,
    borderColor: status === 'not_started' ? 'var(--ca-line-strong)' : color,
    background:
      status === 'completed'
        ? color
        : status === 'in_progress'
          ? `linear-gradient(90deg, ${color} 50%, var(--ca-surface) 50%)`
          : 'var(--ca-surface)',
  };
  return (
    <span
      role="img"
      aria-label={LESSON_STATUS_LABELS[status]}
      title={LESSON_STATUS_LABELS[status]}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full border-2', className)}
      style={style}
    >
      {status === 'completed' && <Check className="text-white dark:text-canvas" strokeWidth={4} size={size - 6} aria-hidden />}
    </span>
  );
}
