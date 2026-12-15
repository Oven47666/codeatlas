import { z } from 'zod';
import { CONTENT_LIMITS } from '../rules';
import { codeFileSchema, presetOutputSchema } from './code.schema';
import {
  addIssue,
  difficultySchema,
  entityIdSchema,
  optionalTextSchema,
  reportDuplicates,
  tagsSchema,
  textSchema,
  trackIdSchema,
} from './primitives';

const limits = CONTENT_LIMITS;

function normalizeCode(code: string): string {
  return code
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

export const dirtyDataScenarioSchema = z.strictObject({
  name: textSchema,
  description: textSchema,
  expectedBehavior: textSchema,
});

export const evaluationMetricSchema = z.strictObject({
  metric: textSchema,
  baseline: optionalTextSchema,
  target: textSchema,
});

export const caseStudySchema = z
  .strictObject({
    id: entityIdSchema,
    subjectId: entityIdSchema,
    title: textSchema,
    difficulty: difficultySchema,
    track: trackIdSchema,
    estimatedMinutes: z
      .number()
      .int('必须是整数')
      .min(limits.estimatedMinutes.min)
      .max(limits.estimatedMinutes.max),
    businessContext: textSchema,
    requirements: z
      .array(textSchema)
      .min(limits.caseRequirements.min, '至少需要一条需求')
      .max(limits.caseRequirements.max),
    hints: z.array(textSchema).min(limits.caseHints.min, '至少需要一条思考提示').max(limits.caseHints.max),
    relatedLessonIds: z.array(entityIdSchema).min(1, '至少关联一个知识点'),
    techStack: z.array(textSchema).min(1, '至少列出一项技术栈'),
    setupCode: codeFileSchema.optional(),
    starterCode: codeFileSchema,
    solutionCode: codeFileSchema,
    expectedOutput: presetOutputSchema.optional(),
    dirtyDataScenarios: z.array(dirtyDataScenarioSchema).min(1, '提供脏数据场景时至少需要一条').optional(),
    evaluationMetrics: z.array(evaluationMetricSchema).min(1, '提供量化指标时至少需要一条').optional(),
    reviewNotes: z.array(textSchema).min(1, '至少需要一条解析要点'),
    tags: tagsSchema,
  })
  .superRefine((caseStudy, ctx) => {
    reportDuplicates(ctx, ['relatedLessonIds'], caseStudy.relatedLessonIds, '关联知识点');
    if (normalizeCode(caseStudy.starterCode.code) === normalizeCode(caseStudy.solutionCode.code)) {
      addIssue(ctx, ['solutionCode'], '参考答案与起始代码完全相同，请提供完整解答');
    }
  });
