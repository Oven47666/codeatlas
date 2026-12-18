import { z } from 'zod';
import { RUN_STATUSES } from '../runner';
import { resultTableSchema } from './code.schema';

/** 远程判题沙盒的响应契约（RemoteSandboxRunner 收到响应后用它校验）。 */
const statementResultSchema = z.object({
  index: z.number().int().positive(),
  sql: z.string(),
  table: resultTableSchema.optional(),
  rowsAffected: z.number().int().nonnegative().optional(),
  truncated: z.boolean().optional(),
});

const sandboxEnvironmentSchema = z.object({
  dataset: z.enum(['orders', 'shop', 'empty', 'case']),
  label: z.string(),
  tables: z.array(z.object({ name: z.string(), rows: z.number().int().nonnegative() })),
  hasSetup: z.boolean(),
});

export const remoteRunResponseSchema = z.object({
  status: z.enum(RUN_STATUSES),
  stdout: z.string(),
  stderr: z.string(),
  table: resultTableSchema.optional(),
  results: z.array(statementResultSchema).optional(),
  environment: sandboxEnvironmentSchema.optional(),
  trace: z.array(z.object({
    line: z.number().int().positive(), code: z.string(), variables: z.record(z.string(), z.string()),
  })).max(50).optional(),
  durationMs: z.number().nonnegative(),
  message: z.string().optional(),
});
