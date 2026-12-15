import {
  createAdapters,
  createViteContentSource,
  readAdapterConfig,
  type AdapterError,
  type IAppAdapters,
} from '@/adapters';

/**
 * 浏览器端适配器组装（阶段 1 约定的接线方式）：
 * - 内容：默认打包 content/ 目录；开发环境 strict 校验，生产环境信任构建前的 validate；
 * - 进度：localStorage（不可用时自动降级为内存并告警）；
 * - 运行器：Mock，只回放内容作者写好的预设输出。
 */
export function createBrowserAdapters(onError: (error: AdapterError) => void): IAppAdapters {
  return createAdapters({
    config: readAdapterConfig(import.meta.env),
    localContent: createViteContentSource(),
    contentValidation: import.meta.env.DEV ? 'strict' : 'trust',
    onError,
  });
}
