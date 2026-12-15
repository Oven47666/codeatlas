import { z } from 'zod';
import { CONTENT_STATUSES } from '../common';
import { CONTENT_LIMITS, CONTENT_PATH_PATTERN } from '../rules';
import { codeSnippetSchema } from './code.schema';
import {
  addIssue,
  difficultySchema,
  entityIdSchema,
  optionalTextSchema,
  orderSchema,
  prioritySchema,
  reportDuplicates,
  tagsSchema,
  textSchema,
} from './primitives';

const limits = CONTENT_LIMITS;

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
    difficulty: difficultySchema,
    estimatedMinutes: z
      .number()
      .int('必须是整数')
      .min(limits.estimatedMinutes.min)
      .max(limits.estimatedMinutes.max),
    priority: prioritySchema,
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
