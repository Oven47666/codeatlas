## 从“一行一行”到“一个数”

前面学的 `SELECT` 都是输入几行、输出几行：筛选掉一些，加工一下，但每一行还是那一行。业务中更常问的却是**汇总**问题：一共多少单？卖了多少钱？客单价多少？最大的一笔是多少？

**:term[聚合函数]{id=sql-term-aggregate}**把很多行压缩成一个值。SQL 最常用的只有五个：

| 函数 | 作用 | 对 `NULL` 的处理 |
| --- | --- | --- |
| `COUNT(*)` | 行数 | 所有行都算，包括全是 `NULL` 的行 |
| `COUNT(列)` | 这一列**不为 `NULL`** 的行数 | 跳过 `NULL` |
| `SUM(列)` | 总和 | 跳过 `NULL` |
| `AVG(列)` | 平均值 | 跳过 `NULL`，分母也不算它们 |
| `MIN(列)` / `MAX(列)` | 最小值 / 最大值 | 跳过 `NULL` |

本节示例使用单表数据 `orders.sql`（7 笔订单）。

## 五个聚合函数一起用

```sql
SELECT COUNT(*)              AS order_count,
       SUM(amount)           AS total_amount,
       ROUND(AVG(amount), 2) AS avg_amount,
       MIN(amount)           AS min_amount,
       MAX(amount)           AS max_amount
FROM orders;
```

| order_count | total_amount | avg_amount | min_amount | max_amount |
| --- | --- | --- | --- | --- |
| 7 | 944.40 | 134.91 | 60.00 | 230.00 |

