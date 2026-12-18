import { describe, expect, it } from 'vitest';
import pythonPackage from '@content/python/index';
import sqlPackage from '@content/sql/index';
import { MemoryProgressStore } from '../../adapters/progress/base-progress-store';
import { serializeBackup } from '../../adapters/progress/backup';
import { assembleCatalog } from '../../core/catalog';
import { mergeProgressSnapshots } from '../../core/progress/merge';
import { applyReading, createEmptySnapshot } from '../../core/progress/reducers';
import { computeTrackProgress, getLessonEngagement } from '../../core/progress/stats';
import { measureReadPercent } from '../../hooks/use-reading-tracker';
import { describeEngagement } from '../../lib/labels';
import { progressSnapshotSchema } from '../../types/schemas/progress.schema';
import type { ILesson, IProgressSnapshot } from '../../types';
import { buildCatalogIndex, getTrackLessons, lessonSlugKey } from '../catalog/catalog-index';
import { buildLessonGuide } from '../nav/lesson-guide';
import { buildNavTree } from '../nav/nav-tree';
import { findResumePoint } from '../nav/resume';

const index = buildCatalogIndex(assembleCatalog([pythonPackage, sqlPackage]));
const T0 = '2026-12-15T08:00:00.000Z';
const T1 = '2026-12-15T09:00:00.000Z';

function empty(): IProgressSnapshot {
  return { schemaVersion: 1, lessons: {}, visits: {}, reading: {}, reviews: {}, bookmarks: {}, notes: {}, updatedAt: T0 };
}

function lessonBySlug(subjectId: string, slug: string): ILesson {
  const lesson = index.lessonBySlug.get(lessonSlugKey(subjectId, slug));
  if (!lesson) throw new Error(`缺少知识点 ${subjectId}/${slug}`);
  return lesson;
}

describe('浏览进度的记录规则', () => {
  it('按 10 取整、只增不减，没有变化时返回原快照', () => {
    const base = empty();
    const first = applyReading(base, 'py-list-tuple', 47, T1);
    expect(first.reading['py-list-tuple']).toBe(40);
    expect(first.updatedAt).toBe(T1);
    expect(applyReading(first, 'py-list-tuple', 30, T1)).toBe(first);
    expect(applyReading(first, 'py-list-tuple', 49, T1)).toBe(first);
    expect(applyReading(first, 'py-list-tuple', 120, T1).reading['py-list-tuple']).toBe(100);
    expect(applyReading(base, 'py-list-tuple', 5, T1)).toBe(base);
  });

  it('旧版本快照没有浏览进度字段，读取时补成空记录', () => {
    const legacy: Partial<IProgressSnapshot> = empty();
    delete legacy.reading;
    const parsed = progressSnapshotSchema.parse(legacy);
    expect(parsed.reading).toEqual({});
  });

  it('旧版本备份可以导入，导入报告单列浏览进度', async () => {
    const source = new MemoryProgressStore();
    await source.recordVisit('py-list-tuple');
    const backup = JSON.parse(serializeBackup(source.exportBackup())) as { data: Record<string, unknown> };
    delete backup.data.reading;

    const target = new MemoryProgressStore();
    await target.recordReading('py-dict-set', 60);
    const report = await target.importBackup(JSON.stringify(backup), 'merge');
    // 合并报告只统计备份里带来的记录；旧备份没有浏览进度，本地已有的进度原样保留
    expect(report.reading).toEqual({ added: 0, updated: 0, unchanged: 0, removed: 0 });
    expect(target.getSnapshot().reading).toEqual({ 'py-dict-set': 60 });
    expect(target.getSnapshot().visits['py-list-tuple']).toBeDefined();
  });

  it('合并时取读得更远的进度，避免一台设备上的浏览覆盖另一台', () => {
    const phone = { ...empty(), reading: { 'py-list-tuple': 80, 'py-dict-set': 20 } };
    const laptop = { ...empty(), reading: { 'py-list-tuple': 30, 'py-comprehensions': 50 } };
    const { snapshot, report } = mergeProgressSnapshots(phone, laptop, 'merge', T1);
    expect(snapshot.reading).toEqual({ 'py-list-tuple': 80, 'py-dict-set': 20, 'py-comprehensions': 50 });
    expect(report.reading).toEqual({ added: 1, updated: 0, unchanged: 1, removed: 0 });
  });

  it('createEmptySnapshot 带有空的浏览进度', () => {
    expect(createEmptySnapshot(T0).reading).toEqual({});
  });
});

