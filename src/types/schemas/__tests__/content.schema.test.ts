import { describe, expect, it } from 'vitest';
import { makeDemoCase, makeDemoPackage } from '../../../test-fixtures/demo-package';
import type { ICodeSnippet } from '../../code';
import type { ILesson } from '../../lesson';
import { caseStudySchema } from '../case-study.schema';
import { subjectPackageSchema } from '../catalog.schema';
import { codeSnippetSchema } from '../code.schema';
import { lessonSchema } from '../lesson.schema';
import { subjectSchema } from '../subject.schema';

function issues(schema: { safeParse(input: unknown): { success: boolean; error?: { issues: { message: string }[] } } }, input: unknown): string {
  const result = schema.safeParse(input);
  return result.success ? '' : (result.error?.issues ?? []).map((issue) => issue.message).join(' | ');
}

const baseLesson = (): ILesson => makeDemoPackage().lessons[0] as ILesson;
const baseSnippet = (): ICodeSnippet => baseLesson().codeSnippets[0] as ICodeSnippet;

describe('学科内容包', () => {
  it('演示内容包完全合法', () => {
    expect(issues(subjectPackageSchema, makeDemoPackage())).toBe('');
  });

  it('包内实体的 subjectId 必须与学科一致', () => {
    const pkg = makeDemoPackage();
    (pkg.modules[0] as { subjectId: string }).subjectId = 'other';
    expect(issues(subjectPackageSchema, pkg)).toContain('subjectId 应为 "demo"');
  });

  it('支持的轨道必须填写学习目标', () => {
    const subject = { ...makeDemoPackage().subject, trackGoals: { mvp: '只写了 mvp' } };
    expect(issues(subjectSchema, subject)).toContain('"full" 缺少学习目标说明');
  });
});

describe('知识点', () => {
  it('自检清单必须是 2-3 条', () => {
    const lesson = baseLesson();
    expect(issues(lessonSchema, { ...lesson, checklist: lesson.checklist.slice(0, 1) })).toContain('2-3');
    const four = [1, 2, 3, 4].map((n) => ({ id: `item-${n}`, text: `第 ${n} 条` }));
    expect(issues(lessonSchema, { ...lesson, checklist: four })).toContain('2-3');
  });

  it('published 必须有合法 contentPath，planned 不能有', () => {
    const lesson = baseLesson();
    const { contentPath: _omitted, ...withoutPath } = lesson;
    expect(issues(lessonSchema, withoutPath)).toContain('必须提供 contentPath');
    expect(issues(lessonSchema, { ...lesson, contentPath: 'demo/articles/../x.md' })).toContain('<subjectId>/articles/');
    expect(issues(lessonSchema, { ...lesson, contentStatus: 'planned' })).toContain('planned 知识点不应提供 contentPath');
  });

  it('拒绝占位与偷懒写法', () => {
    const lesson = baseLesson();
    expect(issues(lessonSchema, { ...lesson, summary: 'Lorem ipsum dolor sit amet' })).toContain('占位');
    const snippet = baseSnippet();
    const lazy = { ...snippet, variants: [{ ...snippet.variants[0], code: 'import os\n# ... 其余略' }] };
    expect(issues(lessonSchema, { ...lesson, codeSnippets: [lazy] })).toContain('占位');
  });

  it('前置知识点不能包含自身或重复', () => {
    const lesson = baseLesson();
    expect(issues(lessonSchema, { ...lesson, prerequisites: [lesson.id] })).toContain('不能包含自身');
    expect(issues(lessonSchema, { ...lesson, prerequisites: ['a', 'a'] })).toContain('重复');
  });

  it('校验知识保鲜度 stability 与 lastVerifiedAt（YYYY-MM 格式）', () => {
    const lesson = baseLesson();
    expect(issues(lessonSchema, { ...lesson, stability: 'volatile', lastVerifiedAt: '2026-12' })).toBe('');
    expect(issues(lessonSchema, { ...lesson, lastVerifiedAt: '2026-13' })).toContain('YYYY-MM');
    expect(issues(lessonSchema, { ...lesson, lastVerifiedAt: '2026-12-01' })).toContain('YYYY-MM');
    expect(issues(lessonSchema, { ...lesson, stability: 'outdated' })).not.toBe('');
  });

  it('校验 AI 协作排雷卡与代码找茬契约', () => {
    const lesson = baseLesson();
    expect(
      issues(lessonSchema, {
        ...lesson,
        aiGuidance: { specPrompt: '提示词', commonAiTraps: [], reviewChecklist: ['核对点'] },
      }),
    ).toContain('至少需要 1 条 AI 常见暗坑');
    expect(
      issues(lessonSchema, {
        ...lesson,
        debugChallenge: {
          title: '找茬测试',
          language: 'python',
          buggyCode: 'x = 1\n',
          hint: '提示',
          fixedCode: 'x = 1',
          explanation: '解析',
        },
      }),
    ).toContain('不能与带暗坑的问题代码完全相同');
  });
});

describe('代码片段', () => {
  it('布局与变体数量必须匹配', () => {
    const snippet = baseSnippet();
    const variant = snippet.variants[0];
    expect(issues(codeSnippetSchema, { ...snippet, layout: 'split' })).toContain('恰好 2 个变体');
    expect(issues(codeSnippetSchema, { ...snippet, variants: [variant, { ...variant, id: 'second' }] })).toContain(
      'single 布局只能有 1 个变体',
    );
  });

  it('出现错误写法时必须配推荐写法', () => {
    const snippet = baseSnippet();
    const variant = snippet.variants[0];
    const bad = { ...variant, id: 'bad', kind: 'bad' };
    const other = { ...variant, id: 'other', kind: 'neutral' };
    expect(issues(codeSnippetSchema, { ...snippet, layout: 'split', variants: [bad, other] })).toContain('推荐写法');
    const good = { ...variant, id: 'good', kind: 'good' };
    expect(issues(codeSnippetSchema, { ...snippet, layout: 'split', variants: [bad, good] })).toBe('');
  });

  it('高亮行不能超出代码行数，error 预设必须带 stderr', () => {
    const snippet = baseSnippet();
    const variant = snippet.variants[0];
    expect(issues(codeSnippetSchema, { ...snippet, variants: [{ ...variant, highlightLines: [5] }] })).toContain('超出代码总行数');
    expect(
      issues(codeSnippetSchema, { ...snippet, variants: [{ ...variant, preset: { status: 'error', stdout: 'x' } }] }),
    ).toContain('stderr');
  });
});

describe('实战案例', () => {
  it('参考答案不能与起始代码相同', () => {
    const caseStudy = makeDemoCase();
    expect(issues(caseStudySchema, caseStudy)).toBe('');
    expect(issues(caseStudySchema, { ...caseStudy, solutionCode: caseStudy.starterCode })).toContain('完全相同');
  });

  it('支持脏数据边界清单与量化复盘指标校验', () => {
    const caseStudy = makeDemoCase();
    expect(issues(caseStudySchema, { ...caseStudy, dirtyDataScenarios: [] })).toContain('至少需要一条');
    expect(issues(caseStudySchema, { ...caseStudy, evaluationMetrics: [] })).toContain('至少需要一条');
    expect(
      issues(caseStudySchema, {
        ...caseStudy,
        evaluationMetrics: [{ metric: '耗时', target: '< 50ms' }],
      }),
    ).toBe('');
  });
});
