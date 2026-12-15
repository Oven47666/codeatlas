import type { ILesson, IProgressSnapshot } from '@/types';
import type { INavLesson, INavModule, INavSubject } from './nav-tree';

/**
 * “继续学习”的目标：当前轨道内最近访问且未完成的知识点；
 * 没有访问记录时取轨道内第一个未完成的知识点；全部完成时返回 null。
 */
export function findResumeLesson(subject: INavSubject, snapshot: IProgressSnapshot): ILesson | null {
  return findResumePoint(subject, snapshot)?.station.lesson ?? null;
}

/** 继续学习的位置：哪个阶段、阶段内第几站，以及是不是接着上次看的地方。 */
export interface IResumePoint {
  station: INavLesson;
  moduleItem: INavModule;
  /** 1 开始，与路线图的阶段编号一致。 */
  stageNumber: number;
  /** 阶段内的位置，0 开始。 */
  position: number;
  /** true = 接着上次看过的知识点；false = 还没看过，从第一个未完成的知识点开始。 */
  resumed: boolean;
}

export function findResumePoint(subject: INavSubject, snapshot: IProgressSnapshot): IResumePoint | null {
  let recent: { point: IResumePoint; visitedAt: string } | null = null;
  let firstOpen: IResumePoint | null = null;
  subject.modules.forEach((moduleItem, stageIndex) => {
    moduleItem.lessons.forEach((station, position) => {
      if (station.status === 'completed') return;
      const point: IResumePoint = { station, moduleItem, stageNumber: stageIndex + 1, position, resumed: false };
      firstOpen ??= point;
      const visitedAt = snapshot.visits[station.lesson.id];
      if (visitedAt && (!recent || visitedAt > recent.visitedAt)) recent = { point: { ...point, resumed: true }, visitedAt };
    });
  });
  return (recent as { point: IResumePoint } | null)?.point ?? firstOpen;
}
