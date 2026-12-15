import type { CodeLanguage, IRunRequest, IRunResult, IRunnerCapabilities } from '../../types';
import type { ICodeRunner } from './code-runner';

export interface ICodeRunnerRoute {
  /** 路由到该运行器的语言；`'any'` 匹配所有语言。 */
  languages: readonly CodeLanguage[] | 'any';
  runner: ICodeRunner;
}

/**
 * 组合运行器：按语言把请求路由给对应实现（例如 python → Pyodide，sql → sql.js），
 * 目标运行器返回 unsupported（如 WASM 尚未加载、远程沙盒不支持该语言）时回退到 fallback（通常是 Mock）。
 */
export class CompositeCodeRunner implements ICodeRunner {
  readonly id = 'composite';
  readonly capabilities: IRunnerCapabilities;
  private readonly routes: readonly ICodeRunnerRoute[];
  private readonly fallback: ICodeRunner;

  constructor(routes: readonly ICodeRunnerRoute[], fallback: ICodeRunner) {
    this.routes = routes;
    this.fallback = fallback;
    const runners = [...routes.map((route) => route.runner), fallback];
    this.capabilities = {
      languages: 'any',
      realExecution: runners.some((runner) => runner.capabilities.realExecution),
      supportsStdin: runners.some((runner) => runner.capabilities.supportsStdin),
      requiresNetwork: runners.some((runner) => runner.capabilities.requiresNetwork),
    };
  }

  supports(language: CodeLanguage): boolean {
    return this.pick(language).supports(language) || this.fallback.supports(language);
  }

  supportsRealExecution(language: CodeLanguage): boolean {
    const target = this.pick(language);
    return target.supportsRealExecution
      ? target.supportsRealExecution(language)
      : target.supports(language) && target.capabilities.realExecution;
  }

  async run(request: IRunRequest): Promise<IRunResult> {
    const runner = this.pick(request.language);
    const result = await runner.run(request);
    if (result.status === 'unsupported' && runner !== this.fallback) {
      return this.fallback.run(request);
    }
    return result;
  }

  dispose(): void {
    const unique = new Set([...this.routes.map((route) => route.runner), this.fallback]);
    for (const runner of unique) runner.dispose?.();
  }

  private pick(language: CodeLanguage): ICodeRunner {
    const route = this.routes.find(
      (candidate) => candidate.languages === 'any' || candidate.languages.includes(language),
    );
    return route?.runner ?? this.fallback;
  }
}
