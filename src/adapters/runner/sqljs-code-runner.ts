import { ORDERS_SAMPLE_SQL, SHOP_SAMPLE_SQL } from '@content/sql/datasets';
import type { SqlJsStatic } from 'sql.js';
import type { CodeLanguage, IRunRequest, IRunResult, IRunnerCapabilities, ISandboxEnvironment, SqlDatabase } from '../../types';
import { nowMs } from '../shared/async';
import { supportsLanguage, type ICodeRunner } from './code-runner';
import { DEFAULT_MAX_ROWS, executeSqlJob, stripSqlComments, type ISqlJob, type ISqlJobResult } from './sql-sandbox-core';

export const SQLJS_RUNNER_ID = 'sqljs';

export interface ISqlJsDatasets {
  /** 单表示例（orders：含 city 列）。 */
  ordersSql: string;
  /** 电商四表示例（customers / products / orders / order_items）。 */
  shopSql: string;
}

export type SqlJsInitFn = (config?: { locateFile?: (file: string) => string }) => Promise<SqlJsStatic>;

export interface ISqlJsCodeRunnerOptions {
  /** 应用部署基础路径（默认读取 `import.meta.env.BASE_URL`）。 */
  baseUrl?: string;
  /** 自定义 WASM 文件定位函数（缺省时浏览器端使用 `resolveSqlWasmUrl(baseUrl)`，Node 测试端使用本地包路径）。 */
  locateFile?: (file: string) => string;
  /** 自定义 sql.js 加载器（用于单元测试验证懒加载与降级回退）。 */
  initSqlJsLoader?: () => Promise<SqlJsInitFn>;
  /** 预设示例库脚本（默认使用 `content/sql/datasets.ts`）。 */
  datasets?: ISqlJsDatasets;
  /** 自定义执行器（测试用）；缺省时浏览器使用 Worker，其余环境在当前线程执行。 */
  executor?: ISqlExecutor;
  /** 默认时限（毫秒），请求未指定 timeoutMs 时使用。 */
  defaultTimeoutMs?: number;
}

/** 执行 SQL 任务的执行器：Worker 版可以被 terminate 中途终止。 */
export interface ISqlExecutor {
  execute(job: ISqlJob): Promise<ISqlJobResult>;
  /** 终止正在执行的任务；下一次 execute 会重新创建执行环境。 */
  terminate(): void;
}

/** 由于 WASM 加载失败而无法执行（交给 Mock 回退）。 */
class SandboxUnavailableError extends Error {}

/**
 * 基于 `import.meta.env.BASE_URL` 解析本地打包的 `sql-wasm.wasm` 路径：
 * - 本地离线 `npx serve dist`（base 为 `'./'`）→ `'./assets/sql-wasm.wasm'`
 * - GitHub Pages 子路径部署（base 为 `'/codeatlas/'` 或 `'/codeatlas'`）→ `'/codeatlas/assets/sql-wasm.wasm'`
 * 全程零外部 CDN 依赖。
 */
export function resolveSqlWasmUrl(baseUrl?: string): string {
  const envBase =
    baseUrl ??
    (typeof import.meta !== 'undefined' && typeof import.meta.env?.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : './');
  const raw = envBase.trim().length > 0 ? envBase.trim() : './';
  const normalized = raw.endsWith('/') ? raw : `${raw}/`;
  return `${normalized}assets/sql-wasm.wasm`;
}

const SINGLE_TABLE_SOURCE_PREFIXES = [
  'sql-select-',
  'sql-where-',
  'sql-case-',
  'sql-func-',
  'sql-agg-',
  'sql-group-',
  'sql-cond-agg-',
  'sql-cs-select-',
  'sql-cs-where-',
  'sql-cs-case',
  'sql-cs-count-',
  'case:sql-case-city-sales',
] as const;

