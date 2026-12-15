import { describe, expect, it } from 'vitest';
import { SqlJsCodeRunner } from '../runner/sqljs-code-runner';
import type { ISqlRunSpec, IRunRequest } from '@/types';

/**
 * 审阅报告（2026-12-15）第 2 节的回归测试：
 * ① 示例库必须由内容固定，编辑代码（注释、列名、别名、空白）不能切换示例库；
 * ③ 多条语句要按顺序给出每张结果表与写操作的影响行数；
 * 另外：超时与中止必须可用，大结果集要截断。
 */
const runner = new SqlJsCodeRunner();
const ORDERS: ISqlRunSpec = { dataset: 'orders', mode: 'runnable' };
const SHOP: ISqlRunSpec = { dataset: 'shop', mode: 'runnable' };

async function scalar(request: IRunRequest): Promise<unknown> {
  const result = await runner.run(request);
  expect(result.status, result.stderr).toBe('success');
  return result.table?.rows[0]?.[0];
}

describe('① 示例库由内容固定，编辑代码不改变示例库', () => {
  const original = 'SELECT COUNT(*) AS n FROM orders;';
  const edits = [
    original,
    'SELECT COUNT(*) AS n FROM orders; -- city',
    'SELECT COUNT(*) AS n FROM orders; -- customers order_items',
    'select   count(*)   as   total\nfrom orders  ;',
    'SELECT COUNT(*) AS customer_id FROM orders AS o;',
  ];

  it('单表示例库：原文、加注释、改别名、改空白都是 7 单', async () => {
    for (const code of edits) {
      expect(await scalar({ language: 'sql', code, originalCode: original, sqlRun: ORDERS }), code).toBe(7);
    }
  });

  it('电商示例库：原文与各种编辑后都是 10 单、13 条明细', async () => {
    for (const code of edits) {
      expect(await scalar({ language: 'sql', code, originalCode: original, sqlRun: SHOP }), code).toBe(10);
    }
    expect(await scalar({ language: 'sql', code: 'SELECT COUNT(*) FROM order_items; -- city', sqlRun: SHOP })).toBe(13);
  });

  it('没有声明运行环境时，按内容原文推断，编辑内容不会改变推断结果', async () => {
    const source = 'SELECT city, COUNT(*) AS n FROM orders GROUP BY city;';
    const base = { language: 'sql' as const, originalCode: source, sourceKey: 'sql-window-pct#main' };
    expect(await scalar({ ...base, code: 'SELECT COUNT(*) AS n FROM orders;' })).toBe(7);
    expect(await scalar({ ...base, code: 'SELECT COUNT(*) AS n FROM orders; -- customers' })).toBe(7);
    // 推断时忽略注释：注释里提到 city 不能把电商示例改成单表示例
    const shopSource = 'SELECT COUNT(*) AS n FROM orders; -- 每个 city 的订单';
    expect(await scalar({ language: 'sql', code: shopSource, originalCode: shopSource, sourceKey: 'sql-window-x#main' })).toBe(10);
  });

  it('运行结果标明示例库与各表初始行数', async () => {
    const orders = await runner.run({ language: 'sql', code: 'SELECT 1;', sqlRun: ORDERS });
    expect(orders.environment).toMatchObject({ dataset: 'orders', tables: [{ name: 'orders', rows: 7 }], hasSetup: false });
    const shop = await runner.run({ language: 'sql', code: 'SELECT 1;', sqlRun: SHOP });
    expect(shop.environment?.tables).toEqual([
      { name: 'customers', rows: 5 },
      { name: 'order_items', rows: 13 },
      { name: 'orders', rows: 10 },
      { name: 'products', rows: 4 },
    ]);
  });

  it('前置脚本在示例库之上执行，并在环境信息中注明', async () => {
    const sqlRun: ISqlRunSpec = {
      dataset: 'empty',
      mode: 'runnable',
      setup: "CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);\nINSERT INTO customers VALUES (1, '张三', '上海');",
    };
    const result = await runner.run({ language: 'sql', code: "UPDATE customers SET city = '杭州' WHERE id = 1; SELECT city FROM customers;", sqlRun });
    expect(result.status).toBe('success');
    expect(result.table?.rows).toEqual([['杭州']]);
    expect(result.environment).toMatchObject({ dataset: 'empty', hasSetup: true, tables: [{ name: 'customers', rows: 1 }] });
  });

  it('other-database 模式不在 SQLite 中执行，交给回放', async () => {
    const result = await runner.run({ language: 'sql', code: 'SELECT 1;', sqlRun: { dataset: 'orders', mode: 'other-database', databases: ['postgresql'] } });
    expect(result.status).toBe('unsupported');
    expect(result.message).toContain('PostgreSQL');
  });
});

