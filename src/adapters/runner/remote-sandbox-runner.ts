import type { CodeLanguage, IRunRequest, IRunResult, IRunnerCapabilities } from '../../types';
import { remoteRunResponseSchema } from '../../types/schemas/runner.schema';
import { nowMs } from '../shared/async';
import { AdapterError } from '../shared/errors';
import { fetchJson, type FetchLike } from '../shared/http';
import { supportsLanguage, type ICodeRunner } from './code-runner';

/** 发送给远程沙盒的请求体契约。 */
export interface IRemoteRunPayload {
  language: CodeLanguage;
  code: string;
  stdin?: string;
  timeoutMs: number;
}

export interface IRemoteSandboxRunnerOptions {
  /** 判题接口地址，接收 IRemoteRunPayload（JSON），返回 remoteRunResponseSchema 描述的 JSON。 */
  endpoint: string;
  languages?: readonly CodeLanguage[] | 'any';
  /** 单次执行超时，默认 15000ms（网络往返额外预留 5 秒）。 */
  timeoutMs?: number;
  fetchImpl?: FetchLike;
  headers?: Readonly<Record<string, string>>;
}

/**
 * 预留：远程判题沙盒运行器。代码在服务端隔离环境执行，浏览器只做请求与结果校验。
 * 网络失败、超时、响应不合契约都转换为对应的 IRunResult.status，不会向页面抛错。
 */
export class RemoteSandboxRunner implements ICodeRunner {
  readonly id = 'remote-sandbox';
  readonly capabilities: IRunnerCapabilities;
  private readonly options: IRemoteSandboxRunnerOptions;

  constructor(options: IRemoteSandboxRunnerOptions) {
    this.options = options;
    this.capabilities = {
      languages: options.languages ?? 'any',
      realExecution: true,
      supportsStdin: true,
      requiresNetwork: true,
    };
  }

  supports(language: CodeLanguage): boolean {
    return supportsLanguage(this.capabilities, language);
  }

  async run(request: IRunRequest): Promise<IRunResult> {
    const startedAt = nowMs();
    const base = { stdout: '', stderr: '', simulated: false, runnerId: this.id };
    const elapsed = (): number => Math.round(nowMs() - startedAt);

    if (!this.supports(request.language)) {
      return { ...base, status: 'unsupported', durationMs: 0, message: `远程沙盒未启用 ${request.language} 语言` };
    }

    const timeoutMs = request.timeoutMs ?? this.options.timeoutMs ?? 15_000;
    const payload: IRemoteRunPayload = {
      language: request.language,
      code: request.code,
      timeoutMs,
      ...(request.stdin === undefined ? {} : { stdin: request.stdin }),
    };

    try {
      const response = await fetchJson(this.options.endpoint, remoteRunResponseSchema, {
        timeoutMs: timeoutMs + 5_000,
        ...(request.signal === undefined ? {} : { signal: request.signal }),
        ...(this.options.fetchImpl === undefined ? {} : { fetchImpl: this.options.fetchImpl }),
        init: {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...this.options.headers },
          body: JSON.stringify(payload),
        },
      });
      return { ...response, simulated: false, runnerId: this.id };
    } catch (cause) {
      if (cause instanceof AdapterError) {
        if (cause.code === 'ABORTED') return { ...base, status: 'cancelled', durationMs: elapsed(), message: '运行已取消' };
        if (cause.code === 'TIMEOUT') return { ...base, status: 'timeout', durationMs: elapsed(), message: cause.message };
        return { ...base, status: 'error', durationMs: elapsed(), message: cause.message };
      }
      return { ...base, status: 'error', durationMs: elapsed(), message: '远程沙盒调用失败' };
    }
  }
}