const SHOP_SCHEMA_IDENTIFIERS = /\b(?:customers|products|order_items|customer_id|order_date|unit_price|referrer_id)\b/i;
const DEFINES_SEED_TABLES = /\bCREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["'`[]?(?:orders|customers|products|order_items)\b/i;

/**
 * 为单次隔离内存库挑选合适的初始化建表脚本：
 * 1. 请求显式携带 setupCode 且代码本身未重复定义同名种子表 → 使用 setupCode；
 * 2. 代码本身含 CREATE TABLE orders / customers / products / order_items → 空库启动，避免表重名冲突；
 * 3. 代码涉及多表专属表名或字段 → 加载 SHOP_SAMPLE_SQL；
 * 4. 单表查询/聚合模块或直接访问 orders.city → 加载 ORDERS_SAMPLE_SQL；
 * 5. 其余默认加载更完整的 SHOP_SAMPLE_SQL。
 */
export function pickSeedSql(
  request: Pick<IRunRequest, 'code' | 'originalCode' | 'sourceKey' | 'setupCode'>,
  datasets: ISqlJsDatasets,
): string | null {
  // 只看内容原文（去掉注释）：学习者编辑代码、在注释里写了表名，都不能改变示例库
  const source = stripSqlComments(request.originalCode ?? request.code);
  if (DEFINES_SEED_TABLES.test(source)) {
    return null;
  }
  if (request.setupCode && request.setupCode.trim().length > 0) {
    return request.setupCode;
  }
  if (SHOP_SCHEMA_IDENTIFIERS.test(source)) {
    return datasets.shopSql;
  }
  const key = request.sourceKey ?? '';
  if (SINGLE_TABLE_SOURCE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return datasets.ordersSql;
  }
  if (/\bfrom\s+orders\b/i.test(source) && /\bcity\b/i.test(source)) {
    return datasets.ordersSql;
  }
  return datasets.shopSql;
}

const DATASET_LABELS: Record<ISandboxEnvironment['dataset'], string> = {
  orders: '单表订单示例库（orders.sql）',
  shop: '电商示例库（shop.sql）',
  empty: '空库（代码自己建表）',
  case: '案例自带的数据',
};

const DATABASE_NAMES: Record<SqlDatabase, string> = {
  postgresql: 'PostgreSQL',
  mysql: 'MySQL',
  sqlserver: 'SQL Server',
  duckdb: 'DuckDB',
  clickhouse: 'ClickHouse',
};

export function databaseNames(databases: readonly SqlDatabase[] | undefined): string {
  return (databases ?? []).map((name) => DATABASE_NAMES[name]).join(' / ');
}

/**
 * 确定本次运行的初始化脚本与环境说明：
 * 1. 内容声明了 sqlRun：使用声明的示例库，再依次执行案例数据与前置脚本；
 * 2. 案例自带 setupCode：只使用案例数据；
 * 3. 都没有：根据内容原文（不是编辑后的代码）推断示例库。
 */
export function resolveSandbox(
  request: Pick<IRunRequest, 'code' | 'originalCode' | 'sourceKey' | 'setupCode' | 'sqlRun'>,
  datasets: ISqlJsDatasets,
): { seedScripts: string[]; environment: Omit<ISandboxEnvironment, 'tables'> } {
  const setupCode = request.setupCode?.trim() ? request.setupCode : undefined;
  if (request.sqlRun) {
    const base =
      request.sqlRun.dataset === 'orders' ? datasets.ordersSql : request.sqlRun.dataset === 'shop' ? datasets.shopSql : undefined;
    const seedScripts = [base, setupCode, request.sqlRun.setup].filter((script): script is string => Boolean(script?.trim()));
    return {
      seedScripts,
      environment: {
        dataset: request.sqlRun.dataset,
        label: DATASET_LABELS[request.sqlRun.dataset],
        hasSetup: Boolean(setupCode || request.sqlRun.setup?.trim()),
      },
    };
  }
  if (setupCode && !DEFINES_SEED_TABLES.test(stripSqlComments(request.originalCode ?? request.code))) {
    return { seedScripts: [setupCode], environment: { dataset: 'case', label: DATASET_LABELS.case, hasSetup: true } };
  }
  const seed = pickSeedSql({ ...request, setupCode: undefined }, datasets);
  const dataset = seed === null ? 'empty' : seed === datasets.ordersSql ? 'orders' : 'shop';
  return { seedScripts: seed ? [seed] : [], environment: { dataset, label: DATASET_LABELS[dataset], hasSetup: false } };
}

/** 将 SQLite 英文底层报错翻译为对学习者友好的中文诊断提示。 */
export function translateSqliteError(rawMessage: string): string {
  const text = rawMessage.trim();

  const noTable = /no such table:\s*([^\s;]+)/i.exec(text);
  if (noTable?.[1]) {
    return `找不到表 "${noTable[1]}"：沙盒默认预置 orders / customers / products / order_items 示例表，若需其他表请先执行 CREATE TABLE。`;
  }

  const noColumn = /no such column:\s*([^\s;]+)/i.exec(text);
  if (noColumn?.[1]) {
    return `找不到列 "${noColumn[1]}"：请检查列名拼写、单双引号（字符串字面量请用单引号），或确认是否在 WHERE 中误用了 SELECT 列别名。`;
  }

  const ambiguous = /ambiguous column name:\s*([^\s;]+)/i.exec(text);
  if (ambiguous?.[1]) {
    return `列名 "${ambiguous[1]}" 存在多表歧义：多表 JOIN 时请在列名前加上表别名前缀（例如 o.id 或 c.id）。`;
  }

  const misuseAgg = /misuse of aggregate(?:\s+function)?\s*([^\s:;()]+)?/i.exec(text);
  if (misuseAgg) {
    const fn = misuseAgg[1] ? ` ${misuseAgg[1]}()` : '';
    return `聚合函数${fn}使用位置有误：WHERE 在分组前执行，不能直接写聚合函数；筛选分组结果请改用 HAVING。`;
  }

  const noFunction = /no such function:\s*([^\s;(]+)/i.exec(text);
  if (noFunction?.[1]) {
    return `本地内存沙盒基于 SQLite 引擎，不支持函数 "${noFunction[1]}"（若是 PostgreSQL / MySQL 专属日期或字符串函数，可改用 SQLite 兼容写法在沙盒试跑）。`;
  }

  const nearSyntax = /near "([^"]*)": syntax error/i.exec(text);
  if (nearSyntax) {
    const token = nearSyntax[1] || '语句末尾';
    return `SQL 语法错误（靠近 "${token}"）：请检查附近的关键字拼写、逗号与括号配对，或是否使用了 PostgreSQL / MySQL 专属方言语法（如 ::类型转换、ILIKE）。`;
  }

  if (/incomplete input/i.test(text)) {
    return 'SQL 语句未完整闭合：请检查是否漏掉了右括号或结尾单引号。';
  }

  const uniqueFailed = /UNIQUE constraint failed:\s*(.+)/i.exec(text);
  if (uniqueFailed?.[1]) {
    return `唯一约束冲突（${uniqueFailed[1]}）：尝试插入或更新了重复的主键或唯一列值。`;
  }

  if (/FOREIGN KEY constraint failed/i.test(text)) {
    return '外键约束检查未通过：关联的父表主键不存在，或仍有子表记录引用待修改/删除的父表行。';
  }

  const checkFailed = /CHECK constraint failed:\s*(.+)/i.exec(text);
  if (checkFailed?.[1]) {
    return `CHECK 检查约束未通过（${checkFailed[1]}）：写入的数据超出了建表约束允许的取值范围。`;
  }

  return `SQL 执行出错：${text}`;
}

