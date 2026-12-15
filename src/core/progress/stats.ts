import { READ_THROUGH_PERCENT } from '../../types';
import type { ILesson, IProgressSnapshot, ITrackProgressStats, LessonEngagement, LessonStatus, TrackId } from '../../types';

/** 知识点的展示状态：没有显式记录即为未开始。 */
export function getLessonStatus(snapshot: IProgressSnapshot, lessonId: string): LessonStatus {
  return snapshot.lessons[lessonId]?.status ?? 'not_started';
}

/** 读到过的最远位置（0-100）；只打开过、还没滚动时为 0。 */
export function getReadPercent(snapshot: IProgressSnapshot, lessonId: string): number {
  return snapshot.reading[lessonId] ?? 0;
}

/**
 * 知识点的投入程度：已完成 > 已读完 > 浏览过 > 没打开过。
 * 学习状态只能手动标记或由自检清单触发，浏览进度由阅读位置自动记录，两者合起来回答“学到哪了”。
 */
export function getLessonEngagement(snapshot: IProgressSnapshot, lessonId: string): LessonEngagement {
  if (getLessonStatus(snapshot, lessonId) === 'completed') return 'completed';
  const percent = getReadPercent(snapshot, lessonId);
  if (percent >= READ_THROUGH_PERCENT) return 'read';
  if (percent > 0 || snapshot.visits[lessonId] !== undefined || getLessonStatus(snapshot, lessonId) === 'in_progress') {
    return 'browsing';
  }
  return 'unvisited';
}

/**
 * 计算某条轨道的进度。`lessons` 由轨道索引给出（见 core/tracks.ts 的 getTrackLessonIds），
 * 状态统一从按 lessonId 存储的快照中读取，因此两条轨道共享同一份完成记录。
 */
export function computeTrackProgress(
  track: TrackId,
  lessons: readonly Pick<ILesson, 'id' | 'estimatedMinutes'>[],
  snapshot: IProgressSnapshot,
): ITrackProgressStats {
  let completed = 0;
  let inProgress = 0;
  let opened = 0;
  let readThrough = 0;
  let totalMinutes = 0;
  let completedMinutes = 0;

  for (const lesson of lessons) {
    const status = getLessonStatus(snapshot, lesson.id);
    const engagement = getLessonEngagement(snapshot, lesson.id);
    if (engagement !== 'unvisited') opened += 1;
    if (engagement === 'read' || engagement === 'completed') readThrough += 1;
    totalMinutes += lesson.estimatedMinutes;
    if (status === 'completed') {
      completed += 1;
      completedMinutes += lesson.estimatedMinutes;
    } else if (status === 'in_progress') {
      inProgress += 1;
    }
  }

  const total = lessons.length;
  return {
    track,
    total,
    completed,
    inProgress,
    notStarted: total - completed - inProgress,
    opened,
    readThrough,
    completionRate: total === 0 ? 0 : completed / total,
    totalMinutes,
    completedMinutes,
  };
}
