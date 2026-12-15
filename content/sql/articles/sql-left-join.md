## INNER JOIN 丢掉了什么

用上一节的 [INNER JOIN](/learn/sql/inner-join) 统计每位客户的已支付订单数：

```sql
SELECT c.name,
       COUNT(o.id) AS paid_orders
FROM customers AS c
JOIN orders AS o
  ON o.customer_id = c.id
 AND o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY c.id;
```

| name | paid_orders |
| --- | --- |
| 张三 | 3 |
| 李四 | 3 |
| 王五 | 1 |
| 赵六 | 1 |

示例库里有 5 位客户，结果只有 4 行：孙七从未下单，在订单表中找不到匹配的行，内连接就把这位客户整个丢掉了。如果这是一份“客户消费报表”，运营同事看到的会是“所有客户都买过东西”，恰恰漏掉了最需要关注的未转化客户。

“统计每一个 X”的需求，几乎都需要保留没有匹配的行，这就是 :term[LEFT JOIN]{id=sql-term-left-join} 的用途。

## LEFT JOIN 的规则

`A LEFT JOIN B ON 条件` 的结果分两部分：

1. A 中能匹配上的行，与 INNER JOIN 完全相同；
2. A 中**一行都匹配不上**的行，也保留一行，B 的所有列填为 `NULL`。

所以左表的每一行至少出现一次。下面列出每位客户 11 月的订单：

```sql
SELECT c.id     AS customer_id,
       c.name,
       o.id     AS order_id,
       o.amount
FROM customers AS c
LEFT JOIN orders AS o
       ON o.customer_id = c.id
      AND o.order_date BETWEEN '2026-11-01' AND '2026-11-30'
ORDER BY c.id;
```

| customer_id | name | order_id | amount |
| --- | --- | --- | --- |
| 1 | 张三 | 107 | 129.00 |
| 2 | 李四 | 105 | 328.00 |
| 3 | 王五 | 104 | 199.00 |
| 4 | 赵六 | 106 | 1098.00 |
| 5 | 孙七 | NULL | NULL |

