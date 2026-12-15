## 从“一个总数”到“每组一个数”

上一节的 [聚合函数](/learn/sql/aggregate-functions) 把整张表汇总成一行：全部订单的总金额、平均金额。业务上更常见的问题是“**每个**城市卖了多少”“**每种**状态有多少单”，这就需要先把行分成若干组，再对每一组分别聚合。

本节继续使用 [单表查询](/learn/sql/select-basics) 中的订单表 `orders`（7 行）。按城市:term[分组]{id=sql-term-group-by}时，数据库实际做的事情如下：

| city | 组内的订单（id：金额） | COUNT(*) | SUM(amount) |
| --- | --- | --- | --- |
| 上海 | 1：120.00，3：60.00 | 2 | 180.00 |
| 北京 | 2：85.50，5：199.00 | 2 | 284.50 |
| 深圳 | 4：230.00，7：150.00 | 2 | 380.00 |
| 杭州 | 6：99.90 | 1 | 99.90 |

对应的 SQL：

```sql
SELECT city,
       COUNT(*)              AS order_count,
       SUM(amount)           AS total_amount,
       ROUND(AVG(amount), 2) AS avg_amount
FROM orders
GROUP BY city
ORDER BY total_amount DESC;
```

| city | order_count | total_amount | avg_amount |
| --- | --- | --- | --- |
| 深圳 | 2 | 380.00 | 190.00 |
| 北京 | 2 | 284.50 | 142.25 |
| 上海 | 2 | 180.00 | 90.00 |
| 杭州 | 1 | 99.90 | 99.90 |

`GROUP BY city` 把 `city` 相同的行归为一组，**每一组在结果中只占一行**。7 行订单分成 4 组，结果就是 4 行。

## SELECT 中能写什么

分组之后，结果中的每一行代表的是“一组订单”，不再是某一笔订单。因此 `SELECT` 中只能出现三类内容：

| 可以写 | 例子 | 原因 |
| --- | --- | --- |
| 分组列 | `city` | 同一组内的值都相同，取哪一行都一样 |
| 聚合函数 | `COUNT(*)`、`SUM(amount)`、`MAX(status)` | 把组内的多个值汇总成一个值 |
| 由以上两者与常量组成的表达式 | `SUM(amount) / COUNT(*)`、`'城市：' \|\| city` | 结果仍然是每组一个值 |

本节“常见坑”中的第一条，就是在 `SELECT` 中写了既没有分组、也没有聚合的列，例如 `SELECT city, status, COUNT(*) ... GROUP BY city`。一个城市有好几种状态，数据库无法决定显示哪一个，各数据库的处理方式不同：

| 数据库 | 行为 |
| --- | --- |
| PostgreSQL | 报错：`column "orders.status" must appear in the GROUP BY clause or be used in an aggregate function` |
| MySQL 5.7 及以上（默认开启 `ONLY_FULL_GROUP_BY`） | 报错 |
| MySQL 关闭 `ONLY_FULL_GROUP_BY` 后 | 不报错，返回组内**任意一行**的值 |
| SQLite | 不报错，返回组内某一行的值 |

“不报错”比“报错”更危险：查询看起来正常，结果却取决于数据在磁盘上的存放顺序。写分组查询时，按 PostgreSQL 的严格规则来写，就能在所有数据库中得到确定的结果。

### 按多列分组

`GROUP BY` 后面可以写多列，**所有分组列的值都相同**的行才会归为同一组：

```sql
SELECT city,
       status,
       COUNT(*)    AS order_count,
       SUM(amount) AS total_amount
FROM orders
GROUP BY city, status
ORDER BY total_amount DESC;
```

| city | status | order_count | total_amount |
| --- | --- | --- | --- |
| 北京 | paid | 2 | 284.50 |
| 深圳 | paid | 1 | 230.00 |
| 深圳 | refunded | 1 | 150.00 |
| 上海 | paid | 1 | 120.00 |
| 杭州 | paid | 1 | 99.90 |
| 上海 | cancelled | 1 | 60.00 |

上海和深圳各自拆成了两组。分组列的书写顺序不影响分组结果，只影响阅读习惯，一般把粒度更粗的维度写在前面。

### 按表达式分组

