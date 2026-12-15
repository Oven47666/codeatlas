## 四类高频筛选运算符速览

学会了 [SELECT 基础：筛选、排序与分页](/learn/sql/select-basics) 的单条件过滤后，真实业务取数马上会遇到多条件组合：“只要北京和深圳的订单”“金额在 100 到 200 元之间”“状态以 `ed` 结尾”“同时排除黑名单编号”。本节继续基于 `orders` 单表示例数据（共 7 笔订单），把 `WHERE` 子句的四大主力武器与三大隐蔽暗坑一次讲透。

| 运算符 | 典型写法 | 等价语义与边界规则 |
| --- | --- | --- |
| `IN (v1, v2, ...)` | `city IN ('北京', '深圳')` | 等于列表中任意一项（等价于一串 `=` 用 `OR` 相连，可读性远胜长串 `OR`） |
| `BETWEEN a AND b` | `amount BETWEEN 100 AND 200` | **双闭区间** `amount >= 100 AND amount <= 200`，两个端点都包含在内 |
| `LIKE '模式'` | `status LIKE '%ed'` | `%` 匹配 **0 个或多个**任意字符；`_` 恰好匹配 **1 个**任意字符 |
| `AND` / `OR` / `NOT` | `(cond1 OR cond2) AND cond3` | 逻辑与、或、非；**`NOT` 最高，`AND` 次之，`OR` 最低** |