async function defaultLoadInitSqlJs(): Promise<SqlJsInitFn> {
  const mod = await import('sql.js');
  const fn = (mod as unknown as { default?: SqlJsInitFn }).default ?? (mod as unknown as SqlJsInitFn);
  return fn;
}

/** 在当前线程执行（Node 测试与不支持 Worker 的环境）。行与语句之间检查时限，单个长计算无法打断。 */
class InProcessSqlExecutor implements ISqlExecutor {
  private readonly getSqlJs: () => Promise<SqlJsStatic>;

  constructor(getSqlJs: () => Promise<SqlJsStatic>) {
    this.getSqlJs = getSqlJs;
  }

  async execute(job: ISqlJob): Promise<ISqlJobResult> {
    let SQL: SqlJsStatic;
    try {
      SQL = await this.getSqlJs();
    } catch (error: unknown) {
      throw new SandboxUnavailableError(error instanceof Error ? error.message : String(error));
    }
    return executeSqlJob(SQL, job);
  }

  terminate(): void {}
}

/** 在 Web Worker 中执行：超时或停止时直接销毁 Worker，页面不会被长查询卡住。 */
class WorkerSqlExecutor implements ISqlExecutor {
  private worker: Worker | null = null;
  private nextId = 0;
  private readonly pending = new Map<number, { resolve: (result: ISqlJobResult) => void; reject: (error: Error) => void }>();
  private readonly wasmUrl: string;

