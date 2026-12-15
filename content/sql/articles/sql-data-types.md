## 类型决定了数据能做什么

建表时每一列都要声明一个**:term[数据类型]{id=sql-term-data-type}**。它不只是“这一列存数字还是文字”的说明，还同时决定了三件事：

| 类型决定了 | 例子 | 选错的后果 |
| --- | --- | --- |
| 能存什么值 | `INTEGER` 列存不进 `'abc'`（PostgreSQL、MySQL 会拒绝） | 脏数据混进来，到计算时才报错 |
| 运算和比较的规则 | 数字按大小比较，文本按字符逐个比较 | 文本格式的日期 `'2026-9-5'` 排在 `'2026-10-01'` 后面 |
| 精度与空间 | `NUMERIC(10, 2)` 精确到分，`REAL` 有二进制误差 | 对账时差几分钱，永远找不到原因 |

这一节按“数字、文字、时间、开关”四类介绍常用类型，最后讲所有类型共有的特殊值 `NULL`。

## 数字：整数、定点小数与浮点数

| 类型 | 存什么 | 精确吗 | 典型用途 |
| --- | --- | --- | --- |
| `INTEGER` / `BIGINT` | 整数，`BIGINT` 范围更大 | 精确 | 编号、数量、以“分”为单位的金额 |
| `NUMERIC(p, s)` / `DECIMAL(p, s)` | 定点小数：共 `p` 位，其中 `s` 位小数 | 精确 | **金额**、汇率、税率 |
| `REAL` / `DOUBLE PRECISION` / `FLOAT` | 二进制浮点数 | 有误差 | 科学测量、经纬度、评分这类允许微小误差的值 |

