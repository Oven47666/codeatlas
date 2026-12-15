import type { CodeLanguage, IPresetOutput, IRunRequest, IRunResult, IRunnerCapabilities, RunStatus } from '../../types';
import { delay, nowMs } from '../shared/async';
import { supportsLanguage, type ICodeRunner } from './code-runner';

export const MOCK_RUNNER_ID = 'mock';

export interface IMockCodeRunnerOptions {
  /** 预设输出注册表，键为 IRunRequest.sourceKey（例如 `py-list-append#good`）。 */
  presets?: Readonly<Record<string, IPresetOutput>>;
  /** 模拟执行耗时，让“运行中”状态可见；默认 300ms，测试可设为 0。 */
  latencyMs?: number;
  languages?: readonly CodeLanguage[] | 'any';
}

/** 比较代码时忽略换行符差异与行尾空白。 */
export function normalizeCode(code: string): string {
  return code
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

/**
 * Mock 运行器：只回放内容作者写好的真实输出，绝不伪造结果。
 * - 请求自带 preset → 直接回放；
 * - 否则按 sourceKey 查注册表；
 * - 找不到预设，或用户改过代码 → 返回 unsupported 并说明原因。
 */
export class MockCodeRunner implements ICodeRunner {
  readonly id = MOCK_RUNNER_ID;
  readonly capabilities: IRunnerCapabilities;
  private readonly presets: ReadonlyMap<string, IPresetOutput>;
  private readonly latencyMs: number;

  constructor(options: IMockCodeRunnerOptions = {}) {
    this.presets = new Map(Object.entries(options.presets ?? {}));
    this.latencyMs = options.latencyMs ?? 300;
    this.capabilities = {
      languages: options.languages ?? 'any',
      realExecution: false,
      supportsStdin: false,
      requiresNetwork: false,
    };
  }

  supports(language: CodeLanguage): boolean {
    return supportsLanguage(this.capabilities, language);
  }

  async run(request: IRunRequest): Promise<IRunResult> {
    const startedAt = nowMs();
    const finish = (status: RunStatus, message: string, preset?: IPresetOutput): IRunResult => ({
      status,
      stdout: preset?.stdout ?? '',
      stderr: preset?.stderr ?? '',
      ...(preset?.table ? { table: preset.table } : {}),
      durationMs: Math.round(nowMs() - startedAt),
      simulated: true,
      runnerId: this.id,
      ...(message ? { message } : {}),
    });

    if (request.signal?.aborted) return finish('cancelled', '运行已取消');
    if (!this.supports(request.language)) {
      return finish('unsupported', `当前运行器未启用 ${request.language} 语言`);
    }
    if (request.originalCode !== undefined && normalizeCode(request.originalCode) !== normalizeCode(request.code)) {
      return finish(
        'unsupported',
        '代码已被修改：离线模式只能回放原始代码的预设输出，接入浏览器 WASM 或远程沙盒后才能真实执行修改后的代码',
      );
    }

    const preset = request.preset ?? (request.sourceKey === undefined ? undefined : this.presets.get(request.sourceKey));
    if (!preset) {
      return finish('unsupported', '该代码片段没有配置预设输出，离线模式不会执行任意代码');
    }

    try {
      await delay(this.latencyMs, request.signal);
    } catch {
      return finish('cancelled', '运行已取消');
    }
    return finish(preset.status, '', preset);
  }
}
