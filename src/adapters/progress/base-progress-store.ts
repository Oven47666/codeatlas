import { applyReview, type ReviewAction } from '../../core/progress/review';
import { mergeProgressSnapshots } from '../../core/progress/merge';
import {
  applyBookmark,
  applyChecklistToggle,
  applyLessonStatus,
  applyNoteDelete,
  applyNoteSave,
  applyReading,
  applyVisit,
  bookmarkKey,
  createEmptySnapshot,
  isActiveBookmark,
  isActiveNote,
  type IChecklistToggle,
} from '../../core/progress/reducers';
import type {
  BookmarkKind,
  IBookmark,
  IImportReport,
  ILessonProgress,
  INote,
  IProgressBackup,
  IProgressSnapshot,
  ImportMode,
  IsoDateTime,
  LessonId,
  LessonStatus,
} from '../../types';
import { createBackup, DEFAULT_APP_INFO, parseBackup, type IAppInfo } from './backup';
import type { IProgressStore, ProgressListener, ProgressStoreKind } from './progress-store';

export interface IProgressStoreOptions {
  /** 可注入时钟，便于测试。 */
  now?: () => Date;
  /** 写入备份文件的应用信息。 */
  app?: IAppInfo;
}

/**
 * 进度存储的通用实现：内存快照 + 纯函数 reducer + 订阅通知。
 * 子类只需实现 `persist`（把快照写入具体介质）。
 */
export abstract class BaseProgressStore implements IProgressStore {
  abstract readonly kind: ProgressStoreKind;
  protected snapshot: IProgressSnapshot;
  protected readonly clock: () => Date;
  private readonly app: IAppInfo;
  private readonly listeners = new Set<ProgressListener>();

  protected constructor(initial: IProgressSnapshot | null, options: IProgressStoreOptions = {}) {
    this.clock = options.now ?? (() => new Date());
    this.app = options.app ?? DEFAULT_APP_INFO;
    this.snapshot = initial ?? createEmptySnapshot(this.nowIso());
  }

  /** 把快照写入持久介质。写入失败应自行处理（例如回调告警），不得抛出导致内存状态回滚。 */
  protected abstract persist(snapshot: IProgressSnapshot): void | Promise<void>;

  readonly getSnapshot = (): IProgressSnapshot => this.snapshot;

  readonly subscribe = (listener: ProgressListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  hydrate(): Promise<void> {
    return Promise.resolve();
  }

  getLessonProgress(lessonId: LessonId): ILessonProgress | undefined {
    return this.snapshot.lessons[lessonId];
  }

  async setLessonStatus(lessonId: LessonId, status: LessonStatus): Promise<ILessonProgress | undefined> {
    await this.apply((snapshot, now) => applyLessonStatus(snapshot, lessonId, status, now));
    return this.snapshot.lessons[lessonId];
  }

  async toggleChecklistItem(toggle: IChecklistToggle): Promise<ILessonProgress | undefined> {
    await this.apply((snapshot, now) => applyChecklistToggle(snapshot, toggle, now));
    return this.snapshot.lessons[toggle.lessonId];
  }

  async recordVisit(lessonId: LessonId): Promise<void> {
    await this.apply((snapshot, now) => applyVisit(snapshot, lessonId, now));
  }

  async recordReading(lessonId: LessonId, percent: number): Promise<void> {
    await this.apply((snapshot, now) => applyReading(snapshot, lessonId, percent, now));
  }

  isBookmarked(kind: BookmarkKind, targetId: string): boolean {
    return isActiveBookmark(this.snapshot.bookmarks[bookmarkKey(kind, targetId)]);
  }

  listBookmarks(): IBookmark[] {
    return Object.values(this.snapshot.bookmarks)
      .filter(isActiveBookmark)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async setBookmark(kind: BookmarkKind, targetId: string, bookmarked: boolean): Promise<void> {
    await this.apply((snapshot, now) => applyBookmark(snapshot, kind, targetId, bookmarked, now));
  }

  getNote(lessonId: LessonId): INote | undefined {
    const note = this.snapshot.notes[lessonId];
    return isActiveNote(note) ? note : undefined;
  }

  async review(lessonId: LessonId, action: ReviewAction): Promise<void> {
    await this.apply((snapshot, now) => applyReview(snapshot, lessonId, action, now));
  }

  async saveNote(lessonId: LessonId, content: string): Promise<void> {
    await this.apply((snapshot, now) => applyNoteSave(snapshot, lessonId, content, now));
  }

  async deleteNote(lessonId: LessonId): Promise<void> {
    await this.apply((snapshot, now) => applyNoteDelete(snapshot, lessonId, now));
  }

  exportBackup(): IProgressBackup {
    return createBackup(this.snapshot, this.nowIso(), this.app);
  }

  async importBackup(input: unknown, mode: ImportMode): Promise<IImportReport> {
    const backup = parseBackup(input);
    return this.mergeSnapshot(backup.data, mode);
  }

  async mergeSnapshot(incoming: IProgressSnapshot, mode: ImportMode): Promise<IImportReport> {
    const { snapshot, report } = mergeProgressSnapshots(this.snapshot, incoming, mode, this.nowIso());
    if (snapshot !== this.snapshot) await this.commit(snapshot);
    return report;
  }

  async reset(): Promise<void> {
    await this.commit(createEmptySnapshot(this.nowIso()));
  }

  protected nowIso(): IsoDateTime {
    return this.clock().toISOString();
  }

  /** 应用一个 reducer；无变化时不持久化、不通知。 */
  protected async apply(update: (snapshot: IProgressSnapshot, now: IsoDateTime) => IProgressSnapshot): Promise<void> {
    const next = update(this.snapshot, this.nowIso());
    if (next !== this.snapshot) await this.commit(next);
  }

  protected async commit(next: IProgressSnapshot): Promise<void> {
    this.snapshot = next;
    this.emit();
    await this.persist(next);
  }

  /** 外部来源的变更（如其他标签页写入）：替换快照并通知，但不回写持久层。 */
  protected replaceFromExternal(next: IProgressSnapshot): void {
    if (next === this.snapshot) return;
    this.snapshot = next;
    this.emit();
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener();
  }
}

/** 纯内存实现：用于测试、SSR 预渲染，或浏览器存储不可用时的降级。 */
export class MemoryProgressStore extends BaseProgressStore {
  readonly kind = 'memory' as const;

  constructor(initial: IProgressSnapshot | null = null, options: IProgressStoreOptions = {}) {
    super(initial, options);
  }

  protected persist(): void {
    // 内存实现无需写入任何介质，快照已保存在 this.snapshot 中。
  }
}
