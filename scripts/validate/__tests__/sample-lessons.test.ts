import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import pythonPackage from '@content/python/index';
import sqlPackage from '@content/sql/index';
import { assembleCatalog } from '../../../src/core/catalog';
import { getTrackLessons, buildCatalogIndex } from '../../../src/features/catalog/catalog-index';
import { LESSON_SECTIONS } from '../../../src/features/lesson/lesson-outline';
import { snippetAnchorId } from '../../../src/lib/routes';

/**
 * 阶段 4 的生产级样板课程：每门学科 3 篇，作为后续批量编写正文的质量基线。
 * 这里把“生产级”的标准写成断言，内容改动时如果掉出标准，测试会直接指出缺了什么。
 */
const SAMPLE_LESSON_IDS = {
  python: ['py-dict-set', 'py-pathlib-files', 'py-exceptions'],
  sql: ['sql-group-by', 'sql-inner-join', 'sql-left-join'],
} as const;

const catalog = assembleCatalog([pythonPackage, sqlPackage]);
const index = buildCatalogIndex(catalog);
const CONTENT_DIR = fileURLToPath(new URL('../../../content/', import.meta.url));

function readArticle(contentPath: string): string {
  return readFileSync(`${CONTENT_DIR}${contentPath}`, 'utf8');
}

describe.each(Object.entries(SAMPLE_LESSON_IDS))('%s 样板课程', (subjectId, lessonIds) => {
  it.each(lessonIds)('%s 达到生产级标准', (lessonId) => {
    const lesson = index.lessonById.get(lessonId);
    if (!lesson) throw new Error(`缺少知识点 ${lessonId}`);

    // 已发布，并且属于两条路线共有的核心知识点：DeepDive 在 MVP 中折叠、在全知识中展开
    expect(lesson.subjectId).toBe(subjectId);
    expect(lesson.contentStatus).toBe('published');
    expect(lesson.priority).toBe('core');
    for (const track of ['mvp', 'full'] as const) {
      expect(getTrackLessons(index, subjectId, track).map((item) => item.id)).toContain(lessonId);
    }

    // 正文：多个 H2、结构化表格、双深度内容，没有占位
    const article = readArticle(lesson.contentPath ?? '');
    expect(article.match(/^## /gm)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(article).toMatch(/^\| --- \|/m);
    expect(article.match(/^:::deep-dive\{title="[^"]+"\}$/gm)).toHaveLength(1);
    expect(article).toMatch(/^:::(tip|warning)\{title="[^"]+"\}$/m);

    // 代码区：至少一组错误 / 正确对比，正文引用的代码片段锚点都存在
    const comparisons = lesson.codeSnippets.filter((snippet) => {
      const kinds = snippet.variants.map((variant) => variant.kind);
      return kinds.includes('bad') && kinds.includes('good');
    });
    expect(comparisons.length).toBeGreaterThanOrEqual(1);
    const snippetAnchors = new Set(lesson.codeSnippets.map((snippet) => snippetAnchorId(snippet.id)));
    for (const [, anchor] of article.matchAll(/\]\(#(snippet-[a-z0-9-]+)\)/g)) {
      expect(snippetAnchors).toContain(anchor);
    }

    // 视频与资料、常见坑、2-3 条自检清单
    expect(lesson.videos.length).toBeGreaterThanOrEqual(1);
    expect(lesson.references.length).toBeGreaterThanOrEqual(1);
    expect(lesson.pitfalls.length).toBeGreaterThanOrEqual(2);
    expect(lesson.checklist.length).toBeGreaterThanOrEqual(2);
    expect(lesson.checklist.length).toBeLessThanOrEqual(3);

    // 实战案例：知识点与案例双向关联，案例在 MVP 路线中可见
    expect(lesson.caseIds.length).toBeGreaterThanOrEqual(1);
    for (const caseId of lesson.caseIds) {
      const caseStudy = index.caseById.get(caseId);
      expect(caseStudy?.relatedLessonIds).toContain(lessonId);
      expect(caseStudy?.track).toBe('mvp');
      expect(article).toContain(`](/projects/${caseId})`);
    }
  });
});

describe('知识页的笔记区块', () => {
  it('笔记区块的锚点与学习记录页的链接一致', () => {
    expect(LESSON_SECTIONS.notes.id).toBe('lesson-notes');
  });
});

describe('全部已完结精讲（含首批新增 MVP 正文）生产级契约检查', () => {
  const publishedLessons = catalog.lessons.filter((lesson) => lesson.contentStatus === 'published');

  it('全站已完结精讲达到 14 篇，且全部补齐保鲜度、AI 协作排雷卡与代码找茬', () => {
    expect(publishedLessons.length).toBeGreaterThanOrEqual(14);
    for (const lesson of publishedLessons) {
      expect(lesson.stability, lesson.id).toBeDefined();
      expect(lesson.lastVerifiedAt, lesson.id).toMatch(/^\d{4}-(?:0[1-9]|1[0-2])$/);
      expect(lesson.aiGuidance?.specPrompt.length, lesson.id).toBeGreaterThan(10);
      expect(lesson.aiGuidance?.commonAiTraps.length, lesson.id).toBeGreaterThanOrEqual(1);
      expect(lesson.aiGuidance?.reviewChecklist.length, lesson.id).toBeGreaterThanOrEqual(3);
      expect(lesson.debugChallenge?.buggyCode, lesson.id).not.toBe(lesson.debugChallenge?.fixedCode);

      const article = readArticle(lesson.contentPath ?? '');
      expect(article.match(/^## /gm)?.length ?? 0, lesson.id).toBeGreaterThanOrEqual(4);
      expect(article, lesson.id).toMatch(/^\| --- \|/m);
      expect(article.match(/^:::deep-dive\{title="[^"]+"\}$/gm)?.length ?? 0, lesson.id).toBeGreaterThanOrEqual(1);
    }
  });
});
