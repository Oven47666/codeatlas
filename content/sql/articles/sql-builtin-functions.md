## 函数在查询里做什么

到目前为止，`SELECT` 取出的都是列里原样的值。实际工作中常常需要先加工一下再输出：状态转成大写、金额打八八折后保留一位小数、日期截取到月份、空值换成“未填写”。这些加工由:term[内置函数]{id=sql-term-function}完成。

本节的函数都是**逐行**计算的：每一行输入，得到这一行的一个结果。下一章的 [聚合函数](/learn/sql/aggregate-functions)（`SUM`、`COUNT` 等）则是把很多行汇总成一个值，两者不要混淆。

| 类别 | 常用函数 | 跨数据库的一致程度 |
| --- | --- | --- |
| 字符串 | `UPPER`、`LOWER`、`LENGTH`、`TRIM`、`SUBSTR`、`REPLACE`、拼接 | 大部分一致，**拼接和长度有坑** |
| 数值 | `ROUND`、`CEIL`、`FLOOR`、`ABS` | 基本一致 |
| 日期 | 今天、加减天数、截取月份、相差天数 | **差异最大**，每个数据库各有一套 |
| 空值 | `COALESCE`、`NULLIF` | 完全一致 |
| 类型转换 | `CAST(值 AS 类型)` | 写法一致，**转换规则不一致** |

本节示例使用单表数据 `orders.sql`。

## 字符串函数

```sql
SELECT id,
       city,
       UPPER(status)                        AS status_upper,
       LENGTH(city)                         AS city_len,
       SUBSTR(status, 1, 3)                 AS status_short,
       REPLACE(status, 'paid', '已支付')    AS status_cn,
       city || '-' || id                    AS order_code
FROM orders
WHERE id IN (1, 3)
ORDER BY id;
```

| id | city | status_upper | city_len | status_short | status_cn | order_code |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 上海 | PAID | 2 | pai | 已支付 | 上海-1 |
| 3 | 上海 | CANCELLED | 2 | can | cancelled | 上海-3 |

逐列对照结果看懂每个函数（函数的写法是 `函数名(参数)`，`AS` 后面是给结果列起的名字）：

- `UPPER(status)`：把 `paid` 转成大写 `PAID`；
- `LENGTH(city)`：数字符个数，“上海”是 2 个字；
- `SUBSTR(status, 1, 3)`：从第 **1** 个字符开始截取 3 个，`paid` 得到 `pai`；
- `REPLACE(status, 'paid', '已支付')`：把 `paid` 换成“已支付”，3 号订单的 `cancelled` 里没有 `paid`，原样返回；
- `city || '-' || id`：`||` 把几段首尾相连，数字 `id` 会自动当成文本，得到 `上海-1`。

表里剩下的 `LOWER` 和 `TRIM` 用常量直接演示。`SELECT` 后面可以不写 `FROM`，直接对写死的值做计算，试函数时非常方便：

```sql
SELECT LOWER('PAID')                  AS lower_status,
       LENGTH('  上海  ')             AS raw_len,
       LENGTH(TRIM('  上海  '))       AS trim_len,
       LENGTH(LTRIM('  上海  '))      AS ltrim_len,
       LENGTH(RTRIM('  上海  '))      AS rtrim_len,
       TRIM('  上海  ') = '上海'      AS same_after_trim;
```

| lower_status | raw_len | trim_len | ltrim_len | rtrim_len | same_after_trim |
| --- | --- | --- | --- | --- | --- |
| paid | 6 | 2 | 4 | 4 | 1 |

前后各带两个空格的“上海”长度是 6；`TRIM` 去掉两端空格后长度变成 2；`LTRIM` 只去左边、`RTRIM` 只去右边，各剩 4。最后一列说明去掉空格后才和 `'上海'` 相等：SQLite 用 `1` 表示真，PostgreSQL 显示为 `true`。用户手工录入的城市、姓名带空格时，按它筛选或分组就会对不上，所以清洗数据时常用 `TRIM`。

| 函数 | 作用 | 方言差异 |
| --- | --- | --- |
| `UPPER(s)` / `LOWER(s)` | 转大写 / 小写 | 通用 |
| `LENGTH(s)` | 长度 | PostgreSQL、SQLite 数**字符**；MySQL 数**字节**（一个汉字 3 字节），字符数要用 `CHAR_LENGTH` |
| `TRIM(s)` | 去掉两端空格 | 通用 |
| `SUBSTR(s, 起点, 长度)` | 截取，起点从 **1** 开始 | 通用；标准写法 `SUBSTRING(s FROM 1 FOR 3)` |
| `REPLACE(s, 旧, 新)` | 替换所有出现的子串 | 通用 |
| `a \|\| b` | 拼接 | PostgreSQL、SQLite 支持；**MySQL 默认把 `\|\|` 当成逻辑或**，要用 `CONCAT(a, b)` |

