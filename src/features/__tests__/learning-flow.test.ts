import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import python from '@content/python/index';
import sql from '@content/sql/index';
import { checks } from '@content/quick-checks';
import { MemoryProgressStore } from '@/adapters/progress/base-progress-store';
import { SqlJsCodeRunner } from '@/adapters/runner/sqljs-code-runner';
import { explainError, PyodideRunner } from '@/adapters/runner/pyodide-runner';
import { assembleCatalog } from '@/core/catalog';
import { createEmptySnapshot } from '@/core/progress/reducers';
import { applyReview } from '@/core/progress/review';
import { progressSnapshotSchema } from '@/types/schemas/progress.schema';
import { buildCatalogIndex } from '../catalog/catalog-index';
import { challenges, matchesExample, requestFor } from '../lesson/challenges';
import { buildLessonOutline, LESSON_SECTIONS } from '../lesson/lesson-outline';
import { DEFAULT_SEARCH_FILTERS, SearchEngine } from '../search/search-engine';
import { buildArticleHeadingDocuments, buildSearchDocuments } from '../search/search-index';

const index = buildCatalogIndex(assembleCatalog([python, sql]));
const docs = index.catalog.lessons.filter(l => l.contentStatus === 'published');
const articles = docs.map(l => ({
  lessonId: l.id, contentPath: l.contentPath!,
  markdown: readFileSync('content/' + l.subjectId + '/articles/' + l.id + '.md', 'utf8'),
}));
const engine = new SearchEngine([...buildSearchDocuments(index), ...buildArticleHeadingDocuments(index, articles)]);
const today = '2026-12-18T10:00:00.000Z';

describe('学习页的实际内容', () => {
  it('每篇已发布教材都有一道可作答的题、目录入口和可直接打开的课程页', () => {
    for (const lesson of docs) {
      const check = checks[lesson.id]!;
      expect(check, lesson.id).toBeDefined();
      expect(new Set(check[4]).size).toBe(3);
      expect(check[4][check[5]]).toBeTruthy();
      expect(buildLessonOutline(lesson, []).map(s => s.id)).toContain(LESSON_SECTIONS.practice.id);
      const resource = index.resourceById.get(lesson.videos[0]!.resourceId);
      expect(resource, lesson.id).toMatchObject({ status: 'verified', type: 'video' });
      expect(resource!.url).toMatch(/^https:\/\/(cs50.harvard.edu|learn.microsoft.com)\//);
    }
  });

  it.each(['join', 'str.join', '.join()', 'join()', '字符串拼接'])('在 Python 中定位 %s 的具体段落', q => {
    const result = engine.search(q, DEFAULT_SEARCH_FILTERS, 1, { subject: 'python', lesson: 'strings' });
    expect(result[0]?.doc.id).toMatch(/^heading:py-strings#join/);
  });

  it('同一个关键词在 SQL 页优先返回 SQL，显式筛选获得优先权', () => {
    const here = { subject: 'sql', lesson: 'left-join' };
    expect(engine.search('JOIN', DEFAULT_SEARCH_FILTERS, 1, here)[0]?.doc.subjectIds).toContain('sql');
    const explicit = { ...DEFAULT_SEARCH_FILTERS, subjectIds: ['python'] };
    expect(engine.search('JOIN', explicit, 1, here)[0]?.doc.subjectIds).toContain('python');
  });
});

describe('错题与复习', () => {
  it('旧备份缺少复习记录时保留阅读记录', () => {
    const legacy = { ...createEmptySnapshot(today), reading: { 'py-strings': 80 }, reviews: undefined };
    expect(progressSnapshotSchema.parse(legacy)).toMatchObject({ reviews: {}, reading: { 'py-strings': 80 } });
  });

  it('错题立刻进入待复习，过早答对不会跳过间隔，手动完成状态保持不变', () => {
    let snapshot = createEmptySnapshot(today);
    const id = 'py-strings';
    snapshot = applyReview(snapshot, id, 'miss', today);
    expect(snapshot.reviews[id]).toMatchObject({ stage: 0, mistakes: 1, due: today });
    const days = [1, 3, 7];
    for (const day of days) {
      const now = snapshot.reviews[id]!.due!;
      snapshot = applyReview(snapshot, id, 'pass', now);
      expect(Date.parse(snapshot.reviews[id]!.due!) - Date.parse(now)).toBe(day * 86400000);
      expect(applyReview(snapshot, id, 'pass', now)).toBe(snapshot);
    }
    snapshot = applyReview(snapshot, id, 'pass', snapshot.reviews[id]!.due!);
    expect(snapshot.reviews[id]).toMatchObject({ stage: 4, mistakes: 1, due: null });
    expect(snapshot.lessons).toEqual({});
  });

  it('跨设备合并并覆盖导入词卡、错题与备份', async () => {
    const a = new MemoryProgressStore();
    const b = new MemoryProgressStore();
    await a.review('py-strings', 'miss');
    await a.review('py-strings', 'star');
    await b.review('sql-left-join', 'pass');
    await b.mergeSnapshot(a.getSnapshot(), 'merge');
    expect(b.getSnapshot().reviews['py-strings']).toMatchObject({ starred: true, mistakes: 1 });
    expect(b.getSnapshot().reviews['sql-left-join']).toBeDefined();
    await b.mergeSnapshot(a.getSnapshot(), 'replace');
    expect(b.getSnapshot().reviews).toEqual(a.getSnapshot().reviews);
  });
});

describe('执行和自动核对', () => {
  const runner = new SqlJsCodeRunner();
  it('真实运行 LEFT JOIN 三个任务的两组数据，拒绝预设和错误结果', async () => {
    for (const task of challenges['sql-left-join']!) {
      for (const ex of task.examples) {
        const result = await runner.run(requestFor(ex, task.solution));
        expect(matchesExample(result, ex), task.title + result.stderr).toBe(true);
        expect(matchesExample({ ...result, simulated: true }, ex)).toBe(false);
        if (task.starter) expect(matchesExample(await runner.run(requestFor(ex, task.starter)), ex)).toBe(false);
      }
    }
  });

  it('速查表里的转账成功或回滚后，总额都是 600', async () => {
    const entry = sql.cheatsheets.flatMap(s => s.entries).find(e => e.id === 'sql-cs-transaction')!;
    expect(entry.variants.map(v => v.id)).toEqual(['main', 'commit', 'stock', 'queue']);
    for (const variant of entry.variants) {
      if (variant.id === 'queue') {
        expect(variant.sqlRun?.mode).toBe('other-database');
        continue;
      }
      const result = await runner.run({ language: 'sql', code: variant.code, sqlRun: variant.sqlRun });
      expect(result.status, result.stderr).toBe('success');
      if (variant.id === 'stock') {
        expect(result.table?.rows).toEqual([[9]]);
        continue;
      }
      expect(result.table?.rows).toEqual(variant.id === 'main' ? [[1, 500, 600], [2, 100, 600]] : [[1, 300, 600], [2, 300, 600]]);
    }
  });

  it('Python 在加载前能够取消，错误提示能指出 join 的调用对象', async () => {
    const aborted = AbortSignal.abort();
    expect((await new PyodideRunner().run({ code:'print(42)', language:'python', signal:aborted })).status).toBe('cancelled');
    expect(explainError("AttributeError: 'list' object has no attribute 'join'")).toContain('分隔符');
  });
});