分组的依据不一定是现成的列，也可以是一个表达式。例如按金额区间统计订单分布：

```sql
SELECT CASE
           WHEN amount >= 150 THEN '大额'
           WHEN amount >= 100 THEN '中额'
           ELSE '小额'
       END         AS amount_level,
       COUNT(*)    AS order_count,
       MIN(amount) AS min_amount
FROM orders
GROUP BY amount_level
ORDER BY min_amount;
```

| amount_level | order_count | min_amount |
| --- | --- | --- |
| 小额 | 3 | 60.00 |
| 中额 | 1 | 120.00 |
| 大额 | 3 | 150.00 |

PostgreSQL、MySQL 与 SQLite 都允许在 `GROUP BY` 中直接引用 `SELECT` 中的别名；SQL Server 不允许，需要把完整的 `CASE` 表达式在 `GROUP BY` 中再写一遍。把 `CASE` 放进:term[聚合函数]{id=sql-term-aggregate}内部，还可以把多个分组条件“横向”展开成多列，见 [条件聚合](/learn/sql/conditional-aggregation)。

## WHERE 与 HAVING

加入分组后，查询的逻辑执行顺序如下：

| 逻辑顺序 | 子句 | 作用对象 |
| --- | --- | --- |
| 1 | `FROM` | 确定数据来源 |
| 2 | `WHERE` | 逐**行**过滤 |
| 3 | `GROUP BY` | 把剩下的行分组 |
| 4 | `HAVING` | 逐**组**过滤 |
| 5 | `SELECT` | 计算输出列，包括聚合结果 |
| 6 | `ORDER BY` | 排序 |
| 7 | `LIMIT` | 截取行数 |