describe('知识点的投入程度', () => {
  it('还没看 → 浏览中 → 已读完 → 已完成', () => {
    let snapshot = empty();
    expect(getLessonEngagement(snapshot, 'py-list-tuple')).toBe('unvisited');
    snapshot = { ...snapshot, visits: { 'py-list-tuple': T0 } };
    expect(getLessonEngagement(snapshot, 'py-list-tuple')).toBe('browsing');
    snapshot = applyReading(snapshot, 'py-list-tuple', 80, T1);
    expect(getLessonEngagement(snapshot, 'py-list-tuple')).toBe('browsing');
    snapshot = applyReading(snapshot, 'py-list-tuple', 90, T1);
    expect(getLessonEngagement(snapshot, 'py-list-tuple')).toBe('read');
    snapshot = {
      ...snapshot,
      lessons: {
        'py-list-tuple': {
          lessonId: 'py-list-tuple',
          status: 'completed',
          checkedItemIds: [],
          completionSource: 'manual',
          completedAt: T1,
          updatedAt: T1,
        },
      },
    };
    expect(getLessonEngagement(snapshot, 'py-list-tuple')).toBe('completed');
  });

  it('手动标记“学习中”但还没打开过，也算浏览中', () => {
    const snapshot: IProgressSnapshot = {
      ...empty(),
      lessons: {
        'py-dict-set': {
          lessonId: 'py-dict-set',
          status: 'in_progress',
          checkedItemIds: [],
          completionSource: null,
          completedAt: null,
          updatedAt: T0,
        },
      },
    };
    expect(getLessonEngagement(snapshot, 'py-dict-set')).toBe('browsing');
  });

  it('路线统计同时给出看过、读完、完成三个数', () => {
    const list = lessonBySlug('python', 'list-tuple');
    const dict = lessonBySlug('python', 'dict-set');
    let snapshot = { ...empty(), visits: { [list.id]: T0, [dict.id]: T0 } };
    snapshot = applyReading(snapshot, list.id, 100, T1);
    const stats = computeTrackProgress('mvp', getTrackLessons(index, 'python', 'mvp'), snapshot);
    expect(stats).toMatchObject({ total: 20, opened: 2, readThrough: 1, completed: 0 });

    const tree = buildNavTree(index, 'mvp', snapshot).find((item) => item.subject.id === 'python');
    expect(tree).toMatchObject({ totalLessons: 20, opened: 2, readThrough: 1, completed: 0 });
  });

  it('状态说明写清读到哪里', () => {
    expect(describeEngagement('browsing', 40)).toBe('浏览中，读到 40%');
    expect(describeEngagement('browsing', 0)).toBe('打开过，还没往下读');
    expect(describeEngagement('read', 100)).toBe('已读完，还没标记完成');
  });
});

