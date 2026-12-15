import { describe, expect, it } from 'vitest';
import sqlPackage from '@content/sql/index';
import { SqlJsCodeRunner } from '../runner/sqljs-code-runner';
import type { ICaseStudy, IRunResult } from '@/types';

/**
 * 审阅报告第 3 节的回归测试：用原始输入和审阅时追加的变式输入，重新运行 SQL 案例的参考答案。
 */
const runner = new SqlJsCodeRunner();

function findCase(id: string): ICaseStudy {
  const found = sqlPackage.cases.find((item) => item.id === id);
  if (!found) throw new Error(`缺少案例 ${id}`);
  return found;
}

async function runSolution(id: string, options: { extraSetup?: string; append?: string } = {}): Promise<IRunResult> {
  const caseStudy = findCase(id);
  const setup = [caseStudy.setupCode?.code ?? '', options.extraSetup ?? ''].join('\n');
  const code = [caseStudy.solutionCode.code, options.append ?? ''].join('\n');
  return runner.run({
    language: 'sql',
    code,
    originalCode: caseStudy.solutionCode.code,
    setupCode: setup,
    ...(caseStudy.solutionCode.sqlRun ? { sqlRun: caseStudy.solutionCode.sqlRun } : {}),
  });
}

describe('品类月度分析：上月销售额必须按自然月对齐', () => {
  const columns = ['order_month', 'category', 'revenue', 'month_share_pct', 'rank_in_month', 'prev_month_revenue'];

  it('原始数据：可以直接在 SQLite 沙盒中运行，结果与参考输出一致', async () => {
    const result = await runSolution('sql-case-ecommerce-analysis');
    expect(result.status, result.stderr).toBe('success');
    expect(result.table?.columns).toEqual(columns);
    expect(result.table?.rows).toEqual([
      ['2026-10', '音频', 899, 73.9, 1, null],
      ['2026-10', '外设', 317, 26.1, 2, null],
      ['2026-11', '音频', 899, 57.8, 1, 899],
      ['2026-11', '外设', 398, 25.6, 2, 317],
      ['2026-11', '配件', 258, 16.6, 3, null],
      ['2026-12', '外设', 317, 100, 1, 398],
    ]);
  });

  it('变式：音频 12 月没有已付订单、次年 1 月卖出 700 元，1 月的上月销售额为空', async () => {
    const result = await runSolution('sql-case-ecommerce-analysis', {
      extraSetup: [
        "INSERT INTO orders (id, customer_id, order_date, status, amount) VALUES (111, 4, '2027-01-06', 'paid', 700.00);",
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (111, 3, 1, 700.00);',
      ].join('\n'),
    });
    expect(result.status, result.stderr).toBe('success');
    expect(result.table?.rows.at(-1)).toEqual(['2027-01', '音频', 700, 100, 1, null]);
  });

  it('变式：上个月有记录但销售额为 0 时，上月销售额是 0 而不是空', async () => {
    const result = await runSolution('sql-case-ecommerce-analysis', {
      extraSetup: [
        "INSERT INTO orders (id, customer_id, order_date, status, amount) VALUES (112, 4, '2026-12-15', 'paid', 0);",
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (112, 3, 1, 0);',
        "INSERT INTO orders (id, customer_id, order_date, status, amount) VALUES (113, 4, '2027-01-06', 'paid', 700.00);",
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (113, 3, 1, 700.00);',
      ].join('\n'),
    });
    expect(result.status, result.stderr).toBe('success');
    expect(result.table?.rows.at(-1)).toEqual(['2027-01', '音频', 700, 100, 1, 0]);
  });
});

describe('留存漏斗：单独给出 11 月支付客户的次月再支付率', () => {
  it('分母是 11 月支付客户（3 人），12 月再次支付 1 人，约 33.3%，并写明数据截止日期', async () => {
    const result = await runSolution('sql-case-retention-funnel');
    expect(result.status, result.stderr).toBe('success');
    const cohort = result.results?.find((step) => step.table?.columns.includes('repeat_pct'))?.table;
    expect(cohort?.columns).toEqual(['nov_paid_customers', 'paid_again_in_dec', 'repeat_pct', 'data_through']);
    expect(cohort?.rows).toEqual([[3, 1, 33.3, '2026-12-08']]);
    // 原漏斗中正确的 1/5 与 1/2 保持不变
    expect(result.table?.rows.at(-1)).toEqual([5, '次月留存', 1, 20, 50]);
  });
});

describe('商品评价：只能评价自己在这笔订单里买过的商品', () => {
  const legal =
    "INSERT INTO reviews (id, order_id, product_id, customer_id, rating, content, status, created_at) VALUES (8, 108, 2, 3, 5, '好用', 'pending', '2026-12-09 10:00:00');";
  it('合法评价可以写入，执行计划仍然只走索引', async () => {
    const result = await runSolution('sql-case-schema-tuning');
    expect(result.status, result.stderr).toBe('success');
    // EXPLAIN QUERY PLAN 返回 id / parent / notused / detail 四列，只核对 detail
    const detail = result.table?.columns.indexOf('detail') ?? -1;
    expect(result.table?.rows.map((row) => row[detail])).toEqual([
      'SEARCH reviews USING INDEX idx_reviews_product_status_time (product_id=? AND status=?)',
    ]);
    const withLegal = await runSolution('sql-case-schema-tuning', { append: `${legal}\nSELECT COUNT(*) FROM reviews;` });
    expect(withLegal.status, withLegal.stderr).toBe('success');
    expect(withLegal.table?.rows).toEqual([[8]]);
  });

  it.each([
    ['重复评价同一订单中的同一商品', "(9, 101, 1, 1, 4, '再评一次', 'pending', '2026-12-09 10:00:00')", 'UNIQUE constraint failed'],
    ['评价订单里没有买过的商品', "(9, 102, 1, 2, 4, '没买过', 'pending', '2026-12-09 10:00:00')", 'FOREIGN KEY constraint failed'],
    // 订单 105 属于客户 2，其中的商品 4 还没有评价；客户 1 替它写评价
    ['替别人的订单写评价', "(9, 105, 4, 1, 4, '不是我的订单', 'pending', '2026-12-09 10:00:00')", 'FOREIGN KEY constraint failed'],
  ])('%s 会被拒绝', async (_name, values, expectedError) => {
    const result = await runSolution('sql-case-schema-tuning', {
      append: `INSERT INTO reviews (id, order_id, product_id, customer_id, rating, content, status, created_at) VALUES ${values};`,
    });
    expect(result.status).toBe('error');
    expect(result.stderr).toContain(expectedError);
  });
});

describe('会员积分：先预检，再演示撤销，最后确认提交', () => {
  it('预检 2 条，删除后 4 条，撤销后回到 6 条，最终结果正确', async () => {
    const result = await runSolution('sql-case-member-points');
    expect(result.status, result.stderr).toBe('success');
    const tables = (result.results ?? []).filter((step) => step.table).map((step) => step.table);
    expect(tables[0]?.rows).toHaveLength(2);
    expect(tables[1]?.rows).toEqual([[4]]);
    expect(tables[2]?.rows).toEqual([[6]]);
    expect(result.table?.rows).toEqual([
      ['林小雨', '银卡', 560],
      ['周大海', '普通', 70],
      ['陈晓', '普通', 0],
    ]);
  });
});
