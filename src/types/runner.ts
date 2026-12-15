import type { IPresetOutput, IResultTable } from './code';
import type { CodeLanguage } from './common';

export const RUN_STATUSES = ['success', 'error', 'timeout', 'cancelled', 'unsupported'] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

/** 一次代码运行请求。 */
export interface IRunRequest {
  language: CodeLanguage;
  code: string;
  /** 来源键 `${snippetId}#${variantId}` 或 `case:${caseId}`，Mock 运行器据此查找预设输出。 */
  sourceKey?: string;
  /** 原始代码。与 code 不一致说明用户改过代码，Mock 运行器会如实返回 unsupported。 */
  originalCode?: string;
  /** 片段自带的预设输出，Mock 运行器优先使用。 */
  preset?: IPresetOutput;
  /** 可选前置初始化脚本（如案例自定义的建表与种子数据）。 */
  setupCode?: string;
  stdin?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** 一次代码运行结果。 */
export interface IRunResult {
  status: RunStatus;
  stdout: string;
  stderr: string;
  table?: IResultTable;
  durationMs: number;
  /** true 表示回放的预设输出而非真实执行，UI 必须显示“模拟输出”标识。 */
  simulated: boolean;
  runnerId: string;
  /** 面向用户的补充说明，例如不支持的原因。 */
  message?: string;
}

/** 运行器能力声明，UI 据此决定是否展示运行按钮与输入框。 */
export interface IRunnerCapabilities {
  /** 支持的语言；`'any'` 表示由运行器在 run 时自行判断。 */
  languages: readonly CodeLanguage[] | 'any';
  /** 是否真实执行代码（Mock 为 false）。 */
  realExecution: boolean;
  supportsStdin: boolean;
  requiresNetwork: boolean;
}
