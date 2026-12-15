import { ORDERS_SAMPLE_SQL, SHOP_SAMPLE_SQL } from '@content/sql/datasets';
import type { SqlJsStatic, SqlValue } from 'sql.js';
import type {
  CodeLanguage,
  IResultTable,
  IRunRequest,
  IRunResult,
  IRunnerCapabilities,
  ResultCell,
} from '../../types';
import { nowMs } from '../shared/async';
import { supportsLanguage, type ICodeRunner } from './code-runner';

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
}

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
export function pickSeedSql(request: Pick<IRunRequest, 'code' | 'sourceKey' | 'setupCode'>, datasets: ISqlJsDatasets): string | null {
  if (DEFINES_SEED_TABLES.test(request.code)) {
    return null;
  }
  if (request.setupCode && request.setupCode.trim().length > 0) {
    return request.setupCode;
  }
  if (SHOP_SCHEMA_IDENTIFIERS.test(request.code)) {
    return datasets.shopSql;
  }
  const key = request.sourceKey ?? '';
  if (SINGLE_TABLE_SOURCE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return datasets.ordersSql;
  }
  if (/\bfrom\s+orders\b/i.test(request.code) && /\bcity\b/i.test(request.code)) {
    return datasets.ordersSql;
  }
  return datasets.shopSql;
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

function toResultCell(value: SqlValue): ResultCell {
  if (value === null || typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  return new TextDecoder().decode(value);
}

async function defaultLoadInitSqlJs(): Promise<SqlJsInitFn> {
  const mod = await import('sql.js');
  const fn = (mod as unknown as { default?: SqlJsInitFn }).default ?? (mod as unknown as SqlJsInitFn);
  return fn;
}

/**
 * 真·本地 SQL 内存沙盒运行器（基于 sql.js / SQLite WebAssembly）：
 * - 首屏零加载：仅当用户首次点击“运行 SQL”时才动态 `import('sql.js')` 并缓存实例；
 * - 单次隔离：每次执行都在全新的内存库中初始化种子数据并在 `finally` 中 `db.close()`，绝不跨次污染；
 * - 优雅降级：若 WASM 加载异常则返回 `unsupported`，由 `CompositeCodeRunner` 自动无缝回退至 `MockCodeRunner`。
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
  private sqlJsPromise: Promise<SqlJsStatic> | null = null;

  constructor(options: ISqlJsCodeRunnerOptions = {}) {
    this.baseUrl = options.baseUrl;
    this.customLocateFile = options.locateFile;
    this.initSqlJsLoader = options.initSqlJsLoader ?? defaultLoadInitSqlJs;
    this.datasets = options.datasets ?? {
      ordersSql: ORDERS_SAMPLE_SQL,
      shopSql: SHOP_SAMPLE_SQL,
    };
  }

  supports(language: CodeLanguage): boolean {
    return supportsLanguage(this.capabilities, language);
  }

  supportsRealExecution(language: CodeLanguage): boolean {
    return this.supports(language);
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

  async run(request: IRunRequest): Promise<IRunResult> {
    const startedAt = nowMs();
    const elapsed = (): number => Math.max(0, Math.round(nowMs() - startedAt));

    if (request.signal?.aborted) {
      return {
        status: 'cancelled',
        stdout: '',
        stderr: '',
        durationMs: elapsed(),
        simulated: false,
        runnerId: this.id,
        message: '运行已取消',
      };
    }

    if (!this.supports(request.language)) {
      return {
        status: 'unsupported',
        stdout: '',
        stderr: '',
        durationMs: elapsed(),
        simulated: false,
        runnerId: this.id,
        message: `SQL 沙盒不支持执行 ${request.language} 代码`,
      };
    }

    const trimmed = request.code.trim();
    if (trimmed.length === 0) {
      return {
        status: 'error',
        stdout: '',
        stderr: 'Empty SQL query',
        durationMs: elapsed(),
        simulated: false,
        runnerId: this.id,
        message: 'SQL 语句为空：请输入至少一条查询或建表语句后再运行。',
      };
    }

    let SQL: SqlJsStatic;
    try {
      SQL = await this.getSqlJs();
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      return {
        status: 'unsupported',
        stdout: '',
        stderr: '',
        durationMs: elapsed(),
        simulated: false,
        runnerId: this.id,
        message: `本地 SQL WebAssembly 沙盒未能加载（${detail}），将尝试回退预设输出`,
      };
    }

    if (request.signal?.aborted) {
      return {
        status: 'cancelled',
        stdout: '',
        stderr: '',
        durationMs: elapsed(),
        simulated: false,
        runnerId: this.id,
        message: '运行已取消',
      };
    }

    const db = new SQL.Database();
    try {
      db.run('PRAGMA foreign_keys = ON;');
      const seedSql = pickSeedSql(request, this.datasets);
      if (seedSql) {
        db.run(seedSql);
      }

      const queryResults = db.exec(request.code);
      const lastResult = queryResults[queryResults.length - 1];
      if (lastResult) {
        const table: IResultTable = {
          columns: [...lastResult.columns],
          rows: lastResult.values.map((row) => row.map(toResultCell)),
        };
        return {
          status: 'success',
          stdout: '',
          stderr: '',
          table,
          durationMs: elapsed(),
          simulated: false,
          runnerId: this.id,
        };
      }

      const modified = db.getRowsModified();
      return {
        status: 'success',
        stdout: `SQL 语句执行完成（受影响行数：${modified}）\n`,
        stderr: '',
        durationMs: elapsed(),
        simulated: false,
        runnerId: this.id,
      };
    } catch (error: unknown) {
      const rawError = error instanceof Error ? error.message : String(error);
      return {
        status: 'error',
        stdout: '',
        stderr: rawError,
        durationMs: elapsed(),
        simulated: false,
        runnerId: this.id,
        message: translateSqliteError(rawError),
      };
    } finally {
      db.close();
    }
  }
}
