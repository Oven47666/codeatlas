/**
 * 适配器层总入口：内容读取、进度持久化、代码执行三类可替换实现。
 */
export * from './shared/errors';
export { fetchJson, fetchText, fetchWithTimeout, joinUrl, type FetchLike, type IHttpOptions } from './shared/http';

export * from './content/content-provider';
export * from './content/local-static-provider';
export * from './content/remote-api-provider';
export * from './content/vite-content-source';

export * from './progress/progress-store';
export * from './progress/backup';
export * from './progress/base-progress-store';
export * from './progress/local-storage-progress-store';
export * from './progress/cloud-sync-progress-store';

export * from './runner/code-runner';
export * from './runner/mock-code-runner';
export * from './runner/composite-code-runner';
export * from './runner/remote-sandbox-runner';
export * from './runner/sqljs-code-runner';

export * from './config';
export * from './create-adapters';
