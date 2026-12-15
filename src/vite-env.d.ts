/// <reference types="vite/client" />

/** 运行时可读取的环境变量（仅 VITE_ 前缀会被打包进前端）。解析与校验见 src/adapters/config.ts。 */
interface ImportMetaEnv {
  readonly VITE_CONTENT_SOURCE?: string;
  readonly VITE_CONTENT_API_BASE?: string;
  readonly VITE_CODE_RUNNER?: string;
  readonly VITE_CODE_RUNNER_ENDPOINT?: string;
  readonly VITE_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