没有 `GROUP BY` 时，**整张表（或者 `WHERE` 筛选后剩下的所有行）就是一组**，所以结果只有一行。不过这个结果对业务没有意义：7 笔订单里混着已取消和已退款的。加上 `WHERE status = 'paid'` 再算一次，就是“代码示例”区的 [已支付订单的整体指标](#snippet-sql-agg-overview)：5 笔、734.40 元。

执行顺序是**先 `WHERE` 过滤，再聚合**。统计口径错了，后面算得再准也没用，所以写聚合查询时先想清楚“哪些行应该参与统计”。

## COUNT 的三种写法

`COUNT` 是用得最多、也最容易用错的聚合函数：

| 写法 | 数的是什么 | 回答的问题 |
| --- | --- | --- |
| `COUNT(*)` | 行数 | 一共有多少条记录 |
| `COUNT(列)` | 这一列不为 `NULL` 的行数 | 有多少条记录填写了这一项 |
| `COUNT(DISTINCT 列)` | 这一列不同的值有几种（不含 `NULL`） | 涉及多少个不同的城市、客户 |

为了演示 `NULL` 的影响，先建一张有缺失值的会员表：

```sql
CREATE TABLE members (id INTEGER PRIMARY KEY, city TEXT, phone TEXT);
INSERT INTO members (id, city, phone) VALUES
    (1, '上海', '138****0001'),
    (2, '北京', NULL),
    (3, '上海', '139****0003'),
    (4, NULL,   NULL);

SELECT COUNT(*)             AS members,
       COUNT(phone)         AS with_phone,
       COUNT(city)          AS with_city,
       COUNT(DISTINCT city) AS cities
FROM members;
```

| members | with_phone | with_city | cities |
| --- | --- | --- | --- |
| 4 | 2 | 3 | 2 |

4 位会员中，2 位留了手机号，3 位填了城市，城市只有上海和北京 2 种。“有多少会员”和“有多少会员留了手机号”是两个不同的问题，对应的写法也不同。`COUNT(1)` 和 `COUNT(*)` 的结果完全一样，在主流数据库中性能也没有差别。

## 聚合函数与 NULL：先想清楚统计口径

除了 `COUNT(*)`，所有聚合函数都会**跳过 `NULL`**。这在大多数时候是你想要的，但算平均值时要格外小心：

```sql
CREATE TABLE ratings (product TEXT, stars INTEGER);
INSERT INTO ratings (product, stars) VALUES
    ('键盘', 5), ('键盘', 4), ('键盘', NULL), ('键盘', 3);

SELECT AVG(stars)                  AS avg_rated,
       AVG(COALESCE(stars, 0))     AS avg_null_as_zero,
       SUM(stars) * 1.0 / COUNT(*) AS sum_over_all
FROM ratings;
```

| avg_rated | avg_null_as_zero | sum_over_all |
| --- | --- | --- |
| 4.0 | 3.0 | 3.0 |

同样是“平均星级”，结果可以是 4 也可以是 3：

- `AVG(stars)` 只算打了分的 3 条评价，(5 + 4 + 3) / 3 = 4；
- 后两种写法把没打分的那条当作 0 分，(5 + 4 + 3 + 0) / 4 = 3。

哪个对？取决于业务口径：“买家给的平均分”应该是 4；“没打分视为差评”的口径下才是 3。SQL 不会替你做这个决定，**写聚合之前先确认缺失值算不算、怎么算**。“代码示例”区的 [聚合函数如何对待 NULL](#snippet-sql-agg-null) 是同样的问题在问卷数据上的例子。

## 空结果集：SUM 返回 NULL 而不是 0

没有任何行满足条件时，聚合函数的结果是什么？

```sql
SELECT COUNT(*)                 AS order_count,
       SUM(amount)              AS total_amount,
       MAX(amount)              AS max_amount,
       COALESCE(SUM(amount), 0) AS total_or_zero
FROM orders
WHERE city = '广州';
```

| order_count | total_amount | max_amount | total_or_zero |
| --- | --- | --- | --- |
| 0 | NULL | NULL | 0 |

`COUNT` 返回 0，`SUM`、`MAX` 却返回 `NULL`：没有任何值可以加，总和就是“未知”。这在报表中会引发连锁反应，“今日销售额 + 昨日销售额”中只要一天没有订单，结果就变成 `NULL`。凡是可能遇到空结果的求和，都套上 `COALESCE(SUM(...), 0)`（见“代码示例”区的 [空结果集上的聚合](#snippet-sql-agg-empty)）。

## 聚合函数不能写在 WHERE 里

想找出“金额高于平均值的订单”，很自然会写成这样：

```sql
SELECT id, amount
FROM orders
WHERE amount > AVG(amount);
```

```text
错误：misuse of aggregate function AVG()
```

原因还是执行顺序：`WHERE` 是在聚合**之前**逐行判断的，判断第一行时，平均值还没有算出来。解决办法是把平均值放进一个**:term[子查询]{id=sql-term-subquery}**，让它先单独算好：

```sql
SELECT id, city, amount
FROM orders
WHERE amount > (SELECT AVG(amount) FROM orders)
ORDER BY id;
```

| id | city | amount |
| --- | --- | --- |
| 4 | 深圳 | 230.00 |
| 5 | 北京 | 199.00 |
| 7 | 深圳 | 150.00 |

括号里的 `SELECT AVG(amount) FROM orders` 先算出 134.91，外层查询再拿每一行和它比较。子查询的更多用法见 [子查询](/learn/sql/subqueries)。

:::warning{title="聚合函数旁边不能随便放普通列"}
`SELECT city, SUM(amount) FROM orders` 想表达什么？`SUM` 把 7 行压成了一行，而 `city` 有 4 种不同的值，放哪一个都说不通。PostgreSQL 会直接报错，要求 `city` 出现在 `GROUP BY` 中；MySQL 在默认的 `ONLY_FULL_GROUP_BY` 模式下同样报错；**SQLite 却不报错，而是随便挑一行的城市返回**，看起来像是有意义的结果，其实毫无意义。想要“每个城市的总额”，需要下一节的 [GROUP BY](/learn/sql/group-by)。
:::

:::tip{title="核对 AI 写的统计 SQL：先算总数"}
拿到 AI 生成的报表 SQL，先用不带任何分组的 `COUNT(*)` 和 `SUM(amount)` 算出总行数和总金额，再检查报表各项加起来是否等于这个总数。多了说明有重复计算，少了说明有数据被过滤掉了。这个“总数对账”的习惯，在后面学到多表连接时尤其重要。
:::

:::deep-dive{title="聚合是怎么算出来的"}
数据库执行聚合时，为每个聚合函数准备一个小小的**累加器**，然后把行逐一“喂”进去：

| 函数 | 累加器保存的状态 | 每来一行做什么 | 最后输出 |
| --- | --- | --- | --- |
| `COUNT(*)` | 计数 | 加 1 | 计数 |
| `SUM(x)` | 当前总和 | `x` 不为 `NULL` 就加上 | 总和；一个值都没加过时输出 `NULL` |
| `AVG(x)` | 总和与个数 | 两者都更新 | 总和 ÷ 个数 |
| `MAX(x)` | 当前最大值 | 比较并更新 | 最大值 |
| `COUNT(DISTINCT x)` | 已经见过的值的集合 | 没见过就放进集合 | 集合大小 |

前几种只需要扫描一遍数据、占用固定大小的内存；`COUNT(DISTINCT ...)` 要记住所有出现过的值，数据量很大时开销明显更高，大数据系统里常用近似算法（如 HyperLogLog）来估算。这张表也解释了“空结果集上 `SUM` 是 `NULL`”：累加器从来没有加过任何值，它不知道总和是多少。

结果的类型也值得留意：PostgreSQL 中对整数列求 `AVG` 得到的是精确的 `NUMERIC`，对 `NUMERIC` 列求 `SUM` 结果也是 `NUMERIC`，不会有浮点误差；SQLite 的 `AVG` 总是返回浮点数。对金额做聚合时，这正是列类型要选 `NUMERIC` 的又一个理由。
:::

## 在实战中练习

1. 统计已支付订单的总数、总金额和客单价（保留两位小数），再统计全部订单的同样指标，对比两组数字的差异来自哪些订单。
2. 统计有多少个城市出现过**已取消或已退款**的订单。
3. 找出金额低于已支付订单平均金额的**已支付**订单（提示：子查询里也要加上状态条件）。

下一节 [GROUP BY 与 HAVING](/learn/sql/group-by) 会把“整张表算一个数”升级为“每个城市各算一个数”，学完就可以做本阶段的综合实战 [城市销售日报](/projects/sql-case-city-sales)。