在本地 SQL 沙盒中运行“代码示例”区的 [北京、深圳两地 100～200 元的订单](#snippet-sql-where-in-between)，可以看到编号 5（北京 199.00）和编号 7（深圳 150.00）两行精准命中，而恰好超过 200 的编号 4（深圳 230.00）被排除。

## 头号易错点：`AND` 优先于 `OR`

业务需求说：“帮我查一下**上海或者深圳的已支付订单**。”十个初学者里有八个会顺手写出下面左边这句没加括号的 SQL（完整对照见 [上海或深圳的已支付订单](#snippet-sql-where-precedence)）：

```sql
-- 错误：AND 优先级高于 OR，实际执行的是 city = '上海' OR (city = '深圳' AND status = 'paid')
SELECT id, city, amount, status
FROM orders
WHERE city = '上海' OR city = '深圳' AND status = 'paid'
ORDER BY id;
```

| id | city | amount | status |
| --- | --- | --- | --- |
| 1 | 上海 | 120 | paid |
| 3 | 上海 | 60 | cancelled |
| 4 | 深圳 | 230 | paid |

看第 2 行：**上海那笔已取消（`cancelled`）的 3 号订单居然混进来了！** 因为 SQL 像算术里“先乘除后加减”一样，总是**先结合 `AND`，再结合 `OR`**。只要 `city = '上海'` 为真，整条 `OR` 表达式立刻为真，后面的 `status = 'paid'` 根本管不到上海！

修复方法有两种，任选其一都能彻底消除歧义：

```sql
-- 写法 1：凡是 AND 与 OR 同场出现，一律显式加圆括号
-- 写法 2：同列多选直接收敛成 IN 列表，天然没有 OR 优先级陷阱
SELECT id, city, amount, status
FROM orders
WHERE city IN ('上海', '深圳')
  AND status = 'paid'
ORDER BY id;
```

| id | city | amount | status |
| --- | --- | --- | --- |
| 1 | 上海 | 120 | paid |
| 4 | 深圳 | 230 | paid |

## 时间范围过滤：为什么不要用 `BETWEEN` 查时间戳

`BETWEEN` 查纯数字（如评分 `BETWEEN 1 AND 5`）很顺手，但用来查带时分秒的订单时间（`DATETIME` / `TIMESTAMP`）时却是线上少算数据的常客：

- 当你写 `created_at BETWEEN '2026-12-01' AND '2026-12-31'` 时，数据库会自动把右端点补齐为 `'2026-12-31 00:00:00'`；
- 结果 12 月 31 日凌晨零点零一秒到晚上 23:59:59 全天产生的所有订单，**全部被漏掉了**！
- 有人试图改成 `'2026-12-31 23:59:59'`，可现代数据库时间戳精确到毫秒甚至微秒（`23:59:59.500` 依然会被漏掉，跨年跨闰月还要自己算月底是 28、30 还是 31 号）。

:::tip{title="时间区间黄金范式：永远用左闭右开 [起点, 下周期起点)"}
查整月、整周或整天的数据，统一写成 **`created_at >= '2026-12-01' AND created_at < '2027-01-01'`**。既一秒不漏、不受毫秒精度影响，不用记大小月天数，而且相邻两个月的查询区间严丝合缝、绝不会把零点整的那一单重复算两次（已收入速查表 [常用筛选条件](/cheatsheets#cs-sql-cs-where-conditions)）。
:::

## `NOT IN` 撞上 `NULL`：全军覆没的三值逻辑陷阱

这是 SQL 面试与生产排障中最反直觉的“幽灵空结果”事故。假设我们要排除编号列表 `(3, NULL)` 以外的所有订单：

```sql
-- 列表（或子查询结果）里只要混入一个 NULL，NOT IN 就永远返回 0 行！
SELECT COUNT(*) AS hit_with_null
FROM orders
WHERE id NOT IN (3, NULL);
```

| hit_with_null |
| --- |
| 0 |

明明表里有 1、2、4、5、6、7 六笔不等于 3 的订单，为什么查出来是 **0 行**？展开等价式就真相大白了：

- `id IN (3, NULL)` 等价于 `id = 3 OR id = NULL`：当 `id = 1` 时，`False OR UNKNOWN` 结果为 `UNKNOWN`；当 `id = 3` 时，`True OR UNKNOWN` 结果为 `True`（所以正面的 `IN` 还能查出 3 号单）。
- `id NOT IN (3, NULL)` 等价于 **`id <> 3 AND id <> NULL`**：对于 `id = 1`，前半段 `1 <> 3` 是 `True`，但后半段 `1 <> NULL` 在:term[三值逻辑]{id=sql-term-three-valued}（见 [常用数据类型与 NULL](/learn/sql/data-types)）中永远是 `UNKNOWN`！`True AND UNKNOWN` 结果永远是 `UNKNOWN`，`WHERE` 只放行严格为 `True` 的行，于是全表无一幸免！

:::warning{title="子查询排除记录时，优先改用 NOT EXISTS"}
在 `customers` 表中，`referrer_id` 列就含有 `NULL`（没有推荐人的客户）。如果你写 `WHERE id NOT IN (SELECT referrer_id FROM customers)` 想找“从未推荐过别人的客户”，结果必定是 0 行！要么在子查询里显式加上 `WHERE referrer_id IS NOT NULL`，要么养成更稳健的肌肉记忆——**一律使用不受 `NULL` 影响的 `NOT EXISTS`**（详见 [LEFT JOIN：保留没有匹配的行](/learn/sql/left-join) 中的反连接写法）。
:::

## `LIKE` 模糊匹配与大小写、索引陷阱

如“代码示例”区 [LIKE 模式匹配](#snippet-sql-where-like) 所示，`%` 代表任意长度字符，`_` 代表单个字符。实战中有三点必须留心：

1. **想搜字面量的百分号 `%` 或下划线 `_` 怎么办？**（例如搜包含 `"50%"` 或字段名带 `"user_"` 的记录）：必须用 `ESCAPE` 指定转义符，如 `WHERE note LIKE '%50\%%' ESCAPE '\'`，否则 `_` 会把 `"userA"` 也误匹配进来。
2. **大小写敏感度方言差异**：PostgreSQL 的 `LIKE` **严格区分大小写**（不区分大小写用专属的 `ILIKE`）；MySQL 在默认 `ci`（case-insensitive）校对规则下不区分大小写；SQLite 默认对英文 ASCII 字母不区分大小写。
3. **前导:term[通配符]{id=sql-term-wildcard}不走普通索引**：下面的深入原理揭开了原因。

:::deep-dive{title="为什么前缀匹配 '张%' 能走索引，包含匹配 '%张%' 只能全表扫描？"}
数据库的默认 B+Tree 索引就像一本**按拼音/字典序排好序的新华字典**：

- 当你查 `WHERE name LIKE '张%'`（**前缀匹配**）时，所有姓“张”的人在索引树叶子节点上紧挨着排成连续的一小段，数据库通过二分查找跳到第一个“张”，顺着往后读完姓“张”的几行就立刻停手，哪怕全表有一千万行也只需几毫秒；
- 当你查 `WHERE name LIKE '%浩%'` 或 `LIKE '%ed'`（**前导 `%` 通配符**）时，开头第一个字完全不确定（可能是“陈浩”“李浩”“王浩”），它们分散在字典的每一个角落，B+Tree 的有序性完全派不上用场，数据库只能从第一页到最后一页逐行全表扫描（`SCAN`）。

如果业务确实需要在百万行文本上高频做包含搜索（`%关键词%`），不要硬扛 `LIKE '%...%'`：在 PostgreSQL 中可以安装 `pg_trgm`（三元组倒排 GIN 索引）加速任意位置的 `LIKE / ILIKE`，或使用专门的全文检索索引（Full-Text Search）。
:::

## 动手小练习

点击本页任意 SQL 代码块右上角的**“编辑试跑”**，在本地 SQL 沙盒中针对 `orders` 表写出一条查询并核对结果：

1. 找出满足以下全部条件的订单：**城市不在 `('杭州')` 中**，**状态不是 `'cancelled'`**，且**（金额大于等于 150 元，或者城市是 `'北京'`）**；
2. 按金额从高到低、编号从小到大排列（预期查出 4 号深圳 230、5 号北京 199、7 号深圳 150、2 号北京 85.5 共 4 行），然后继续学习下一节 [CASE WHEN：在查询中写条件分支](/learn/sql/case-when)。
