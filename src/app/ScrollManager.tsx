import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/** 目标元素出现后，在这段时间内跟随布局变化重新对齐（正文、代码高亮异步加载会改变上方高度）。 */
const SETTLE_MS = 1500;
/** 等待目标元素出现的最长帧数（约 2 秒）。 */
const MAX_WAIT_FRAMES = 120;
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

/**
 * 滚动管理：
 * - 路径变化且没有锚点 → 回到页面顶部；
 * - 带锚点（#/learn/x?track=full#lesson-code）→ 滚动到对应元素。
 *   目标可能在懒加载完成后才出现，所以逐帧等待；出现后上方内容可能继续变高，
 *   因此在短时间内跟随布局变化重新对齐，用户一旦主动滚动或操作就立即停止。
 */
export function ScrollManager() {
  const { pathname, hash } = useLocation();
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    const pathChanged = previousPath.current !== pathname;
    previousPath.current = pathname;

    if (!hash) {
      if (pathChanged) window.scrollTo({ top: 0, behavior: 'instant' });
      return undefined;
    }

    const id = decodeURIComponent(hash.slice(1));
    let frame = 0;
    let attempts = 0;
    let settleTimer = 0;
    let observer: ResizeObserver | null = null;

    const stopSettling = (): void => {
      observer?.disconnect();
      observer = null;
      window.clearTimeout(settleTimer);
      for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, stopSettling);
    };

    const align = (behavior: ScrollBehavior): void => {
      document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' });
    };

    const tryScroll = (): void => {
      const element = document.getElementById(id);
      if (!element) {
        attempts += 1;
        if (attempts < MAX_WAIT_FRAMES) frame = window.requestAnimationFrame(tryScroll);
        return;
      }
      // 跨页面跳转直接定位；同页锚点平滑滚动。
      align(pathChanged ? 'instant' : 'smooth');
      if (!pathChanged) return;
      observer = new ResizeObserver(() => align('instant'));
      observer.observe(document.body);
      for (const type of USER_SCROLL_EVENTS) window.addEventListener(type, stopSettling, { passive: true });
      settleTimer = window.setTimeout(stopSettling, SETTLE_MS);
    };

    tryScroll();
    return () => {
      window.cancelAnimationFrame(frame);
      stopSettling();
    };
  }, [pathname, hash]);

  return null;
}
