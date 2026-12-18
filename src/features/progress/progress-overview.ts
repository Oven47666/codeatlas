import { isActiveBookmark, isActiveNote } from '@/core/progress/reducers';
import { computeTrackProgress, getLessonEngagement, getLessonStatus, getReadPercent } from '@/core/progress/stats';
import { getTrackLessons, type ICatalogIndex } from '@/features/catalog/catalog-index';
import {
  casePath,
  cheatsheetAnchorId,
  lessonPath,
  resourceAnchorId,
  ROUTES,
  snippetAnchorId,
  type IRouteTarget,
} from '@/lib/routes';
import {
  TRACK_IDS,
  type BookmarkKind,
  type ILesson,
  type IProgressSnapshot,
  type ISubject,
  type ITrackProgressStats,
  type IsoDateTime,
  type LessonEngagement,
  type LessonId,
  type LessonStatus,
} from '@/types';

/**
 * “学习记录”页的数据整理（纯函数，不依赖 React 与存储实现）。
 *
 * 所有统计都从同一份按 lessonId 存储的进度快照计算：同一个知识点在任一路线中完成，
 * 两条路线的完成数都会加一。快照中可能残留目录里已不存在的 id（例如导入了旧版本的备份），
 * 这些记录不计入进度，但收藏与笔记仍会列出，避免用户以为数据丢失。
 */

export interface ISubjectProgress {
  subject: ISubject;
  /** 按 TRACK_IDS 的顺序（先最小要求，后全知识），只包含学科支持的轨道。 */
  tracks: ITrackProgressStats[];
}

export function buildSubjectProgress(index: ICatalogIndex, snapshot: IProgressSnapshot): ISubjectProgress[] {
  return index.subjects.map((subject) => ({
    subject,
    tracks: TRACK_IDS.filter((track) => subject.supportedTracks.includes(track)).map((track) =>
      computeTrackProgress(track, getTrackLessons(index, subject.id, track), snapshot),
    ),
  }));
}

export interface IRecentLesson {
  lesson: ILesson;
  visitedAt: IsoDateTime;
  status: LessonStatus;
  engagement: LessonEngagement;
  readPercent: number;
}

/** 最近访问的知识点，按访问时间倒序。 */
export function listRecentLessons(index: ICatalogIndex, snapshot: IProgressSnapshot, limit = 8): IRecentLesson[] {
  return Object.entries(snapshot.visits)
    .flatMap(([lessonId, visitedAt]) => {
      const lesson = index.lessonById.get(lessonId);
      return lesson
        ? [
            {
              lesson,
              visitedAt,
              status: getLessonStatus(snapshot, lessonId),
              engagement: getLessonEngagement(snapshot, lessonId),
              readPercent: getReadPercent(snapshot, lessonId),
            },
          ]
        : [];
    })
    .sort((a, b) => b.visitedAt.localeCompare(a.visitedAt))
    .slice(0, limit);
}

export interface IBookmarkEntry {
  key: string;
  kind: BookmarkKind;
  targetId: string;
  createdAt: IsoDateTime;
  /** 目录中找不到目标时为 targetId 本身。 */
  title: string;
  /** 所属学科、知识点或作者，帮助区分同名条目。 */
  context: string;
  /** 目标已不在目录中时为 null。 */
  target: IRouteTarget | null;
}

function findSnippet(index: ICatalogIndex, snippetId: string): { lesson: ILesson; title: string } | null {
  for (const lesson of index.catalog.lessons) {
    const snippet = lesson.codeSnippets.find((item) => item.id === snippetId);
    if (snippet) return { lesson, title: snippet.title };
  }
  return null;
}

function findCheatsheetEntry(index: ICatalogIndex, entryId: string) {
  for (const section of index.catalog.cheatsheets) {
    const entry = section.entries.find((item) => item.id === entryId);
    if (entry) return { section, entry };
  }
  return null;
}

