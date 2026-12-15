import { z } from 'zod';
import { CONTENT_STATUSES } from '../common';
import { CONTENT_LIMITS, CONTENT_PATH_PATTERN } from '../rules';
import { codeSnippetSchema } from './code.schema';
import {
  addIssue,
  codeLanguageSchema,
  codeSchema,
  difficultySchema,
  entityIdSchema,
  isoYearMonthSchema,
  optionalTextSchema,
  orderSchema,
  prioritySchema,
  reportDuplicates,
  stabilitySchema,
  tagsSchema,
  textSchema,
} from './primitives';
import { depthItemSchema, knowledgeConnectionsSchema, plainIntroSchema } from './pedagogy.schema';

const limits = CONTENT_LIMITS;

function normalizeCodeText(code: string): string {
  return code
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

export const pitfallSchema = z.strictObject({
  title: textSchema,
  description: textSchema,
  fix: textSchema,
});

export const checklistItemSchema = z.strictObject({
  id: entityIdSchema,
  text: textSchema,
});

export const resourceRefSchema = z.strictObject({
  resourceId: entityIdSchema,
  focus: optionalTextSchema,
});

export const aiGuidanceSchema = z.strictObject({
  specPrompt: textSchema,
  commonAiTraps: z.array(textSchema).min(1, '至少需要 1 条 AI 常见暗坑').max(8),
  reviewChecklist: z.array(textSchema).min(1, '至少需要 1 条人工验收口诀').max(8),
});

export const debugChallengeSchema = z
  .strictObject({
    title: textSchema,
    buggyCode: codeSchema,
    language: codeLanguageSchema,
    hint: textSchema,
    fixedCode: codeSchema,
    explanation: textSchema,
  })
  .superRefine((challenge, ctx) => {
    if (normalizeCodeText(challenge.buggyCode) === normalizeCodeText(challenge.fixedCode)) {
      addIssue(ctx, ['fixedCode'], '修复后代码不能与带暗坑的问题代码完全相同');
    }
  });

export const lessonSchema = z
  .strictObject({
    id: entityIdSchema,
    slug: entityIdSchema,
    subjectId: entityIdSchema,
    moduleId: entityIdSchema,
    order: orderSchema,
    title: textSchema,
    summary: textSchema,
    keyTakeaway: textSchema,
    plainIntro: plainIntroSchema.optional(),
    keyTerms: z.array(entityIdSchema).min(1).max(8, '开课前的生词最多 8 个，再多说明这一课拆得不够细').optional(),
    depthGuide: z.array(depthItemSchema).min(2, '学习深度清单至少需要 2 项').max(12).optional(),
    connections: knowledgeConnectionsSchema.optional(),
    difficulty: difficultySchema,
    estimatedMinutes: z
      .number()
      .int('必须是整数')
      .min(limits.estimatedMinutes.min)
      .max(limits.estimatedMinutes.max),
    priority: prioritySchema,
    stability: stabilitySchema.optional(),
    lastVerifiedAt: isoYearMonthSchema.optional(),
    tags: tagsSchema.min(1, '至少需要一个标签（用于检索）'),
    prerequisites: z.array(entityIdSchema),
    contentStatus: z.enum(CONTENT_STATUSES),
    contentPath: z
      .string()
      .regex(CONTENT_PATH_PATTERN, '必须形如 <subjectId>/articles/<kebab-case>.md')
      .optional(),
    codeSnippets: z
      .array(codeSnippetSchema)
      .min(limits.codeSnippets.min, `至少需要 ${limits.codeSnippets.min} 个代码片段`)
      .max(limits.codeSnippets.max),
    videos: z.array(resourceRefSchema),
    references: z.array(resourceRefSchema),
    caseIds: z.array(entityIdSchema),
    pitfalls: z
      .array(pitfallSchema)
      .min(limits.pitfalls.min, `至少需要 ${limits.pitfalls.min} 条避坑说明`)
      .max(limits.pitfalls.max),
    aiGuidance: aiGuidanceSchema.optional(),
    debugChallenge: debugChallengeSchema.optional(),
    checklist: z
      .array(checklistItemSchema)
      .min(limits.checklist.min, `自检清单需要 ${limits.checklist.min}-${limits.checklist.max} 条`)
      .max(limits.checklist.max, `自检清单需要 ${limits.checklist.min}-${limits.checklist.max} 条`),
  })
  .superRefine((lesson, ctx) => {
    if (lesson.contentStatus === 'published') {
      if (lesson.contentPath === undefined) {
        addIssue(ctx, ['contentPath'], 'published 知识点必须提供 contentPath');
      } else if (!lesson.contentPath.startsWith(`${lesson.subjectId}/articles/`)) {
        addIssue(ctx, ['contentPath'], `contentPath 必须位于 ${lesson.subjectId}/articles/ 目录下`);
      }
    } else if (lesson.contentPath !== undefined) {
      addIssue(ctx, ['contentPath'], 'planned 知识点不应提供 contentPath；正文写好后改为 published 再填写路径');
    }

    if (lesson.prerequisites.includes(lesson.id)) {
      addIssue(ctx, ['prerequisites'], '前置知识点不能包含自身');
    }
    reportDuplicates(ctx, ['prerequisites'], lesson.prerequisites, '前置知识点');
    reportDuplicates(ctx, ['caseIds'], lesson.caseIds, '案例 ID ');
    if (lesson.keyTerms) reportDuplicates(ctx, ['keyTerms'], lesson.keyTerms, '术语 ID ');
    if (lesson.depthGuide) {
      reportDuplicates(
        ctx,
        ['depthGuide'],
        lesson.depthGuide.map((item) => item.topic),
        '学习深度条目',
      );
      if (!lesson.depthGuide.some((item) => item.depth === 'master')) {
        addIssue(ctx, ['depthGuide'], '学习深度清单至少要有一项“必须掌握”(master)，否则学习者不知道本课的重点');
      }
    }
    lesson.connections?.buildsOn.forEach((link, index) => {
      if (link.lessonId === lesson.id) addIssue(ctx, ['connections', 'buildsOn', index, 'lessonId'], '知识关联不能指向自身');
    });
    lesson.connections?.usedIn.forEach((link, index) => {
      if (link.lessonId === lesson.id) addIssue(ctx, ['connections', 'usedIn', index, 'lessonId'], '知识关联不能指向自身');
    });
    reportDuplicates(
      ctx,
      ['checklist'],
      lesson.checklist.map((item) => item.id),
      '自检项 ID ',
    );
    reportDuplicates(
      ctx,
      ['codeSnippets'],
      lesson.codeSnippets.map((snippet) => snippet.id),
      '代码片段 ID ',
    );
    reportDuplicates(
      ctx,
      ['references'],
      [...lesson.videos, ...lesson.references].map((ref) => ref.resourceId),
      '资料引用',
    );
  });
