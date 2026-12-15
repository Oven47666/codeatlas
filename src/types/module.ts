import type { ModuleId, SubjectId, TrackId } from './common';

/**
 * 知识阶段模块。
 *
 * `track` 表示模块“最早出现在哪条轨道”：
 * - `mvp`：出现在最小要求与全知识两条轨道（其中 priority 为 core 的知识点构成 MVP 路线）；
 * - `full`：只出现在全知识轨道。
 * 详细归属规则见 src/core/tracks.ts。
 */
export interface IModule {
  /** 全站唯一，例如 `py-m01-setup`。 */
  id: ModuleId;
  subjectId: SubjectId;
  /** 学科内排序（升序，学科内唯一）。 */
  order: number;
  title: string;
  summary: string;
  track: TrackId;
  /** 阶段学习成果，用于路线卡片展示。 */
  outcomes: string[];
}