`WHERE` 执行时还没有分组，自然算不出“每组的总和”，所以 `WHERE SUM(amount) >= 150` 会报错；对聚合结果的筛选只能写在 `HAVING` 中。“代码示例”区的 [筛选聚合结果](#snippet-sql-where-vs-having) 对比了两种写法。

一条查询中经常同时需要两者，例如“只看已支付订单，找出客单价超过 100 元的城市”：

```sql
SELECT city,
       COUNT(*)              AS paid_orders,
       ROUND(AVG(amount), 2) AS avg_amount
FROM orders
WHERE status = 'paid'
GROUP BY city
HAVING AVG(amount) > 100
ORDER BY avg_amount DESC;
```

| city | paid_orders | avg_amount |
| --- | --- | --- |
| 深圳 | 1 | 230.00 |
| 北京 | 2 | 142.25 |
| 上海 | 1 | 120.00 |

`WHERE` 先去掉了已取消、已退款的订单，深圳只剩 230 元那一笔；`HAVING` 再去掉客单价 99.90 元的杭州。两个条件交换位置都会出错：状态条件放进 `HAVING` 会报错（`status` 不是分组列），平均值条件放进 `WHERE` 也会报错。

| 对比项 | WHERE | HAVING |
| --- | --- | --- |
| 执行时机 | 分组之前 | 分组之后 |
| 过滤对象 | 行 | 组 |
| 能否使用聚合函数 | 不能 | 能 |
| 能否引用 `SELECT` 别名 | 标准 SQL 不能 | PostgreSQL 不能；MySQL 与 SQLite 可以 |

:::tip{title="能写在 WHERE 的条件，不要写在 HAVING"}
`HAVING city <> '杭州'` 也能得到正确结果，但数据库要先把杭州的订单全部分组、聚合，最后再丢掉这一组。写在 `WHERE` 中，这些行一开始就不参与分组。数据量大时差别非常明显。
:::

## 分组遇到 NULL

`NULL` 在分组时有两条规则：

1. 分组列的值为 `NULL` 的行，**全部归为同一组**。这和 `WHERE col = NULL` 永远不成立不同，分组时所有 `NULL` 被视为“相同”。
2. 聚合函数（`COUNT(*)` 除外）**忽略** `NULL`：`COUNT(列)` 只数非空值，`AVG(列)` 只对非空值求平均。

下面用一张临时的用户反馈表演示，其中有的反馈没有渠道，有的没有评分：

```sql
CREATE TABLE feedback (
    id      INTEGER PRIMARY KEY,
    channel VARCHAR(20),
    score   INTEGER
);

INSERT INTO feedback (id, channel, score) VALUES
    (1, 'app', 5), (2, 'web', 4), (3, NULL, 3), (4, 'app', NULL), (5, NULL, 2);

SELECT channel,
       COUNT(*)             AS total,
       COUNT(score)         AS scored,
       ROUND(AVG(score), 2) AS avg_score
FROM feedback
GROUP BY channel
ORDER BY avg_score;
```

| channel | total | scored | avg_score |
| --- | --- | --- | --- |
| NULL | 2 | 2 | 2.50 |
| web | 1 | 1 | 4.00 |
| app | 2 | 1 | 5.00 |

两条没有渠道的反馈合成了一组。`app` 组有两条反馈，但只有一条有评分，所以 `COUNT(score)` 是 1，平均分是 5 而不是 2.5：没有评分的反馈不参与平均。如果业务上“没评分”应该算 0 分，要写成 `AVG(COALESCE(score, 0))`。

:::deep-dive{title="数据库如何执行 GROUP BY"}
**两种分组算法。** 数据库执行分组时，通常在两种策略中选择一种：

| 策略 | 做法 | 内存 | 输出顺序 |
| --- | --- | --- | --- |
| 排序分组 | 先按分组列排序，相同的值就排在一起，顺序扫描一遍即可逐组聚合 | 排序可能需要大量内存或临时文件 | 按分组列有序 |
| 哈希分组 | 用分组列的值作为哈希表的键，每读一行就更新对应组的累计值 | 与组的数量成正比 | 无序 |

PostgreSQL 的执行计划中分别显示为 `GroupAggregate` 与 `HashAggregate`。正因为可能采用哈希分组，**分组结果的顺序是没有保证的**。MySQL 5.7 及更早的版本会对 `GROUP BY` 的结果隐式排序，MySQL 8.0 取消了这一行为，依赖旧行为的代码升级后顺序就乱了。需要顺序时，一定要显式写 `ORDER BY`。

**索引可以省去排序。** 如果分组列上有索引，数据库可以按索引顺序读取数据，相同的值天然相邻，直接逐组聚合，不再需要排序或哈希表。在 SQLite 中对比一下执行计划：

```sql
EXPLAIN QUERY PLAN
SELECT city, COUNT(*) FROM orders GROUP BY city;
```

| detail |
| --- |
| SCAN orders |
| USE TEMP B-TREE FOR GROUP BY |

```sql
CREATE INDEX idx_orders_city ON orders (city);

EXPLAIN QUERY PLAN
SELECT city, COUNT(*) FROM orders GROUP BY city;
```

| detail |
| --- |
| SCAN orders USING COVERING INDEX idx_orders_city |

第一个计划需要建一棵临时 B 树来完成分组；建索引之后，直接按索引顺序扫描即可，而且查询只用到了 `city` 列，索引本身就包含了全部所需数据（覆盖索引），连表都不用回。执行计划的读法见 [EXPLAIN](/learn/sql/explain)。

**函数依赖。** 严格规则也有一个例外：如果按某张表的**主键**分组，这张表的其他列在组内必然只有一个值。PostgreSQL 9.1 起与 MySQL 5.7 起都能识别这种“函数依赖”，允许 `GROUP BY c.id` 之后直接 `SELECT c.name`。为了兼容 SQL Server 等不做这种推断的数据库，本课程的示例仍然把 `c.name` 一并写进 `GROUP BY`，例如 `GROUP BY c.id, c.name`。

**SQLite 的“裸列”。** SQLite 允许 `SELECT` 中出现未分组、未聚合的列，并做了一个特殊约定：查询中只有一个 `MIN()` 或 `MAX()` 时，裸列的值取自最小值或最大值所在的那一行。这是 SQLite 独有的行为，换到 PostgreSQL 会直接报错；需要“每组金额最高的那一行”这类结果时，应当使用 [窗口函数](/learn/sql/window-functions)。
:::

## 在实战中练习

实战案例 [城市销售日报：分组统计与筛选](/projects/sql-case-city-sales) 正好用到本节的全部要点：先用 `WHERE` 只保留已支付订单，按城市 `GROUP BY` 后计算订单数、销售额与客单价，再用 `HAVING` 去掉销售额不足 150 元的城市，最后按销售额排序。
