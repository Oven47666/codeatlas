import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { describeEngagement } from '@/lib/labels';
import type { LessonEngagement } from '@/types';

/**
 * 学习轨道上的“站点”，同时表达浏览进度与学习状态：
 * 还没看 = 浅色空心；浏览中 = 彩色描边，内部按读到的位置像饼图一样填充；
 * 已读完 = 浅色实心（还没标记完成）；已完成 = 实心带勾。
 * 颜色由知识点级别决定（核心 = 翡翠绿、进阶 = 紫、生态库 = 琥珀），在目录树、路线页与知识页中保持一致。
 */
export function StationDot({
  engagement,
  readPercent = 0,
  color,
  size = 14,
  className,
  label,
}: {
  engagement: LessonEngagement;
  readPercent?: number;
  color: string;
  size?: number;
  className?: string;
  /** 覆盖默认的状态说明，例如在说明里带上知识点标题。 */
  label?: string;
}) {
  const filled = Math.min(100, Math.max(0, readPercent));
  const background =
    engagement === 'completed'
      ? color
      : engagement === 'read'
        ? `color-mix(in oklab, ${color} 38%, var(--ca-surface))`
        : engagement === 'browsing' && filled > 0
          ? `conic-gradient(${color} 0 ${filled}%, var(--ca-surface) ${filled}% 100%)`
          : 'var(--ca-surface)';
  const style: CSSProperties = {
    width: size,
    height: size,
    borderColor: engagement === 'unvisited' ? 'var(--ca-line-strong)' : color,
    background,
  };
  const text = label ?? describeEngagement(engagement, filled);
  return (
    <span
      role="img"
      aria-label={text}
      title={text}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full border-2', className)}
      style={style}
    >
      {engagement === 'completed' && size >= 12 && (
        <Check className="text-white dark:text-canvas" strokeWidth={4} size={size - 6} aria-hidden />
      )}
    </span>
  );
}
