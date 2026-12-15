import { describe, expect, it } from 'vitest';
import { makeDemoPackage } from '../../test-fixtures/demo-package';
import type { IContentCatalog, ILesson } from '../../types';
import { contentCatalogSchema } from '../../types/schemas/catalog.schema';
import { assembleCatalog } from '../catalog';
import { checkCatalogIntegrity, findPrerequisiteCycles } from '../catalog-integrity';

function demoCatalog(): IContentCatalog {
  return assembleCatalog([makeDemoPackage()]);
}

function errorsOf(catalog: IContentCatalog): string[] {
  return checkCatalogIntegrity(catalog)
    .filter((issue) => issue.severity === 'error')
    .map((issue) => issue.message);
}

function lessonById(catalog: IContentCatalog, id: string): ILesson {
  const lesson = catalog.lessons.find((item) => item.id === id);
  if (!lesson) throw new Error(`fixture 缺少知识点 ${id}`);
  return lesson;
}

describe('checkCatalogIntegrity', () => {
  it('演示目录没有任何 error，且通过完整 Zod 校验', () => {
    const catalog = demoCatalog();
    expect(errorsOf(catalog)).toEqual([]);
    expect(contentCatalogSchema.safeParse(catalog).success).toBe(true);
  });

  it('发现全局重复的 slug', () => {
    const catalog = demoCatalog();
    lessonById(catalog, 'demo-loops').slug = 'demo-basics';
    expect(errorsOf(catalog).join()).toContain('知识点 slug "demo-basics" 重复');
  });

  it('发现跨知识点与速查表重复的代码片段 ID', () => {
    const catalog = demoCatalog();
    const section = catalog.cheatsheets[0];
    const entry = section?.entries[0];
    if (!entry) throw new Error('fixture 缺少速查条目');
    entry.id = 'demo-basics-snippet';
    expect(errorsOf(catalog).join()).toContain('代码片段 ID "demo-basics-snippet" 重复');
  });

  it('发现不存在的前置知识点与案例（死链）', () => {
    const catalog = demoCatalog();
    const lesson = lessonById(catalog, 'demo-loops');
    lesson.prerequisites = ['demo-missing'];
    lesson.caseIds = ['demo-case-missing'];
    const errors = errorsOf(catalog).join();
    expect(errors).toContain('前置知识点 "demo-missing" 不存在');
    expect(errors).toContain('案例 "demo-case-missing" 不存在');
  });

  it('发现前置依赖成环', () => {
    const catalog = demoCatalog();
    lessonById(catalog, 'demo-basics').prerequisites = ['demo-loops'];
    expect(errorsOf(catalog).join()).toContain('前置依赖成环');
    expect(findPrerequisiteCycles(catalog.lessons)).toEqual([['demo-basics', 'demo-loops', 'demo-basics']]);
  });

  it('core 知识点必须位于 mvp 模块', () => {
    const catalog = demoCatalog();
    lessonById(catalog, 'demo-ecosystem').priority = 'core';
    expect(errorsOf(catalog).join()).toContain('必须放在 mvp 模块中');
  });

  it('MVP 知识点的前置不能只存在于全知识轨道', () => {
    const catalog = demoCatalog();
    lessonById(catalog, 'demo-loops').prerequisites = ['demo-internals'];
    expect(errorsOf(catalog).join()).toContain('MVP 学习者将无法满足前置');
  });

  it('知识点引用案例时，案例必须反向关联', () => {
    const catalog = demoCatalog();
    const caseStudy = catalog.cases[0];
    if (!caseStudy) throw new Error('fixture 缺少案例');
    caseStudy.relatedLessonIds = ['demo-basics'];
    const errors = errorsOf(catalog).join();
    expect(errors).toContain('必须反向包含知识点 "demo-loops"');
  });

  it('videos 只能引用视频资料', () => {
    const catalog = demoCatalog();
    lessonById(catalog, 'demo-basics').videos = [{ resourceId: 'demo-docs' }];
    expect(errorsOf(catalog).join()).toContain('videos 只能引用 type 为 video 的资料');
  });

  it('缺少资料只产生 warning，不阻断', () => {
    const catalog = demoCatalog();
    const lesson = lessonById(catalog, 'demo-internals');
    lesson.references = [];
    const issues = checkCatalogIntegrity(catalog);
    expect(issues.some((issue) => issue.severity === 'warning' && issue.message.includes('demo-internals'))).toBe(true);
    expect(errorsOf(catalog)).toEqual([]);
  });
});
