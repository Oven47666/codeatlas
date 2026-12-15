## 示例数据

本模块的所有示例都基于同一张订单表 `orders`。它在 [表、主键与外键](/learn/sql/relational-model) 的基础上做了简化，只保留城市、金额和状态三个业务字段：

| id | city | amount | status |
| --- | --- | --- | --- |
| 1 | 上海 | 120.00 | paid |
| 2 | 北京 | 85.50 | paid |
| 3 | 上海 | 60.00 | cancelled |
| 4 | 深圳 | 230.00 | paid |
| 5 | 北京 | 199.00 | paid |
| 6 | 杭州 | 99.90 | paid |
| 7 | 深圳 | 150.00 | refunded |

建表与插入语句见 [搭建练习环境并加载示例数据](/learn/sql/practice-env) 一节的 `orders.sql`，可以直接在 SQLite、MySQL 或 PostgreSQL 中执行。

## SELECT 与 FROM：选择列

最小的:term[查询]{id=sql-term-query}只需要两个子句：`FROM` 指定从哪张表取数，`SELECT` 指定要哪些列。

```sql
SELECT id, city, amount
FROM orders;
```

| id | city | amount |
| --- | --- | --- |
| 1 | 上海 | 120.00 |
| 2 | 北京 | 85.50 |
| 3 | 上海 | 60.00 |
| 4 | 深圳 | 230.00 |
| 5 | 北京 | 199.00 |
| 6 | 杭州 | 99.90 |
| 7 | 深圳 | 150.00 |

读法：从 `orders` 表里取出 `id`、`city`、`amount` 三列，每一行都要，`status` 列没写就不出现。列名之间用逗号隔开，最后的分号表示这条语句结束。

`SELECT *` 会返回所有列，在命令行里临时查看数据很方便，但不要写进程序或报表：表结构一旦新增列，下游代码拿到的数据结构就悄悄变了，还会多传输用不到的数据。

`SELECT` 中也可以写表达式，并用 `AS` 给结果列起:term[别名]{id=sql-term-alias}：

```sql
SELECT id, amount, amount * 0.9 AS discounted
FROM orders;
```

| id | amount | discounted |
| --- | --- | --- |
| 1 | 120.00 | 108.0 |
| 2 | 85.50 | 76.95 |
| 3 | 60.00 | 54.0 |
| 4 | 230.00 | 207.0 |
| 5 | 199.00 | 179.1 |
| 6 | 99.90 | 89.91 |
| 7 | 150.00 | 135.0 |

`amount * 0.9` 对每一行都算一次九折价，`AS discounted` 给这个新算出来的列起名叫 `discounted`。表里的数据没有任何改变，变的只是这次查询的输出。

## WHERE：过滤行

`WHERE` 后面跟一个条件，只有条件为真的行才会被保留。常用的比较方式如下：

| 写法 | 含义 | 示例 |
| --- | --- | --- |
| `=`、`<>` | 等于、不等于 | `status = 'paid'` |
| `>`、`>=`、`<`、`<=` | 大小比较 | `amount >= 100` |
| `BETWEEN a AND b` | 闭区间，包含两端 | `amount BETWEEN 50 AND 150` |
| `IN (...)` | 属于列表中的任意一个 | `city IN ('上海', '北京')` |
| `LIKE` | 模式匹配，`%` 匹配任意长度，`_` 匹配一个字符 | `city LIKE '上%'` |
| `IS NULL`、`IS NOT NULL` | 判断空值 | `phone IS NULL` |

先用最常用的两种比较各写一条。金额不低于 100 的订单：

```sql
SELECT id, city, amount
FROM orders
WHERE amount >= 100;
```

| id | city | amount |
| --- | --- | --- |
| 1 | 上海 | 120.00 |
| 4 | 深圳 | 230.00 |
| 5 | 北京 | 199.00 |
| 7 | 深圳 | 150.00 |

状态不是 `paid` 的订单（`<>` 读作“不等于”，文本值要用单引号括起来）：

```sql
SELECT id, city, status
FROM orders
WHERE status <> 'paid';
```

| id | city | status |
| --- | --- | --- |
| 3 | 上海 | cancelled |
| 7 | 深圳 | refunded |

表里后四种写法（`BETWEEN`、`IN`、`LIKE`、`IS NULL`）在下一节 [WHERE 条件与运算符](/learn/sql/where-operators) 中逐个配例子讲解，这里先认得它们。

### AND 与 OR 的优先级

`AND` 的优先级高于 `OR`。下面这条查询的本意是“上海或北京、且金额大于 100 的订单”：

```sql
SELECT id, city, amount
FROM orders
WHERE city = '上海' OR city = '北京' AND amount > 100;
```

| id | city | amount |
| --- | --- | --- |
| 1 | 上海 | 120.00 |
| 3 | 上海 | 60.00 |
| 5 | 北京 | 199.00 |

数据库实际理解为 `city = '上海' OR (city = '北京' AND amount > 100)`，于是上海那笔 60 元的订单也被查了出来。混用 `AND` 与 `OR` 时，一律加括号写清楚意图：

```sql
SELECT id, city, amount
FROM orders
WHERE (city = '上海' OR city = '北京')
  AND amount > 100;
```