function resolveBookmark(
  index: ICatalogIndex,
  kind: BookmarkKind,
  targetId: string,
): Pick<IBookmarkEntry, 'title' | 'context' | 'target'> | null {
  const subjectName = (subjectId: string): string => index.subjectById.get(subjectId)?.name ?? subjectId;
  switch (kind) {
    case 'lesson': {
      const lesson = index.lessonById.get(targetId);
      return lesson
        ? { title: lesson.title, context: subjectName(lesson.subjectId), target: { pathname: lessonPath(lesson.subjectId, lesson.slug) } }
        : null;
    }
    case 'case': {
      const caseStudy = index.caseById.get(targetId);
      return caseStudy
        ? { title: caseStudy.title, context: subjectName(caseStudy.subjectId), target: { pathname: casePath(caseStudy.id) } }
        : null;
    }
    case 'resource': {
      const resource = index.resourceById.get(targetId);
      return resource
        ? { title: resource.title, context: resource.author, target: { pathname: ROUTES.resources, hash: resourceAnchorId(resource.id) } }
        : null;
    }
    case 'snippet': {
      const found = findSnippet(index, targetId);
      return found
        ? {
            title: found.title,
            context: found.lesson.title,
            target: { pathname: lessonPath(found.lesson.subjectId, found.lesson.slug), hash: snippetAnchorId(targetId) },
          }
        : null;
    }
    case 'cheatsheet': {
      const found = findCheatsheetEntry(index, targetId);
      return found
        ? {
            title: found.entry.title,
            context: `${subjectName(found.section.subjectId)}速查：${found.section.title}`,
            target: {
              pathname: ROUTES.cheatsheets,
              params: { subject: found.section.subjectId },
              hash: cheatsheetAnchorId(found.entry.id),
            },
          }
        : null;
    }
  }
}

/** 有效收藏（不含已取消的墓碑记录），按收藏时间倒序。 */
export function listBookmarkEntries(index: ICatalogIndex, snapshot: IProgressSnapshot): IBookmarkEntry[] {
  return Object.values(snapshot.bookmarks)
    .filter(isActiveBookmark)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((bookmark) => {
      const resolved = resolveBookmark(index, bookmark.kind, bookmark.targetId);
      return {
        key: bookmark.key,
        kind: bookmark.kind,
        targetId: bookmark.targetId,
        createdAt: bookmark.createdAt,
        ...(resolved ?? { title: bookmark.targetId, context: '内容已不在当前版本的目录中', target: null }),
      };
    });
}

export interface INoteEntry {
  lessonId: LessonId;
  /** 目录中找不到对应知识点时为 null（笔记内容仍然保留在备份中）。 */
  lesson: ILesson | null;
  content: string;
  updatedAt: IsoDateTime;
}

/** 有效笔记，按最后修改时间倒序。 */
export function listNoteEntries(index: ICatalogIndex, snapshot: IProgressSnapshot): INoteEntry[] {
  return Object.values(snapshot.notes)
    .filter(isActiveNote)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((note) => ({
      lessonId: note.lessonId,
      lesson: index.lessonById.get(note.lessonId) ?? null,
      content: note.content,
      updatedAt: note.updatedAt,
    }));
}

export interface ISnapshotSummary {
  /** 有学习状态记录的知识点数（含未开始但勾选过自检项的记录）。 */
  lessonRecords: number;
  completed: number;
  inProgress: number;
  bookmarks: number;
  notes: number;
  visits: number;
  /** 有浏览进度（读到过某个位置）的知识点数。 */
  reading: number;
  reviews: number;
}

/** 快照中各类记录的数量：用于导出说明与导入前的预览。 */
export function summarizeSnapshot(snapshot: IProgressSnapshot): ISnapshotSummary {
  const records = Object.values(snapshot.lessons);
  return {
    lessonRecords: records.length,
    completed: records.filter((record) => record.status === 'completed').length,
    inProgress: records.filter((record) => record.status === 'in_progress').length,
    bookmarks: Object.values(snapshot.bookmarks).filter(isActiveBookmark).length,
    notes: Object.values(snapshot.notes).filter(isActiveNote).length,
    visits: Object.keys(snapshot.visits).length,
    reviews: Object.keys(snapshot.reviews).length,
    reading: Object.values(snapshot.reading).filter((percent) => percent > 0).length,
  };
}

/** 笔记摘要：合并空白、截断到指定字数。 */
export function noteExcerpt(content: string, maxLength = 80): string {
  const flat = content.replace(/\s+/g, ' ').trim();
  return flat.length > maxLength ? `${flat.slice(0, maxLength)}…` : flat;
}
