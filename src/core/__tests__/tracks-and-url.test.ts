import { describe, expect, it } from 'vitest';
import { makeDemoPackage } from '../../test-fixtures/demo-package';
import { DEFAULT_URL_STATE } from '../../types';
import { assembleCatalog } from '../catalog';
import { computeTrackProgress } from '../progress/stats';
import { applyLessonStatus, createEmptySnapshot } from '../progress/reducers';
import { buildPlatformSearchUrl, resolveResourceHref } from '../resource-links';
import { buildTrackIndex, getTrackLessonIds, isDeepDiveOpenByDefault } from '../tracks';
import { parseUrlState, serializeUrlState } from '../url-state';

const NOW = '2026-12-14T08:00:00.000Z';

describe('双轨归属', () => {
  const catalog = assembleCatalog([makeDemoPackage()]);
  const index = buildTrackIndex(catalog);

  it('MVP = mvp 模块中的 core 知识点；全知识轨道包含全部知识点且按顺序排列', () => {
    expect(getTrackLessonIds(index, 'demo', 'mvp')).toEqual(['demo-basics', 'demo-loops']);
    expect(getTrackLessonIds(index, 'demo', 'full')).toEqual([
      'demo-basics',
      'demo-loops',
      'demo-internals',
      'demo-ecosystem',
    ]);
  });

  it('同一 lessonId 的完成状态同时计入两条轨道（进度单一数据源）', () => {
    const snapshot = applyLessonStatus(createEmptySnapshot(NOW), 'demo-loops', 'completed', NOW);
    const lessonsOf = (ids: readonly string[]) => catalog.lessons.filter((lesson) => ids.includes(lesson.id));

    const mvp = computeTrackProgress('mvp', lessonsOf(getTrackLessonIds(index, 'demo', 'mvp')), snapshot);
    const full = computeTrackProgress('full', lessonsOf(getTrackLessonIds(index, 'demo', 'full')), snapshot);

    expect(mvp).toMatchObject({ total: 2, completed: 1, completionRate: 0.5, completedMinutes: 40 });
    expect(full).toMatchObject({ total: 4, completed: 1, completionRate: 0.25, notStarted: 3 });
  });

  it('DeepDive：MVP 默认折叠，全知识默认展开', () => {
    expect(isDeepDiveOpenByDefault('mvp')).toBe(false);
    expect(isDeepDiveOpenByDefault('full')).toBe(true);
  });
});

describe('URL 状态同步', () => {
  it('非法参数回退默认值，合法参数原样保留', () => {
    const state = parseUrlState(new URLSearchParams('track=full&lang=jp&subject=Bad_ID&q=装饰器&view=table'));
    expect(state).toEqual({ subject: null, track: 'full', lang: 'all', q: '装饰器', view: 'table' });
    expect(parseUrlState(new URLSearchParams(''))).toEqual(DEFAULT_URL_STATE);
  });

  it('序列化时省略默认值并保留无关参数', () => {
    const params = serializeUrlState(
      { ...DEFAULT_URL_STATE, subject: 'python', track: 'full' },
      new URLSearchParams('type=video&track=mvp'),
    );
    expect(params.toString()).toBe('type=video&track=full&subject=python');
  });
});

describe('资料链接', () => {
  it('needs_link 条目生成平台搜索页，verified 条目使用直链', () => {
    expect(resolveResourceHref({ status: 'needs_link', platform: 'youtube', searchQuery: 'Corey Schafer Decorators' })).toEqual({
      href: 'https://www.youtube.com/results?search_query=Corey+Schafer+Decorators',
      kind: 'search',
    });
    expect(
      resolveResourceHref({ status: 'verified', platform: 'website', url: 'https://sqlbolt.com/' }),
    ).toEqual({ href: 'https://sqlbolt.com/', kind: 'direct' });
    expect(buildPlatformSearchUrl('bilibili', '韩顺平 MySQL')).toBe(
      'https://search.bilibili.com/all?keyword=%E9%9F%A9%E9%A1%BA%E5%B9%B3+MySQL',
    );
  });
});