注意两处容易出错的地方：SQL 的位置从 **1** 开始数，和 Python 从 0 开始不同；`REPLACE` 找不到要替换的内容时原样返回，所以 3 号订单的 `cancelled` 没有变化。MySQL 的写法见“代码示例”区 [字符串与数值函数](#snippet-sql-func-string-number) 的 MySQL 标签页。

:::warning{title="MySQL 中用 || 拼接不会报错，只会得到错误结果"}
在 MySQL 默认配置下，`'上海' || '-1'` 被理解为“逻辑或”，结果是一个数字，而不是 `'上海-1'`，而且没有任何报错。在 MySQL 中一律使用 `CONCAT`（或用分隔符拼接多个值的 `CONCAT_WS('-', city, id)`）。
:::

## 数值函数

```sql
SELECT id,
       amount,
       ROUND(amount * 0.88, 1)  AS member_price,
       ROUND(amount * 0.88)     AS rounded,
       CEIL(amount / 50.0)        AS coupons_needed,
       ROUND(ABS(amount - 100), 2) AS diff_from_100
FROM orders
WHERE id IN (2, 6)
ORDER BY id;
```

| id | amount | member_price | rounded | coupons_needed | diff_from_100 |
| --- | --- | --- | --- | --- | --- |
| 2 | 85.50 | 75.2 | 75 | 2 | 14.5 |
| 6 | 99.90 | 87.9 | 88 | 2 | 0.1 |

逐列看：`85.50 × 0.88 = 75.24`，`ROUND(..., 1)` 保留 1 位小数得到 `75.2`，不写位数时四舍五入到整数得到 `75`；`85.50 / 50 = 1.71`，`CEIL` 向上取整得到 `2`（每张最多抵 50 元，覆盖全额需要 2 张。若每满 50 元可用一张，则用 `FLOOR(amount / 50.0)`，只能用 1 张）；`ABS(85.50 - 100)` 去掉负号得到 `14.5`，表示和 100 元差多少，不管多了还是少了。

`FLOOR` 和 `CEIL` 方向相反，放在一起对比最清楚：

```sql
SELECT CEIL(1.71)        AS ceil_up,
       FLOOR(1.71)       AS floor_down,
       FLOOR(-1.71)      AS floor_negative,
       ROUND(87.912, 1)  AS round_1,
       ABS(-14.5)        AS abs_value;
```

| ceil_up | floor_down | floor_negative | round_1 | abs_value |
| --- | --- | --- | --- | --- |
| 2 | 1 | -2 | 87.9 | 14.5 |

`FLOOR(-1.71)` 是 `-2` 而不是 `-1`：“向下”指的是在数轴上往小的方向走，负数也一样。SQLite 中 `CEIL`、`FLOOR` 返回的是 `2.0`、`1.0` 这样的小数形式，数值相同。

| 函数 | 作用 | 例子 |
| --- | --- | --- |
| `ROUND(x, n)` | 四舍五入到 n 位小数，省略 n 时取整 | `ROUND(87.912, 1)` → `87.9` |
| `CEIL(x)` | 向上取整 | `CEIL(1.71)` → `2`，常用于“需要几箱、几页” |
| `FLOOR(x)` | 向下取整 | `FLOOR(1.71)` → `1` |
| `ABS(x)` | 绝对值 | `ABS(-14.5)` → `14.5` |

`ROUND` 在计算的**最后一步**使用：先把金额算完再四舍五入，而不是每一步都四舍五入，否则误差会累积。另外别忘了上一节的 [整数除法](/learn/sql/data-types)：SQLite 可能把金额存成整数。用 `amount / 50.0` 避免整数除法，例如 `51 / 50` 得 1，`51 / 50.0` 得 1.02。

## 日期函数：方言差异最大的地方

日期函数几乎是每个数据库各写一套，下表列出最常用的四种操作：

| 操作 | PostgreSQL | MySQL | SQLite |
| --- | --- | --- | --- |
| 今天 | `CURRENT_DATE` | `CURDATE()` | `DATE('now')`（UTC 日期） |
| 7 天后 | `DATE '2026-12-14' + 7` | `DATE_ADD('2026-12-14', INTERVAL 7 DAY)` | `DATE('2026-12-14', '+7 days')` |
| 所在月的第一天 | `DATE_TRUNC('month', d)` | `DATE_FORMAT(d, '%Y-%m-01')` | `DATE(d, 'start of month')` |
| 取出“年-月” | `TO_CHAR(d, 'YYYY-MM')` | `DATE_FORMAT(d, '%Y-%m')` | `STRFTIME('%Y-%m', d)` |
| 相差天数 | `d2 - d1` | `DATEDIFF(d2, d1)` | `JULIANDAY(d2) - JULIANDAY(d1)` |

```sql
-- SQLite 写法
SELECT DATE('2026-12-14', '+7 days')                     AS next_week,
       DATE('2026-12-14', 'start of month')              AS month_start,
       STRFTIME('%Y-%m', '2026-12-14')                   AS year_month,
       JULIANDAY('2026-12-31') - JULIANDAY('2026-12-14') AS days_left;
```

| next_week | month_start | year_month | days_left |
| --- | --- | --- | --- |
| 2026-12-21 | 2026-12-01 | 2026-12 | 17.0 |

三种数据库的完整对照见“代码示例”区的 [日期计算](#snippet-sql-func-dates)。写日期相关的 SQL 时，第一件事就是确认目标数据库是哪一种，然后查对应的写法，不要凭印象混用。

:::tip{title="让 AI 写日期 SQL 时，第一句先说数据库"}
日期函数是 AI 最容易“串台”的地方：在 MySQL 的查询里写出 PostgreSQL 的 `DATE_TRUNC`，或者在 SQLite 里用 `DATEDIFF`。提问时第一句就写明“目标数据库是 PostgreSQL 17”（或 MySQL 8、SQLite），拿到结果后用两三个手算过的日期验证一遍，尤其是跨月、跨年的情况。
:::

## 空值处理：COALESCE 与 NULLIF

这两个函数在三种数据库中写法完全一致，是最值得熟练掌握的一对：

| 函数 | 作用 | 典型用途 |
| --- | --- | --- |
| `COALESCE(a, b, c, ...)` | 返回第一个不是 `NULL` 的参数 | 给空值兜底：`COALESCE(phone, '未填写')` |
| `NULLIF(a, b)` | `a` 等于 `b` 时返回 `NULL`，否则返回 `a` | 把某个特殊值变成空值；避免除以零 |

```sql
SELECT 10 / NULLIF(0, 0)              AS safe_div,
       COALESCE(NULL, NULL, '默认')   AS first_non_null,
       NULLIF('paid', 'paid')         AS same_becomes_null;
```

| safe_div | first_non_null | same_becomes_null |
| --- | --- | --- |
| NULL | 默认 | NULL |

`x / NULLIF(y, 0)` 是计算比率时的标准写法：分母为 0 时，PostgreSQL 会直接报错 `division by zero`，用 `NULLIF` 把 0 变成 `NULL` 之后，结果变成 `NULL` 而不是让整条查询失败。“代码示例”区的 [COALESCE 与 NULLIF](#snippet-sql-func-null) 把两者组合起来，给订单状态加上了“正常”标签。

## CAST：类型转换

`CAST(值 AS 类型)` 的写法三种数据库都支持，但**转换规则并不相同**：

```sql
SELECT CAST('19.9' AS REAL) + 1   AS text_to_number,
       CAST(99.9 AS INTEGER)      AS to_integer,
       CAST(120 AS TEXT) || '元'  AS number_to_text;
```

| text_to_number | to_integer | number_to_text |
| --- | --- | --- |
| 20.9 | 99 | 120元 |

SQLite 把 `99.9` 转换成整数时**直接截掉小数**，得到 `99`；PostgreSQL 的 `CAST(99.9 AS INTEGER)` 和 MySQL 的 `CAST(99.9 AS SIGNED)` 则会**四舍五入**，得到 `100`。需要明确的取整方式时，不要依赖 `CAST`，直接用 `ROUND`、`FLOOR` 或 `CEIL` 写清楚。

:::deep-dive{title="在 WHERE 中对列使用函数，会让索引失效"}
假设要查 12 月的订单，有两种写法：

- `WHERE STRFTIME('%Y-%m', order_date) = '2026-12'`
- `WHERE order_date >= '2026-12-01' AND order_date < '2027-01-01'`

结果相同，但在数据量大、`order_date` 上建了 [索引](/learn/sql/btree-index) 的表里，性能可能相差几个数量级。索引按 `order_date` 的原始值排好了序，数据库可以直接跳到 12 月 1 日的位置往后读；第一种写法要求的是“函数计算之后的值”，索引里没有这个值，数据库只好把每一行都取出来算一遍再比较。

所以有一条实用原则：**在 `WHERE` 里，尽量让列“裸着”出现在比较的一边，把计算挪到常量那一边**。例如 `WHERE amount * 0.88 > 100` 可以改写成 `WHERE amount > 100 / 0.88`。

函数还分**确定性**和**非确定性**两类：`UPPER('a')` 永远返回 `'A'`；`CURRENT_DATE`、`DATE('now')`、`RANDOM()` 每次执行的结果可能不同。报表 SQL 里如果用了“今天”，同一条查询隔天重跑，结果就会变化；需要可复现的结果时，把日期作为参数传进去。另外，SQLite 的 `DATE('now')` 返回的是 **UTC** 日期，北京时间早上 8 点之前执行，得到的还是“昨天”。
:::

## 在实战中练习

1. 查询所有订单，输出 `id`、城市，以及形如 `SH-1` 的订单编码：城市为上海时前缀是 `SH`，其余城市是 `OT`（提示：结合 [CASE WHEN](/learn/sql/case-when) 与拼接）。
2. 输出每笔订单的金额和“满 50 元可用一张券，最多可用几张”（向下取整）。
3. 计算从 `2026-12-15` 到 `2027-02-01` 相差多少天，分别用你常用的数据库和 SQLite 的写法各写一次。

本阶段到这里就学完了，去做阶段综合实战 [便利店补货清单：筛选、分级与排序](/projects/sql-case-restock-list)，其中的可售天数就要用到 `ROUND` 和小数除法。
