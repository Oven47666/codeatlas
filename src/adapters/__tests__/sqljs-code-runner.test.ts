import { describe, expect, it, vi } from 'vitest';
import { CompositeCodeRunner } from '../runner/composite-code-runner';
import { MockCodeRunner } from '../runner/mock-code-runner';
import {
  pickSeedSql,
  resolveSqlWasmUrl,
  SQLJS_RUNNER_ID,
  SqlJsCodeRunner,
  translateSqliteError,
} from '../runner/sqljs-code-runner';
import { ORDERS_SAMPLE_SQL, SHOP_SAMPLE_SQL } from '@content/sql/datasets';

describe('resolveSqlWasmUrl：离线相对路径与子路径解析', () => {
  it('默认相对 base "./" 与 GitHub Pages 子路径 "/codeatlas/" 均解析为本地打包资产，零外链 CDN', () => {
    expect(resolveSqlWasmUrl('./')).toBe('./assets/sql-wasm.wasm');
    expect(resolveSqlWasmUrl('/')).toBe('/assets/sql-wasm.wasm');
    expect(resolveSqlWasmUrl('/codeatlas/')).toBe('/codeatlas/assets/sql-wasm.wasm');
    expect(resolveSqlWasmUrl('/codeatlas')).toBe('/codeatlas/assets/sql-wasm.wasm');
    expect(resolveSqlWasmUrl('/codeatlas/')).not.toMatch(/^https?:\/\//);
  });
});

describe('pickSeedSql：示例数据集选择', () => {
  const datasets = { ordersSql: ORDERS_SAMPLE_SQL, shopSql: SHOP_SAMPLE_SQL };

  it('按模块来源键与表结构特征区分单表 orders 与四表 shop，自建同名表时不重复预置', () => {
    expect(pickSeedSql({ code: 'SELECT city, COUNT(*) FROM orders GROUP BY city;', sourceKey: 'sql-group-city#main' }, datasets)).toBe(
      ORDERS_SAMPLE_SQL,
    );
    expect(
      pickSeedSql({ code: 'SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id;' }, datasets),
    ).toBe(SHOP_SAMPLE_SQL);
    expect(pickSeedSql({ code: 'CREATE TABLE orders (id INT PRIMARY KEY); SELECT * FROM orders;' }, datasets)).toBeNull();
  });
});

describe('SqlJsCodeRunner：按需懒加载、隔离内存执行与中文报错', () => {
  it('构造时不加载 sql.js，首次执行 SQL 时才懒加载并缓存实例', async () => {
    const loader = vi.fn(async () => {
      const mod = await import('sql.js');
      return mod.default;
    });
    const runner = new SqlJsCodeRunner({ initSqlJsLoader: loader });

    // 首屏实例化后零加载
    expect(loader).toHaveBeenCalledTimes(0);

    // 非 SQL 语言直接返回 unsupported，绝不触发 WASM 加载
    const pyRes = await runner.run({ language: 'python', code: 'print(1)' });
    expect(pyRes.status).toBe('unsupported');
    expect(loader).toHaveBeenCalledTimes(0);

    // 第一次运行 SQL：触发 1 次懒加载并返回真实表格结果
    const r1 = await runner.run({
      language: 'sql',
      sourceKey: 'sql-select-filter#main',
      code: "SELECT id, city, amount FROM orders WHERE status = 'paid' ORDER BY amount DESC LIMIT 2;",
    });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(r1.status).toBe('success');
    expect(r1.simulated).toBe(false);
    expect(r1.runnerId).toBe(SQLJS_RUNNER_ID);
    expect(r1.table).toEqual({
      columns: ['id', 'city', 'amount'],
      rows: [
        [4, '深圳', 230],
        [5, '北京', 199],
      ],
    });

    // 第二次运行多表 SQL：复用缓存的 WASM 实例（loader 仍为 1 次）
    const r2 = await runner.run({
      language: 'sql',
      code: 'SELECT COUNT(*) AS customer_cnt FROM customers;',
    });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(r2.table).toEqual({ columns: ['customer_cnt'], rows: [[5]] });
  });

  it('单次执行内存库严格隔离：破坏性 DELETE / DROP 不会污染下一次查询', async () => {
    const runner = new SqlJsCodeRunner();
    const destructive = await runner.run({
      language: 'sql',
      code: 'DELETE FROM order_items; DELETE FROM orders;',
    });
    expect(destructive.status).toBe('success');
    expect(destructive.stdout).toContain('受影响行数');

    const nextQuery = await runner.run({
      language: 'sql',
      code: 'SELECT COUNT(*) AS cnt FROM orders;',
    });
    expect(nextQuery.status).toBe('success');
    expect(nextQuery.table).toEqual({ columns: ['cnt'], rows: [[10]] });
  });

  it('捕获 SQLite 语法、缺表缺列与聚合误用错误并输出清晰中文提示', async () => {
    const runner = new SqlJsCodeRunner();

    const missingCol = await runner.run({
      language: 'sql',
      code: 'SELECT non_existent_col FROM customers;',
    });
    expect(missingCol.status).toBe('error');
    expect(missingCol.message).toContain('找不到列 "non_existent_col"');

    const badAgg = await runner.run({
      language: 'sql',
      sourceKey: 'sql-where-vs-having#bad',
      code: 'SELECT city, SUM(amount) FROM orders WHERE SUM(amount) > 100 GROUP BY city;',
    });
    expect(badAgg.status).toBe('error');
    expect(badAgg.message).toContain('HAVING');

    expect(translateSqliteError('UNIQUE constraint failed: customers.id')).toContain('唯一约束冲突');
  });
});

describe('CompositeCodeRunner + SqlJsCodeRunner + MockCodeRunner 调度路由', () => {
  it('SQL 走真执行（可运行用户编辑后的代码），Python 走 Mock 回放，WASM 异常时优雅降级至 Mock', async () => {
    const mock = new MockCodeRunner({ latencyMs: 0 });
    const composite = new CompositeCodeRunner([{ languages: ['sql'], runner: new SqlJsCodeRunner() }], mock);

    expect(composite.supportsRealExecution('sql')).toBe(true);
    expect(composite.supportsRealExecution('python')).toBe(false);

    // 用户编辑修改了 SQL：真沙盒照常执行出新结果
    const editedSql = await composite.run({
      language: 'sql',
      code: "SELECT name FROM customers WHERE city = '杭州';",
      originalCode: 'SELECT * FROM customers;',
      preset: { status: 'success', table: { columns: ['name'], rows: [] } },
    });
    expect(editedSql.status).toBe('success');
    expect(editedSql.simulated).toBe(false);
    expect(editedSql.runnerId).toBe('sqljs');
    expect(editedSql.table).toEqual({ columns: ['name'], rows: [['孙七']] });

    // Python 代码继续走 MockCodeRunner，绝不引入 Pyodide
    const pyResult = await composite.run({
      language: 'python',
      code: 'print(42)',
      originalCode: 'print(42)',
      preset: { status: 'success', stdout: '42\n' },
    });
    expect(pyResult.status).toBe('success');
    expect(pyResult.simulated).toBe(true);
    expect(pyResult.runnerId).toBe('mock');

    // 当 WASM 加载失败时：SqlJsCodeRunner 返回 unsupported，CompositeCodeRunner 自动降级到 Mock 预设回放
    const brokenSqlRunner = new SqlJsCodeRunner({
      initSqlJsLoader: () => Promise.reject(new Error('WASM fetch blocked')),
    });
    const resilientComposite = new CompositeCodeRunner([{ languages: ['sql'], runner: brokenSqlRunner }], mock);
    const fallbackSql = await resilientComposite.run({
      language: 'sql',
      code: 'SELECT 1 AS ok;',
      originalCode: 'SELECT 1 AS ok;',
      preset: { status: 'success', table: { columns: ['ok'], rows: [[1]] } },
    });
    expect(fallbackSql.status).toBe('success');
    expect(fallbackSql.simulated).toBe(true);
    expect(fallbackSql.runnerId).toBe('mock');
  });
});
