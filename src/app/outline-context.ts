import { createContext, useContext, useEffect } from 'react';
import type { IOutlineItem } from '@/features/lesson/lesson-outline';
import type { LessonId } from '@/types';

/**
 * 当前知识页的大纲：由知识页写入，左侧目录树据此在当前知识点下方展开 H2/H3 锚点。
 */
export interface IActiveOutline {
  lessonId: LessonId;
  items: readonly IOutlineItem[];
}

export interface IOutlineApi {
  outline: IActiveOutline | null;
  setOutline: (outline: IActiveOutline | null) => void;
}

export const OutlineContext = createContext<IOutlineApi | null>(null);

export function useActiveOutline(): IActiveOutline | null {
  return useContext(OutlineContext)?.outline ?? null;
}

/** 知识页挂载时发布大纲，卸载时清空。items 需要由调用方 memo，避免重复发布。 */
export function usePublishOutline(lessonId: LessonId, items: readonly IOutlineItem[]): void {
  const api = useContext(OutlineContext);
  const setOutline = api?.setOutline;
  useEffect(() => {
    if (!setOutline) return undefined;
    setOutline({ lessonId, items });
    return () => setOutline(null);
  }, [setOutline, lessonId, items]);
}
