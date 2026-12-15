import type { z } from 'zod';

export const ADAPTER_ERROR_CODES = [
  /** 请求的实体或文件不存在。 */
  'NOT_FOUND',
  /** 数据不符合契约（Zod 校验失败、JSON 解析失败）。 */
  'INVALID_DATA',
  /** 数据来自不兼容的契约版本。 */
  'VERSION_MISMATCH',
  'NETWORK',
  'TIMEOUT',
  /** 调用方主动取消。 */
  'ABORTED',
  /** 本地存储不可用或写入失败（如配额已满）。 */
  'STORAGE',
  'UNSUPPORTED',
  /** 适配器配置错误（如缺少必填的环境变量）。 */
  'CONFIG',
] as const;
export type AdapterErrorCode = (typeof ADAPTER_ERROR_CODES)[number];

/** 所有适配器统一抛出的错误类型，UI 依据 code 决定提示文案与降级策略。 */
export class AdapterError extends Error {
  readonly code: AdapterErrorCode;
  /** 结构化明细（例如逐条的 Zod 校验问题）。 */
  readonly details: readonly string[];

  constructor(code: AdapterErrorCode, message: string, options: { cause?: unknown; details?: readonly string[] } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'AdapterError';
    this.code = code;
    this.details = options.details ?? [];
  }
}

export function isAdapterError(value: unknown): value is AdapterError {
  return value instanceof AdapterError;
}

/** 把 Zod 校验问题格式化为 `路径: 信息` 列表。 */
export function formatZodIssues(error: z.ZodError, limit = 50): string[] {
  const lines = error.issues.slice(0, limit).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.map(String).join('.') : '(根)';
    return `${path}: ${issue.message}`;
  });
  if (error.issues.length > limit) lines.push(`……另有 ${error.issues.length - limit} 个问题未列出`);
  return lines;
}
