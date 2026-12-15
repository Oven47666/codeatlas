import { describe, expect, it, vi } from 'vitest';
import type { IProgressSnapshot } from '../../types';
import { serializeBackup } from '../progress/backup';
import { MemoryProgressStore } from '../progress/base-progress-store';
import { CloudSyncProgressStore, type IRemoteProgressTransport } from '../progress/cloud-sync-progress-store';
import {
  createMemoryStorage,
  DEFAULT_PROGRESS_STORAGE_KEY,
  LocalStorageProgressStore,
} from '../progress/local-storage-progress-store';
import { AdapterError } from '../shared/errors';

/** 可手动推进的时钟，保证 updatedAt 可预测。 */
function makeClock(start = Date.parse('2026-12-14T08:00:00.000Z')) {
  let current = start;
  return {
    now: () => new Date(current),
    tick: (ms = 1000) => {
      current += ms;
    },
  };
}

const ITEMS = ['can-explain', 'can-write'] as const;

describe('LocalStorageProgressStore', () => {
  it('勾选全部自检项自动完成，取消后回到进行中', async () => {
    const store = new LocalStorageProgressStore({ storage: createMemoryStorage(), syncAcrossTabs: false });
    await store.toggleChecklistItem({ lessonId: 'demo-loops', itemId: 'can-explain', checked: true, allItemIds: ITEMS });
    expect(store.getLessonProgress('demo-loops')?.status).toBe('in_progress');

    await store.toggleChecklistItem({ lessonId: 'demo-loops', itemId: 'can-write', checked: true, allItemIds: ITEMS });
    expect(store.getLessonProgress('demo-loops')).toMatchObject({ status: 'completed', completionSource: 'checklist' });

    await store.toggleChecklistItem({ lessonId: 'demo-loops', itemId: 'can-write', checked: false, allItemIds: ITEMS });
    expect(store.getLessonProgress('demo-loops')).toMatchObject({
      status: 'in_progress',
      completionSource: null,
      completedAt: null,
    });
  });

  it('手动标记的完成不会因取消勾选而撤销', async () => {
    const store = new LocalStorageProgressStore({ storage: createMemoryStorage(), syncAcrossTabs: false });
    await store.setLessonStatus('demo-loops', 'completed');
    await store.toggleChecklistItem({ lessonId: 'demo-loops', itemId: 'can-write', checked: true, allItemIds: ITEMS });
    await store.toggleChecklistItem({ lessonId: 'demo-loops', itemId: 'can-write', checked: false, allItemIds: ITEMS });
    expect(store.getLessonProgress('demo-loops')).toMatchObject({ status: 'completed', completionSource: 'manual' });
  });

  it('拒绝不属于该知识点的自检项', async () => {
    const store = new MemoryProgressStore();
    await expect(
      store.toggleChecklistItem({ lessonId: 'demo-loops', itemId: 'unknown', checked: true, allItemIds: ITEMS }),
    ).rejects.toThrow(RangeError);
  });

  it('写入后可从同一存储恢复；无变化的操作不产生新快照也不通知', async () => {
    const storage = createMemoryStorage();
    const first = new LocalStorageProgressStore({ storage, syncAcrossTabs: false });
    await first.setLessonStatus('demo-basics', 'completed');
    await first.setBookmark('lesson', 'demo-basics', true);
    await first.saveNote('demo-basics', '列表推导式比 map 更易读');

    const second = new LocalStorageProgressStore({ storage, syncAcrossTabs: false });
    expect(second.getLessonProgress('demo-basics')?.status).toBe('completed');
    expect(second.isBookmarked('lesson', 'demo-basics')).toBe(true);
    expect(second.getNote('demo-basics')?.content).toBe('列表推导式比 map 更易读');

    const listener = vi.fn();
    second.subscribe(listener);
    const before = second.getSnapshot();
    await second.setLessonStatus('demo-basics', 'completed');
    expect(second.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });

  it('数据损坏时另存原始内容并以空进度启动', () => {
    const storage = createMemoryStorage();
    storage.setItem(DEFAULT_PROGRESS_STORAGE_KEY, '{"schemaVersion":1,"lessons":"broken"}');
    const errors: AdapterError[] = [];
    const store = new LocalStorageProgressStore({ storage, syncAcrossTabs: false, onError: (error) => errors.push(error) });

    expect(store.getSnapshot().lessons).toEqual({});
    expect(errors[0]?.code).toBe('INVALID_DATA');
    const backupKey = /另存为 (\S+)，/.exec(errors[0]?.message ?? '')?.[1];
    expect(backupKey && storage.getItem(backupKey)).toBe('{"schemaVersion":1,"lessons":"broken"}');
  });

  it('存储写入失败时告警但保留内存状态', async () => {
    const storage = createMemoryStorage();
    const failing = {
      ...storage,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const errors: AdapterError[] = [];
    const store = new LocalStorageProgressStore({ storage: failing, syncAcrossTabs: false, onError: (e) => errors.push(e) });
    await store.setLessonStatus('demo-basics', 'completed');
    expect(store.getLessonProgress('demo-basics')?.status).toBe('completed');
    expect(errors.map((e) => e.code)).toEqual(['STORAGE']);
  });
});

describe('JSON 备份导入 / 导出', () => {
  it('导出后导入（replace）完全还原，并给出统计', async () => {
    const clock = makeClock();
    const source = new MemoryProgressStore(null, { now: clock.now });
    await source.setLessonStatus('demo-basics', 'completed');
    await source.recordVisit('demo-loops');
    await source.setBookmark('case', 'demo-case-loops', true);
    const json = serializeBackup(source.exportBackup());

    const target = new MemoryProgressStore(null, { now: clock.now });
    await target.setLessonStatus('demo-internals', 'in_progress');
    const report = await target.importBackup(json, 'replace');

    expect(target.getSnapshot().lessons).toEqual(source.getSnapshot().lessons);
    expect(report.lessons).toEqual({ added: 1, updated: 0, unchanged: 0, removed: 1 });
    expect(target.isBookmarked('case', 'demo-case-loops')).toBe(true);
  });

  it('merge 模式按记录 updatedAt 后写优先，删除（墓碑）可以传播', async () => {
    const clock = makeClock();
    const deviceA = new MemoryProgressStore(null, { now: clock.now });
    const deviceB = new MemoryProgressStore(null, { now: clock.now });

    await deviceA.setLessonStatus('demo-basics', 'in_progress');
    await deviceA.setBookmark('lesson', 'demo-basics', true);
    clock.tick();
    await deviceB.setLessonStatus('demo-basics', 'completed');
    await deviceB.setLessonStatus('demo-loops', 'in_progress');
    clock.tick();
    await deviceA.setBookmark('lesson', 'demo-basics', false);

    const report = await deviceB.mergeSnapshot(deviceA.getSnapshot(), 'merge');
    expect(deviceB.getLessonProgress('demo-basics')?.status).toBe('completed');
    expect(deviceB.getLessonProgress('demo-loops')?.status).toBe('in_progress');
    expect(report.lessons).toEqual({ added: 0, updated: 0, unchanged: 1, removed: 0 });

    const reverse = await deviceA.mergeSnapshot(deviceB.getSnapshot(), 'merge');
    expect(deviceA.getLessonProgress('demo-basics')?.status).toBe('completed');
    expect(reverse.lessons.added).toBe(1);
    expect(deviceA.isBookmarked('lesson', 'demo-basics')).toBe(false);
  });

  it('拒绝损坏、非本站或来自更新版本的备份，且不改动现有数据', async () => {
    const store = new MemoryProgressStore();
    await store.setLessonStatus('demo-basics', 'completed');
    const before = store.getSnapshot();

    await expect(store.importBackup('{not json', 'merge')).rejects.toMatchObject({ code: 'INVALID_DATA' });
    await expect(store.importBackup({ hello: 'world' }, 'merge')).rejects.toMatchObject({ code: 'INVALID_DATA' });
    await expect(
      store.importBackup({ format: 'codeatlas-progress-backup', schemaVersion: 99 }, 'merge'),
    ).rejects.toMatchObject({ code: 'VERSION_MISMATCH' });
    const broken = { ...store.exportBackup(), data: { ...before, lessons: { x: { lessonId: 'y' } } } };
    await expect(store.importBackup(broken, 'replace')).rejects.toBeInstanceOf(AdapterError);
    expect(store.getSnapshot()).toBe(before);
  });
});

describe('CloudSyncProgressStore（预留实现）', () => {
  function makeTransport(initial: IProgressSnapshot | null) {
    let remote: IProgressSnapshot | null = initial;
    const transport: IRemoteProgressTransport = {
      id: 'fake',
      pull: () => Promise.resolve(remote === null ? null : structuredClone(remote)),
      push: (snapshot) => {
        remote = structuredClone(snapshot);
        return Promise.resolve();
      },
    };
    return { transport, getRemote: () => remote };
  }

  it('hydrate 时拉取远端合并进本地，再推送合并结果', async () => {
    const clock = makeClock();
    const other = new MemoryProgressStore(null, { now: clock.now });
    await other.setLessonStatus('demo-loops', 'completed');
    const { transport, getRemote } = makeTransport(other.getSnapshot());

    clock.tick();
    const local = new MemoryProgressStore(null, { now: clock.now });
    await local.setLessonStatus('demo-basics', 'in_progress');
    const store = new CloudSyncProgressStore(local, transport, { now: clock.now, isOnline: () => true, syncOnReconnect: false });

    await store.hydrate();
    expect(store.getLessonProgress('demo-loops')?.status).toBe('completed');
    expect(Object.keys(getRemote()?.lessons ?? {}).sort()).toEqual(['demo-basics', 'demo-loops']);
    expect(store.getSyncState()).toMatchObject({ status: 'idle', lastError: null });
    store.dispose();
  });

  it('离线或远端数据非法时只更新同步状态，不影响本地', async () => {
    const offline = new CloudSyncProgressStore(new MemoryProgressStore(), makeTransport(null).transport, {
      isOnline: () => false,
      syncOnReconnect: false,
    });
    expect((await offline.syncNow()).status).toBe('offline');

    const badTransport: IRemoteProgressTransport = {
      id: 'bad',
      pull: () => Promise.resolve({ schemaVersion: 1, lessons: 'nope' }),
      push: () => Promise.resolve(),
    };
    const local = new MemoryProgressStore();
    await local.setLessonStatus('demo-basics', 'completed');
    const store = new CloudSyncProgressStore(local, badTransport, { isOnline: () => true, syncOnReconnect: false });
    const state = await store.syncNow();
    expect(state.status).toBe('error');
    expect(state.lastError).toContain('远端进度数据不符合契约');
    expect(store.getLessonProgress('demo-basics')?.status).toBe('completed');
  });
});
