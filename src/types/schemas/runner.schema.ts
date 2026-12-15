import { z } from 'zod';
import { RUN_STATUSES } from '../runner';
import { resultTableSchema } from './code.schema';

/** 远程判题沙盒的响应契约（RemoteSandboxRunner 收到响应后用它校验）。 */
export const remoteRunResponseSchema = z.object({
  status: z.enum(RUN_STATUSES),
  stdout: z.string(),
  stderr: z.string(),
  table: resultTableSchema.optional(),
  durationMs: z.number().nonnegative(),
  message: z.string().optional(),
});
