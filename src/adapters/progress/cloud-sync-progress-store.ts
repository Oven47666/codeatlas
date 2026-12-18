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
import { progressSnapshotSchema } from '../../types/schemas/progress.schema';
import { AdapterError, formatZodIssues } from '../shared/errors';
import type { IChecklistToggle, IProgressStore, ProgressListener } from './progress-store';

/**
 * 远端传输层（预留给 Supabase / PostgreSQL / 自建 API 实现）。
 * 只负责“读一份快照 / 写一份快照”，合并逻辑由 CloudSyncProgressStore 统一处理。
 */
export interface IRemoteProgressTransport {
  readonly id: string;
  /** 拉取远端快照的原始 JSON；远端尚无数据时返回 null。返回值会经过 Zod 校验。 */
  pull(signal?: AbortSignal): Promise<unknown>;
  /** 推送合并后的完整快照（服务端可再按记录 updatedAt 合并一次以应对并发）。 */
  push(snapshot: IProgressSnapshot, signal?: AbortSignal): Promise<void>;
}

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';

export interface ISyncState {
  status: SyncStatus;
  lastSyncedAt: IsoDateTime | null;
  lastError: string | null;
}

export interface ICloudSyncOptions {
  /** 本地写入后延迟多久自动同步（合并连续操作），默认 2000ms。 */
  autoSyncDelayMs?: number;
  /** 恢复联网时自动同步，默认 true（仅浏览器环境生效）。 */
  syncOnReconnect?: boolean;
  now?: () => Date;
  /** 可注入的联网检测，默认读取 navigator.onLine。 */
  isOnline?: () => boolean;
}

function defaultIsOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

/**
 * 预留：云同步进度存储（装饰器）。
 *
 * - 所有读写先作用于本地存储（离线优先，断网时照常使用）；
 * - 写入后防抖触发同步：拉取远端 → 按记录 updatedAt 合并进本地 → 推送合并结果；
 * - 同步失败只更新同步状态，不影响本地数据，也不会向页面抛错。
 */
export class CloudSyncProgressStore implements IProgressStore {
  readonly kind = 'cloud-sync' as const;
  private readonly local: IProgressStore;
  private readonly transport: IRemoteProgressTransport;
  private readonly autoSyncDelayMs: number;
  private readonly clock: () => Date;
  private readonly isOnline: () => boolean;
  private state: ISyncState = { status: 'idle', lastSyncedAt: null, lastError: null };
  private readonly stateListeners = new Set<() => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inflight: Promise<ISyncState> | null = null;
  private detachOnline: (() => void) | null = null;

  constructor(local: IProgressStore, transport: IRemoteProgressTransport, options: ICloudSyncOptions = {}) {
    this.local = local;
    this.transport = transport;
    this.autoSyncDelayMs = options.autoSyncDelayMs ?? 2000;
    this.clock = options.now ?? (() => new Date());
    this.isOnline = options.isOnline ?? defaultIsOnline;
    if (options.syncOnReconnect !== false && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      const handler = (): void => {
        void this.syncNow();
      };
      window.addEventListener('online', handler);
      this.detachOnline = () => window.removeEventListener('online', handler);
    }
  }

  // ---- 读取：直接委托本地 ----
  readonly getSnapshot = (): IProgressSnapshot => this.local.getSnapshot();
  readonly subscribe = (listener: ProgressListener): (() => void) => this.local.subscribe(listener);
  getLessonProgress(lessonId: LessonId): ILessonProgress | undefined {
    return this.local.getLessonProgress(lessonId);
  }
  isBookmarked(kind: BookmarkKind, targetId: string): boolean {
    return this.local.isBookmarked(kind, targetId);
  }
  listBookmarks(): IBookmark[] {
    return this.local.listBookmarks();
  }
  getNote(lessonId: LessonId): INote | undefined {
    return this.local.getNote(lessonId);
  }
  exportBackup(): IProgressBackup {
    return this.local.exportBackup();
  }

  async hydrate(): Promise<void> {
    await this.local.hydrate();
    await this.syncNow();
  }

