import { z } from 'zod';
import { codeSnippetShape, refineCodeSnippet } from './code.schema';
import { entityIdSchema, orderSchema, prioritySchema, reportDuplicates, textSchema } from './primitives';

export const cheatsheetEntrySchema = z
  .strictObject({
    ...codeSnippetShape,
    priority: prioritySchema,
    relatedLessonIds: z.array(entityIdSchema),
  })
  .superRefine((entry, ctx) => {
    refineCodeSnippet(entry, ctx);
    reportDuplicates(ctx, ['relatedLessonIds'], entry.relatedLessonIds, '关联知识点');
  });

export const cheatsheetSectionSchema = z
  .strictObject({
    id: entityIdSchema,
    subjectId: entityIdSchema,
    order: orderSchema,
    title: textSchema,
    description: textSchema,
    entries: z.array(cheatsheetEntrySchema).min(1, '每个速查分组至少需要一个条目'),
  })
  .superRefine((section, ctx) => {
    reportDuplicates(
      ctx,
      ['entries'],
      section.entries.map((entry) => entry.id),
      '条目 ID ',
    );
  });
