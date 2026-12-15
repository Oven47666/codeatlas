import type { z } from 'zod';
import { AdapterError, formatZodIssues } from './errors';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface IHttpOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
  init?: RequestInit;
}

const DEFAULT_TIMEOUT_MS = 15_000;

/** 默认 fetch：包一层箭头函数，避免在部分浏览器里脱离 window 调用时报 Illegal invocation。 */
const defaultFetch: FetchLike = (input, init) => globalThis.fetch(input, init);

/** 带超时与取消的 fetch；非 2xx 响应统一转为 AdapterError。 */
export async function fetchWithTimeout(url: string, options: IHttpOptions = {}): Promise<Response> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal, fetchImpl = defaultFetch, init } = options;
  const controller = new AbortController();
  const timeoutError = new AdapterError('TIMEOUT', `请求超时（${timeoutMs}ms）：${url}`);
  const timer = setTimeout(() => controller.abort(timeoutError), timeoutMs);
  const onAbort = (): void => controller.abort(signal?.reason);
  if (signal?.aborted) controller.abort(signal.reason);
  else signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const response = await fetchImpl(url, { ...init, signal: controller.signal });
    if (!response.ok) {
      throw new AdapterError(response.status === 404 ? 'NOT_FOUND' : 'NETWORK', `请求失败：HTTP ${response.status}（${url}）`);
    }
    return response;
  } catch (cause) {
    if (cause instanceof AdapterError) throw cause;
    if (controller.signal.aborted) {
      if (controller.signal.reason === timeoutError) throw timeoutError;
      throw new AdapterError('ABORTED', `请求已取消：${url}`, { cause });
    }
    throw new AdapterError('NETWORK', `网络请求失败（可能处于离线状态）：${url}`, { cause });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** 请求 JSON 并用 Zod Schema 校验，返回校验后的数据。 */
export async function fetchJson<T>(url: string, schema: z.ZodType<T>, options: IHttpOptions = {}): Promise<T> {
  const response = await fetchWithTimeout(url, options);
  let json: unknown;
  try {
    json = await response.json();
  } catch (cause) {
    throw new AdapterError('INVALID_DATA', `响应不是合法的 JSON：${url}`, { cause });
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new AdapterError('INVALID_DATA', `响应数据不符合契约：${url}`, { details: formatZodIssues(parsed.error) });
  }
  return parsed.data;
}

export async function fetchText(url: string, options: IHttpOptions = {}): Promise<string> {
  const response = await fetchWithTimeout(url, options);
  return response.text();
}

/** 拼接根地址与相对路径，自动处理首尾斜杠。 */
export function joinUrl(base: string, path: string): string {
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return new URL(path.replace(/^\/+/, ''), normalizedBase).toString();
}
