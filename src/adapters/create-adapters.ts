import type { IPresetOutput } from '../types';
import type { IAdapterConfig } from './config';
import type { IContentProvider } from './content/content-provider';
import { LocalStaticProvider, type ContentValidationMode, type ILocalContentSource } from './content/local-static-provider';
import { RemoteApiProvider } from './content/remote-api-provider';
import { CloudSyncProgressStore, type IRemoteProgressTransport } from './progress/cloud-sync-progress-store';
import { LocalStorageProgressStore } from './progress/local-storage-progress-store';
import type { IProgressStore } from './progress/progress-store';
import type { ICodeRunner } from './runner/code-runner';
import { CompositeCodeRunner, type ICodeRunnerRoute } from './runner/composite-code-runner';
import { MockCodeRunner } from './runner/mock-code-runner';
import { RemoteSandboxRunner } from './runner/remote-sandbox-runner';
import { AdapterError } from './shared/errors';

/** 应用依赖的全部适配器（阶段 2 通过 React Context 注入页面）。 */
export interface IAppAdapters {
  content: IContentProvider;
  progress: IProgressStore;
  runner: ICodeRunner;
}

export interface ICreateAdaptersOptions {
  config: IAdapterConfig;
  /** 本地内容源；content.source 为 local 时必填（Vite 环境使用 createViteContentSource()）。 */
  localContent?: ILocalContentSource;
  /** 本地内容校验模式，默认 strict。 */
  contentValidation?: ContentValidationMode;
  /** 自定义进度存储（测试注入 MemoryProgressStore）；缺省为 LocalStorageProgressStore。 */
  progressStore?: IProgressStore;
  /** 提供后启用云同步：在本地存储外包一层 CloudSyncProgressStore。 */
  progressTransport?: IRemoteProgressTransport;
  /** Mock 运行器的预设输出注册表。 */
  mockPresets?: Readonly<Record<string, IPresetOutput>>;
  /** 按语言挂载的本地真实执行器路由（如 SQL → SqlJsCodeRunner）；返回 unsupported 时自动降级至 Mock。 */
  languageRunners?: readonly ICodeRunnerRoute[];
  /** 适配器运行期错误回调（存储不可用、数据损坏等）。 */
  onError?: (error: AdapterError) => void;
}

/** 组装适配器：页面只拿到接口，替换实现无需改动任何页面组件。 */
export function createAdapters(options: ICreateAdaptersOptions): IAppAdapters {
  const { config } = options;

  let content: IContentProvider;
  if (config.content.source === 'remote') {
    content = new RemoteApiProvider({ baseUrl: config.content.baseUrl });
  } else {
    if (!options.localContent) {
      throw new AdapterError('CONFIG', '本地内容模式需要提供 localContent（Vite 环境请使用 createViteContentSource()）');
    }
    content = new LocalStaticProvider(options.localContent, { validation: options.contentValidation ?? 'strict' });
  }

  const localProgress =
    options.progressStore ??
    new LocalStorageProgressStore(options.onError === undefined ? {} : { onError: options.onError });
  const progress = options.progressTransport
    ? new CloudSyncProgressStore(localProgress, options.progressTransport)
    : localProgress;

  const mock = new MockCodeRunner(options.mockPresets === undefined ? {} : { presets: options.mockPresets });
  const localRoutes = options.languageRunners ?? [];
  const runner: ICodeRunner =
    config.runner.mode === 'remote'
      ? new CompositeCodeRunner(
          [{ languages: 'any', runner: new RemoteSandboxRunner({ endpoint: config.runner.endpoint }) }, ...localRoutes],
          mock,
        )
      : localRoutes.length > 0
        ? new CompositeCodeRunner(localRoutes, mock)
        : mock;

  return { content, progress, runner };
}
