import type { IContentCatalog, ILessonArticle, LessonId } from '../../types';

export type ContentProviderKind = 'local-static' | 'remote-api';

/**
 * 内容读取层。页面组件只依赖这个接口，不感知内容来自本地打包还是远程 API。
 *
 * 当前实现：LocalStaticProvider（打包 content/ 目录，100% 离线）。
 * 预留实现：RemoteApiProvider（从远程读取同构的 catalog.json 与 Markdown 正文）。
 */
export interface IContentProvider {
  readonly kind: ContentProviderKind;

  /**
   * 读取全站内容目录（导航、搜索、聚合页的单一数据源，不含正文）。
   * 实现必须缓存结果：重复调用返回同一个 Promise / 同一份数据。
   */
  loadCatalog(): Promise<IContentCatalog>;

  /**
   * 按需加载某知识点的 Markdown 正文。
   * - contentStatus 为 planned 时返回 null（页面只渲染结构化数据）；
   * - 知识点不存在或 published 正文缺失时抛出 AdapterError('NOT_FOUND')。
   */
  loadArticle(lessonId: LessonId): Promise<ILessonArticle | null>;

  /** 加载全部已发布正文，供全文检索在搜索面板首次打开时懒加载建立索引。 */
  loadAllArticles(): Promise<ILessonArticle[]>;
}