describe('③ 多条语句按顺序展示每张结果表与影响行数', () => {
  it('两条查询返回两张表', async () => {
    const result = await runner.run({ language: 'sql', code: 'SELECT 1 AS before_check; SELECT 2 AS after_check;', sqlRun: ORDERS });
    expect(result.results?.map((step) => step.table?.columns[0])).toEqual(['before_check', 'after_check']);
    expect(result.results?.map((step) => step.index)).toEqual([1, 2]);
  });

  it('修改前、修改后、撤销后三个状态都能看到，写操作给出影响行数', async () => {
    const code = [
      "SELECT COUNT(*) AS paid FROM orders WHERE status = 'paid';",
      'BEGIN;',
      "UPDATE orders SET status = 'cancelled';",
      "SELECT COUNT(*) AS paid FROM orders WHERE status = 'paid';",
      'ROLLBACK;',
      "SELECT COUNT(*) AS paid FROM orders WHERE status = 'paid';",
    ].join('\n');
    const result = await runner.run({ language: 'sql', code, sqlRun: ORDERS });
    expect(result.status).toBe('success');
    const steps = result.results ?? [];
    expect(steps).toHaveLength(6);
    expect(steps[0]?.table?.rows).toEqual([[5]]);
    expect(steps[2]?.rowsAffected).toBe(7);
    expect(steps[3]?.table?.rows).toEqual([[0]]);
    expect(steps[5]?.table?.rows).toEqual([[5]]);
  });

  it('中途出错时保留出错前已执行的结果，并指出出错语句', async () => {
    const result = await runner.run({
      language: 'sql',
      code: 'SELECT COUNT(*) AS n FROM orders;\nSELECT * FROM no_such_table;\nSELECT 3;',
      sqlRun: ORDERS,
    });
    expect(result.status).toBe('error');
    expect(result.results?.[0]?.table?.rows).toEqual([[7]]);
    expect(result.results).toHaveLength(1);
    expect(result.stderr).toContain('no such table');
    expect(result.message).toContain('第 2 条');
  });
});

describe('超时、中止与结果上限', () => {
  const endless = 'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT x FROM n;';

  it('无限递归查询的结果被截断在上限，不会卡死', async () => {
    const result = await runner.run({ language: 'sql', code: endless, sqlRun: { dataset: 'empty', mode: 'runnable' } });
    expect(result.status).toBe('success');
    expect(result.results?.[0]?.truncated).toBe(true);
    expect(result.table?.rows.length).toBe(500);
  });

  /** 模拟一个卡住不返回的执行器（浏览器中对应陷入长查询的 Worker）。 */
  function hangingExecutor() {
    const state = { terminated: 0 };
    return {
      state,
      executor: {
        execute: () => new Promise<never>(() => {}),
        terminate: () => {
          state.terminated += 1;
        },
      },
    };
  }

  it('超过时限返回 timeout，并终止执行器', async () => {
    const { executor, state } = hangingExecutor();
    const hanging = new SqlJsCodeRunner({ executor });
    const result = await hanging.run({ language: 'sql', code: endless, sqlRun: ORDERS, timeoutMs: 30 });
    expect(result.status).toBe('timeout');
    expect(result.message).toContain('超时');
    expect(state.terminated).toBe(1);
  });

  it('运行中点击停止返回 cancelled，并终止执行器', async () => {
    const { executor, state } = hangingExecutor();
    const hanging = new SqlJsCodeRunner({ executor });
    const controller = new AbortController();
    const pending = hanging.run({ language: 'sql', code: endless, sqlRun: ORDERS, signal: controller.signal, timeoutMs: 5000 });
    setTimeout(() => controller.abort(), 10);
    const result = await pending;
    expect(result.status).toBe('cancelled');
    expect(state.terminated).toBe(1);
  });

  it('开始前就已中止的请求直接返回 cancelled', async () => {
    const controller = new AbortController();
    controller.abort();
    const result = await runner.run({ language: 'sql', code: 'SELECT 1;', sqlRun: ORDERS, signal: controller.signal });
    expect(result.status).toBe('cancelled');
  });
});
