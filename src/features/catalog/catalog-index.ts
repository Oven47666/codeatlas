import { buildTrackIndex, isLessonInTrack, type ITrackIndex } from '@/core/tracks';
import type {
  CaseId,
  ICaseStudy,
  ICheatsheetSection,
  IContentCatalog,
  ILesson,
  IModule,
  IResourceLink,
  ISubject,
  LessonId,
  ModuleId,
  ResourceId,
  SubjectId,
  TrackId,
} from '@/types';

/**
 * 内容目录的只读索引：导航树、搜索、路线页与聚合页共用，避免各处重复遍历全量数组。
 * 构建一次（目录加载完成时），之后所有查询都是 O(1) 的 Map 查找。
 */
export interface ICatalogIndex {
  readonly catalog: IContentCatalog;
  readonly trackIndex: ITrackIndex;
  /** 按 order 排序的学科。 */
  readonly subjects: readonly ISubject[];
  readonly subjectById: ReadonlyMap<SubjectId, ISubject>;
  readonly moduleById: ReadonlyMap<ModuleId, IModule>;
  readonly lessonById: ReadonlyMap<LessonId, ILesson>;
  /** 键为 `${subjectId}/${slug}`。 */
  readonly lessonBySlug: ReadonlyMap<string, ILesson>;
  readonly caseById: ReadonlyMap<CaseId, ICaseStudy>;
  readonly resourceById: ReadonlyMap<ResourceId, IResourceLink>;
  /** 学科 → 按 order 排序的模块。 */
  readonly modulesBySubject: ReadonlyMap<SubjectId, readonly IModule[]>;
  /** 模块 → 按 order 排序的知识点（全部轨道）。 */
  readonly lessonsByModule: ReadonlyMap<ModuleId, readonly ILesson[]>;
  readonly casesBySubject: ReadonlyMap<SubjectId, readonly ICaseStudy[]>;
  readonly cheatsheetsBySubject: ReadonlyMap<SubjectId, readonly ICheatsheetSection[]>;
  /** 资料 → 引用它的知识点。 */
  readonly lessonsByResource: ReadonlyMap<ResourceId, readonly LessonId[]>;
}

function groupBy<T, K>(items: readonly T[], key: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const bucket = groups.get(k);
    if (bucket) bucket.push(item);
    else groups.set(k, [item]);
  }
  return groups;
}

const byOrder = <T extends { order: number }>(a: T, b: T): number => a.order - b.order;

export function lessonSlugKey(subjectId: SubjectId, slug: string): string {
  return `${subjectId}/${slug}`;
}

export function buildCatalogIndex(catalog: IContentCatalog): ICatalogIndex {
  const modulesBySubject = groupBy(catalog.modules, (module) => module.subjectId);
  for (const list of modulesBySubject.values()) list.sort(byOrder);

  const lessonsByModule = groupBy(catalog.lessons, (lesson) => lesson.moduleId);
  for (const list of lessonsByModule.values()) list.sort(byOrder);

  const cheatsheetsBySubject = groupBy(catalog.cheatsheets, (section) => section.subjectId);
  for (const list of cheatsheetsBySubject.values()) list.sort(byOrder);

  const lessonsByResource = new Map<ResourceId, LessonId[]>();
  for (const lesson of catalog.lessons) {
    for (const ref of [...lesson.videos, ...lesson.references]) {
      const bucket = lessonsByResource.get(ref.resourceId);
      if (bucket) bucket.push(lesson.id);
      else lessonsByResource.set(ref.resourceId, [lesson.id]);
    }
  }

  return {
    catalog,
    trackIndex: buildTrackIndex(catalog),
    subjects: [...catalog.subjects].sort(byOrder),
    subjectById: new Map(catalog.subjects.map((subject) => [subject.id, subject])),
    moduleById: new Map(catalog.modules.map((module) => [module.id, module])),
    lessonById: new Map(catalog.lessons.map((lesson) => [lesson.id, lesson])),
    lessonBySlug: new Map(catalog.lessons.map((lesson) => [lessonSlugKey(lesson.subjectId, lesson.slug), lesson])),
    caseById: new Map(catalog.cases.map((caseStudy) => [caseStudy.id, caseStudy])),
    resourceById: new Map(catalog.resources.map((resource) => [resource.id, resource])),
    modulesBySubject,
    lessonsByModule,
    casesBySubject: groupBy(catalog.cases, (caseStudy) => caseStudy.subjectId),
    cheatsheetsBySubject,
    lessonsByResource,
  };
}

/** 某学科在指定轨道下的有序知识点。 */
export function getTrackLessons(index: ICatalogIndex, subjectId: SubjectId, track: TrackId): ILesson[] {
  const ids = index.trackIndex.lessonIdsBySubject.get(subjectId)?.[track] ?? [];
  return ids.map((id) => index.lessonById.get(id)).filter((lesson): lesson is ILesson => lesson !== undefined);
}

/** 模块在指定轨道下的知识点（保持模块内顺序）。 */
export function getModuleLessons(index: ICatalogIndex, moduleId: ModuleId, track: TrackId): ILesson[] {
  return (index.lessonsByModule.get(moduleId) ?? []).filter((lesson) => isLessonInTrack(index.trackIndex, lesson.id, track));
}

export function getLessonTracks(index: ICatalogIndex, lessonId: LessonId): readonly TrackId[] {
  return index.trackIndex.lessonTracks.get(lessonId) ?? [];
}

/** 学科在指定轨道下的上一篇 / 下一篇。 */
export function getAdjacentLessons(
  index: ICatalogIndex,
  lesson: ILesson,
  track: TrackId,
): { previous: ILesson | null; next: ILesson | null } {
  const ordered = getTrackLessons(index, lesson.subjectId, track);
  const position = ordered.findIndex((candidate) => candidate.id === lesson.id);
  if (position === -1) return { previous: null, next: null };
  return { previous: ordered[position - 1] ?? null, next: ordered[position + 1] ?? null };
}
