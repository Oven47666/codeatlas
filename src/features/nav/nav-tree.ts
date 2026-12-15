import { getLessonEngagement, getLessonStatus, getReadPercent } from '@/core/progress/stats';
import type { ILesson, IModule, IProgressSnapshot, ISubject, LessonEngagement, LessonStatus, TrackId } from '@/types';
import { getLessonTracks, getModuleLessons, type ICatalogIndex } from '../catalog/catalog-index';

/**
 * 左侧目录树的数据模型：学科 → 模块 → 知识点（H2/H3 锚点由当前页面在渲染时追加）。
 * MVP 轨道只保留 MVP 知识点，并隐藏因此变空的模块；全知识轨道保留全部内容。
 */
export interface INavLesson {
  lesson: ILesson;
  tracks: readonly TrackId[];
  status: LessonStatus;
  /** 浏览与完成合起来的投入程度（目录、路线图与首页的站点样式都看它）。 */
  engagement: LessonEngagement;
  /** 读到过的最远位置（0-100）。 */
  readPercent: number;
}

/** 一组知识点的浏览 / 完成计数。 */
export interface IEngagementCounts {
  /** 打开过（含读完与完成）。 */
  opened: number;
  /** 读完或完成。 */
  readThrough: number;
  completed: number;
}

export function countEngagement(lessons: readonly Pick<INavLesson, 'engagement'>[]): IEngagementCounts {
  let opened = 0;
  let readThrough = 0;
  let completed = 0;
  for (const { engagement } of lessons) {
    if (engagement !== 'unvisited') opened += 1;
    if (engagement === 'read' || engagement === 'completed') readThrough += 1;
    if (engagement === 'completed') completed += 1;
  }
  return { opened, readThrough, completed };
}

export interface INavModule extends IEngagementCounts {
  module: IModule;
  lessons: INavLesson[];
  totalMinutes: number;
}

export interface INavSubject extends IEngagementCounts {
  subject: ISubject;
  modules: INavModule[];
  totalLessons: number;
}

export function buildNavTree(index: ICatalogIndex, track: TrackId, snapshot: IProgressSnapshot): INavSubject[] {
  return index.subjects
    .filter((subject) => subject.supportedTracks.includes(track))
    .map((subject) => {
      const modules = (index.modulesBySubject.get(subject.id) ?? [])
        .map((module): INavModule => {
          const lessons = getModuleLessons(index, module.id, track).map(
            (lesson): INavLesson => ({
              lesson,
              tracks: getLessonTracks(index, lesson.id),
              status: getLessonStatus(snapshot, lesson.id),
              engagement: getLessonEngagement(snapshot, lesson.id),
              readPercent: getReadPercent(snapshot, lesson.id),
            }),
          );
          return {
            module,
            lessons,
            totalMinutes: lessons.reduce((sum, item) => sum + item.lesson.estimatedMinutes, 0),
            ...countEngagement(lessons),
          };
        })
        .filter((module) => module.lessons.length > 0);
      return {
        subject,
        modules,
        totalLessons: modules.reduce((sum, module) => sum + module.lessons.length, 0),
        ...countEngagement(modules.flatMap((module) => module.lessons)),
      };
    });
}
