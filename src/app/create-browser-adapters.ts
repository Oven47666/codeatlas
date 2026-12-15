import {
  createAdapters,
  createViteContentSource,
  readAdapterConfig,
  SqlJsCodeRunner,
  type AdapterError,
  type IAppAdapters,
} from '@/adapters';

/**
 * 浏览器端适配器组装：
 * - 内容：默认打包 content/ 目录；开发环境 strict 校验，生产环境信任构建前的 validate；
 * - 进度：localStorage（不可用时自动降级为内存并告警）；
 * - 运行器：CompositeCodeRunner（SQL 走按需懒加载的本地 sql.js WASM 内存沙盒，加载异常时优雅回退 Mock；Python 等其余语言继续走 MockCodeRunner，绝不引入 Pyodide）。
 */
export function createBrowserAdapters(onError: (error: AdapterError) => void): IAppAdapters {
  return createAdapters({
    config: readAdapterConfig(import.meta.env),
    localContent: createViteContentSource(),
    contentValidation: import.meta.env.DEV ? 'strict' : 'trust',
    languageRunners: [{ languages: ['sql'], runner: new SqlJsCodeRunner() }],
    onError,
  });
}