| id | city | amount |
| --- | --- | --- |
| 1 | 上海 | 120.00 |
| 5 | 北京 | 199.00 |

加上括号后，60 元的 3 号订单不再出现，结果才符合本意。

### NULL 不能用等号比较

`NULL` 表示“未知”，它与任何值比较（包括与另一个 `NULL` 比较）的结果都是未知，而 `WHERE` 只保留结果为真的行。所以 `WHERE phone = NULL` 永远返回空结果，必须写成 `WHERE phone IS NULL`。

## ORDER BY 与 LIMIT：排序与分页

`ORDER BY` 默认升序（`ASC`），降序写 `DESC`；可以按多列排序，前一列相同时才比较后一列：

```sql
SELECT id, city, amount
FROM orders
ORDER BY city, amount DESC;
```

| id | city | amount |
| --- | --- | --- |
| 1 | 上海 | 120.00 |
| 3 | 上海 | 60.00 |
| 5 | 北京 | 199.00 |
| 2 | 北京 | 85.50 |
| 6 | 杭州 | 99.90 |
| 4 | 深圳 | 230.00 |
| 7 | 深圳 | 150.00 |

先按城市排，同一个城市的几行再按金额从高到低排。中文城市名的先后取决于数据库的排序规则：SQLite 按字符编码排，得到上面的顺序；PostgreSQL、MySQL 取决于库的配置，可能按拼音排成北京、杭州、上海、深圳。

`LIMIT n` 只取前 n 行，`LIMIT n OFFSET m` 跳过前 m 行、再取 n 行，是 MySQL、PostgreSQL 与 SQLite 共同支持的分页写法。金额最高的 3 笔订单：

```sql
SELECT id, city, amount
FROM orders
ORDER BY amount DESC
LIMIT 3;
```

| id | city | amount |
| --- | --- | --- |
| 4 | 深圳 | 230.00 |
| 5 | 北京 | 199.00 |
| 7 | 深圳 | 150.00 |

每页 3 条，第 2 页就是跳过前 3 行再取 3 行：

```sql
SELECT id, city, amount
FROM orders
ORDER BY amount DESC
LIMIT 3 OFFSET 3;
```

| id | city | amount |
| --- | --- | --- |
| 1 | 上海 | 120.00 |
| 6 | 杭州 | 99.90 |
| 2 | 北京 | 85.50 |

第 k 页的 `OFFSET` 是 `(k - 1) × 每页条数`。分页时一定要按唯一列排序（金额可能重复时，写成 `ORDER BY amount DESC, id`），否则同一行可能在两页中重复出现。

不同数据库对 `NULL` 的排序位置不一致：

| 数据库 | 升序时 NULL 的位置 | 显式指定 |
| --- | --- | --- |
| PostgreSQL | 排在最后 | 支持 `NULLS FIRST` / `NULLS LAST` |
| MySQL | 排在最前 | 不支持，可用 `ORDER BY col IS NULL, col` 模拟 |
| SQLite | 排在最前 | 3.30.0 起支持 `NULLS FIRST` / `NULLS LAST` |

## 书写顺序与执行顺序

SQL 的书写顺序和数据库的逻辑:term[执行顺序]{id=sql-term-execution-order}并不相同。理解执行顺序，就能解释为什么有些写法会报错：

| 书写顺序 | 子句 | 逻辑执行顺序 | 这一步做了什么 |
| --- | --- | --- | --- |
| 1 | `SELECT` | 3 | 计算输出列与别名 |
| 2 | `FROM` | 1 | 确定数据来源 |
| 3 | `WHERE` | 2 | 逐行过滤 |
| 4 | `ORDER BY` | 4 | 排序，此时别名已经存在 |
| 5 | `LIMIT` | 5 | 截取行数 |

因为 `WHERE` 比 `SELECT` 先执行，所以 `WHERE` 里无法使用 `SELECT` 中定义的别名；而 `ORDER BY` 在 `SELECT` 之后执行，所以可以使用别名。加入分组后，`GROUP BY` 与 `HAVING` 位于 `WHERE` 和 `SELECT` 之间，详见下一节 [GROUP BY 与 HAVING](/learn/sql/group-by)。

:::deep-dive{title="逻辑执行顺序不等于物理执行顺序"}
上表描述的是**逻辑**执行顺序，它决定了每个子句能“看见”哪些名字，例如 `WHERE` 看不见 `SELECT` 中的别名。

数据库真正执行查询时，优化器会在保证结果相同的前提下重新安排物理步骤。例如有 `ORDER BY ... LIMIT 3` 时，优化器可以只维护一个容量为 3 的堆，而不必对全表排序；如果 `amount` 上有索引，甚至可以直接按索引顺序读取前 3 行后停止。用 `EXPLAIN` 查看执行计划，就能看到优化器实际选择的步骤，这部分内容会在全知识轨道的索引与性能模块中展开。

SQLite 允许在 `WHERE` 中引用 `SELECT` 别名，是它对标准的扩展：解析列名时，如果当前表里找不到同名列，就退回去匹配结果列的别名。这种写法换到 PostgreSQL 或 MySQL 就会报错，跨数据库的代码应当避免依赖它。
:::
