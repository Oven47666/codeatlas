import type { ICodeSnippet } from './code';
import type { IDepthItem, IKnowledgeConnections, IPlainIntro } from './pedagogy';
import type {
  CaseId,
  CodeLanguage,
  ContentStatus,
  Difficulty,
  IsoYearMonth,
  KnowledgeStability,
  LessonId,
  ModuleId,
  Priority,
  ResourceId,
  SubjectId,
  TermId,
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

/** AI 协作与排雷卡：约束提示词、AI 常见暗坑与人工验收口诀。 */
export interface IAiGuidance {
  /** 可一键复制给 AI 的结构化需求提示词（Spec Prompt）。 */
  specPrompt: string;
  /** AI 在本知识点最易产出的静默错误与暗坑。 */
  commonAiTraps: string[];
  /** 人工审查 AI 生成代码时的核对口诀。 */
  reviewChecklist: string[];
}

/** 交互式“给 AI 代码找茬”挑战。 */
export interface IDebugChallenge {
  title: string;
  buggyCode: string;
  language: CodeLanguage;
  hint: string;
  fixedCode: string;
  explanation: string;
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
  /** 学前导读“先打个比方”：先用生活例子讲明白，再给专业定义（可选，published 的 MVP 知识点应提供）。 */
  plainIntro?: IPlainIntro;
  /** 学前导读“开始前先弄懂这几个词”：引用术语表条目，学习者可逐个展开（可选）。 */
  keyTerms?: TermId[];
  /** 学前导读“学到什么程度”：必须掌握 / 理解即可 / 用时查询 / 交给 AI（可选）。 */
  depthGuide?: IDepthItem[];
  /** 知识关联：建立在哪些旧知识上、以后会用在哪里（可选）。 */
  connections?: IKnowledgeConnections;
  difficulty: Difficulty;
  estimatedMinutes: number;
  priority: Priority;
  /** 知识保鲜度（默认视为 `evergreen`）。 */
  stability?: KnowledgeStability;
  /** 最近复核月份（`YYYY-MM`，例如 `'2026-12'`）。 */
  lastVerifiedAt?: IsoYearMonth;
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
  /** AI 协作与排雷卡（可选）。 */
  aiGuidance?: IAiGuidance;
  /** “给 AI 代码找茬”挑战（可选）。 */
  debugChallenge?: IDebugChallenge;
  checklist: IChecklistItem[];
}
