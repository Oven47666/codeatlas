import type { ICodeSnippet } from './code';
import type {
  CaseId,
  ContentStatus,
  Difficulty,
  LessonId,
  ModuleId,
  Priority,
  ResourceId,
  SubjectId,
} from './common';

/** 常见避坑与反模式。 */
export interface IPitfall {
  title: string;
  /** 现象与成因。 */
  description: string;
  /** 正确做法。 */
  fix: string;
}

/** 掌握度自检项；`id` 在知识点内唯一，勾选状态按 `lessonId + id` 持久化。 */
export interface IChecklistItem {
  id: string;
  text: string;
}

/** 知识点对资料库条目的引用，附带本节专属的观看/阅读建议。 */
export interface IResourceRef {
  resourceId: ResourceId;
  /** 建议观看片段或阅读章节，例如“第 5 集 08:00-21:30”“Decorators 一节”。 */
  focus?: string;
}

/** 知识节点（一篇知识页）。 */
export interface ILesson {
  /** 全站唯一，进度存储的唯一键，例如 `py-list-basics`。 */
  id: LessonId;
  /** 全站唯一，路由片段 `/learn/:subjectId/:slug`。 */
  slug: string;
  subjectId: SubjectId;
  moduleId: ModuleId;
  /** 模块内排序（升序，模块内唯一）。 */
  order: number;
  title: string;
  summary: string;
  /** 页面头部“一句话核心结论”。 */
  keyTakeaway: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  priority: Priority;
  tags: string[];
  /** 前置知识点 ID（可跨学科），必须存在且不得成环。 */
  prerequisites: LessonId[];
  contentStatus: ContentStatus;
  /**
   * 正文 Markdown 路径（相对 content/），例如 `python/articles/py-list-basics.md`。
   * contentStatus 为 published 时必填；planned 时必须省略，避免悬空指针。
   */
  contentPath?: string;
  codeSnippets: ICodeSnippet[];
  /** 精选视频（必须引用 type 为 video 的资料）。 */
  videos: IResourceRef[];
  /** 文档、图文与交互式教程（必须引用 type 不为 video 的资料）。 */
  references: IResourceRef[];
  caseIds: CaseId[];
  pitfalls: IPitfall[];
  checklist: IChecklistItem[];
}
