import { AdapterError } from './errors';

/** 可被 AbortSignal 中断的延时。中断时以 ABORTED 错误拒绝。 */
export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AdapterError('ABORTED', '操作已取消'));
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new AdapterError('ABORTED', '操作已取消'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** 高精度计时（浏览器与 Node 均可用）。 */
export function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}