  // ---- 写入：本地写入后调度同步 ----
  async setLessonStatus(lessonId: LessonId, status: LessonStatus): Promise<ILessonProgress | undefined> {
    return this.afterWrite(await this.local.setLessonStatus(lessonId, status));
  }
  async toggleChecklistItem(toggle: IChecklistToggle): Promise<ILessonProgress | undefined> {
    return this.afterWrite(await this.local.toggleChecklistItem(toggle));
  }
  async recordVisit(lessonId: LessonId): Promise<void> {
    this.afterWrite(await this.local.recordVisit(lessonId));
  }

  async recordReading(lessonId: LessonId, percent: number): Promise<void> {
    this.afterWrite(await this.local.recordReading(lessonId, percent));
  }
  async setBookmark(kind: BookmarkKind, targetId: string, bookmarked: boolean): Promise<void> {
    this.afterWrite(await this.local.setBookmark(kind, targetId, bookmarked));
  }
  async review(lessonId: LessonId, action: import('../../core/progress/review').ReviewAction): Promise<void> {
    this.afterWrite(await this.local.review(lessonId, action));
  }
  async saveNote(lessonId: LessonId, content: string): Promise<void> {
    this.afterWrite(await this.local.saveNote(lessonId, content));
  }
  async deleteNote(lessonId: LessonId): Promise<void> {
    this.afterWrite(await this.local.deleteNote(lessonId));
  }
  async importBackup(input: unknown, mode: ImportMode): Promise<IImportReport> {
    return this.afterWrite(await this.local.importBackup(input, mode));
  }
  async mergeSnapshot(incoming: IProgressSnapshot, mode: ImportMode): Promise<IImportReport> {
    return this.afterWrite(await this.local.mergeSnapshot(incoming, mode));
  }

  /** 清空本地并以空快照覆盖远端（不先拉取合并，否则远端数据会被合并回来）。 */
  async reset(): Promise<void> {
    await this.local.reset();
    this.cancelScheduledSync();
    if (!this.isOnline()) {
      this.setState({ status: 'offline', lastError: '离线状态下仅清空了本地数据，联网后远端数据仍会同步回来' });
      return;
    }
    try {
      await this.transport.push(this.local.getSnapshot());
      this.setState({ status: 'idle', lastSyncedAt: this.clock().toISOString(), lastError: null });
    } catch (cause) {
      this.setState({ status: 'error', lastError: describeError(cause) });
    }
  }

  // ---- 同步状态 ----
  getSyncState(): ISyncState {
    return this.state;
  }

  subscribeSyncState(listener: () => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  /** 立即同步（并发调用会合并为同一次）。永不抛错，结果体现在返回的同步状态中。 */
  syncNow(): Promise<ISyncState> {
    this.cancelScheduledSync();
    this.inflight ??= this.runSync().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  dispose(): void {
    this.cancelScheduledSync();
    this.detachOnline?.();
    this.detachOnline = null;
    this.local.dispose?.();
  }

  private async runSync(): Promise<ISyncState> {
    if (!this.isOnline()) {
      this.setState({ status: 'offline' });
      return this.state;
    }
    this.setState({ status: 'syncing' });
    try {
      const remote = await this.transport.pull();
      if (remote !== null && remote !== undefined) {
        const parsed = progressSnapshotSchema.safeParse(remote);
        if (!parsed.success) {
          throw new AdapterError('INVALID_DATA', `远端进度数据不符合契约（${this.transport.id}）`, {
            details: formatZodIssues(parsed.error),
          });
        }
        await this.local.mergeSnapshot(parsed.data, 'merge');
      }
      await this.transport.push(this.local.getSnapshot());
      this.setState({ status: 'idle', lastSyncedAt: this.clock().toISOString(), lastError: null });
    } catch (cause) {
      this.setState({ status: 'error', lastError: describeError(cause) });
    }
    return this.state;
  }

  private afterWrite<T>(result: T): T {
    this.cancelScheduledSync();
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.syncNow();
    }, this.autoSyncDelayMs);
    return result;
  }

  private cancelScheduledSync(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private setState(patch: Partial<ISyncState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of [...this.stateListeners]) listener();
  }
}

function describeError(cause: unknown): string {
  if (cause instanceof AdapterError) return cause.message;
  if (cause instanceof Error) return cause.message;
  return String(cause);
}
