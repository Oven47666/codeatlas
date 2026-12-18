## 为什么不能把所有数据塞进一张大表格

刚从 Excel 转来学数据库的人，第一反应往往是建一张“万能大宽表”：把订单编号、客户姓名、客户城市、购买的商品名称、单价全塞在同一行里。一旦业务跑起来，这种设计立刻会撞上三类经典事故（对照“代码示例”区的 [客户信息存在哪里](#snippet-sql-normalize-customer)）：

| 宽表事故 | 真实场景 | 后果 |
| --- | --- | --- |
| **更新异常** | 张三从上海搬到了杭州，他历史上下过 50 笔订单 | 必须找到并修改 50 行；漏改 1 行，系统里就同时存在“上海的张三”和“杭州的张三” |
| **插入异常** | 新客户孙七刚注册，还没有下过任何订单 | 在“订单宽表”里根本没法记录孙七——总不能造一笔订单号为空的假订单 |
| **删除异常** | 赵六撤销了他的唯一一笔测试订单并删除该行 | 连同赵六的姓名、注册日期等客户档案一起灰飞烟灭 |

关系型数据库的解法非常干净：**一类业务实体单独建一张表，每条事实只在唯一的地方存一次**。客户归 `customers` 表，订单归 `orders` 表，商品归 `products` 表，再用“键（Key）”把它们严丝合缝地扣在一起。

## 表、行、列与表粒度（Table Grain）

在关系模型中，一张二维表由两部分定义：

- **列（Column / 字段）**：规定每一项属性叫什么名字、存什么数据类型（例如 `amount NUMERIC(10, 2)`，详见 [常用数据类型与 NULL](/learn/sql/data-types)）；
- **行（Row / 记录）**：具体的一条业务实例。

写任何 SQL 之前，先问自己一个最核心的问题：“**这张表的一行到底代表什么？**”——这在数据工程中叫做**表:term[粒度]{id=sql-term-grain}（Table Grain）**。以本课程在 [搭建练习环境并加载示例数据](/learn/sql/practice-env) 中使用的 `shop` 电商库为例：

| 表名 | 表粒度（一行代表什么） | 主键 | 外键引用 |
| --- | --- | --- | --- |
| `customers` | 一位注册客户 | `id` | `referrer_id` → `customers(id)` |
| `products` | 一种在售商品（SKU） | `id` | 无 |
| `orders` | 一笔客户订单（主单） | `id` | `customer_id` → `customers(id)` |
| `order_items` | 一笔订单内购买的某一种商品明细 | `(order_id, product_id)` | `order_id` → `orders(id)`，`product_id` → `products(id)` |

牢记表粒度，能帮你避开未来 80% 的多表汇总错账：当你在 [INNER JOIN：关联多张表](/learn/sql/inner-join) 中把 `orders` 和 `order_items` 连在一起时，结果的粒度就从“一单一行”变成了“一件明细一行”。

## 主键与外键：谁是谁，谁属于谁

### 主键（Primary Key）：回答“这一行是谁”

:term[主键]{id=sql-term-primary-key}用来**唯一定位一行**。设计时要求唯一且非空。SQLite 普通表有历史例外，文本或复合主键各列应显式加 `NOT NULL`。`INTEGER PRIMARY KEY` 插入 NULL 会自动分配编号，`STRICT` 和 `WITHOUT ROWID` 表也有更严格的规则。

- **单列主键**：如 `customers.id`、`orders.id`。工程上推荐使用**与业务含义无关的自增整数（`BIGINT IDENTITY`）或有序 UUID** 作为代理主键，不要拿手机号、邮箱、身份证号当主键——业务规则一旦允许用户换绑手机号，所有关联表的:term[外键]{id=sql-term-foreign-key}都要被迫级联改写。
- **联合主键**：如 `order_items` 的 `PRIMARY KEY (order_id, product_id)`，表示“同一笔订单里同一种商品最多出现一行”，数量变化直接记在 `quantity` 列上。

### 外键（Foreign Key）：回答“它属于谁”

外键是一张表里指向另一张表主键的列（建表语法见“代码示例”区的 [客户与订单：一对多关系](#snippet-sql-create-shop)）。判断外键该放在哪张表，只需记住一句口诀：**一对多关系，外键永远放在“多”的那一方。**

一位客户可以下多笔订单，而一笔订单只属于一位客户，所以 `orders` 是“多”的一方，我们在 `orders` 表中加上 `customer_id REFERENCES customers (id)`。数据库会自动替你把守参照完整性：

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE customers (
    id   INTEGER PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE orders (
    id          INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers (id),
    amount      NUMERIC(10, 2) NOT NULL CHECK (amount >= 0)
);

INSERT INTO customers (id, name) VALUES (1, '张三');
INSERT INTO orders (id, customer_id, amount) VALUES (101, 1, 258.00);

SELECT o.id AS order_id, c.name AS customer_name, o.amount
FROM orders AS o
JOIN customers AS c ON c.id = o.customer_id;
```

| order_id | customer_name | amount |
| --- | --- | --- |
| 101 | 张三 | 258 |

如果此时程序出了 Bug，试图往 `orders` 插入一笔 `customer_id = 999`（不存在的幽灵客户），或者插入负数金额 `-50`，数据库会在落盘前一秒直接拦截报错，绝不让脏数据污染账本。

:::warning{title="SQLite 每次建立连接后必须手动开启外键检查"}
PostgreSQL 与 MySQL（InnoDB）默认强制执行外键:term[约束]{id=sql-term-constraint}；而 SQLite 出于二十年前的历史向后兼容原因，默认把外键检查设为了关闭（`OFF`）。在 SQLite 命令行或 Python `sqlite3` 中建立连接后，请务必先执行一句 `PRAGMA foreign_keys = ON;`（本站内置的本地 SQL 沙盒已在每次运行前自动为你开启）。
:::

## 交易库（OLTP）与分析库（OLAP）的核心差异

理解了表与外键，还要在架构上建立一个关键常识：企业里跑 SQL 的数据库其实分为职责截然不同的两大阵营（代码对照见 [认识数据库的两大分工](#snippet-sql-oltp-vs-olap-overview)）：

| 对比维度 | OLTP（联机事务处理） | OLAP（联机分析处理） |
| --- | --- | --- |
| 核心任务 | 支撑线上实时交易（下单、支付、改库存、登录） | 支撑经营分析与报表（跨千万行算月度留存、城市 GMV） |
| 典型代表 | PostgreSQL、MySQL、SQLite | DuckDB、ClickHouse、BigQuery、Snowflake |
| 读写特征 | 高并发、每次只读写几行、毫秒级短事务 | 低并发、每次扫描成百上千万行中的少数几列 |
| 物理存储 | **按行存储**（整行字段挨在一起，点查和单行写入极快） | **按列存储**（同一列的数据紧挨压缩，只读 `city` 和 `amount` 两列时跳过其余 50 列） |
| 表结构偏好 | 遵循规范化范式拆分多表，靠外键与约束严防脏写 | 偏好扁平的星型模型（事实表 + 维度表）或宽表，减少多层连接 |

:::tip{title="保命红线：不要在线上交易主库直接跑全表大报表"}
日常取数分析时，如果连接的是承载线上用户下单的 PostgreSQL / MySQL **主库**，一条扫描几千万行的全表聚合 SQL 可能会瞬间占满磁盘 I/O、冲刷掉热点缓存甚至锁住关键资源。跑复杂分析查询请务必连接**只读从库（Read Replica）**，或将数据导出为 Parquet 用本地 DuckDB 分析（详见全知识路线的 [OLTP 与 OLAP](/learn/sql/oltp-vs-olap)）。
:::

:::deep-dive{title="四大完整性约束与外键删除策略（ON DELETE）"}
关系型数据库之所以历经半个世纪依然是核心系统的基石，在于它把数据防呆从“靠程序员自觉写 `if`”下沉成了引擎底层的四类约束：

1. **实体完整性（`PRIMARY KEY`）**：每行必有唯一且非空的身份标识；
2. **参照完整性（`FOREIGN KEY`）**：子表引用必须真实存在。当父表记录尝试被删除时，可以通过 `ON DELETE` 声明四种策略：
   - `RESTRICT` / `NO ACTION`（**默认且最安全**）：只要该客户名下还有历史订单，就禁止删除该客户，防止误删主档案导致财务对不上账；
   - `CASCADE`（级联删除）：删父记录时自动把所有子记录一并删掉（仅适合“删文章时连带删评论草稿”，核心订单表慎用！）；
   - `SET NULL`：父记录删除后，子表外键自动置为 `NULL`（前提是外键列允许为 `NULL`，例如“推荐人注销后，被推荐人的 `referrer_id` 置空”）。
3. **域完整性（数据类型、`NOT NULL`、`CHECK`、`DEFAULT`）**：把字段取值锁死在合法集合内，例如 `CHECK (status IN ('paid', 'cancelled', 'refunded'))`；
4. **用户定义唯一性（`UNIQUE`）**：代理主键之外的业务唯一键（例如 `email UNIQUE` 或订单评价表中的 `UNIQUE (order_id, product_id)`，实战用法见高阶综合案例 [商品评价：表结构设计与慢查询优化](/projects/sql-case-schema-tuning)）。

`RESTRICT` 拦截删除的效果，前面的外键示例已经演示过。下面用“文章与评论”看 `CASCADE`：删掉 1 号文章，它的两条评论跟着消失，只剩 2 号文章的评论：

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE posts (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
CREATE TABLE comments (
    id      INTEGER PRIMARY KEY,
    post_id INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
    body    TEXT NOT NULL
);

INSERT INTO posts (id, title) VALUES (1, '开箱'), (2, '测评');
INSERT INTO comments (id, post_id, body) VALUES (1, 1, '好看'), (2, 1, '求链接'), (3, 2, '很详细');

DELETE FROM posts WHERE id = 1;

SELECT id, post_id, body
FROM comments;
```

| id | post_id | body |
| --- | --- | --- |
| 3 | 2 | 很详细 |

`SET NULL` 则保留子记录，只把外键清空。推荐人张三注销后，被他推荐的客户还在，`referrer_id` 变成 `NULL`：

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE members (
    id          INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    referrer_id INTEGER REFERENCES members (id) ON DELETE SET NULL
);

INSERT INTO members (id, name, referrer_id) VALUES (1, '张三', NULL), (2, '李四', 1), (3, '王五', 1);

DELETE FROM members WHERE id = 1;

SELECT id, name, referrer_id
FROM members;
```

| id | name | referrer_id |
| --- | --- | --- |
| 2 | 李四 | NULL |
| 3 | 王五 | NULL |
:::

## 动手小练习

你可以在页面下方的“代码示例”区任选一个 SQL 示例，点右上角的“**编辑试跑**”，在浏览器内置的本地隔离内存沙盒中动手实验：

1. 为“图书借阅”场景写出两张表 `books`（书号主键、书名、库存非负约束）和 `borrow_records`（借阅流水主键、指向 `books` 的外键 `book_id`、借阅人姓名）；
2. 插入 1 本书和 1 条合法借阅记录并 `SELECT` 查看；
3. 故意插入一条 `book_id = 999` 的记录，观察沙盒捕获的中文外键约束报错提示，然后进入下一节 [搭建练习环境并加载示例数据](/learn/sql/practice-env)。
