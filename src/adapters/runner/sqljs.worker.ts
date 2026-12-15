import initSqlJs from 'sql.js';
import type { SqlJsStatic } from 'sql.js';
import { executeSqlJob, type ISqlJob } from './sql-sandbox-core';

/**
 * 在独立线程中执行 SQL：主线程超时或点击“停止”时直接终止这个 Worker，
 * 即使查询陷入长时间计算也不会卡住页面。
 */
interface IWorkerRequest {
  id: number;
  job: ISqlJob;
  wasmUrl: string;
}

/** Worker 全局作用域中用到的两个成员（项目的类型库是 DOM，这里只声明需要的部分）。 */
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<IWorkerRequest>) => void) | null;
  postMessage(message: unknown): void;
};

let sqlPromise: Promise<SqlJsStatic> | null = null;

scope.onmessage = (event) => {
  const { id, job, wasmUrl } = event.data;
  sqlPromise ??= initSqlJs({ locateFile: () => wasmUrl });
  sqlPromise.then(
    (SQL) => scope.postMessage({ id, result: executeSqlJob(SQL, job) }),
    (error: unknown) => {
      sqlPromise = null;
      scope.postMessage({ id, loadError: error instanceof Error ? error.message : String(error) });
    },
  );
};
