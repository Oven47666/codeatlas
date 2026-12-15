import { getLessonStatus } from '@/core/progress/stats';
import type { ILesson, IModule, IProgressSnapshot, ISubject, LessonStatus, TrackId } from '@/types';
import { getLessonTracks, getModuleLessons, type ICatalogIndex } from '../catalog/catalog-index';

/**
 * 左侧目录树的数据模型：学科 → 模块 → 知识点（H2/H3 锚点由当前页面在渲染时追加）。
 * MVP 轨道只保留 MVP 知识点，并隐藏因此变空的模块；全知识轨道保留全部内容。
 */
export interface INavLesson {
  lesson: ILesson;
  tracks: readonly TrackId[];
  status: LessonStatus;
}

export interface INavModule {
  module: IModule;
  lessons: INavLesson[];
  totalMinutes: number;
  completed: number;
}

export interface INavSubject {
  subject: ISubject;
  modules: INavModule[];
  totalLessons: number;
  completed: number;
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
            }),
          );
          return {
            module,
            lessons,
            totalMinutes: lessons.reduce((sum, item) => sum + item.lesson.estimatedMinutes, 0),
            completed: lessons.filter((item) => item.status === 'completed').length,
          };
        })
        .filter((module) => module.lessons.length > 0);
      return {
        subject,
        modules,
        totalLessons: modules.reduce((sum, module) => sum + module.lessons.length, 0),
        completed: modules.reduce((sum, module) => sum + module.completed, 0),
      };
    });
}
