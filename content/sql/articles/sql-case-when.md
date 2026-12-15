## 查询里的 `if / elif / else`

在 Python 里我们用 `if / elif / else` 给数据打标签（例如按金额划分大中小单）；把数据拉回 Python 循环处理之前，其实 SQL 原生就自带了一模一样的:term[条件分支表达式]{id=sql-term-case}——**`CASE WHEN ... THEN ... ELSE ... END`**。直接在数据库查询层完成分档、状态码中文化和自定义优先级排序，既省去了传输大量原始行的开销，又能直接配合 [GROUP BY](/learn/sql/group-by) 一次性算出各档位汇总报表。

记住它的身份：`CASE` 是一个**标量表达式**（算出一个值），而不是控制流语句，所以它可以出现在 `SELECT`、`ORDER BY`、`GROUP BY`、`WHERE` 甚至聚合函数 `SUM(...)` 内部，并且结尾**必须写 `END`**。

## 两种语法形态：搜索型 vs 简单型

| 形态 | 语法结构 | 能力范围 | 实战推荐度 |
| --- | --- | --- | --- |
| **搜索型 CASE** | `CASE WHEN 条件1 THEN 结果1 WHEN 条件2 THEN 结果2 ELSE 兜底 END` | 每个 `WHEN` 可写任意布尔表达式（区间比较、`IS NULL`、`AND/OR`、跨多列判断） | **主力推荐**（覆盖 100% 场景） |
| **简单型 CASE** | `CASE 列名 WHEN 值1 THEN 结果1 WHEN 值2 THEN 结果2 ELSE 兜底 END` | 只能把单一列与常量做等值 `=` 比较（**不能写 `WHEN NULL`**！） | 仅限固定枚举码翻译 |

