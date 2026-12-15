import { useEffect, type RefObject } from 'react';
import { useAdapters } from '@/app/adapters-context';

/** 从页面打开到第一次测量的等待时间：让“切换页面回到顶部”与锚点滚动先完成。 */
const FIRST_MEASURE_DELAY_MS = 800;
/** 滚动时最多每隔这么久测量一次（浏览进度按 10% 取整，不需要逐帧测量）。 */
const MEASURE_INTERVAL_MS = 200;

/** 视口底边越过了元素的百分之几（0-100，按 10 向下取整）。 */
export function measureReadPercent(rect: { top: number; height: number }, viewportHeight: number): number {
  if (rect.height <= 0) return 0;
  const seen = Math.min(1, Math.max(0, (viewportHeight - rect.top) / rect.height));
  return Math.floor((seen * 100) / 10) * 10;
}

/**
 * 自动记录浏览进度：用户往下读时，把读到过的最远位置写进进度存储（只增不减）。
 * `enabled` 为 false 时不记录，例如正文还在加载、页面高度还不是最终高度的时候。
 */
export function useReadingTracker(
  lessonId: string | undefined,
  target: RefObject<HTMLElement | null>,
  enabled: boolean,
): void {
  const { progress } = useAdapters();

  useEffect(() => {
    if (!lessonId || !enabled) return undefined;
    let best = progress.getSnapshot().reading[lessonId] ?? 0;
    let pending = 0;

    const measure = (): void => {
      pending = 0;
      const element = target.current;
      if (!element) return;
      const percent = measureReadPercent(element.getBoundingClientRect(), window.innerHeight);
      if (percent <= best) return;
      best = percent;
      void progress.recordReading(lessonId, percent);
    };
    const schedule = (): void => {
      if (pending === 0) pending = window.setTimeout(measure, MEASURE_INTERVAL_MS);
    };

    const timer = window.setTimeout(schedule, FIRST_MEASURE_DELAY_MS);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.clearTimeout(pending);
    };
  }, [lessonId, enabled, progress, target]);
}
