import type { LanguageFilter, SubjectId, TrackId } from './common';

/** 学科路线页视图：路线卡片 / 高密度表格。 */
export const ROADMAP_VIEWS = ['cards', 'table'] as const;
export type RoadmapView = (typeof ROADMAP_VIEWS)[number];

/**
 * 同步到 URL Query 的全局状态，保证刷新不丢失、链接可精确分享。
 * 路由参数中的学科（`/learn/:subjectId/...`）优先于 `subject` 查询参数。
 */
export interface IUrlState {
  /** `?subject=`，null 表示未指定（聚合页显示全部学科）。 */
  subject: SubjectId | null;
  /** `?track=`，默认 mvp。 */
  track: TrackId;
  /** `?lang=`，默认 all。 */
  lang: LanguageFilter;
  /** `?q=`，默认空字符串。 */
  q: string;
  /** `?view=`，默认 cards。 */
  view: RoadmapView;
}

export const DEFAULT_URL_STATE: IUrlState = {
  subject: null,
  track: 'mvp',
  lang: 'all',
  q: '',
  view: 'cards',
};
