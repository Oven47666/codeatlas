import type { IImportReport, IMergeCounter, IProgressSnapshot, ImportMode, IsoDateTime } from '../../types';

/** 键名排序后的 JSON，用于判断两条记录内容是否相同（与字段顺序无关）。 */
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function sameValue(a: unknown, b: unknown): boolean {
  return stableStringify(a) === stableStringify(b);
}

function time(value: IsoDateTime): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function emptyCounter(): IMergeCounter {
  return { added: 0, updated: 0, unchanged: 0, removed: 0 };
}

/** replace：以 incoming 为准，统计相对 base 的增删改。 */
function replaceCollection<T>(
  base: Record<string, T>,
  incoming: Record<string, T>,
): { result: Record<string, T>; counter: IMergeCounter } {
  const counter = emptyCounter();
  for (const [key, value] of Object.entries(incoming)) {
    const existing = base[key];
    if (existing === undefined) counter.added += 1;
    else if (sameValue(existing, value)) counter.unchanged += 1;
    else counter.updated += 1;
  }
  for (const key of Object.keys(base)) {
    if (!(key in incoming)) counter.removed += 1;
  }
  return { result: { ...incoming }, counter };
}

/** merge：逐条记录比较，取 `pickTime` 较新的一方；时间相同则保留本地。 */
function mergeCollection<T>(
  base: Record<string, T>,
  incoming: Record<string, T>,
  pickTime: (value: T) => number,
): { result: Record<string, T>; counter: IMergeCounter; changed: boolean } {
  const counter = emptyCounter();
  const result: Record<string, T> = { ...base };
  let changed = false;
  for (const [key, value] of Object.entries(incoming)) {
    const existing = base[key];
    if (existing === undefined) {
      result[key] = value;
      counter.added += 1;
      changed = true;
    } else if (pickTime(value) > pickTime(existing) && !sameValue(existing, value)) {
      result[key] = value;
      counter.updated += 1;
      changed = true;
    } else {
      counter.unchanged += 1;
    }
  }
  return { result, counter, changed };
}

export interface IMergeResult {
  snapshot: IProgressSnapshot;
  report: IImportReport;
}

/**
 * 合并两个进度快照（JSON 导入与云同步共用）。
 * - lessons / bookmarks / notes / reviews：按记录 updatedAt 后写优先（墓碑同样参与比较，删除可以传播）；
 * - visits：取较新的访问时间；
 * - reading：取读得更远的进度；
 * - 无任何变化时返回 base 原引用。
 */
export function mergeProgressSnapshots(
  base: IProgressSnapshot,
  incoming: IProgressSnapshot,
  mode: ImportMode,
  now: IsoDateTime,
): IMergeResult {
  if (mode === 'replace') {
    const lessons = replaceCollection(base.lessons, incoming.lessons);
    const visits = replaceCollection(base.visits, incoming.visits);
    const reviews = replaceCollection(base.reviews, incoming.reviews);
    const reading = replaceCollection(base.reading, incoming.reading);
    const bookmarks = replaceCollection(base.bookmarks, incoming.bookmarks);
    const notes = replaceCollection(base.notes, incoming.notes);
    const report: IImportReport = {
      mode,
      lessons: lessons.counter,
      visits: visits.counter,
      reading: reading.counter, reviews: reviews.counter,
      bookmarks: bookmarks.counter,
      notes: notes.counter,
    };
    const unchanged = [lessons, visits, reading, reviews, bookmarks, notes].every(
      ({ counter }) => counter.added === 0 && counter.updated === 0 && counter.removed === 0,
    );
    if (unchanged) return { snapshot: base, report };
    return {
      snapshot: {
        schemaVersion: base.schemaVersion,
        lessons: lessons.result,
        visits: visits.result,
        reading: reading.result, reviews: reviews.result,
        bookmarks: bookmarks.result,
        notes: notes.result,
        updatedAt: now,
      },
      report,
    };
  }

  const lessons = mergeCollection(base.lessons, incoming.lessons, (record) => time(record.updatedAt));
  const visits = mergeCollection(base.visits, incoming.visits, (visitedAt) => time(visitedAt));
  const reviews = mergeCollection(base.reviews, incoming.reviews, (record) => time(record.updatedAt));
  const reading = mergeCollection(base.reading, incoming.reading, (percent) => percent);
  const bookmarks = mergeCollection(base.bookmarks, incoming.bookmarks, (record) => time(record.updatedAt));
  const notes = mergeCollection(base.notes, incoming.notes, (record) => time(record.updatedAt));
  const report: IImportReport = {
    mode,
    lessons: lessons.counter,
    visits: visits.counter,
    reading: reading.counter, reviews: reviews.counter,
    bookmarks: bookmarks.counter,
    notes: notes.counter,
  };
  const changed = lessons.changed || visits.changed || reading.changed || reviews.changed || bookmarks.changed || notes.changed;
  if (!changed) return { snapshot: base, report };
  return {
    snapshot: {
      schemaVersion: base.schemaVersion,
      lessons: lessons.result,
      visits: visits.result,
      reading: reading.result, reviews: reviews.result,
      bookmarks: bookmarks.result,
      notes: notes.result,
      updatedAt: now,
    },
    report,
  };
}
