import type { ICaseStudy, ILesson, IModule, IProgressSnapshot, ISubject, TrackId } from '@/types';
import type { ICatalogIndex } from '../catalog/catalog-index';
import { buildNavTree, type IEngagementCounts, type INavLesson, type INavModule } from './nav-tree';

/**
 * 知识页顶部“你在这里”的数据：当前学科在当前路线下的第几阶段、阶段内第几站、
 * 阶段目标、下一站去哪，以及整条路线的浏览 / 完成情况。纯函数，便于测试。
 */
export interface ILessonGuide {
  subject: ISubject;
  track: TrackId;
  module: IModule;
  /** 1 开始，按当前路线下可见的阶段计数（与路线图一致）。 */
  stageNumber: number;
  stageTotal: number;
  /** 本阶段在当前路线下的知识点（站点），含浏览状态。 */
  stations: INavLesson[];
  /** 当前知识点在 stations 中的位置（0 开始）。 */
  position: number;
  stage: IEngagementCounts & { total: number };
  route: IEngagementCounts & { total: number };
  /** 本阶段的综合实战（阶段终点）。 */
  capstone: ICaseStudy | null;
  next: LessonGuideNext;
}

export type LessonGuideNext =
  /** 同一阶段的下一站。 */
  | { kind: 'lesson'; lesson: ILesson }
  /** 本阶段最后一站：先做综合实战，再进入下一阶段（没有下一阶段时 then 为 null）。 */
  | { kind: 'capstone'; caseStudy: ICaseStudy; then: { module: IModule; stageNumber: number; lesson: ILesson } | null }
  /** 本阶段最后一站且没有综合实战：直接进入下一阶段的第一站。 */
  | { kind: 'stage'; module: IModule; stageNumber: number; lesson: ILesson }
  /** 整条路线的最后一站。 */
  | { kind: 'finish' };

function firstStation(moduleItem: INavModule | undefined): ILesson | null {
  return moduleItem?.lessons[0]?.lesson ?? null;
}

/** 知识点不在该路线中（例如在最小要求路线下打开了全知识专属的知识点）时返回 null。 */
export function buildLessonGuide(
  index: ICatalogIndex,
  lesson: ILesson,
  track: TrackId,
  snapshot: IProgressSnapshot,
): ILessonGuide | null {
  const subjectItem = buildNavTree(index, track, snapshot).find((item) => item.subject.id === lesson.subjectId);
  if (!subjectItem) return null;
  const stageIndex = subjectItem.modules.findIndex((item) => item.module.id === lesson.moduleId);
  const moduleItem = subjectItem.modules[stageIndex];
  if (!moduleItem) return null;
  const position = moduleItem.lessons.findIndex((item) => item.lesson.id === lesson.id);
  if (position === -1) return null;

  const capstone = moduleItem.module.capstoneCaseId ? (index.caseById.get(moduleItem.module.capstoneCaseId) ?? null) : null;
  const nextModule = subjectItem.modules[stageIndex + 1];
  const nextModuleLesson = firstStation(nextModule);
  const nextStage =
    nextModule && nextModuleLesson ? { module: nextModule.module, stageNumber: stageIndex + 2, lesson: nextModuleLesson } : null;

  let next: LessonGuideNext;
  const sameModuleNext = moduleItem.lessons[position + 1]?.lesson;
  if (sameModuleNext) next = { kind: 'lesson', lesson: sameModuleNext };
  else if (capstone) next = { kind: 'capstone', caseStudy: capstone, then: nextStage };
  else if (nextStage) next = { kind: 'stage', ...nextStage };
  else next = { kind: 'finish' };

  return {
    subject: subjectItem.subject,
    track,
    module: moduleItem.module,
    stageNumber: stageIndex + 1,
    stageTotal: subjectItem.modules.length,
    stations: moduleItem.lessons,
    position,
    stage: {
      total: moduleItem.lessons.length,
      opened: moduleItem.opened,
      readThrough: moduleItem.readThrough,
      completed: moduleItem.completed,
    },
    route: {
      total: subjectItem.totalLessons,
      opened: subjectItem.opened,
      readThrough: subjectItem.readThrough,
      completed: subjectItem.completed,
    },
    capstone,
    next,
  };
}
