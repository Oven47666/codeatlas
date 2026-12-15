import type { CodeLanguage, IRunRequest, IRunResult, IRunnerCapabilities } from '../../types';

/**
 * 代码执行层。
 *
 * 当前实现：MockCodeRunner（回放内容数据里的预设输出，不执行任何代码，零体积成本）。
 * 预留实现：
 * - RemoteSandboxRunner：POST 到远程判题沙盒；
 * - 浏览器 WASM 运行器（Pyodide / sql.js）：实现本接口并在 run() 内动态 `import()`，
 *   再通过 CompositeCodeRunner 按语言路由，未加载成功时自动回退 Mock。
 *   注意：按项目约束，前 5 个阶段不安装、不打包任何 WASM 依赖。
 */
export interface ICodeRunner {
  readonly id: string;
  readonly capabilities: IRunnerCapabilities;
  supports(language: CodeLanguage): boolean;
  /** 该语言是否支持在当前运行器中真实动态执行（用于决定是否开启可编辑试运行沙盒）。 */
  supportsRealExecution?(language: CodeLanguage): boolean;
  /** 执行代码。实现不得抛错：失败、超时、取消、不支持都通过 IRunResult.status 表达。 */
  run(request: IRunRequest): Promise<IRunResult>;
  dispose?(): void;
}

export function supportsLanguage(capabilities: IRunnerCapabilities, language: CodeLanguage): boolean {
  return capabilities.languages === 'any' || capabilities.languages.includes(language);
}
