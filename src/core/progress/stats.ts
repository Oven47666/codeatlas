import type { ILesson, IProgressSnapshot, ITrackProgressStats, LessonStatus, TrackId } from '../../types';

/** 知识点的展示状态：没有显式记录即为未开始。 */
export function getLessonStatus(snapshot: IProgressSnapshot, lessonId: string): LessonStatus {
  return snapshot.lessons[lessonId]?.status ?? 'not_started';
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
  let totalMinutes = 0;
  let completedMinutes = 0;

  for (const lesson of lessons) {
    const status = getLessonStatus(snapshot, lesson.id);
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
    completionRate: total === 0 ? 0 : completed / total,
    totalMinutes,
    completedMinutes,
  };
}