  constructor(wasmUrl: string) {
    this.wasmUrl = wasmUrl;
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(new URL('./sqljs.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<{ id: number; result?: ISqlJobResult; loadError?: string }>) => {
      const entry = this.pending.get(event.data.id);
      if (!entry) return;
      this.pending.delete(event.data.id);
      if (event.data.result) entry.resolve(event.data.result);
      else entry.reject(new SandboxUnavailableError(event.data.loadError ?? 'Worker 未返回结果'));
    };
    worker.onerror = (event) => {
      this.failAll(new SandboxUnavailableError(event.message || 'SQL Worker 启动失败'));
      this.terminate();
    };
    this.worker = worker;
    return worker;
  }

  private failAll(error: Error): void {
    for (const entry of this.pending.values()) entry.reject(error);
    this.pending.clear();
  }

  execute(job: ISqlJob): Promise<ISqlJobResult> {
    const worker = this.ensureWorker();
    const id = (this.nextId += 1);
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({ id, job, wasmUrl: this.wasmUrl });
    });
  }

  terminate(): void {
    this.worker?.terminate();
    this.worker = null;
    this.failAll(new Error('已终止'));
  }
}

const DEFAULT_TIMEOUT_MS = 5000;

/**
 * 真·本地 SQL 内存沙盒运行器（基于 sql.js / SQLite WebAssembly）：
 * - 示例库由内容声明（sqlRun），未声明时只按内容原文推断，编辑代码不会切换示例库；
 * - 逐条执行，返回每张结果表与每个写操作的影响行数，并说明使用的示例库与各表初始行数；
 * - 浏览器中在 Worker 里执行，支持超时与停止；结果表超过上限时截断；
 * - 每次执行都在全新的内存库中进行，互不污染；WASM 加载失败时返回 unsupported，由组合运行器回退到预设输出。
 */
export class SqlJsCodeRunner implements ICodeRunner {
  readonly id = SQLJS_RUNNER_ID;
  readonly capabilities: IRunnerCapabilities = {
    languages: ['sql'],
    realExecution: true,
    supportsStdin: false,
    requiresNetwork: false,
  };

  private readonly baseUrl: string | undefined;
  private readonly customLocateFile: ((file: string) => string) | undefined;
  private readonly initSqlJsLoader: () => Promise<SqlJsInitFn>;
  private readonly datasets: ISqlJsDatasets;
  private readonly defaultTimeoutMs: number;
  private executor: ISqlExecutor | null;
  private sqlJsPromise: Promise<SqlJsStatic> | null = null;

  constructor(options: ISqlJsCodeRunnerOptions = {}) {
    this.baseUrl = options.baseUrl;
    this.customLocateFile = options.locateFile;
    this.initSqlJsLoader = options.initSqlJsLoader ?? defaultLoadInitSqlJs;
    this.datasets = options.datasets ?? {
      ordersSql: ORDERS_SAMPLE_SQL,
      shopSql: SHOP_SAMPLE_SQL,
    };
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.executor = options.executor ?? null;
  }

  supports(language: CodeLanguage): boolean {
    return supportsLanguage(this.capabilities, language);
  }

  supportsRealExecution(language: CodeLanguage): boolean {
    return this.supports(language);
  }

  dispose(): void {
    this.executor?.terminate();
  }

  private getSqlJs(): Promise<SqlJsStatic> {
    if (!this.sqlJsPromise) {
      const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
      const locateFile =
        this.customLocateFile ?? (isBrowser ? () => resolveSqlWasmUrl(this.baseUrl) : undefined);

      this.sqlJsPromise = this.initSqlJsLoader()
        .then((initSqlJs) => initSqlJs(locateFile ? { locateFile } : undefined))
        .catch((error: unknown) => {
          this.sqlJsPromise = null;
          throw error;
        });
    }
    return this.sqlJsPromise;
  }

  /** 浏览器（且没有自定义加载器）时使用 Worker，否则在当前线程执行。 */
  private getExecutor(): ISqlExecutor {
    if (this.executor) return this.executor;
    const canUseWorker =
      typeof Worker !== 'undefined' &&
      typeof document !== 'undefined' &&
      this.customLocateFile === undefined &&
      this.initSqlJsLoader === defaultLoadInitSqlJs;
    this.executor = canUseWorker
      ? new WorkerSqlExecutor(new URL(resolveSqlWasmUrl(this.baseUrl), document.baseURI).href)
      : new InProcessSqlExecutor(() => this.getSqlJs());
    return this.executor;
  }

