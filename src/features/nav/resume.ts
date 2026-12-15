import type { ILesson, IProgressSnapshot } from '@/types';
import type { INavSubject } from './nav-tree';

/**
 * “继续学习”的目标：当前轨道内最近访问且未完成的知识点；
 * 没有访问记录时取轨道内第一个未完成的知识点；全部完成时返回 null。
 */
export function findResumeLesson(subject: INavSubject, snapshot: IProgressSnapshot): ILesson | null {
  const lessons = subject.modules.flatMap((module) => module.lessons);
  let recent: { lesson: ILesson; visitedAt: string } | null = null;
  for (const item of lessons) {
    if (item.status === 'completed') continue;
    const visitedAt = snapshot.visits[item.lesson.id];
    if (visitedAt && (!recent || visitedAt > recent.visitedAt)) recent = { lesson: item.lesson, visitedAt };
  }
  if (recent) return recent.lesson;
  return lessons.find((item) => item.status !== 'completed')?.lesson ?? null;
}
