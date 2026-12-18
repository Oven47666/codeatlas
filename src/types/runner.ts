import type { IPresetOutput, IResultTable, ISqlRunSpec } from './code';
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
  /** 内容声明的 SQL 运行环境（示例库、运行方式、前置脚本）；存在时运行器不再根据代码推断。 */
  sqlRun?: ISqlRunSpec;
  stdin?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** 一条 SQL 语句的执行结果（按执行顺序排列）。 */
export interface IStatementResult {
  /** 语句在本次代码中的序号，从 1 开始。 */
  index: number;
  /** 语句原文（已去掉首尾空白）。 */
  sql: string;
  /** 返回行的语句（SELECT、PRAGMA 查询等）的结果表。 */
  table?: IResultTable;
  /** 写操作（INSERT / UPDATE / DELETE / REPLACE）影响的行数。 */
  rowsAffected?: number;
  /** 结果超过行数上限被截断时为 true。 */
  truncated?: boolean;
}

/** 本次运行使用的沙盒环境，展示给学习者确认“在哪个库上跑的”。 */
export interface ISandboxEnvironment {
  dataset: 'orders' | 'shop' | 'empty' | 'case';
  /** 例如“单表订单示例库”。 */
  label: string;
  /** 执行代码之前各表的行数。 */
  tables: { name: string; rows: number }[];
  /** 是否执行了内容自带的前置脚本。 */
  hasSetup: boolean;
}

/** 一次代码运行结果。 */
export interface ITraceStep { line: number; code: string; variables: Record<string, string> }
export interface IRunResult {
  trace?: ITraceStep[];
  status: RunStatus;
  stdout: string;
  stderr: string;
  /** 最后一张结果表（兼容只展示一张表的场景）。 */
  table?: IResultTable;
  /** SQL 沙盒按执行顺序记录的每条语句结果；出错时包含出错前已经执行的语句。 */
  results?: IStatementResult[];
  /** SQL 沙盒使用的示例库与前置数据。 */
  environment?: ISandboxEnvironment;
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
