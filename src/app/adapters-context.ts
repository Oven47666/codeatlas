import { createContext, useContext, useSyncExternalStore } from 'react';
import type { IAppAdapters } from '@/adapters';
import type { IProgressSnapshot } from '@/types';

/** 页面只通过这个 Context 拿到适配器接口，替换实现无需改动任何页面组件。 */
export const AdaptersContext = createContext<IAppAdapters | null>(null);

export function useAdapters(): IAppAdapters {
  const adapters = useContext(AdaptersContext);
  if (!adapters) throw new Error('useAdapters 必须在 <AdaptersContext> 内使用');
  return adapters;
}

/** 订阅进度快照（读同步、写异步：快照引用不变时组件不会重渲染）。 */
export function useProgressSnapshot(): IProgressSnapshot {
  const { progress } = useAdapters();
  return useSyncExternalStore(progress.subscribe, progress.getSnapshot, progress.getSnapshot);
}
