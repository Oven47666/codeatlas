import type { IsoDateTime, LessonId, TrackId } from './common';

export const LESSON_STATUSES = ['not_started', 'in_progress', 'completed'] as const;
export type LessonStatus = (typeof LESSON_STATUSES)[number];

/** 完成来源：manual = 用户手动标记；checklist = 自检清单全部勾选后自动完成。 */
export const COMPLETION_SOURCES = ['manual', 'checklist'] as const;
export type CompletionSource = (typeof COMPLETION_SOURCES)[number];

export const BOOKMARK_KINDS = ['lesson', 'case', 'resource', 'snippet', 'cheatsheet'] as const;
export type BookmarkKind = (typeof BOOKMARK_KINDS)[number];

/** replace = 用备份整体覆盖；merge = 按记录 updatedAt 后写优先合并。 */
export const IMPORT_MODES = ['replace', 'merge'] as const;
export type ImportMode = (typeof IMPORT_MODES)[number];

export const PROGRESS_SCHEMA_VERSION = 1;

/** 阅读位置达到正文的这个百分比，视为“已读完”。 */
export const READ_THROUGH_PERCENT = 90;

/**
 * 知识点的投入程度（由浏览记录与学习状态共同推出，用于目录、路线图与首页的统一展示）：
 * unvisited = 没打开过；browsing = 打开过但没读完；read = 读到了 READ_THROUGH_PERCENT；completed = 标记完成或自检全部通过。
 */
export const LESSON_ENGAGEMENTS = ['unvisited', 'browsing', 'read', 'completed'] as const;
export type LessonEngagement = (typeof LESSON_ENGAGEMENTS)[number];
export const BACKUP_FORMAT = 'codeatlas-progress-backup';

/**
 * 单个知识点的学习状态。进度的唯一事实来源：按 lessonId 存储一次，
 * MVP 与全知识两条轨道的完成率都由各自的 lessonId 集合从这里动态计算。
 * 只有显式操作（标记状态、勾选自检项）才会改变记录并刷新 updatedAt。
 */
export interface ILessonProgress {
  lessonId: LessonId;
  status: LessonStatus;
  checkedItemIds: string[];
  /** 仅 status 为 completed 时非空。 */
  completionSource: CompletionSource | null;
  /** 仅 status 为 completed 时非空。 */
  completedAt: IsoDateTime | null;
  updatedAt: IsoDateTime;
}

/** 收藏。删除采用墓碑（deletedAt），保证跨设备同步时删除可以传播。 */
export interface IBookmark {
  /** 固定格式 `${kind}:${targetId}`。 */
  key: string;
  kind: BookmarkKind;
  targetId: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  deletedAt: IsoDateTime | null;
}

/** 知识点笔记（Markdown 纯文本）。删除采用墓碑。 */
export interface INote {
  lessonId: LessonId;
  content: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  deletedAt: IsoDateTime | null;
}

/** 随堂练习独立记录，答对题不会自动标记课程完成。 */
export interface IPracticeReview {
  stage: number;
  mistakes: number;
  due: IsoDateTime | null;
  starred: boolean;
  updatedAt: IsoDateTime;
}

/** 进度快照：持久化、导出备份与云同步的统一载荷。 */
export interface IProgressSnapshot {
  schemaVersion: typeof PROGRESS_SCHEMA_VERSION;
  lessons: Record<LessonId, ILessonProgress>;
  /** 最近访问时间，独立于学习状态存储，合并时取较新值，避免“浏览”覆盖其他设备上的“完成”。 */
  visits: Record<LessonId, IsoDateTime>;
  /** 浏览进度：每个知识点读到过的最远位置（0-100，按 10 取整）。只增不减，合并时取较大值。 */
  reading: Record<LessonId, number>;
  reviews: Record<LessonId, IPracticeReview>;
  bookmarks: Record<string, IBookmark>;
  notes: Record<LessonId, INote>;
  updatedAt: IsoDateTime;
}

/** JSON 备份文件格式。 */
export interface IProgressBackup {
  format: typeof BACKUP_FORMAT;
  schemaVersion: typeof PROGRESS_SCHEMA_VERSION;
  exportedAt: IsoDateTime;
  app: { name: string; version: string };
  data: IProgressSnapshot;
}

export interface IMergeCounter {
  added: number;
  updated: number;
  unchanged: number;
  /** 仅 replace 模式可能非 0：本地有而备份中没有、因此被移除的记录数。 */
  removed: number;
}

/** 导入 / 合并结果报告。 */
export interface IImportReport {
  mode: ImportMode;
  lessons: IMergeCounter;
  visits: IMergeCounter;
  reading: IMergeCounter;
  reviews: IMergeCounter;
  bookmarks: IMergeCounter;
  notes: IMergeCounter;
}

/** 某学科某轨道的进度统计（由 lessonId 集合动态计算）。 */
export interface ITrackProgressStats {
  track: TrackId;
  total: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  /** 打开过的知识点数（包括已读完与已完成）。 */
  opened: number;
  /** 已读完或已完成的知识点数。 */
  readThrough: number;
  /** 0-1 之间，total 为 0 时为 0。 */
  completionRate: number;
  totalMinutes: number;
  completedMinutes: number;
}