describe('知识页的“你在这里”', () => {
  it('列表与元组：最小要求路线第 3 阶段第 1 站，下一站是字典与集合', () => {
    const guide = buildLessonGuide(index, lessonBySlug('python', 'list-tuple'), 'mvp', empty());
    expect(guide).not.toBeNull();
    expect(guide?.module.title).toBe('内置数据结构');
    expect(guide?.stageNumber).toBe(3);
    expect(guide?.stageTotal).toBe(8);
    expect(guide?.position).toBe(0);
    expect(guide?.stations.map((item) => item.lesson.slug)).toEqual(['list-tuple', 'dict-set', 'comprehensions']);
    expect(guide?.capstone?.id).toBe('py-case-ticket-keywords');
    expect(guide?.next).toMatchObject({ kind: 'lesson', lesson: { slug: 'dict-set' } });
  });

  it('阶段最后一站：先做综合实战，再进入下一阶段', () => {
    const guide = buildLessonGuide(index, lessonBySlug('python', 'comprehensions'), 'mvp', empty());
    expect(guide?.next.kind).toBe('capstone');
    if (guide?.next.kind !== 'capstone') return;
    expect(guide.next.caseStudy.id).toBe('py-case-ticket-keywords');
    expect(guide.next.then?.stageNumber).toBe(4);
    expect(guide.next.then?.module.title).toBe('函数与模块化');
  });

  it('同一个知识点在全知识路线下看到的是全知识的站点与阶段数', () => {
    const lesson = lessonBySlug('python', 'comprehensions');
    const mvp = buildLessonGuide(index, lesson, 'mvp', empty());
    const full = buildLessonGuide(index, lesson, 'full', empty());
    expect(full?.stageTotal).toBeGreaterThan(mvp?.stageTotal ?? 0);
    expect(full?.stations.length).toBeGreaterThan(mvp?.stations.length ?? 0);
  });

  it('路线最后一站：做完综合实战就是终点', () => {
    const lessons = getTrackLessons(index, 'python', 'mvp');
    const last = lessons[lessons.length - 1];
    if (!last) throw new Error('Python 最小要求路线为空');
    const guide = buildLessonGuide(index, last, 'mvp', empty());
    expect(guide?.next).toMatchObject({ kind: 'capstone', then: null });
  });

  it('不在当前路线中的知识点没有线路图', () => {
    const fullOnly = getTrackLessons(index, 'python', 'full').find(
      (lesson) => !getTrackLessons(index, 'python', 'mvp').some((item) => item.id === lesson.id),
    );
    if (!fullOnly) throw new Error('缺少全知识专属知识点');
    expect(buildLessonGuide(index, fullOnly, 'mvp', empty())).toBeNull();
  });

  it('线路图里的站点带着浏览状态与整条路线的计数', () => {
    const list = lessonBySlug('python', 'list-tuple');
    const snapshot = applyReading({ ...empty(), visits: { [list.id]: T0 } }, list.id, 40, T1);
    const guide = buildLessonGuide(index, list, 'mvp', snapshot);
    expect(guide?.stations[0]).toMatchObject({ engagement: 'browsing', readPercent: 40 });
    expect(guide?.stations[1]?.engagement).toBe('unvisited');
    expect(guide?.route).toEqual({ total: 20, opened: 1, readThrough: 0, completed: 0 });
    expect(guide?.stage).toEqual({ total: 3, opened: 1, readThrough: 0, completed: 0 });
  });
});

describe('继续学习的位置', () => {
  it('没有记录时从第一阶段第一站出发', () => {
    const subject = buildNavTree(index, 'mvp', empty()).find((item) => item.subject.id === 'sql');
    if (!subject) throw new Error('缺少 SQL');
    const point = findResumePoint(subject, empty());
    expect(point).toMatchObject({ stageNumber: 1, position: 0, resumed: false });
  });

  it('接着最近看过且没完成的知识点，并给出阶段与站序', () => {
    const list = lessonBySlug('python', 'list-tuple');
    const dict = lessonBySlug('python', 'dict-set');
    const snapshot = { ...empty(), visits: { [list.id]: T0, [dict.id]: T1 } };
    const subject = buildNavTree(index, 'mvp', snapshot).find((item) => item.subject.id === 'python');
    if (!subject) throw new Error('缺少 Python');
    expect(findResumePoint(subject, snapshot)).toMatchObject({
      stageNumber: 3,
      position: 1,
      resumed: true,
      station: { lesson: { slug: 'dict-set' } },
    });
  });
});

describe('阅读位置的测量', () => {
  it('按视口底边越过正文的比例计算，并按 10 取整', () => {
    expect(measureReadPercent({ top: 0, height: 10_000 }, 900)).toBe(0);
    expect(measureReadPercent({ top: -4_000, height: 10_000 }, 900)).toBe(40);
    expect(measureReadPercent({ top: -9_200, height: 10_000 }, 900)).toBe(100);
    expect(measureReadPercent({ top: 200, height: 0 }, 900)).toBe(0);
  });
});
