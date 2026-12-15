import { z } from 'zod';
import { LEARNING_DEPTHS } from '../pedagogy';
import type { ILineNote } from '../pedagogy';
import { addIssue, codeSchema, entityIdSchema, optionalTextSchema, reportDuplicates, tagSchema, textSchema, type IssueSink, type IssuePath } from './primitives';

export const learningDepthSchema = z.enum(LEARNING_DEPTHS);

export const glossaryTermSchema = z
  .strictObject({
    id: entityIdSchema,
    subjectId: entityIdSchema,
    term: z.string().trim().min(1, '术语名不能为空').max(40, '术语名不能超过 40 个字符'),
    aliases: z.array(tagSchema).min(1).optional(),
    analogy: textSchema,
    definition: textSchema,
    example: codeSchema.optional(),
    lessonId: entityIdSchema.optional(),
  })
  .superRefine((term, ctx) => {
    if (term.analogy.trim() === term.definition.trim()) {
      addIssue(ctx, ['analogy'], '通俗类比与专业定义不能相同：先用生活例子讲明白，再给专业说法');
    }
    if (term.aliases) reportDuplicates(ctx, ['aliases'], term.aliases, '别名');
  });

export const plainIntroSchema = z
  .strictObject({
    analogy: textSchema,
    definition: textSchema,
  })
  .superRefine((intro, ctx) => {
    if (intro.analogy.trim() === intro.definition.trim()) {
      addIssue(ctx, ['analogy'], '通俗类比与专业定义不能相同');
    }
  });

export const depthItemSchema = z.strictObject({
  topic: textSchema,
  depth: learningDepthSchema,
  note: optionalTextSchema,
});

export const knowledgeLinkSchema = z.strictObject({
  lessonId: entityIdSchema,
  relation: textSchema,
});

export const applicationLinkSchema = z
  .strictObject({
    scenario: textSchema,
    lessonId: entityIdSchema.optional(),
    caseId: entityIdSchema.optional(),
  })
  .superRefine((link, ctx) => {
    if (link.lessonId !== undefined && link.caseId !== undefined) {
      addIssue(ctx, ['caseId'], 'lessonId 与 caseId 只能填写一个：一个用处只指向一个去处');
    }
  });

export const knowledgeConnectionsSchema = z
  .strictObject({
    buildsOn: z.array(knowledgeLinkSchema).max(6),
    usedIn: z.array(applicationLinkSchema).max(6),
  })
  .superRefine((connections, ctx) => {
    if (connections.buildsOn.length + connections.usedIn.length === 0) {
      addIssue(ctx, [], '知识关联至少需要一条：写出它建立在什么之上，或以后会用在哪里');
    }
    reportDuplicates(
      ctx,
      ['buildsOn'],
      connections.buildsOn.map((link) => link.lessonId),
      '前置关联知识点',
    );
  });

export const lineNoteSchema = z.strictObject({
  line: z.number().int('行号必须是整数').positive('行号从 1 开始'),
  endLine: z.number().int('行号必须是整数').positive('行号从 1 开始').optional(),
  why: textSchema,
  ifRemoved: textSchema,
});

/** 逐行解析的结构规则：行号不越界、起止有序、按行号升序且范围互不重叠。 */
export function refineLineNotes(notes: readonly ILineNote[], lineCount: number, ctx: IssueSink, basePath: IssuePath): void {
  let previousEnd = 0;
  notes.forEach((note, index) => {
    const end = note.endLine ?? note.line;
    const path = [...basePath, index];
    if (end < note.line) {
      addIssue(ctx, [...path, 'endLine'], `结束行 ${end} 不能小于起始行 ${note.line}`);
      return;
    }
    if (end > lineCount) {
      addIssue(ctx, path, `解析的行 ${note.line}${end === note.line ? '' : `-${end}`} 超出代码总行数 ${lineCount}`);
    }
    if (note.line <= previousEnd) {
      addIssue(ctx, [...path, 'line'], `第 ${note.line} 行与上一条解析重叠或顺序颠倒：请按行号升序排列，范围互不重叠`);
    }
    previousEnd = Math.max(previousEnd, end);
  });
}
