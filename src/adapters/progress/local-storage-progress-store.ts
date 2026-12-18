import type { IProgressSnapshot } from '../../types';
import { progressSnapshotSchema } from '../../types/schemas/progress.schema';
import { AdapterError, formatZodIssues } from '../shared/errors';
import { BaseProgressStore, type IProgressStoreOptions } from './base-progress-store';

export const DEFAULT_PROGRESS_STORAGE_KEY = 'codeatlas:progress:v1';

/** Web Storage 的最小子集，便于注入内存实现做测试。 */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface ILocalStorageProgressStoreOptions extends IProgressStoreOptions {
  /** 默认使用 globalThis.localStorage；不可用时自动降级为内存存储并通过 onError 告知。 */
  storage?: StorageLike;
  storageKey?: string;
  /** 存储不可用、数据损坏、写入失败时回调（默认 console.warn）。 */
  onError?: (error: AdapterError) => void;
  /** 监听其他标签页的写入并实时同步，默认 true（仅浏览器环境生效）。 */
  syncAcrossTabs?: boolean;
}

/** 基于 Map 的内存 Storage。 */
export function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

function resolveStorage(explicit: StorageLike | undefined): { storage: StorageLike; degraded: boolean } {
  if (explicit) return { storage: explicit, degraded: false };
  try {
    const candidate = (globalThis as { localStorage?: StorageLike }).localStorage;
    if (candidate) {
      const probeKey = '__codeatlas_probe__';
      candidate.setItem(probeKey, '1');
      candidate.removeItem(probeKey);
      return { storage: candidate, degraded: false };
    }
  } catch {
    // Safari 隐私模式、禁用 Cookie 的嵌入页等场景访问 localStorage 会抛错，走降级。
  }
  return { storage: createMemoryStorage(), degraded: true };
}

/**
 * 从存储读取快照。数据损坏时把原始内容另存为 `<key>:corrupt:<时间>` 便于人工恢复，然后返回 null（以空进度启动）。
 */
function readSnapshot(
  storage: StorageLike,
  key: string,
  onError: (error: AdapterError) => void,
  now: () => Date,
): IProgressSnapshot | null {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch (cause) {
    onError(new AdapterError('STORAGE', '读取本地学习进度失败', { cause }));
    return null;
  }
  if (raw === null) return null;
  const rawText = raw;

  const quarantine = (details: string[]): null => {
    const backupKey = `${key}:corrupt:${now().toISOString()}`;
    try {
      storage.setItem(backupKey, rawText);
    } catch {
      // 空间不足时无法另存，仍然以空进度启动，原始数据保留在原键直到下次写入。
    }
    onError(
      new AdapterError('INVALID_DATA', `本地学习进度数据已损坏，原始数据已另存为 ${backupKey}，本次以空进度启动`, {
        details,
      }),
    );
    return null;
  };

  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return quarantine(['不是合法的 JSON']);
  }
  const parsed = progressSnapshotSchema.safeParse(json);
  if (!parsed.success) return quarantine(formatZodIssues(parsed.error));
  return parsed.data;
}

const defaultOnError = (error: AdapterError): void => {
  console.warn(`[CodeAtlas] ${error.message}`, error.details);
};

/** 默认进度存储：localStorage 持久化，支持多标签页实时同步与损坏数据隔离。 */
export class LocalStorageProgressStore extends BaseProgressStore {
  readonly kind = 'local-storage' as const;
  private readonly storage: StorageLike;
  private readonly storageKey: string;
  private readonly onError: (error: AdapterError) => void;
  private detachStorageListener: (() => void) | null = null;

  constructor(options: ILocalStorageProgressStoreOptions = {}) {
    const onError = options.onError ?? defaultOnError;
    const { storage, degraded } = resolveStorage(options.storage);
    const storageKey = options.storageKey ?? DEFAULT_PROGRESS_STORAGE_KEY;
    const now = options.now ?? (() => new Date());
    super(readSnapshot(storage, storageKey, onError, now), options);

    this.storage = storage;
    this.storageKey = storageKey;
    this.onError = onError;
    if (degraded) {
      onError(new AdapterError('STORAGE', '浏览器禁止访问 localStorage，学习进度只在本次会话内有效，请及时导出 JSON 备份'));
    }
    if (options.syncAcrossTabs !== false) this.attachStorageListener(now);
  }

  dispose(): void {
    this.detachStorageListener?.();
    this.detachStorageListener = null;
  }

  protected persist(snapshot: IProgressSnapshot): void {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(snapshot));
    } catch (cause) {
      this.onError(
        new AdapterError('STORAGE', '保存学习进度失败（浏览器存储空间可能已满），请导出 JSON 备份后清理空间', { cause }),
      );
    }
  }

  private attachStorageListener(now: () => Date): void {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const handler = (event: StorageEvent): void => {
      // key 为 null 表示其他标签页调用了 localStorage.clear()。
      if (event.key !== null && event.key !== this.storageKey) return;
      const next = readSnapshot(this.storage, this.storageKey, this.onError, now);
      this.replaceFromExternal(next ?? this.emptySnapshot());
    };
    window.addEventListener('storage', handler);
    this.detachStorageListener = () => window.removeEventListener('storage', handler);
  }

  private emptySnapshot(): IProgressSnapshot {
    return {
      schemaVersion: this.snapshot.schemaVersion,
      lessons: {},
      visits: {},
      reading: {},
      reviews: {},
      bookmarks: {},
      notes: {},
      updatedAt: this.nowIso(),
    };
  }
}