`NUMERIC(10, 2)` 最大能存 `99999999.99`：一共 10 位数字，小数点后 2 位。金额必须用:term[定点小数]{id=sql-term-numeric}，原因见“代码示例”区的 [金额应该用什么类型](#snippet-sql-types-money)：浮点数无法精确表示 `0.1`，`0.1 + 0.2 = 0.3` 的判断结果是“假”。

数字运算还有一个跨数据库的陷阱：**两个整数相除，结果的类型取决于数据库**。

```sql
SELECT 0.1 + 0.2 = 0.3   AS float_equal,
       7 / 2             AS int_division,
       7 * 1.0 / 2       AS decimal_division,
       1999 / 100.0      AS yuan_from_fen;
```

| float_equal | int_division | decimal_division | yuan_from_fen |
| --- | --- | --- | --- |
| 0 | 3 | 3.5 | 19.99 |

在 SQLite 和 PostgreSQL 中，`7 / 2` 是整数除法，结果是 `3`，小数部分被直接丢掉；MySQL 中却是 `3.5000`。需要小数结果时，先让其中一个数变成小数（乘以 `1.0`）。最后一列演示了“以分为单位存储”的金额如何换算成元：除以 `100.0` 而不是 `100`。SQLite 用 `1` 和 `0` 表示真和假，所以第一列显示为 `0`。

## 文字：CHAR、VARCHAR 与 TEXT

| 类型 | 说明 | 适合 |
| --- | --- | --- |
| `CHAR(n)` | 定长，不足 `n` 位时用空格补齐 | 长度固定的代码：币种 `CNY`、国家代码 `CN` |
| `VARCHAR(n)` | 变长，最多 `n` 个字符 | 有明确上限的文字：姓名、城市、商品名 |
| `TEXT` | 变长，不需要指定上限 | 长度不确定的文字：备注、商品描述 |

`VARCHAR(n)` 的上限同时也是一种**校验**：用户名限制在 20 个字符以内，超长的输入会被 PostgreSQL 直接拒绝。PostgreSQL 中 `TEXT` 和 `VARCHAR` 的性能没有区别；MySQL 中 `TEXT` 有一些限制（例如不能直接设置默认值），一般字段优先用 `VARCHAR`。

在 MySQL 中，数据库和表的字符集要设为 `utf8mb4`，否则存不下部分中文生僻字和表情符号。

:::warning{title="空字符串不是 NULL"}
`''`（空字符串）是一个确定的值：“填了，但内容为空”；`NULL` 表示“不知道”。`WHERE phone IS NULL` 查不到 `phone = ''` 的行，统计“未填写手机号的客户”时两类数据就会被分开计算。建表时就约定好：缺失一律用 `NULL`，必要时用 `CHECK (phone <> '')` 禁止写入空字符串。
:::

## 时间：日期、时间戳与时区

| 需求 | PostgreSQL | MySQL | SQLite |
| --- | --- | --- | --- |
| 只要日期 | `DATE` | `DATE` | `TEXT`，存 `'2026-12-15'` |
| 日期 + 时间 | `TIMESTAMP` | `DATETIME` | `TEXT`，存 `'2026-12-15 08:30:00'` |
| 带时区的时间点 | `TIMESTAMPTZ`（推荐） | 无，约定统一存 UTC | `TEXT`，存 `'2026-12-15T00:30:00Z'` |

两条原则：

1. **时间统一按 UTC 存储**，只在展示给用户时转换成本地时区。否则不同服务器、不同服务写入的时间混在一起，按天统计时同一笔订单可能被算进不同的日期。
2. **日期一律写成 :term[ISO 8601]{id=sql-term-iso-date} 格式** `YYYY-MM-DD`，月和日都补足两位。SQLite 没有真正的日期类型，日期就是文本；而这种格式的文本按字符比较的结果，恰好和日期先后一致。其他格式就没这么幸运了：

```sql
SELECT '2026-12-08' > '2026-11-25'   AS iso_ok,
       '1/5/2027' > '12/30/2026'     AS slash_format,
       '2026-9-5' < '2026-10-01'     AS no_zero_padding;
```

| iso_ok | slash_format | no_zero_padding |
| --- | --- | --- |
| 1 | 0 | 0 |

后两列的正确答案都应该是“真”，却得到了 `0`：文本是逐个字符比较的，`'9'` 大于 `'1'`，所以没补零的 `'2026-9-5'` 被排在了 `'2026-10-01'` 后面。

## 开关：布尔类型

| 数据库 | 写法 | 实际存储 |
| --- | --- | --- |
| PostgreSQL | `BOOLEAN`，值为 `TRUE` / `FALSE` | 真正的布尔类型 |
| MySQL | `BOOLEAN` | 实际是 `TINYINT(1)`，存 `1` / `0` |
| SQLite | 约定用 `INTEGER` 存 `1` / `0` | 整数 |

同一张支付表在三种数据库中的完整写法见“代码示例”区的 [同一张支付表在三种数据库中的类型写法](#snippet-sql-types-payments)，可以对照上面几张表逐列阅读：自增主键、金额、币种、备注、退款标记、支付时间的写法各不相同。

## NULL：表示“未知”

`NULL` 不是 0，也不是空字符串，它表示“这里的值未知或不存在”：客户没有推荐人、问卷有一题没答、订单还没有发货时间。它最反直觉的地方在于：**任何值和 `NULL` 比较，结果都是“未知”**，连 `NULL = NULL` 也不例外（见“代码示例”区的 [NULL 的三值逻辑](#snippet-sql-types-null)）。

SQL 的条件因此有三种结果：真、假、未知。`AND` 和 `OR` 遇到“未知”时的规则如下：

```sql
SELECT 1 AND NULL  AS true_and_null,
       1 OR NULL   AS true_or_null,
       0 AND NULL  AS false_and_null,
       0 OR NULL   AS false_or_null;
```

| true_and_null | true_or_null | false_and_null | false_or_null |
| --- | --- | --- | --- |
| NULL | 1 | 0 | NULL |

可以这样理解：“真 OR 未知”不管未知是什么都为真；“假 AND 未知”不管未知是什么都为假；其余情况仍然未知。而 `WHERE` 只保留结果为**真**的行，结果为未知的行和为假的行一样被过滤掉。这导致了一个经常出错的场景：

```sql
SELECT
    (SELECT COUNT(*) FROM customers WHERE referrer_id = NULL)  AS equals_null,
    (SELECT COUNT(*) FROM customers WHERE referrer_id IS NULL) AS is_null,
    (SELECT COUNT(*) FROM customers WHERE referrer_id <> 1)    AS not_referred_by_1;
```

| equals_null | is_null | not_referred_by_1 |
| --- | --- | --- |
| 0 | 2 | 1 |

这条查询在一行里放了三个小查询（括号里各是一条完整的 `SELECT`），基于 `shop.sql` 的客户表：五位客户的 `referrer_id` 分别是 `NULL`、1、1、2、`NULL`。

- `= NULL` 一行都查不到，判断空值只能用 `IS NULL`；
- “不是张三推荐的客户”按常识应该有 3 位（赵六和两位没有推荐人的客户），`<> 1` 却只查到 1 位：两个 `NULL` 和 1 比较的结果是“未知”，被 `WHERE` 过滤掉了。正确写法是 `WHERE referrer_id <> 1 OR referrer_id IS NULL`。

给空值兜底用 `COALESCE(列, 默认值)`：它返回参数中第一个不是 `NULL` 的值，例如 `COALESCE(referrer_id, 0)`。

:::tip{title="让 AI 设计表结构时，要求它说明每列的类型理由"}
AI 生成的建表语句常把金额写成 `FLOAT`，把时间写成不带时区的类型，或者对每一列都加上 `NOT NULL`，连真正可能缺失的字段也不例外。在需求里写明“金额用 NUMERIC(12, 2)，时间存 UTC，哪些字段允许为空”，并要求它逐列说明选择这个类型的理由，审查起来会快得多。
:::

:::deep-dive{title="SQLite 的类型亲和性与 STRICT 表"}
PostgreSQL 和 MySQL 是**严格类型**的：往 `INTEGER` 列插入 `'abc'` 会直接报错。SQLite 的做法不同，它采用**类型亲和性**（type affinity）：列声明的类型只是一个“偏好”，插入的值能转换就转换，转换不了就按原样存下来。

```sql
-- SQLite：类型亲和性
CREATE TABLE t (qty INTEGER);
INSERT INTO t VALUES (5), ('7'), ('abc'), (2.5);
SELECT qty, typeof(qty) AS stored_as FROM t;
```

| qty | stored_as |
| --- | --- |
| 5 | integer |
| 7 | integer |
| abc | text |
| 2.5 | real |

`'7'` 能转换成整数，于是被转换了；`'abc'` 转换不了，就作为文本原样存进了“整数列”；`2.5` 转成整数会丢失信息，所以保持为小数。`typeof()` 可以查看每个值实际的存储类型。

这也解释了课程示例数据中的一个现象：`NUMERIC` 列里的 `118.00` 实际存成了整数 `118`，`85.50` 存成了浮点数 `85.5`。SQLite 没有真正的定点小数，需要精确金额时，通常以“分”为单位存成整数。

SQLite 3.37 起支持 **STRICT 表**：在建表语句末尾加上 `STRICT`，列类型就会被严格执行（列类型只能写 `INT`、`INTEGER`、`REAL`、`TEXT`、`BLOB`、`ANY` 之一）：

```sql
-- SQLite 3.37+：STRICT 表
CREATE TABLE t2 (qty INTEGER) STRICT;
INSERT INTO t2 VALUES ('abc');
```

```text
错误：cannot store TEXT value in INTEGER column t2.qty
```

用 SQLite 做正式项目时，推荐使用 STRICT 表，让类型错误在写入时就暴露出来。
:::

## 在实战中练习

1. 为“员工打卡记录”设计列和类型：员工编号、打卡时间、是否迟到、备注。想一想哪些列允许为 `NULL`。
2. 在 SQLite 中执行 `SELECT 10 / 4, 10 / 4.0, 10 * 1.0 / 4;`，解释三个结果为什么不同。
3. 用 `shop.sql` 查询“没有推荐人或者不是李四推荐”的客户，确认结果包含了 `referrer_id` 为 `NULL` 的两位客户。

本阶段到这里就学完了，去做阶段综合实战 [社区图书角借阅库：把需求拆成三张表](/projects/sql-case-library-schema)，为一个真实场景选择表结构和类型。