  async run(request: IRunRequest): Promise<IRunResult> {
    const startedAt = nowMs();
    const base = { stdout: '', stderr: '', simulated: false, runnerId: this.id };
    const finish = (result: Omit<IRunResult, 'durationMs' | 'simulated' | 'runnerId' | 'stdout' | 'stderr'> & Partial<IRunResult>): IRunResult => ({
      ...base,
      ...result,
      durationMs: Math.max(0, Math.round(nowMs() - startedAt)),
    });

    if (request.signal?.aborted) return finish({ status: 'cancelled', message: '运行已取消' });

    if (!this.supports(request.language)) {
      return finish({ status: 'unsupported', message: `SQL 沙盒不支持执行 ${request.language} 代码` });
    }

    if (request.sqlRun?.mode === 'other-database') {
      const names = databaseNames(request.sqlRun.databases);
      return finish({
        status: 'unsupported',
        message: `这段代码适用于 ${names}，本地沙盒是 SQLite，不会执行；请在 ${names} 中运行，或改用本页的 SQLite 写法。`,
      });
    }

    if (request.code.trim().length === 0) {
      return finish({
        status: 'error',
        stderr: 'Empty SQL query',
        message: 'SQL 语句为空：请输入至少一条查询或建表语句后再运行。',
      });
    }

    const { seedScripts, environment } = resolveSandbox(request, this.datasets);
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;
    const job: ISqlJob = { code: request.code, seedScripts, environment, maxRows: DEFAULT_MAX_ROWS, deadline: Date.now() + timeoutMs };
    const executor = this.getExecutor();

    type Outcome = { kind: 'done'; result: ISqlJobResult } | { kind: 'timeout' } | { kind: 'cancelled' } | { kind: 'unavailable'; detail: string };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onAbort: (() => void) | undefined;
    const outcome = await new Promise<Outcome>((resolve) => {
      timer = setTimeout(() => resolve({ kind: 'timeout' }), timeoutMs);
      onAbort = () => resolve({ kind: 'cancelled' });
      request.signal?.addEventListener('abort', onAbort, { once: true });
      executor.execute(job).then(
        (result) => resolve({ kind: 'done', result }),
        (error: unknown) => resolve({ kind: 'unavailable', detail: error instanceof Error ? error.message : String(error) }),
      );
    });
    clearTimeout(timer);
    if (onAbort) request.signal?.removeEventListener('abort', onAbort);

    if (outcome.kind === 'timeout' || outcome.kind === 'cancelled') {
      executor.terminate();
      return outcome.kind === 'timeout'
        ? finish({ status: 'timeout', message: `运行超时：超过 ${Math.round(timeoutMs / 1000)} 秒仍未结束，已停止执行。请检查是否有无限递归或过大的连接。` })
        : finish({ status: 'cancelled', message: '已停止运行' });
    }
    if (outcome.kind === 'unavailable') {
      return finish({ status: 'unsupported', message: `本地 SQL WebAssembly 沙盒未能加载（${outcome.detail}），将尝试回退预设输出` });
    }

    const { results, environment: usedEnvironment, error, timedOut } = outcome.result;
    const tables = results.filter((step) => step.table);
    const last = tables[tables.length - 1]?.table;
    const common = {
      results,
      ...(usedEnvironment ? { environment: usedEnvironment } : {}),
      ...(last ? { table: last } : {}),
    };
    if (timedOut) {
      return finish({ ...common, status: 'timeout', message: `运行超时：超过 ${Math.round(timeoutMs / 1000)} 秒仍未结束，已停止执行。` });
    }
    if (error) {
      const where = error.statementIndex === 0 ? '准备示例数据时出错' : `第 ${error.statementIndex} 条语句出错`;
      return finish({ ...common, status: 'error', stderr: error.message, message: `${where}：${translateSqliteError(error.message)}` });
    }
    if (!last) {
      const modified = results.reduce((sum, step) => sum + (step.rowsAffected ?? 0), 0);
      return finish({ ...common, status: 'success', stdout: `SQL 语句执行完成（受影响行数：${modified}）\n` });
    }
    return finish({ ...common, status: 'success' });
  }
}
