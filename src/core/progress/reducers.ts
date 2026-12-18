import { PROGRESS_SCHEMA_VERSION } from '../../types';
import type {
  BookmarkKind,
  IBookmark,
  ILessonProgress,
  INote,
  IProgressSnapshot,
  IsoDateTime,
  LessonId,
  LessonStatus,
} from '../../types';

/**
 * 进度状态的纯函数 reducer：输入旧快照，返回新快照。
 * 没有任何变化时原样返回同一个引用，调用方据此跳过持久化与通知。
 */

export function createEmptySnapshot(now: IsoDateTime): IProgressSnapshot {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    lessons: {},
    visits: {},
    reading: {},
    reviews: {},
    bookmarks: {},
    notes: {},
    updatedAt: now,
  };
}

export function bookmarkKey(kind: BookmarkKind, targetId: string): string {
  return `${kind}:${targetId}`;
}

export function isActiveBookmark(bookmark: IBookmark | undefined): bookmark is IBookmark {
  return bookmark !== undefined && bookmark.deletedAt === null;
}

export function isActiveNote(note: INote | undefined): note is INote {
  return note !== undefined && note.deletedAt === null;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function withLesson(snapshot: IProgressSnapshot, record: ILessonProgress, now: IsoDateTime): IProgressSnapshot {
  return { ...snapshot, lessons: { ...snapshot.lessons, [record.lessonId]: record }, updatedAt: now };
}

/** 显式设置学习状态（“标记为已完成 / 进行中 / 重置本节”）。 */
export function applyLessonStatus(
  snapshot: IProgressSnapshot,
  lessonId: LessonId,
  status: LessonStatus,
  now: IsoDateTime,
): IProgressSnapshot {
  const previous = snapshot.lessons[lessonId];

  if (status === 'completed') {
    if (previous?.status === 'completed') return snapshot;
    return withLesson(
      snapshot,
      {
        lessonId,
        status: 'completed',
        checkedItemIds: previous?.checkedItemIds ?? [],
        completionSource: 'manual',
        completedAt: now,
        updatedAt: now,
      },
      now,
    );
  }

  if (status === 'in_progress') {
    if (previous?.status === 'in_progress') return snapshot;
    return withLesson(
      snapshot,
      {
        lessonId,
        status: 'in_progress',
        checkedItemIds: previous?.checkedItemIds ?? [],
        completionSource: null,
        completedAt: null,
        updatedAt: now,
      },
      now,
    );
  }

  // not_started：重置本节，同时清空自检勾选。
  if (!previous || (previous.status === 'not_started' && previous.checkedItemIds.length === 0)) return snapshot;
  return withLesson(
    snapshot,
    {
      lessonId,
      status: 'not_started',
      checkedItemIds: [],
      completionSource: null,
      completedAt: null,
      updatedAt: now,
    },
    now,
  );
}

export interface IChecklistToggle {
  lessonId: LessonId;
  itemId: string;
  checked: boolean;
  /** 该知识点当前全部自检项 ID（来自内容数据），用于判断是否全部完成并清理已失效的勾选。 */
  allItemIds: readonly string[];
}

/**
 * 勾选 / 取消勾选自检项。规则：
 * - 全部勾选 → 自动完成（completionSource = checklist）；
 * - 自动完成后取消任一项 → 回到进行中；
 * - 用户手动标记的完成不会因取消勾选而撤销；
 * - 至少勾选一项 → 进行中。
 */
export function applyChecklistToggle(
  snapshot: IProgressSnapshot,
  toggle: IChecklistToggle,
  now: IsoDateTime,
): IProgressSnapshot {
  const { lessonId, itemId, checked, allItemIds } = toggle;
  if (!allItemIds.includes(itemId)) {
    throw new RangeError(`自检项 "${itemId}" 不属于知识点 "${lessonId}"`);
  }

  const previous = snapshot.lessons[lessonId];
  const checkedSet = new Set((previous?.checkedItemIds ?? []).filter((id) => allItemIds.includes(id)));
  if (checked) checkedSet.add(itemId);
  else checkedSet.delete(itemId);
  const nextChecked = allItemIds.filter((id) => checkedSet.has(id));

  if (sameList(previous?.checkedItemIds ?? [], nextChecked)) return snapshot;

  const allChecked = allItemIds.length > 0 && nextChecked.length === allItemIds.length;
  const manuallyCompleted = previous?.status === 'completed' && previous.completionSource === 'manual';

  let record: ILessonProgress;
  if (manuallyCompleted) {
    record = { ...previous, checkedItemIds: nextChecked, updatedAt: now };
  } else if (allChecked) {
    record = {
      lessonId,
      status: 'completed',
      checkedItemIds: nextChecked,
      completionSource: 'checklist',
      completedAt: previous?.status === 'completed' && previous.completedAt ? previous.completedAt : now,
      updatedAt: now,
    };
  } else {
    const started = nextChecked.length > 0 || previous?.status === 'in_progress' || previous?.status === 'completed';
    record = {
      lessonId,
      status: started ? 'in_progress' : 'not_started',
      checkedItemIds: nextChecked,
      completionSource: null,
      completedAt: null,
      updatedAt: now,
    };
  }
  return withLesson(snapshot, record, now);
}

/** 记录访问时间（独立于学习状态，不会改变 lessons 记录）。 */
export function applyVisit(snapshot: IProgressSnapshot, lessonId: LessonId, now: IsoDateTime): IProgressSnapshot {
  if (snapshot.visits[lessonId] === now) return snapshot;
  return { ...snapshot, visits: { ...snapshot.visits, [lessonId]: now }, updatedAt: now };
}

/** 记录浏览进度：按 10 取整，只在读得更远时写入（不改变学习状态）。 */
export function applyReading(snapshot: IProgressSnapshot, lessonId: LessonId, percent: number, now: IsoDateTime): IProgressSnapshot {
  const rounded = Math.min(100, Math.max(0, Math.floor(percent / 10) * 10));
  if (rounded <= (snapshot.reading[lessonId] ?? 0)) return snapshot;
  return { ...snapshot, reading: { ...snapshot.reading, [lessonId]: rounded }, updatedAt: now };
}

/** 收藏 / 取消收藏（取消采用墓碑，便于同步传播删除）。 */
export function applyBookmark(
  snapshot: IProgressSnapshot,
  kind: BookmarkKind,
  targetId: string,
  bookmarked: boolean,
  now: IsoDateTime,
): IProgressSnapshot {
  const key = bookmarkKey(kind, targetId);
  const previous = snapshot.bookmarks[key];
  const active = isActiveBookmark(previous);
  if (bookmarked === active) return snapshot;

  const next: IBookmark = bookmarked
    ? { key, kind, targetId, createdAt: now, updatedAt: now, deletedAt: null }
    : { key, kind, targetId, createdAt: previous?.createdAt ?? now, updatedAt: now, deletedAt: now };
  return { ...snapshot, bookmarks: { ...snapshot.bookmarks, [key]: next }, updatedAt: now };
}

/** 保存笔记；内容为空白时等同于删除。 */
export function applyNoteSave(
  snapshot: IProgressSnapshot,
  lessonId: LessonId,
  content: string,
  now: IsoDateTime,
): IProgressSnapshot {
  if (content.trim().length === 0) return applyNoteDelete(snapshot, lessonId, now);
  const previous = snapshot.notes[lessonId];
  if (isActiveNote(previous) && previous.content === content) return snapshot;
  const next: INote = {
    lessonId,
    content,
    createdAt: isActiveNote(previous) ? previous.createdAt : now,
    updatedAt: now,
    deletedAt: null,
  };
  return { ...snapshot, notes: { ...snapshot.notes, [lessonId]: next }, updatedAt: now };
}

/** 删除笔记（墓碑，清空正文）。 */
export function applyNoteDelete(snapshot: IProgressSnapshot, lessonId: LessonId, now: IsoDateTime): IProgressSnapshot {
  const previous = snapshot.notes[lessonId];
  if (!isActiveNote(previous)) return snapshot;
  const next: INote = { ...previous, content: '', updatedAt: now, deletedAt: now };
  return { ...snapshot, notes: { ...snapshot.notes, [lessonId]: next }, updatedAt: now };
}
