import { useEffect, useState } from 'react';

/** 标题滚过页面顶部（吸顶栏下方）这一距离后，视为当前阅读位置。 */
const ACTIVATION_OFFSET = 96;

/**
 * 根据滚动位置计算当前所在的区块（ids 需按页面顺序排列）。
 * 使用 requestAnimationFrame 节流，滚动时每帧最多计算一次。
 */
export function useActiveHeading(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join('|');

  useEffect(() => {
    const list = key ? key.split('|') : [];
    if (list.length === 0) {
      setActive(null);
      return undefined;
    }
    let frame = 0;
    const update = (): void => {
      frame = 0;
      let current: string | null = null;
      for (const id of list) {
        const element = document.getElementById(id);
        if (!element) continue;
        if (element.getBoundingClientRect().top - ACTIVATION_OFFSET <= 0) current = id;
        else break;
      }
      // 滚到页面底部时，最后一个区块即使没到顶部也视为当前区块。
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setActive(atBottom ? (list[list.length - 1] ?? current) : (current ?? list[0] ?? null));
    };
    const schedule = (): void => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // 正文懒加载完成后标题位置会变化，延迟再算一次。
    const timer = window.setTimeout(update, 400);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [key]);

  return active;
}
