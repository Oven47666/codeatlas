import type {
  CaseId,
  CheatsheetSectionId,
  Difficulty,
  LanguageFilter,
  ResourceId,
  ResourceLanguage,
  SnippetId,
  SubjectId,
  TrackId,
} from './common';

/**
 * 搜索内容类型（对应搜索面板的“内容类型”筛选）：
 * article = 知识点文章；library = 第三方库专题（priority 为 ecosystem 的知识点）；
 * code = 代码片段与速查表；video = 视频资料；doc = 文档/图文/交互式资料；case = 实战案例。
 */
export const SEARCH_CONTENT_TYPES = ['article', 'library', 'code', 'video', 'doc', 'case'] as const;
export type SearchContentType = (typeof SEARCH_CONTENT_TYPES)[number];

/** 搜索结果的跳转目标；与路由解耦，由 UI 层转换为具体链接。 */
export type SearchTarget =
  | { kind: 'lesson'; subjectId: SubjectId; lessonSlug: string; anchor?: string }
  | { kind: 'case'; subjectId: SubjectId; caseId: CaseId }
  | { kind: 'resource'; resourceId: ResourceId }
  | { kind: 'cheatsheet'; subjectId: SubjectId; sectionId: CheatsheetSectionId; entryId: SnippetId };

/** Fuse.js 索引文档（构建自 IContentCatalog，可附加已发布正文的标题与摘录）。 */
export interface ISearchDocument {
  /** `${contentType}:${实体ID}`，全索引唯一。 */
  id: string;
  contentType: SearchContentType;
  subjectIds: SubjectId[];
  title: string;
  excerpt: string;
  keywords: string[];
  /** 所属轨道；资料类文档取引用它的知识点所属轨道的并集。 */
  tracks: TrackId[];
  difficulty?: Difficulty;
  /** 仅资料类文档有值；语言筛选只作用于有值的文档。 */
  language?: ResourceLanguage;
  author?: string;
  target: SearchTarget;
}

/** 搜索组合过滤条件；数组为空表示不限。 */
export interface ISearchFilters {
  subjectIds: SubjectId[];
  track: TrackId | 'all';
  contentTypes: SearchContentType[];
  difficulties: Difficulty[];
  language: LanguageFilter;
}
