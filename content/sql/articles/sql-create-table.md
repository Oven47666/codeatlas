## 约束：写在表结构里的业务规则

前面几章一直在“读”数据。从这一章开始“写”数据：建表、插入、修改、删除。SQL 语句因此分成两大类：

| 类别 | 全称 | 作用 | 语句 |
| --- | --- | --- | --- |
| DDL | 数据定义语言 | 定义表的**结构** | `CREATE TABLE`、`ALTER TABLE`、`DROP TABLE` |
| DML | 数据操作语言 | 读写表里的**数据** | `SELECT`、`INSERT`、`UPDATE`、`DELETE` |

建表时，除了列名和类型，最重要的就是:term[约束]{id=sql-term-constraint}：一条条写在表结构里的规则，例如“券码不能重复”“优惠金额必须大于 0”“订单必须属于一位存在的客户”。

为什么不在程序里检查就好？因为写数据库的远不止你的程序：后台管理脚本、临时的数据修复 SQL、另一个团队的服务、半年后重写的新版本……只要有一处忘了检查，脏数据就会进来。**约束对所有写入一视同仁，是数据质量的最后一道防线**；程序里的检查仍然要做，它负责给用户友好的提示。

## CREATE TABLE 的结构

“代码示例”区的 [优惠券表：常用约束一次用齐](#snippet-sql-ddl-coupons) 在一张表里用到了全部常用约束。在 `shop.sql` 的基础上执行它，再插入两张券：

```sql
CREATE TABLE coupons (
    id          INTEGER PRIMARY KEY,
    code        VARCHAR(20)    NOT NULL UNIQUE,
    discount    NUMERIC(10, 2) NOT NULL CHECK (discount > 0),
    min_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0,
    expires_on  DATE           NOT NULL,
    customer_id INTEGER,
    FOREIGN KEY (customer_id) REFERENCES customers (id)
);

INSERT INTO coupons (id, code, discount, expires_on)
VALUES (1, 'NEW10', 10, '2026-12-31');

INSERT INTO coupons (id, code, discount, min_amount, expires_on, customer_id)
VALUES (2, 'VIP50', 50, 299, '2027-01-31', 1);

SELECT id, code, discount, min_amount, expires_on, customer_id
FROM coupons
ORDER BY id;
```

| id | code | discount | min_amount | expires_on | customer_id |
| --- | --- | --- | --- | --- | --- |
| 1 | NEW10 | 10 | 0 | 2026-12-31 | NULL |
| 2 | VIP50 | 50 | 299 | 2027-01-31 | 1 |

第一张券没有提供 `min_amount` 和 `customer_id`：前者用了:term[默认值]{id=sql-term-default} 0，后者没有默认值也没有 `NOT NULL`，于是是 `NULL`，表示所有客户都能用。

每一列的写法是 `列名 类型 约束1 约束2 ...`，各列之间用逗号分隔，**最后一列后面不能有逗号**，这是新手建表最常见的语法错误。

## 六种常用约束

| 约束 | 写法 | 拦住什么 | SQLite 的报错 |
| --- | --- | --- | --- |
| 主键 | `PRIMARY KEY` | 重复标识。SQLite 普通表的文本或复合主键请显式加 `NOT NULL` | `UNIQUE constraint failed: 表.列` |
| 非空 | `NOT NULL` | 缺失值 | `NOT NULL constraint failed: 表.列` |
| 唯一 | `UNIQUE` | 重复值（`NULL` 除外） | `UNIQUE constraint failed: 表.列` |
| 检查 | `CHECK (条件)` | 条件不成立的值 | `CHECK constraint failed: 条件或约束名` |
| 默认值 | `DEFAULT 值` | 不拦截，没提供值时自动填充 | 无 |
| 外键 | `REFERENCES 表 (列)` | 指向不存在记录的值 | `FOREIGN KEY constraint failed` |

示例数据里的订单明细表声明了 `CHECK (quantity > 0)`，数量为 0 的明细会被拒绝，整条 `INSERT` 不会写入任何数据：

```sql
INSERT INTO order_items (order_id, product_id, quantity, unit_price)
VALUES (110, 2, 0, 59.00);
```

```text
错误：CHECK constraint failed: quantity > 0
```

同一张表的主键是 `(order_id, product_id)` 两列的组合，表示“同一笔订单里同一个商品只能有一行”。再给 101 号订单插入一次 1 号商品，同样会被拒绝，报错是 `UNIQUE constraint failed: order_items.order_id, order_items.product_id`。

### 外键：SQLite 需要手动开启

本站 SQLite 每次运行前都已启用外键检查。用 `PRAGMA foreign_keys;` 核对，返回 1 表示开启。自己建连接时若返回 0，先在事务外启用检查，见[检查 SQLite 连接的外键设置](#snippet-sql-ddl-sqlite-fk)。

```sql
PRAGMA foreign_keys = ON;

INSERT INTO orders (id, customer_id, order_date, status, amount)
VALUES (111, 99, '2026-12-15', 'paid', 59.00);
```

```text
错误：FOREIGN KEY constraint failed
```

99 号客户不存在。本站即使去掉第一行，也会拒绝这笔订单。MySQL 8.0 请使用表级 `FOREIGN KEY (customer_id) REFERENCES customers (id)`，避免仅在列后写 `REFERENCES` 而未真正创建外键。

## 默认值与自增主键

插入时没有提供的列，会取 `DEFAULT` 指定的值；没有 `DEFAULT` 的列取 `NULL`（如果该列是 `NOT NULL`，就会报错）。常见的默认值有 `0`、`'pending'` 这样的常量，以及“创建时间”`DEFAULT CURRENT_TIMESTAMP`。

主键通常交给数据库自动生成，三种数据库的写法各不相同：

| 数据库 | 自增主键写法 |
| --- | --- |
| PostgreSQL | `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` |
| MySQL | `id BIGINT AUTO_INCREMENT PRIMARY KEY` |
| SQLite | `id INTEGER PRIMARY KEY`（必须正好写成 `INTEGER`） |

```sql
INSERT INTO products (name, category, price)
VALUES ('机械键盘', '外设', 399.00);

SELECT id, name, price
FROM products
WHERE name = '机械键盘';
```

| id | name | price |
| --- | --- | --- |
| 5 | 机械键盘 | 399.00 |

插入时没有提供 `id`，SQLite 自动取当前最大值加 1，得到 5。

## 表级约束与约束命名

涉及多列的约束要写在所有列定义之后，称为**表级约束**。复合主键 `PRIMARY KEY (order_id, product_id)` 就是一例。用 `CONSTRAINT 名字` 给约束起一个有意义的名字，违反时的报错会直接告诉你是哪条规则：

```sql
CREATE TABLE promotions (
    id         INTEGER PRIMARY KEY,
    name       VARCHAR(50) NOT NULL,
    starts_on  DATE        NOT NULL,
    ends_on    DATE        NOT NULL,
    CONSTRAINT promotions_date_range CHECK (ends_on >= starts_on)
);

INSERT INTO promotions (id, name, starts_on, ends_on)
VALUES (1, '双十二', '2026-12-12', '2026-12-10');
```

```text
错误：CHECK constraint failed: promotions_date_range
```

结束日期早于开始日期的活动被拒绝了。约束名惯用“表名_含义”的形式，以后要删除或修改这条约束（`ALTER TABLE ... DROP CONSTRAINT promotions_date_range`）也需要用到这个名字。

## 三种数据库的建表差异

| 差异点 | PostgreSQL | MySQL | SQLite |
| --- | --- | --- | --- |
| 自增主键 | `GENERATED ... AS IDENTITY` | `AUTO_INCREMENT` | `INTEGER PRIMARY KEY` |
| `CHECK` 约束 | 执行 | 8.0.16 起才执行，之前只解析不执行 | 执行 |
| 外键检查 | 始终执行 | InnoDB 引擎执行 | 需要 `PRAGMA foreign_keys = ON` |
| 类型检查 | 严格 | 严格模式下严格 | 宽松，可用 `STRICT` 表 |
| 表已存在时 | `CREATE TABLE IF NOT EXISTS` 跳过 | 同左 | 同左 |

### 修改与删除表：ALTER TABLE 与 DROP TABLE

表建好之后，结构也可以改。下面这一段依次演示表格最后一行的 `IF NOT EXISTS`、新增列 `ADD COLUMN` 和改列名 `RENAME COLUMN`：

```sql
CREATE TABLE IF NOT EXISTS tags (
    id   INTEGER PRIMARY KEY,
    name VARCHAR(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS tags (
    id   INTEGER PRIMARY KEY,
    name VARCHAR(20) NOT NULL
);

INSERT INTO tags (id, name) VALUES (1, '新品');

ALTER TABLE tags ADD COLUMN color VARCHAR(10) NOT NULL DEFAULT 'gray';
ALTER TABLE tags RENAME COLUMN name TO tag_name;

SELECT id, tag_name, color
FROM tags;
```

| id | tag_name | color |
| --- | --- | --- |
| 1 | 新品 | gray |

逐句看：

- 第二个 `CREATE TABLE IF NOT EXISTS` 发现 `tags` 已经存在，直接跳过，不报错；去掉 `IF NOT EXISTS` 再执行一次，就会报 `table tags already exists`；
- `ALTER TABLE tags ADD COLUMN color ...` 给已有的表加一列。已经存在的那一行自动填上默认值 `'gray'`。新增 `NOT NULL` 列时必须给默认值，否则旧数据这一列没有值可填，数据库会拒绝；
- `ALTER TABLE tags RENAME COLUMN name TO tag_name` 改列名，数据不变。

`DROP TABLE` 把整张表连同里面的数据一起删掉，删掉之后再查就会报错：

```sql
CREATE TABLE tmp_report (id INTEGER PRIMARY KEY);
DROP TABLE tmp_report;
DROP TABLE IF EXISTS tmp_report;

SELECT COUNT(*) FROM tmp_report;
```

```text
no such table: tmp_report
```

第二次删除时表已经不存在了，`IF EXISTS` 让它安静地跳过；最后的查询报“没有这张表”。`DROP TABLE` 无法撤销（除非包在事务里还没提交），生产库上执行前务必确认表名。

:::warning{title="MySQL 8.0.16 之前的 CHECK 只是摆设"}
旧版本 MySQL 会正常解析 `CHECK (discount > 0)`，建表不报错，但插入时根本不检查。如果你接手的是从旧版本升级上来的库，历史数据可能并不满足约束。添加或启用约束前，先用 `SELECT ... WHERE NOT (条件)` 找出违规的行并修正。
:::

:::tip{title="审查 AI 生成的建表语句"}
AI 写的建表语句通常能运行，但约束往往不完整。逐列问自己四个问题：这列能不能为空（`NOT NULL`）？能不能重复（`UNIQUE`）？取值有没有范围（`CHECK`）？是不是指向另一张表（`REFERENCES`）？再检查金额是不是 `NUMERIC`、时间有没有统一时区。
:::

:::deep-dive{title="约束在数据库内部是怎么实现的"}
- **主键和唯一约束靠索引实现**。数据库会自动为它们建立一个唯一索引，每次插入或修改时到索引里查一下这个值是否已存在，所以检查重复几乎不随数据量增长而变慢。
- **`UNIQUE` 允许多个 `NULL`**。按照 SQL 标准，`NULL` 表示未知，两个未知值不能断定相等，所以唯一约束不拦截多个 `NULL`。PostgreSQL、MySQL、SQLite 都是这样；PostgreSQL 15 起可以用 `UNIQUE NULLS NOT DISTINCT` 改变这一行为。
- **`CHECK` 逐行检查**，只能看到当前这一行的值，不能写“同一客户的券不超过 3 张”这种跨行的规则；跨行规则要靠唯一约束、触发器或应用程序。
- **外键检查需要查询被引用的表**。插入订单时，数据库要确认 `customer_id` 在客户表中存在（客户表的主键上有索引，很快）；删除客户时，又要反过来确认没有订单还在引用它。后一个方向需要在 `orders.customer_id` 上有索引才快：MySQL 的 InnoDB 会自动为外键列建索引，**PostgreSQL 不会**，需要自己创建，否则删除被引用的数据时会扫描整张子表。

约束的检查时机也可以调整。PostgreSQL 支持 `DEFERRABLE INITIALLY DEFERRED` 的外键，把检查推迟到事务提交时进行，用于“两张表互相引用、必须一起插入”的场景，入门阶段了解即可。
:::

## 在实战中练习

1. 为“员工”设计一张表：工号唯一且不能为空，姓名不能为空，月薪必须大于 0，入职日期不能为空，部门编号默认为 1。写出建表语句并各插入一行合法、一行不合法的数据。
2. 给本节的 `promotions` 表再加一条约束：活动名称不能是空字符串。
3. 在 SQLite 中分别在开启和不开启 `PRAGMA foreign_keys` 的情况下，插入一笔 `customer_id` 为 99 的订单，对比结果。

下一节 [INSERT：插入数据](/learn/sql/insert) 讲解如何高效、安全地往表里写数据。学完本章三节后，去做阶段综合实战 [会员积分库：建表、导入与安全修正](/projects/sql-case-member-points)。