孙七在 11 月没有订单，`order_id` 和 `amount` 都是 `NULL`。“代码示例”区的 [每位客户的已支付订单数](#snippet-sql-left-join-count) 把开头那条查询改成了 LEFT JOIN，孙七以 0 单出现在结果中。

### 其他外连接

| 连接类型 | 保留哪些行 | 支持情况 |
| --- | --- | --- |
| `INNER JOIN` | 两边都能匹配的行 | 所有数据库 |
| `LEFT JOIN` | 左表全部，加上右表能匹配的行 | 所有数据库 |
| `RIGHT JOIN` | 右表全部，加上左表能匹配的行 | 所有数据库；SQLite 从 3.39.0 起支持 |
| `FULL OUTER JOIN` | 两边全部 | PostgreSQL、SQLite 3.39.0 起；MySQL 不支持，可用 `LEFT JOIN` 与 `RIGHT JOIN` 的结果 `UNION` 模拟 |

`B RIGHT JOIN A` 与 `A LEFT JOIN B` 等价。把上面“每位客户 11 月的订单”改写成 `RIGHT JOIN`：订单表写在左边，客户表写在右边，保留的是右边的全部客户，结果和 `LEFT JOIN` 版本一模一样：

```sql
SELECT c.id     AS customer_id,
       c.name,
       o.id     AS order_id,
       o.amount
FROM orders AS o
RIGHT JOIN customers AS c
        ON o.customer_id = c.id
       AND o.order_date BETWEEN '2026-11-01' AND '2026-11-30'
ORDER BY c.id;
```

| customer_id | name | order_id | amount |
| --- | --- | --- | --- |
| 1 | 张三 | 107 | 129.00 |
| 2 | 李四 | 105 | 328.00 |
| 3 | 王五 | 104 | 199.00 |
| 4 | 赵六 | 106 | 1098.00 |
| 5 | 孙七 | NULL | NULL |

`FULL OUTER JOIN` 两边都保留，适合“两份名单互相对账”。示例库里每笔订单都有客户，看不出效果，下面临时建两张小表：各城市的销售目标和实际销售额，两边的城市并不完全相同：

```sql
CREATE TABLE targets (city VARCHAR(20) PRIMARY KEY, target NUMERIC(10, 2) NOT NULL);
CREATE TABLE sales   (city VARCHAR(20) PRIMARY KEY, actual NUMERIC(10, 2) NOT NULL);

INSERT INTO targets (city, target) VALUES ('上海', 500), ('北京', 800), ('杭州', 300);
INSERT INTO sales   (city, actual) VALUES ('上海', 620), ('北京', 750), ('深圳', 400);

SELECT t.city AS target_city,
       t.target,
       s.city AS sales_city,
       s.actual
FROM targets AS t
FULL OUTER JOIN sales AS s
  ON s.city = t.city
ORDER BY COALESCE(t.city, s.city);
```

| target_city | target | sales_city | actual |
| --- | --- | --- | --- |
| 上海 | 500 | 上海 | 620 |
| 北京 | 800 | 北京 | 750 |
| 杭州 | 300 | NULL | NULL |
| NULL | NULL | 深圳 | 400 |

前两行两边都有；杭州定了目标却没有销售（右边为 `NULL`）；深圳有销售却没定目标（左边为 `NULL`）。换成 `LEFT JOIN` 会丢掉深圳，换成 `RIGHT JOIN` 会丢掉杭州，`INNER JOIN` 两个都丢。`ORDER BY COALESCE(t.city, s.city)` 取两边中不为空的那个城市名来排序。

实际项目中约定只用 `LEFT JOIN`（两边都要保留时才用 `FULL OUTER JOIN`），并把“每一行都要保留”的表写在最左边，读查询时从左到右就能看出主体是什么。

## 条件写在 ON 还是 WHERE

这是 LEFT JOIN 最容易出错的地方，也是本节“关键要点”所说的内容。两个位置的作用完全不同：

| 条件写在 | 何时生效 | 左表没有匹配的行 |
| --- | --- | --- |
| `ON` | 连接**过程中**，决定右表哪些行参与匹配 | 照样保留，右表各列为 `NULL` |
| `WHERE` | 连接**完成后**，对整个结果逐行过滤 | 右表各列为 `NULL`，`o.status = 'paid'` 的结果是未知，这一行被过滤掉 |

“代码示例”区的 [列出所有客户及其 12 月的已支付订单](#snippet-sql-left-join-where-trap) 对比了两种写法：把右表的条件写进 `WHERE` 后，没有 12 月订单的 3 位客户全部消失，LEFT JOIN 悄悄变成了 INNER JOIN。

反过来，对**左表**的筛选条件要写在 `WHERE` 中。写进 `ON` 并不会过滤左表，只会让不满足条件的左表行“匹配不到任何订单”：

```sql
SELECT c.name,
       c.city,
       COUNT(o.id) AS order_count
FROM customers AS c
LEFT JOIN orders AS o
       ON o.customer_id = c.id
      AND c.city = '上海'
GROUP BY c.id, c.name, c.city
ORDER BY c.id;
```

| name | city | order_count |
| --- | --- | --- |
| 张三 | 上海 | 3 |
| 李四 | 北京 | 0 |
| 王五 | 上海 | 2 |
| 赵六 | 深圳 | 0 |
| 孙七 | 杭州 | 0 |

本意是“只看上海客户”，结果 5 位客户都在，非上海客户的订单数全部变成了 0，这比直接报错更难发现。正确的写法是 `ON o.customer_id = c.id` 加 `WHERE c.city = '上海'`。

:::warning{title="右表的条件写在 ON，左表的条件写在 WHERE"}
LEFT JOIN 中，对右表（被补 `NULL` 的一方）的筛选写进 `WHERE`，会把没有匹配的行过滤掉，外连接退化为内连接；对左表的筛选写进 `ON`，又过滤不掉任何左表行。唯一有意在 `WHERE` 中判断右表列的情况，是反连接中的 `WHERE 右表主键 IS NULL`。
:::

## 统计时的两个细节

### COUNT(*) 与 COUNT(右表列)

没有匹配的左表行仍然占一行，只是右表的列都是 `NULL`。`COUNT(*)` 数的是行数，会把这一行算成 1；`COUNT(o.id)` 只数非空值，才是真正的订单数：

```sql
SELECT c.name,
       COUNT(*)    AS count_star,
       COUNT(o.id) AS count_order_id
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;
```

| name | count_star | count_order_id |
| --- | --- | --- |
| 张三 | 3 | 3 |
| 李四 | 3 | 3 |
| 王五 | 2 | 2 |
| 赵六 | 2 | 2 |
| 孙七 | 1 | 0 |

### SUM 的结果可能是 NULL

孙七没有任何订单，`SUM(o.amount)` 是对零个值求和，结果是 `NULL` 而不是 0。报表中需要显示 0 时，用 `COALESCE(SUM(o.amount), 0)` 把 `NULL` 换成 0。

## 反连接：找出“没有”的数据

“从未下单的客户”“没有被购买过的商品”“没有分配负责人的工单”，这类“找出不存在对应记录的行”的查询叫做**反连接**（anti join）。常见写法有三种：

| 写法 | 例子 | 评价 |
| --- | --- | --- |
| `LEFT JOIN ... WHERE 右表主键 IS NULL` | 见“代码示例”区 [找出从未下单的客户](#snippet-sql-anti-join) | 推荐；判断时要用右表的主键或 `NOT NULL` 列 |
| `NOT EXISTS (子查询)` | 同上，切换到 NOT EXISTS 标签页 | 推荐，语义最直接 |
| `NOT IN (子查询)` | `WHERE c.id NOT IN (SELECT ...)` | 子查询结果中只要有一个 `NULL`，就一行都查不出来 |

`NOT IN` 的陷阱在示例库中就能遇到。想找出“从未推荐过别人的客户”，`referrer_id` 记录的是推荐人，其中有 `NULL`（张三和孙七没有推荐人）：

```sql
SELECT c.name
FROM customers AS c
WHERE c.id NOT IN (SELECT r.referrer_id FROM customers AS r);
```

```text
(0 行)
```

结果是空的。子查询返回的是 `(NULL, 1, 1, 2, NULL)`，以王五为例，`3 NOT IN (NULL, 1, 1, 2, NULL)` 等价于 `3 <> NULL AND 3 <> 1 AND 3 <> 1 AND 3 <> 2 AND 3 <> NULL`，其中 `3 <> NULL` 的结果是“未知”，整个条件就不可能为真。改用 `NOT EXISTS`：

```sql
SELECT c.name
FROM customers AS c
WHERE NOT EXISTS (
    SELECT 1
    FROM customers AS r
    WHERE r.referrer_id = c.id
)
ORDER BY c.id;
```

| name |
| --- |
| 王五 |
| 赵六 |
| 孙七 |

`NOT EXISTS` 只关心“有没有满足条件的行”，不受 `NULL` 影响。如果一定要用 `NOT IN`，必须在子查询中加上 `WHERE r.referrer_id IS NOT NULL`。

:::deep-dive{title="三值逻辑：为什么 NULL 会让条件“消失”"}
SQL 的条件表达式有三种结果：真（TRUE）、假（FALSE）和**未知**（UNKNOWN）。任何值与 `NULL` 做 `=`、`<>`、`>` 等比较，结果都是未知；`WHERE`、`ON` 与 `HAVING` 只保留结果为**真**的行，未知和假一样被丢弃。

| A | B | A AND B | A OR B |
| --- | --- | --- | --- |
| 真 | 未知 | 未知 | 真 |
| 假 | 未知 | 假 | 未知 |
| 未知 | 未知 | 未知 | 未知 |

`NOT 未知` 仍然是未知。本节遇到的几个现象都可以用这张表解释：

- **WHERE 陷阱**：没有匹配的客户，`o.status` 为 `NULL`，`o.status = 'paid'` 为未知，行被过滤掉。
- **NOT IN 陷阱**：`x NOT IN (列表)` 展开为一串 `x <> 元素` 的 `AND`。只要列表中有 `NULL`，结果最好也只是未知，不可能为真。
- **IS NULL 例外**：`IS NULL`、`IS NOT NULL` 只返回真或假，从不返回未知，所以反连接用 `WHERE o.id IS NULL` 判断“没有匹配”。

**优化器会把这种 LEFT JOIN 改写成 INNER JOIN。** 如果 `WHERE` 中有一个条件在右表列为 `NULL` 时不可能为真（例如 `o.status = 'paid'`），补出来的 `NULL` 行反正都会被过滤掉，PostgreSQL 与 MySQL 的优化器会直接把这个 LEFT JOIN 当作 INNER JOIN 执行，执行计划中看不到外连接。这从另一个角度说明了 WHERE 陷阱：数据库认为你要的就是内连接。

**反连接在执行计划中的样子。** `NOT EXISTS` 与 `LEFT JOIN ... WHERE 右表主键 IS NULL` 语义相同，PostgreSQL 会把两者都规划成 `Anti Join`：在右表中找到第一行匹配就停止，不需要真正生成连接结果。`NOT IN` 因为要遵守上面的 `NULL` 语义，通常无法做这种转换，在大表上也更慢。这是推荐前两种写法的另一个原因，执行计划的读法见 [EXPLAIN](/learn/sql/explain)。
:::

## 在实战中练习

实战案例 [客户消费画像：识别活跃、沉睡与未转化客户](/projects/sql-case-customer-orders) 是本节的综合练习：以 `customers` 为左表 `LEFT JOIN` 订单，把“已支付”的条件写进 `ON`，用 `COUNT(o.id)` 与 `COALESCE(SUM(o.amount), 0)` 让未转化客户显示为 0，再用 `CASE` 根据最近一次支付日期划分客户状态。
