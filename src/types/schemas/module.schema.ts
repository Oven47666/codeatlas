import { z } from 'zod';
import { entityIdSchema, orderSchema, textSchema, trackIdSchema } from './primitives';

export const moduleSchema = z.strictObject({
  id: entityIdSchema,
  subjectId: entityIdSchema,
  order: orderSchema,
  title: textSchema,
  summary: textSchema,
  track: trackIdSchema,
  outcomes: z.array(textSchema).min(1, '至少需要一条阶段学习成果'),
  capstoneCaseId: entityIdSchema.optional(),
});
