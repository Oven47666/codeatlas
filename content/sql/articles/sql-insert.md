## INSERT 的基本形式

`INSERT` 往表里写入新的行。它的标准写法分三部分：往哪张表、写哪些列、写什么值。

```sql
INSERT INTO customers (id, name, city, signup_date)
VALUES (6, '周八', '广州', '2026-12-15');

SELECT id, name, city, signup_date, referrer_id
FROM customers
WHERE id >= 5
ORDER BY id;
```

| id | name | city | signup_date | referrer_id |
| --- | --- | --- | --- | --- |
| 5 | 孙七 | 杭州 | 2026-11-05 | NULL |
| 6 | 周八 | 广州 | 2026-12-15 | NULL |

`VALUES` 里的值和前面括号里的列名**按位置一一对应**。没有列出的 `referrer_id` 取它的:term[默认值]{id=sql-term-default}；这一列没有声明默认值，于是是 `NULL`。

### 永远写上列名

`INSERT INTO products VALUES (...)` 这种省略列名的写法也能执行，此时值按**建表时的列顺序**对应。问题在于你记住的列顺序未必对，表结构也会变：

- “代码示例”区的 [省略列名的风险](#snippet-sql-insert-columns) 中，误以为列顺序是“名称、价格、品类”，结果价格被写进了品类列；PostgreSQL 因为类型不符报了错，SQLite 却会照单全收，留下一行错位的数据。
- 以后有人给表加了一列，所有省略列名的 `INSERT` 都会因为“值的个数和列数不一致”而报错。

写明列名之后，语句不再依赖列的顺序，新增带默认值的列也不需要修改它。

## 一次插入多行

`VALUES` 后面可以跟多组括号，用逗号隔开，一条语句插入多行：

```sql
INSERT INTO products (id, name, category, price) VALUES
    (5, '机械键盘',   '外设', 399.00),
    (6, 'USB 集线器', '配件',  89.00),
    (7, '游戏手柄',   '外设', 259.00);

SELECT category, COUNT(*) AS product_count
FROM products
GROUP BY category
ORDER BY category;
```

| category | product_count |
| --- | --- |
| 外设 | 4 |
| 配件 | 2 |
| 音频 | 1 |

一条 `INSERT` 是一个整体：**要么全部写入，要么全部不写**。下面两行中第二行的 `id` 和已有的商品重复，整条语句失败，第一行的电竞椅也不会留在表里：

```sql
INSERT INTO products (id, name, category, price) VALUES
    (8, '电竞椅',         '家具', 1299.00),
    (1, '重复编号的商品', '外设',    9.90);
```

```text
错误：UNIQUE constraint failed: products.id
```

## INSERT … SELECT：把查询结果写进表

`VALUES` 可以换成一条 `SELECT`，查询的结果直接写入目标表，数据不经过你的程序。这适合生成汇总表、归档历史数据（见“代码示例”区的 [归档 10 月订单](#snippet-sql-insert-select)）：

```sql
CREATE TABLE customer_stats (
    customer_id INTEGER PRIMARY KEY,
    paid_orders INTEGER        NOT NULL,
    paid_amount NUMERIC(10, 2) NOT NULL
);

INSERT INTO customer_stats (customer_id, paid_orders, paid_amount)
SELECT customer_id, COUNT(*), SUM(amount)
FROM orders
WHERE status = 'paid'
GROUP BY customer_id;

SELECT customer_id, paid_orders, paid_amount
FROM customer_stats
ORDER BY customer_id;
```

| customer_id | paid_orders | paid_amount |
| --- | --- | --- |
| 1 | 3 | 446.00 |
| 2 | 3 | 1426.00 |
| 3 | 1 | 118.00 |
| 4 | 1 | 1098.00 |

`SELECT` 的列和 `INSERT INTO` 后面的列**按位置**对应，列名不必相同。这里 `SELECT` 输出的第二列 `COUNT(*)` 写进了 `paid_orders`。

## 没提供的列、默认值与 NULL

| 插入时这一列…… | 列有 `DEFAULT` | 列没有 `DEFAULT` |
| --- | --- | --- |
| 没有出现在列名列表中 | 取默认值 | 取 `NULL`；如果列是 `NOT NULL` 就报错 |
| 明确写了 `NULL` | **存入 `NULL`，不会用默认值** | 存入 `NULL`；如果列是 `NOT NULL` 就报错 |

第二行容易被忽视：显式写 `NULL` 等于告诉数据库“我就是要空值”，默认值不会生效。

```sql
CREATE TABLE tasks (
    id     INTEGER PRIMARY KEY,
    title  TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'todo',
    note   TEXT
);

INSERT INTO tasks (id, title) VALUES (1, '核对 12 月账单');
INSERT INTO tasks (id, title, status) VALUES (2, '盘点库存', NULL);
```

```text
错误：NOT NULL constraint failed: tasks.status
```

第一条 `INSERT` 成功，`status` 取了默认值 `'todo'`；第二条显式写了 `NULL`，撞上了 `NOT NULL` 约束。从程序里插入数据时，如果某个字段“没有值就用默认值”，应该在列名列表里**去掉这一列**，而不是传一个 `None`。

## 从程序里插入：参数化与批量

实际项目中，`INSERT` 通常由程序执行，要插入的值来自用户输入或文件。这时有两条铁律：

1. **用参数占位符，绝不拼接字符串。** 把用户输入直接拼进 SQL（例如用 Python 的 f-string），就给了别人篡改你的 SQL 的机会，这就是 :term[SQL 注入]{id=sql-term-sql-injection}。占位符的写法因驱动而异：Python 自带的 `sqlite3` 用 `?`，PostgreSQL 的 `psycopg` 和常见的 MySQL 驱动用 `%s`。
2. **批量插入放在一个事务里。** 逐条插入、逐条提交，每一次提交都要等数据写到磁盘上；一万条数据就要等一万次。

```python
import sqlite3

rows = [("A1", 59.9), ("A2", 128.0), ("A3", 35.5)]

conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE orders (id TEXT PRIMARY KEY, amount REAL NOT NULL)")
with conn:  # 一个事务：全部成功后一起提交，出错则全部撤销
    conn.executemany("INSERT INTO orders (id, amount) VALUES (?, ?)", rows)

print(conn.execute("SELECT COUNT(*), SUM(amount) FROM orders").fetchone())
```

```text
(3, 223.4)
```

`executemany` 用同一条 SQL 依次插入列表中的每一组值，`?` 的位置由驱动安全地填入数据。Python 操作数据库的完整讲解见 [Python 连接 SQLite](/learn/sql/python-sqlite3)。

:::warning{title="手动指定自增主键，后患无穷"}
在 PostgreSQL 中，自增主键靠一个独立的“序列”生成。如果你手动插入了 `id = 100`，序列并不知道这件事，等它自己数到 100 时就会撞上主键冲突。导入历史数据时如果必须保留原来的编号，导入后要用 `setval` 把序列调整到当前最大值之后。日常插入数据，就让数据库自己生成主键。
:::

:::tip{title="插入后想拿到新生成的主键"}
PostgreSQL 和 SQLite（3.35 起）支持在 `INSERT` 末尾加 `RETURNING id`，直接返回新行的主键，不必再查一次；MySQL 用 `SELECT LAST_INSERT_ID()` 获取。“存在就更新、不存在就插入”这类需求，见 [UPSERT](/learn/sql/upsert)。
:::

不写 `id`，让数据库自动编号，再用 `RETURNING` 把新行的编号和名字直接返回：

```sql
INSERT INTO customers (name, city, signup_date)
VALUES ('周八', '广州', '2026-12-15')
RETURNING id, name;
```

| id | name |
| --- | --- |
| 6 | 周八 |

示例库里已有 5 位客户，新客户自动拿到了 6 号。`RETURNING` 后面写哪些列，就返回哪些列，写法和 `SELECT` 后面的列名一样。

:::deep-dive{title="为什么批量插入快得多"}
逐条执行 `INSERT` 慢，主要慢在两件与数据量无关的事上：

1. **网络往返**：程序和数据库服务器之间每发一条语句、收一次结果，都要经过网络。本机上一次往返可能只要零点几毫秒，跨机房就是几毫秒，一万次就是几十秒。多行 `VALUES` 或驱动的批量接口能把很多行装进一次往返。
2. **事务提交**：大多数客户端默认开启“自动提交”，每条语句都是一个独立的事务。数据库为了保证提交后断电也不丢数据，每次提交都要把日志真正写入磁盘（一次 `fsync`），这是整个流程中最慢的一步。把一批插入放进同一个事务，就只需要在最后提交一次。

数据量再大（几十万到上亿行），就应该使用数据库专门的批量导入命令：PostgreSQL 的 `COPY`、MySQL 的 `LOAD DATA INFILE`、SQLite 命令行的 `.import`。它们绕过了逐条解析 SQL 的开销，速度通常又能快一个数量级。

还有一个细节：插入失败或事务回滚时，已经从序列中取走的自增编号**不会退回**，所以主键出现“断号”是正常现象，不要用主键的连续性去推断数据有没有丢失。
:::

## 在实战中练习

1. 用一条 `INSERT` 给客户表插入两位新客户，其中一位由张三推荐（`referrer_id` 为 1），再查询确认。
2. 建一张 `paid_orders_2026_12` 表，用 `INSERT … SELECT` 把 12 月已支付的订单写进去。
3. 故意在多行插入中放一行违反约束的数据，确认整条语句的其他行也没有写入。

下一节 [UPDATE 与 DELETE](/learn/sql/update-delete) 讲解如何修改和删除已有的数据，以及如何避免最可怕的“忘写 WHERE”。
