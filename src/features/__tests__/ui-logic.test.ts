import { describe, expect, it } from 'vitest';
import pythonPackage from '@content/python/index';
import sqlPackage from '@content/sql/index';
import { buildTo } from '../../app/url-state';
import { assembleCatalog } from '../../core/catalog';
import { searchTargetRoute } from '../../lib/routes';
import type { IProgressSnapshot } from '../../types';
import { buildCatalogIndex, getAdjacentLessons, getTrackLessons } from '../catalog/catalog-index';
import { filterCases, filterCheatsheets, filterResources, matchesKeywords, normalizeKeyword } from '../hubs/hub-filters';
import { buildLessonOutline, LESSON_SECTIONS, RESERVED_SECTION_IDS } from '../lesson/lesson-outline';
import { extractHeadings } from '../article/headings';
import { buildNavTree } from '../nav/nav-tree';
import { findResumeLesson } from '../nav/resume';
import { DEFAULT_SEARCH_FILTERS, SearchEngine } from '../search/search-engine';
import { buildSearchDocuments } from '../search/search-index';
import { makeDemoPackage } from '../../test-fixtures/demo-package';

/** 阶段 2 界面背后的纯逻辑：用真实的 Python / SQL 内容包做回归。 */
const index = buildCatalogIndex(assembleCatalog([pythonPackage, sqlPackage]));

function snapshot(partial: Partial<IProgressSnapshot> = {}): IProgressSnapshot {
  return {
    schemaVersion: 1,
    lessons: {},
    visits: {},
    reading: {},
    reviews: {},
    bookmarks: {},
    notes: {},
    updatedAt: '2026-12-14T00:00:00.000Z',
    ...partial,
  } as IProgressSnapshot;
}

describe('buildTo：站内链接携带全局参数', () => {
  it('只携带 track 与 lang，丢弃 q / subject / view', () => {
    const current = new URLSearchParams('track=full&lang=zh&q=pandas&subject=sql&view=table');
    expect(buildTo('/learn/python', current)).toEqual({ pathname: '/learn/python', search: '?track=full&lang=zh', hash: '' });
  });

  it('目标自带的参数与锚点合并进来', () => {
    const current = new URLSearchParams('track=full');
    const target = searchTargetRoute({ kind: 'cheatsheet', subjectId: 'sql', sectionId: 'sql-cs-query', entryId: 'sql-cs-top-n' });
    expect(buildTo(target, current)).toEqual({
      pathname: '/cheatsheets',
      search: '?track=full&subject=sql',
      hash: '#cs-sql-cs-top-n',
    });
  });
});

describe('目录树与双轨', () => {
  it('MVP 轨道只含核心知识点并隐藏空模块，全知识轨道包含全部', () => {
    const mvp = buildNavTree(index, 'mvp', snapshot());
    const full = buildNavTree(index, 'full', snapshot());
    const mvpLessons = mvp.flatMap((subject) => subject.modules.flatMap((module) => module.lessons));
    expect(mvpLessons.length).toBeGreaterThan(0);
    expect(mvpLessons.every((item) => item.lesson.priority === 'core')).toBe(true);
    expect(mvp.every((subject) => subject.modules.every((module) => module.lessons.length > 0))).toBe(true);
    const fullCount = full.reduce((sum, subject) => sum + subject.totalLessons, 0);
    expect(fullCount).toBe(index.catalog.lessons.length);
    expect(fullCount).toBeGreaterThan(mvpLessons.length);
  });

  it('同一份进度在两条轨道里都计为完成', () => {
    const done = snapshot({
      lessons: {
        'py-uv-venv': {
          lessonId: 'py-uv-venv',
          status: 'completed',
          checkedItemIds: [],
          completionSource: 'manual',
          completedAt: '2026-12-14T00:00:00.000Z',
          updatedAt: '2026-12-14T00:00:00.000Z',
        },
      },
    });
    for (const track of ['mvp', 'full'] as const) {
      const python = buildNavTree(index, track, done).find((item) => item.subject.id === 'python');
      expect(python?.completed).toBe(1);
    }
  });

  it('上一篇 / 下一篇按当前轨道计算', () => {
    // py-pandas-cleaning 是最小要求路线的最后一个知识点；全知识轨道中它后面还有生态库知识点。
    const lesson = index.lessonById.get('py-pandas-cleaning');
    if (!lesson) throw new Error('缺少 py-pandas-cleaning');
    const mvpNext = getAdjacentLessons(index, lesson, 'mvp').next;
    const fullNext = getAdjacentLessons(index, lesson, 'full').next;
    expect(mvpNext).toBeNull();
    expect(fullNext?.id).toBe('py-pandas-merge-pivot');
  });
});

describe('继续学习', () => {
  it('优先最近访问且未完成的知识点，否则取第一个未完成的', () => {
    const fresh = buildNavTree(index, 'mvp', snapshot()).find((item) => item.subject.id === 'python');
    if (!fresh) throw new Error('缺少 python');
    expect(findResumeLesson(fresh, snapshot())?.id).toBe(getTrackLessons(index, 'python', 'mvp')[0]?.id);

    const visited = snapshot({ visits: { 'py-control-flow': '2026-12-14T08:00:00.000Z', 'py-variables-types': '2026-12-13T08:00:00.000Z' } });
    const tree = buildNavTree(index, 'mvp', visited).find((item) => item.subject.id === 'python');
    if (!tree) throw new Error('缺少 python');
    expect(findResumeLesson(tree, visited)?.id).toBe('py-control-flow');
  });
});