“代码示例”区的 [按金额给订单分档](#snippet-sql-case-level) 演示了搜索型 `CASE`；而 [把状态码翻译成中文](#snippet-sql-case-simple) 则故意展示了**漏写 `ELSE` 的后果**：第 7 号订单状态为 `'refunded'`，没有命中 `'paid'` 和 `'cancelled'`，又没写 `ELSE`，结果直接变成了 `NULL`！

:::warning{title="简单型 CASE 里绝对不能写 WHEN NULL"}
千万别写 `CASE referrer_id WHEN NULL THEN '无推荐人' ... END`！简单型 `CASE` 底层做的是 `referrer_id = NULL` 等值比较，结果永远是 `UNKNOWN`，永远不会命中该分支。涉及空值判断时，要么改用 `COALESCE( col, '默认值' )`，要么使用搜索型写法 `CASE WHEN referrer_id IS NULL THEN '无推荐人' ... END`。
:::

## 短路求值顺序与漏写 `ELSE` 的暗坑

与 Python 的 `elif` 完全一致，`CASE` 严格遵循“**从上到下逐条检查，命中第一个为真的 `WHEN` 立刻返回，绝不再看后续分支**”。这意味着如果把宽泛的条件写在了前面，后面的严格条件就永远成了死代码（对照“代码示例”区 [分档顺序写反导致大额单消失](#snippet-sql-case-order-trap)）：

```sql
-- 正确：从最严阈值（>= 200）往最宽阈值依次排列，且显式补齐 ELSE
SELECT id,
       city,
       amount,
       CASE
           WHEN amount >= 200 THEN '大额（>=200）'
           WHEN amount >= 100 THEN '中额（100~199.99）'
           ELSE '小额（<100）'
       END AS tier
FROM orders
WHERE status = 'paid'
ORDER BY amount DESC;
```

| id | city | amount | tier |
| --- | --- | --- | --- |
| 4 | 深圳 | 230 | 大额（>=200） |
| 5 | 北京 | 199 | 中额（100~199.99） |
| 1 | 上海 | 120 | 中额（100~199.99） |
| 6 | 杭州 | 99.9 | 小额（<100） |
| 2 | 北京 | 85.5 | 小额（<100） |

同时务必确保**同一个 `CASE` 的所有 `THEN` 与 `ELSE` 分支返回相同的数据类型**（例如全部返回文本，或全部返回数值）。如果一个分支返回整数 `0`，另一个分支返回字符串 `'未达标'`，PostgreSQL 会直接报类型不兼容错误拒绝执行。

## 三大实战高频模式

除了在 `SELECT` 里生成派生标签列，`CASE` 在工程中还有三种极其实用的高频组合：

### 1. 自定义业务优先级排序（`ORDER BY CASE`）

按字母排 `status`，`'cancelled'`、`'paid'`、`'refunded'` 的字典序往往和运营想看的紧急程度毫无关系。把 `CASE` 放进 `ORDER BY`（见 [自定义排序：异常订单排在最前](#snippet-sql-case-order-by)），想让哪个状态置顶就映射成最小的数字 `1`，末尾再补上主键 `, id` 保证同状态内部顺序稳定。

### 2. 按分档结果直接分组汇总

在 `SELECT` 里算出的档位，可以直接在分组统计中算出每一档有多少单、贡献了多少营收（学完下一章聚合后可对比 [GROUP BY 与 HAVING](/learn/sql/group-by)）：

```sql
SELECT CASE
           WHEN amount >= 200 THEN '1_大额'
           WHEN amount >= 100 THEN '2_中额'
           ELSE '3_小额'
       END         AS amount_tier,
       COUNT(*)    AS order_cnt,
       SUM(amount) AS tier_amount
FROM orders
WHERE status = 'paid'
GROUP BY CASE
             WHEN amount >= 200 THEN '1_大额'
             WHEN amount >= 100 THEN '2_中额'
             ELSE '3_小额'
         END
ORDER BY amount_tier;
```

| amount_tier | order_cnt | tier_amount |
| --- | --- | --- |
| 1_大额 | 1 | 230 |
| 2_中额 | 2 | 319 |
| 3_小额 | 2 | 185.4 |

注意 `GROUP BY` 中完整重复了 `CASE` 表达式（而不是偷懒写 `GROUP BY amount_tier`），这样在标准 SQL、PostgreSQL、MySQL、SQLite 与 Oracle 中都能 100% 跨库通过。

### 3. 防除零与条件计数铺垫

计算客单价或增长率遇到分母可能为 `0` 时，除了下一节讲的 `NULLIF`，也可以用 `CASE WHEN cnt = 0 THEN 0 ELSE ROUND(total * 1.0 / cnt, 2) END` 安全兜底；而把 `CASE` 塞进 `SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END)`，就能在一行里同时统计全量订单与已支付订单两套口径（进阶专题见全知识路线的 [条件聚合](/learn/sql/conditional-aggregation)）。

:::tip{title="给分档标签加上序号前缀，图表排序不乱套"}
把分档名字起成 `'1_大额'`、`'2_中额'`、`'3_小额'`（或在查询结果中额外输出一列 `tier_order` 序号），导出给 BI 看板或 Excel 数据透视表时，横轴就能天然按业务档位从高到低排列，而不会按汉字拼音乱序排成“大额 → 小额 → 中额”！
:::

:::deep-dive{title="CASE 的惰性求值保证与三方言等价简写函数对照"}
1. **`CASE` 是不是惰性求值的？能不能用来防除零？**
   SQL 标准明确规定 `CASE` 按顺序做短路求值：当 `WHEN denominator = 0 THEN 0` 命中时，数据库**绝对不会再去计算** `ELSE numerator / denominator` 分支，因此不会触发除零异常。与之形成鲜明对比的是某些普通函数（如自定义标量函数），数据库可能会先把所有实参都求值一遍再传入函数，那时除零就已经发生了。所以**用 `CASE` 或标准内置的 `NULLIF(denominator, 0)` 防除零是最可靠的跨库写法**。
2. **各数据库方言里的“条件简写函数”与标准写法对照**：
   在阅读遗留 SQL 或 AI 生成的方言代码时，你常会见到各种非标准条件函数，它们本质上全都是 `CASE` 的语法糖：

   | 非标方言写法 | 所属数据库 | 推荐统一改写的跨库标准 SQL |
   | --- | --- | --- |
   | `IF(cond, a, b)` | MySQL / ClickHouse | `CASE WHEN cond THEN a ELSE b END` |
   | `IIF(cond, a, b)` | SQLite（3.32+）/ SQL Server | `CASE WHEN cond THEN a ELSE b END` |
   | `IFNULL(x, 0)` / `NVL(x, 0)` | MySQL & SQLite / Oracle | `COALESCE(x, 0)` |
   | `DECODE(col, v1, r1, def)` | Oracle | `CASE col WHEN v1 THEN r1 ELSE def END` |

   坚持写标准的 `CASE WHEN ... END` 与 `COALESCE`，你的 SQL 无论在本地 SQLite 沙盒、DuckDB 分析脚本还是生产 PostgreSQL / MySQL 上都能零修改运行。

SQLite 同时支持表中的 `IIF` 与 `IFNULL`，可以亲手验证它们和标准写法结果完全相同：

```sql
-- SQLite 写法：方言简写与标准写法逐列对照
SELECT IIF(230 >= 200, '大额', '普通')                    AS by_iif,
       CASE WHEN 230 >= 200 THEN '大额' ELSE '普通' END   AS by_case,
       IFNULL(NULL, 0)                                   AS by_ifnull,
       COALESCE(NULL, 0)                                 AS by_coalesce;
```

| by_iif | by_case | by_ifnull | by_coalesce |
| --- | --- | --- | --- |
| 大额 | 大额 | 0 | 0 |

`IIF(条件, a, b)` 条件成立取 `a`，否则取 `b`；`IFNULL(x, 0)` 在 `x` 为 `NULL` 时取 `0`。功能和标准写法一样，但换到 PostgreSQL 就会报“函数不存在”，所以只在读别人的代码时认得即可。
:::

## 在实战中练习

1. 先在页面下方的“代码示例”区任选一个 SQL 示例，点右上角的“**编辑试跑**”，为 `orders` 表写一条查询：新增一列 `settlement_amount`——当 `status = 'paid'` 时取正数 `amount`，当 `status = 'refunded'` 时记为负数 `-amount`，其余状态记为 `0`，看看 7 笔订单各自的净结算额；
2. 学完聚合与左连接后，你将直接在核心实战项目 [客户消费画像：识别活跃、沉睡与未转化客户](/projects/sql-case-customer-orders) 中用 `CASE WHEN MAX(o.order_date) >= '2026-11-15' ...` 把全体客户自动划分为“活跃”“沉睡”与“未转化”三层人群！接下来继续学习本阶段最后一节 [常用内置函数：字符串、数值、日期与空值处理](/learn/sql/builtin-functions)。
