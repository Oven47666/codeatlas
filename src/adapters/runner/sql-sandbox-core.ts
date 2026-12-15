import type { SqlJsStatic, SqlValue } from 'sql.js';
import type { ISandboxEnvironment, IStatementResult, ResultCell } from '../../types';

/**
 * SQL 沙盒的执行核心：浏览器 Worker 与 Node 测试共用同一份逻辑。
 * 逐条执行语句，记录每张结果表与写操作的影响行数；超过行数上限截断，超过时限中断。
 */

/** 一次执行任务（必须可以通过 postMessage 传给 Worker，因此只含纯数据）。 */
export interface ISqlJob {
  code: string;
  /** 按顺序执行的初始化脚本：示例库、案例数据、前置脚本。 */
  seedScripts: string[];
  environment: Omit<ISandboxEnvironment, 'tables'>;
  /** 每张结果表最多返回的行数。 */
  maxRows: number;
  /** 截止时间（Date.now() 的毫秒数）。 */
  deadline: number;
}

export interface ISqlJobResult {
  results: IStatementResult[];
  environment?: ISandboxEnvironment;
  /** 出错的语句序号（从 1 开始）；0 表示初始化脚本出错。 */
  error?: { message: string; statementIndex: number };
  timedOut?: boolean;
}

export const DEFAULT_MAX_ROWS = 500;

const WRITE_STATEMENT = /^(?:INSERT|UPDATE|DELETE|REPLACE)\b/i;

/** 去掉开头的注释与空白，便于判断语句类型。 */
export function stripLeadingComments(sql: string): string {
  let text = sql.trimStart();
  for (;;) {
    if (text.startsWith('--')) {
      const end = text.indexOf('\n');
      text = end === -1 ? '' : text.slice(end + 1).trimStart();
    } else if (text.startsWith('/*')) {
      const end = text.indexOf('*/');
      text = end === -1 ? '' : text.slice(end + 2).trimStart();
    } else {
      return text;
    }
  }
}

/** 去掉全部注释（用于根据内容原文推断示例库，注释里的词不能影响推断）。 */
export function stripSqlComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

function toResultCell(value: SqlValue): ResultCell {
  if (value === null || typeof value === 'string' || typeof value === 'number') return value;
  return new TextDecoder().decode(value);
}

class DeadlineExceeded extends Error {}

export function executeSqlJob(SQL: SqlJsStatic, job: ISqlJob, now: () => number = Date.now): ISqlJobResult {
  const results: IStatementResult[] = [];
  const db = new SQL.Database();
  const checkDeadline = (): void => {
    if (now() > job.deadline) throw new DeadlineExceeded();
  };
  try {
    db.run('PRAGMA foreign_keys = ON;');
    try {
      for (const script of job.seedScripts) db.exec(script);
    } catch (error: unknown) {
      return { results, error: { message: error instanceof Error ? error.message : String(error), statementIndex: 0 } };
    }

    const tableNames = db.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
    const tables = (tableNames[0]?.values ?? []).map(([name]) => {
      const tableName = String(name);
      const count = db.exec(`SELECT COUNT(*) FROM "${tableName.replaceAll('"', '""')}"`)[0]?.values[0]?.[0];
      return { name: tableName, rows: Number(count ?? 0) };
    });
    const environment: ISandboxEnvironment = { ...job.environment, tables };

    let index = 0;
    try {
      for (const statement of db.iterateStatements(job.code)) {
        index += 1;
        try {
          const sql = statement.getSQL().trim();
          const columns = statement.getColumnNames();
          if (columns.length > 0) {
            const rows: ResultCell[][] = [];
            let truncated = false;
            while (statement.step()) {
              if (rows.length >= job.maxRows) {
                truncated = true;
                break;
              }
              rows.push(statement.get().map(toResultCell));
              if (rows.length % 50 === 0) checkDeadline();
            }
            results.push({ index, sql, table: { columns: [...columns], rows }, ...(truncated ? { truncated: true } : {}) });
          } else {
            statement.step();
            results.push({ index, sql, ...(WRITE_STATEMENT.test(stripLeadingComments(sql)) ? { rowsAffected: db.getRowsModified() } : {}) });
          }
        } finally {
          statement.free();
        }
        checkDeadline();
      }
    } catch (error: unknown) {
      if (error instanceof DeadlineExceeded) return { results, environment, timedOut: true };
      // 解析下一条语句时出错，序号指向这条尚未执行的语句
      const failedIndex = results.length + 1;
      return { results, environment, error: { message: error instanceof Error ? error.message : String(error), statementIndex: failedIndex } };
    }
    return { results, environment };
  } finally {
    db.close();
  }
}
