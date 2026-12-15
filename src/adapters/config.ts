import { z } from 'zod';
import { parseUrl } from '../core/resource-links';
import { AdapterError, formatZodIssues } from './shared/errors';

export const CONTENT_SOURCES = ['local', 'remote'] as const;
export const RUNNER_MODES = ['mock', 'remote'] as const;

/** 适配器选择（来自环境变量，全部缺省即为 100% 本地离线模式）。 */
export interface IAdapterConfig {
  content: { source: 'local' } | { source: 'remote'; baseUrl: string };
  runner: { mode: 'mock' } | { mode: 'remote'; endpoint: string };
}

export const DEFAULT_ADAPTER_CONFIG: IAdapterConfig = {
  content: { source: 'local' },
  runner: { mode: 'mock' },
};

/** .env 中未填写的变量是空字符串，统一视为未设置。 */
const blankToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const httpUrl = z
  .string()
  .refine((value) => {
    const url = parseUrl(value);
    return url !== null && (url.protocol === 'https:' || url.protocol === 'http:');
  }, '必须是 http(s) 绝对地址');

const adapterEnvSchema = z
  .object({
    VITE_CONTENT_SOURCE: z.preprocess(blankToUndefined, z.enum(CONTENT_SOURCES).default('local')),
    VITE_CONTENT_API_BASE: z.preprocess(blankToUndefined, httpUrl.optional()),
    VITE_CODE_RUNNER: z.preprocess(blankToUndefined, z.enum(RUNNER_MODES).default('mock')),
    VITE_CODE_RUNNER_ENDPOINT: z.preprocess(blankToUndefined, httpUrl.optional()),
  })
  .superRefine((env, ctx) => {
    if (env.VITE_CONTENT_SOURCE === 'remote' && env.VITE_CONTENT_API_BASE === undefined) {
      ctx.addIssue({ code: 'custom', path: ['VITE_CONTENT_API_BASE'], message: 'VITE_CONTENT_SOURCE=remote 时必须设置' });
    }
    if (env.VITE_CODE_RUNNER === 'remote' && env.VITE_CODE_RUNNER_ENDPOINT === undefined) {
      ctx.addIssue({ code: 'custom', path: ['VITE_CODE_RUNNER_ENDPOINT'], message: 'VITE_CODE_RUNNER=remote 时必须设置' });
    }
  });

/** 从环境变量（通常是 import.meta.env）读取适配器配置；配置错误时抛出 AdapterError('CONFIG')。 */
export function readAdapterConfig(env: Readonly<Record<string, unknown>>): IAdapterConfig {
  const parsed = adapterEnvSchema.safeParse(env);
  if (!parsed.success) {
    throw new AdapterError('CONFIG', '环境变量配置有误，请对照 .env.example 检查', {
      details: formatZodIssues(parsed.error),
    });
  }
  const env2 = parsed.data;
  return {
    content:
      env2.VITE_CONTENT_SOURCE === 'remote' && env2.VITE_CONTENT_API_BASE !== undefined
        ? { source: 'remote', baseUrl: env2.VITE_CONTENT_API_BASE }
        : { source: 'local' },
    runner:
      env2.VITE_CODE_RUNNER === 'remote' && env2.VITE_CODE_RUNNER_ENDPOINT !== undefined
        ? { mode: 'remote', endpoint: env2.VITE_CODE_RUNNER_ENDPOINT }
        : { mode: 'mock' },
  };
}