describe('知识页大纲', () => {
  it('正文标题嵌套在“图文讲解”之下，且不与固定区块 id 冲突', () => {
    const lesson = index.lessonById.get('sql-select-basics');
    if (!lesson) throw new Error('缺少 sql-select-basics');
    const headings = extractHeadings('## 代码示例\n\n### lesson-code\n\n## WHERE：过滤行', { reservedIds: RESERVED_SECTION_IDS });
    const outline = buildLessonOutline(lesson, headings);
    // 已补齐教学设计的知识点先显示“学前导读”，正文标题紧跟在“图文讲解”之下
    expect(outline[0]).toEqual({ id: LESSON_SECTIONS.primer.id, text: LESSON_SECTIONS.primer.title, level: 1 });
    expect(outline[1]).toEqual({ id: LESSON_SECTIONS.explain.id, text: '图文讲解', level: 1 });
    expect(outline.slice(2, 5).map((item) => item.level)).toEqual([2, 3, 2]);
    expect(headings.map((heading) => heading.id)).toContain('lesson-code-1');
    expect(new Set(outline.map((item) => item.id)).size).toBe(outline.length);
  });

  it('包含 aiGuidance 与 debugChallenge 时自动纳入大纲与离线检索索引', () => {
    const demoIndex = buildCatalogIndex(assembleCatalog([makeDemoPackage()]));
    const demoLesson = demoIndex.lessonById.get('demo-basics');
    if (!demoLesson) throw new Error('缺少 demo-basics');
    const outline = buildLessonOutline(demoLesson, []);
    expect(outline.map((item) => item.id)).toContain(LESSON_SECTIONS.aiGuidance.id);
    expect(outline.map((item) => item.id)).toContain(LESSON_SECTIONS.debugChallenge.id);

    const engine = new SearchEngine(buildSearchDocuments(demoIndex));
    expect(engine.search('修复未闭合的字符串打印', DEFAULT_SEARCH_FILTERS).map((hit) => hit.doc.id)).toContain('debug:demo-basics');
    expect(engine.search('空订单列表', DEFAULT_SEARCH_FILTERS).map((hit) => hit.doc.id)).toContain('case:demo-case-loops');
  });
});

describe('聚合页筛选', () => {
  it('关键词按空格切分，全部命中才算匹配，不区分大小写', () => {
    expect(normalizeKeyword('  Window  FUNCTION ')).toEqual(['window', 'function']);
    expect(matchesKeywords(['row_number', 'partition'], ['ROW_NUMBER() OVER (PARTITION BY city)'])).toBe(true);
    expect(matchesKeywords(['row_number', 'lag'], ['ROW_NUMBER() OVER (PARTITION BY city)'])).toBe(false);
  });

  it('速查表：MVP 只显示核心条目', () => {
    const mvp = filterCheatsheets(index.subjects, index.cheatsheetsBySubject, { subjectId: null, track: 'mvp', keyword: '' });
    const entries = mvp.flatMap((group) => group.sections.flatMap((section) => section.entries));
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.priority === 'core')).toBe(true);
    const sqlFull = filterCheatsheets(index.subjects, index.cheatsheetsBySubject, { subjectId: 'sql', track: 'full', keyword: 'ROW_NUMBER' });
    expect(sqlFull.flatMap((group) => group.sections.flatMap((section) => section.entries.map((entry) => entry.id)))).toEqual([
      'sql-cs-top-n',
      'sql-cs-rank-functions',
    ]);
    const sqlMvp = filterCheatsheets(index.subjects, index.cheatsheetsBySubject, { subjectId: 'sql', track: 'mvp', keyword: 'ROW_NUMBER' });
    expect(sqlMvp).toEqual([]);
  });

  it('案例：MVP 案例在两条轨道都可见', () => {
    for (const track of ['mvp', 'full'] as const) {
      const ids = filterCases(index.catalog.cases, index.subjectById, { subjectId: null, track, keyword: '' }).map((item) => item.id);
      expect(ids).toEqual(expect.arrayContaining(['py-case-order-summary', 'sql-case-city-sales']));
    }
    expect(filterCases(index.catalog.cases, index.subjectById, { subjectId: 'sql', track: 'mvp', keyword: '' }).map((item) => item.id)).toEqual([
      'sql-case-library-schema',
      'sql-case-restock-list',
      'sql-case-city-sales',
      'sql-case-customer-orders',
      'sql-case-member-points',
    ]);
  });

  it('资料：按语言、状态筛选，已核验排在前面', () => {
    const zh = filterResources(index.catalog.resources, { subjectId: null, lang: 'zh', type: 'all', status: 'all', keyword: '' });
    expect(zh.length).toBeGreaterThan(0);
    expect(zh.every((resource) => resource.language === 'zh')).toBe(true);
    const firstPending = zh.findIndex((resource) => resource.status === 'needs_link');
    expect(zh.slice(firstPending === -1 ? zh.length : firstPending).every((resource) => resource.status === 'needs_link')).toBe(true);

    const pendingVideos = filterResources(index.catalog.resources, {
      subjectId: 'python',
      lang: 'all',
      type: 'video',
      status: 'needs_link',
      keyword: '',
    });
    expect(pendingVideos.length).toBeGreaterThan(0);
    expect(pendingVideos.every((resource) => resource.type === 'video' && !resource.url?.includes('/video/'))).toBe(true);
  });
});
