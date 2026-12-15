import { DEFAULT_URL_STATE } from '../types';
import type { IUrlState } from '../types';
import { urlStateSchema } from '../types/schemas/url-state.schema';

const URL_KEYS = ['subject', 'track', 'lang', 'q', 'view'] as const satisfies readonly (keyof IUrlState)[];

/** 从 URL 查询参数解析全局状态；非法值自动回退默认值，永不抛错。 */
export function parseUrlState(params: URLSearchParams): IUrlState {
  const raw: Record<string, string> = {};
  for (const key of URL_KEYS) {
    const value = params.get(key);
    if (value !== null) raw[key] = value;
  }
  return urlStateSchema.parse(raw);
}

/**
 * 把全局状态写回查询参数：只写入与默认值不同的字段，保持分享链接简短；
 * 保留 base 中与全局状态无关的其他参数（如搜索面板的过滤条件）。
 */
export function serializeUrlState(state: IUrlState, base?: URLSearchParams): URLSearchParams {
  const params = new URLSearchParams(base);
  for (const key of URL_KEYS) {
    const value = state[key];
    if (value === null || value === DEFAULT_URL_STATE[key] || value === '') params.delete(key);
    else params.set(key, value);
  }
  return params;
}
