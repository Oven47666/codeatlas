import type { IChecklistToggle } from '../../core/progress/reducers';
import type {
  BookmarkKind,
  IBookmark,
  IImportReport,
  ILessonProgress,
  INote,
  IProgressBackup,
  IProgressSnapshot,
  ImportMode,
  LessonId,
  LessonStatus,
} from '../../types';

export type { IChecklistToggle };

export type ProgressStoreKind = 'local-storage' | 'memory' | 'cloud-sync';
export type ProgressListener = () => void;

/**
 * 进度、收藏、自检状态与笔记的持久化层。
 *
 * 设计要点：
 * - 读取同步、写入异步：getSnapshot / subscribe 可直接交给 React `useSyncExternalStore`，
 *   写入返回 Promise，使云端实现可以无缝替换本地实现；
 * - 快照不可变：任何变更都会产生新对象，无变化时保持原引用，避免无意义的重渲染；
 * - 进度唯一事实来源：按 lessonId 存储一次，两条轨道的完成率均由此计算。
 *
 * 当前实现：LocalStorageProgressStore（默认）、MemoryProgressStore（测试 / 存储不可用时）。
 * 预留实现：CloudSyncProgressStore（装饰任意本地实现，经 IRemoteProgressTransport 同步）。
 */
export interface IProgressStore {
  readonly kind: ProgressStoreKind;

  /** 当前快照（同一状态下返回同一引用）。可直接作为 useSyncExternalStore 的 getSnapshot。 */
  getSnapshot(): IProgressSnapshot;
  /** 订阅变更，返回取消订阅函数。可直接作为 useSyncExternalStore 的 subscribe。 */
  subscribe(listener: ProgressListener): () => void;
  /** 从持久层或远端加载数据。本地实现在构造时已同步加载，此方法立即完成。 */
  hydrate(): Promise<void>;

  getLessonProgress(lessonId: LessonId): ILessonProgress | undefined;
  /** 显式设置学习状态；返回更新后的记录（重置未学习过的知识点时为 undefined）。 */
  setLessonStatus(lessonId: LessonId, status: LessonStatus): Promise<ILessonProgress | undefined>;
  /** 勾选 / 取消自检项，全部勾选时自动完成。 */
  toggleChecklistItem(toggle: IChecklistToggle): Promise<ILessonProgress | undefined>;
  recordVisit(lessonId: LessonId): Promise<void>;
  /** 记录浏览进度（读到正文的百分之几，只增不减）。 */
  recordReading(lessonId: LessonId, percent: number): Promise<void>;

  isBookmarked(kind: BookmarkKind, targetId: string): boolean;
  /** 有效收藏（不含已删除），按收藏时间倒序。 */
  listBookmarks(): IBookmark[];
  setBookmark(kind: BookmarkKind, targetId: string, bookmarked: boolean): Promise<void>;

  /** 有效笔记（已删除的返回 undefined）。 */
  getNote(lessonId: LessonId): INote | undefined;
  review(lessonId: LessonId, action: import('../../core/progress/review').ReviewAction): Promise<void>;
  saveNote(lessonId: LessonId, content: string): Promise<void>;
  deleteNote(lessonId: LessonId): Promise<void>;

  /** 生成 JSON 备份对象（序列化与文件名见 backup.ts）。 */
  exportBackup(): IProgressBackup;
  /** 导入备份：接受 JSON 字符串或已解析对象，先经 Zod 校验，失败抛出 AdapterError 且不改动现有数据。 */
  importBackup(input: unknown, mode: ImportMode): Promise<IImportReport>;
  /** 合并一个已校验的快照（云同步与导入共用）。 */
  mergeSnapshot(incoming: IProgressSnapshot, mode: ImportMode): Promise<IImportReport>;
  /** 清空全部本地学习数据。 */
  reset(): Promise<void>;

  /** 释放事件监听与定时器。 */
  dispose?(): void;
}
