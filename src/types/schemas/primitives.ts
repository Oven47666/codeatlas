import { z } from 'zod';
import { isHttpsUrl } from '../../core/resource-links';
import { CODE_LANGUAGES, DIFFICULTIES, KNOWLEDGE_STABILITIES, PRIORITIES, TRACK_IDS } from '../common';
import { ID_PATTERN, PLACEHOLDER_PATTERNS, YEAR_MONTH_PATTERN } from '../rules';

/** 问题路径，例如 `['lessons', 3, 'prerequisites', 0]`。 */
export type IssuePath = (string | number)[];

/**
 * 最小化的问题收集接口：Zod 的 superRefine ctx 结构上满足它，
 * 因此同一套校验函数既能在 Schema 里使用，也能在纯函数里复用。
 */
export interface IssueSink {
  addIssue(issue: { code: 'custom'; message: string; path: IssuePath }): void;
}

export function addIssue(ctx: IssueSink, path: IssuePath, message: string): void {
  ctx.addIssue({ code: 'custom', message, path });
}

/** 返回数组中的重复值（每个重复值只返回一次）。 */
export function findDuplicates<T>(values: readonly T[]): T[] {
  const seen = new Set<T>();
  const duplicates = new Set<T>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    else seen.add(value);
  }
  return [...duplicates];
}

export function reportDuplicates(ctx: IssueSink, path: IssuePath, values: readonly string[], label: string): void {
  for (const duplicate of findDuplicates(values)) {
    addIssue(ctx, path, `${label}存在重复值 "${duplicate}"`);
  }
}

export function findPlaceholder(text: string): RegExp | undefined {
  return PLACEHOLDER_PATTERNS.find((pattern) => pattern.test(text));
}

const PLACEHOLDER_MESSAGE = '包含占位或省略写法（如“其余略”“待补充”“Lorem ipsum”），请写出完整内容';

export function isIsoDateTime(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isIsoYearMonth(value: string): boolean {
  return YEAR_MONTH_PATTERN.test(value);
}

/** 非空文本（去除首尾空白）且不含占位写法。 */
export const textSchema = z
  .string()
  .trim()
  .min(1, '不能为空')
  .refine((value) => findPlaceholder(value) === undefined, PLACEHOLDER_MESSAGE);

export const optionalTextSchema = textSchema.optional();

/** 代码正文：保留原始空白，不能为空且不含省略写法。 */
export const codeSchema = z
  .string()
  .refine((value) => value.trim().length > 0, '代码不能为空')
  .refine((value) => findPlaceholder(value) === undefined, PLACEHOLDER_MESSAGE);

export const entityIdSchema = z.string().regex(ID_PATTERN, '必须是 kebab-case（小写字母、数字、单个连字符）');

export const orderSchema = z.number().int('必须是整数').min(0, '不能为负数');

export const tagSchema = z.string().trim().min(1, '标签不能为空').max(40, '标签不能超过 40 个字符');

export const tagsSchema = z.array(tagSchema).superRefine((tags, ctx) => reportDuplicates(ctx, [], tags, '标签'));

export const isoDateTimeSchema = z
  .string()
  .refine(isIsoDateTime, '必须是 ISO 8601 日期时间，例如 2026-12-14T08:00:00.000Z');

export const isoDateSchema = z.string().refine(isIsoDate, '必须是 YYYY-MM-DD 格式的有效日期');

export const isoYearMonthSchema = z.string().refine(isIsoYearMonth, '必须是 YYYY-MM 格式的有效年月，例如 2026-12');

export const httpsUrlSchema = z.string().refine(isHttpsUrl, '必须是合法的 https 链接');

export const trackIdSchema = z.enum(TRACK_IDS);
export const difficultySchema = z.enum(DIFFICULTIES);
export const prioritySchema = z.enum(PRIORITIES);
export const stabilitySchema = z.enum(KNOWLEDGE_STABILITIES);
export const codeLanguageSchema = z.enum(CODE_LANGUAGES);
