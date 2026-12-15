import type {
  ICaseStudy,
  IContentCatalog,
  ILesson,
  IModule,
  LessonId,
  Priority,
  SubjectId,
  TrackId,
} from '../types';
import { TRACK_IDS } from '../types';

/**
 * 双轨归属规则（单一实现，导航、搜索、进度统计与校验全部调用这里）：
 *
 * - full：学科支持 full 时，所有知识点都属于全知识轨道（full 是 mvp 的超集）；
 * - mvp ：学科支持 mvp，且知识点 priority 为 core，且所在模块 track 为 mvp。
 *
 * 因此“同一知识点”在两条轨道里是同一个 lessonId，进度天然共享。
 */
export function resolveLessonTracks(
  lesson: Pick<ILesson, 'priority'>,
  module: Pick<IModule, 'track'>,
  supportedTracks: readonly TrackId[],
): TrackId[] {
  const tracks: TrackId[] = [];
  if (supportedTracks.includes('mvp') && module.track === 'mvp' && lesson.priority === 'core') {
    tracks.push('mvp');
  }
  if (supportedTracks.includes('full')) {
    tracks.push('full');
  }
  return tracks;
}

/** 案例归属：mvp 案例出现在两条轨道，full 案例只出现在全知识轨道。 */
export function resolveCaseTracks(caseStudy: Pick<ICaseStudy, 'track'>, supportedTracks: readonly TrackId[]): TrackId[] {
  const candidates: readonly TrackId[] = caseStudy.track === 'mvp' ? ['mvp', 'full'] : ['full'];
  return candidates.filter((track) => supportedTracks.includes(track));
}

/** 按级别归属（速查表条目）：core 出现在两条轨道，其余只出现在全知识轨道。 */
export function resolvePriorityTracks(priority: Priority, supportedTracks: readonly TrackId[]): TrackId[] {
  const candidates: readonly TrackId[] = priority === 'core' ? ['mvp', 'full'] : ['full'];
  return candidates.filter((track) => supportedTracks.includes(track));
}

/** `<DeepDive>` 折叠规则：MVP 模式默认折叠，全知识模式默认展开。 */
export function isDeepDiveOpenByDefault(track: TrackId): boolean {
  return track === 'full';
}

export interface ITrackIndex {
  /** lessonId → 所属轨道。 */
  readonly lessonTracks: ReadonlyMap<LessonId, readonly TrackId[]>;
  /** 学科 → 轨道 → 有序 lessonId 列表（模块 order → 知识点 order）。 */
  readonly lessonIdsBySubject: ReadonlyMap<SubjectId, Readonly<Record<TrackId, readonly LessonId[]>>>;
}

function emptyTrackRecord(): Record<TrackId, LessonId[]> {
  const record = {} as Record<TrackId, LessonId[]>;
  for (const track of TRACK_IDS) record[track] = [];
  return record;
}

/** 由内容目录构建轨道索引。引用缺失的知识点会被跳过（完整性由校验层负责报告）。 */
export function buildTrackIndex(catalog: Pick<IContentCatalog, 'subjects' | 'modules' | 'lessons'>): ITrackIndex {
  const subjectById = new Map(catalog.subjects.map((subject) => [subject.id, subject]));
  const moduleById = new Map(catalog.modules.map((module) => [module.id, module]));

  const sortedLessons = [...catalog.lessons].sort((a, b) => {
    const moduleA = moduleById.get(a.moduleId);
    const moduleB = moduleById.get(b.moduleId);
    const byModule = (moduleA?.order ?? Number.MAX_SAFE_INTEGER) - (moduleB?.order ?? Number.MAX_SAFE_INTEGER);
    return byModule !== 0 ? byModule : a.order - b.order;
  });

  const lessonTracks = new Map<LessonId, readonly TrackId[]>();
  const lessonIdsBySubject = new Map<SubjectId, Record<TrackId, LessonId[]>>();
  for (const subject of catalog.subjects) {
    lessonIdsBySubject.set(subject.id, emptyTrackRecord());
  }

  for (const lesson of sortedLessons) {
    const subject = subjectById.get(lesson.subjectId);
    const module = moduleById.get(lesson.moduleId);
    if (!subject || !module) continue;
    const tracks = resolveLessonTracks(lesson, module, subject.supportedTracks);
    lessonTracks.set(lesson.id, tracks);
    const bucket = lessonIdsBySubject.get(subject.id);
    if (!bucket) continue;
    for (const track of tracks) bucket[track].push(lesson.id);
  }

  return { lessonTracks, lessonIdsBySubject };
}

/** 某学科某轨道的有序 lessonId 列表（进度条分母）。 */
export function getTrackLessonIds(index: ITrackIndex, subjectId: SubjectId, track: TrackId): readonly LessonId[] {
  return index.lessonIdsBySubject.get(subjectId)?.[track] ?? [];
}

export function isLessonInTrack(index: ITrackIndex, lessonId: LessonId, track: TrackId): boolean {
  return index.lessonTracks.get(lessonId)?.includes(track) ?? false;
}
