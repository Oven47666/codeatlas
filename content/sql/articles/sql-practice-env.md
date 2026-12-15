## 三种数据库怎么选

学 SQL 和学游泳一样，看再多也不如下水。这一节的目标只有一个：**让你在自己的电脑上把课程示例数据跑起来**，之后每一课的 SQL 都能边看边运行。

本课程用到三种数据库。它们都支持标准 SQL，本站绝大多数示例在三者中都能原样执行，有差异的地方会单独标注写法。

| | SQLite | PostgreSQL | MySQL |
| --- | --- | --- | --- |
| 形态 | 一个库文件，嵌入在程序里运行 | 独立的数据库服务，客户端通过网络连接 | 独立的数据库服务，客户端通过网络连接 |
| 安装 | 下载一个命令行工具即可；macOS 自带 | 官方安装包或 Docker | 官方安装包或 Docker |
| 默认端口 | 无（直接读写文件） | 5432 | 3306 |
| 命令行客户端 | `sqlite3` | `psql` | `mysql` |
| 典型用途 | 学习练习、手机 App、桌面软件、小工具 | 公司业务系统、数据分析，功能最全 | 互联网业务系统，国内使用非常广泛 |
| 入门建议 | **第一选择**：零配置，删掉文件就能重来 | 工作需要时再装 | 工作需要时再装 |

如果暂时什么都不想装，本站每个 SQL 示例旁边都有“运行”按钮：浏览器里内置了一个 :term[SQLite]{id=sql-term-sqlite}，加载好了课程的示例数据，点一下就能看到真实的查询结果。

## 用 SQLite 跑起第一条查询

**安装命令行工具**：macOS 和大多数 Linux 已经自带 `sqlite3`；Windows 用户到 SQLite 官网的下载页面，下载名称以 `sqlite-tools-win` 开头的压缩包，解压后把 `sqlite3.exe` 所在的文件夹加入系统的 `PATH` 环境变量。更喜欢图形界面的话，可以用 DB Browser for SQLite、DBeaver 这类工具打开同一个 `.db` 文件。

**加载示例数据**：把“代码示例”区 [课程使用的两套示例数据](#snippet-sql-env-datasets) 中的 `shop.sql` 保存到一个文件夹里，在这个文件夹中打开终端：

```shellsession
$ sqlite3 shop.db
sqlite> .read shop.sql
sqlite> .tables
customers    order_items  orders       products
sqlite> .mode box
sqlite> SELECT COUNT(*) AS order_count FROM orders;
┌─────────────┐
│ order_count │
├─────────────┤
│ 10          │
└─────────────┘
sqlite> .quit
```

几个要点：

- `sqlite3 shop.db` 打开数据库文件，文件不存在时会自动创建；
- 以点号开头的 `.read`、`.tables` 是 SQLite :term[客户端]{id=sql-term-client}自己的命令，**不是 SQL**，结尾不加分号；
- 真正的 SQL 语句以分号结尾，忘了写分号时，客户端会显示 `...>` 等你继续输入，补一个 `;` 回车即可；
- `.mode box` 让结果显示成带边框的表格，比默认的竖线分隔更容易阅读。

[用命令行客户端加载脚本](#snippet-sql-env-clients) 给出了 PostgreSQL 和 MySQL 的对应步骤。

## 认识课程的示例数据

本课程有两套示例数据，分别服务不同的模块：

| 数据集 | 包含的表 | 使用的模块 |
| --- | --- | --- |
| `orders.sql` | 一张简化的订单表 `orders`（7 行） | 单表查询、聚合与分组 |
| `shop.sql` | 客户 `customers`、商品 `products`、订单 `orders`、订单明细 `order_items` | 多表连接及之后的模块 |

`shop.sql` 中四张表的关系是：一位客户有多笔订单，一笔订单包含多个商品明细，每条明细指向一个商品。先看看客户表：

```sql
SELECT id, name, city, signup_date, referrer_id
FROM customers
ORDER BY id;
```

| id | name | city | signup_date | referrer_id |
| --- | --- | --- | --- | --- |
| 1 | 张三 | 上海 | 2026-09-02 | NULL |
| 2 | 李四 | 北京 | 2026-09-15 | 1 |
| 3 | 王五 | 上海 | 2026-10-08 | 1 |
| 4 | 赵六 | 深圳 | 2026-10-20 | 2 |
| 5 | 孙七 | 杭州 | 2026-11-05 | NULL |

`referrer_id` 是推荐人，它指向的也是一位客户：李四和王五都是张三推荐来的。孙七注册后一笔订单都没有下过，后面讲 [LEFT JOIN](/learn/sql/left-join) 时会专门用到他。再看看 12 月的订单：

```sql
SELECT id, customer_id, order_date, status, amount
FROM orders
WHERE order_date >= '2026-12-01'
ORDER BY id;
```

| id | customer_id | order_date | status | amount |
| --- | --- | --- | --- | --- |
| 108 | 3 | 2026-12-01 | paid | 118.00 |
| 109 | 4 | 2026-12-03 | refunded | 899.00 |
| 110 | 2 | 2026-12-08 | paid | 199.00 |

`status` 有三种取值：`paid`（已支付）、`cancelled`（已取消）、`refunded`（已退款）。统计销售额时只算 `paid`，是贯穿全课程的一条规则。

加载完数据后，用“代码示例”区的 [加载后核对各表行数](#snippet-sql-env-verify) 检查一遍：四张表分别是 5、4、10、13 行，说明脚本完整执行了。

## 三个客户端的常用命令

不同客户端查看表结构的命令各不相同，这些命令都不是 SQL，只能在各自的客户端里使用：

| 想做什么 | SQLite（`sqlite3`） | PostgreSQL（`psql`） | MySQL（`mysql`） |
| --- | --- | --- | --- |
| 列出所有表 | `.tables` | `\dt` | `SHOW TABLES;` |
| 查看表结构 | `.schema orders` | `\d orders` | `DESCRIBE orders;` |
| 执行 SQL 脚本文件 | `.read shop.sql` | `\i shop.sql` | `SOURCE shop.sql;` |
| 切换数据库 | 重新打开另一个文件 | `\c shop` | `USE shop;` |
| 退出 | `.quit` | `\q` | `exit` |

## 把练习库弄乱了怎么办

练习时难免把数据改坏，或者想从头再来。最常见的情况是同一个脚本执行了两次：

```sql
CREATE TABLE customers (
    id   INTEGER PRIMARY KEY,
    name VARCHAR(20) NOT NULL
);
```

```text
错误：table customers already exists
```

表已经存在，不能重复创建。用 SQLite 练习的好处在这里体现出来了：**删掉 `shop.db` 文件，重新执行一遍 `.read shop.sql`**，一切回到初始状态。不想删文件时，先按“明细 → 订单 → 商品 → 客户”的顺序删除旧表（被外键引用的表要最后删）：

```sql
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS customers;

SELECT COUNT(*) AS table_count
FROM sqlite_master
WHERE type = 'table';
```

| table_count |
| --- |
| 0 |

`IF EXISTS` 让表不存在时也不报错，这样脚本可以反复执行。`sqlite_master` 是 SQLite 记录所有表和索引的系统表，查询它可以确认表都删干净了。

:::warning{title="永远不要在公司的线上数据库里练习"}
一条忘了写 `WHERE` 的 `UPDATE` 或 `DELETE`，在练习库里只是重新导入一次的事，在线上库里就是一次事故。练习一律使用本地的 SQLite 文件或本机容器里的数据库；工作中需要查询线上数据时，只申请**只读**账号。
:::

:::tip{title="中文变成问号？检查字符集"}
在 MySQL 中导入数据后中文显示为 `???`，几乎都是字符集的问题。建库时指定 `DEFAULT CHARACTER SET utf8mb4`，并确认脚本文件本身以 UTF-8 编码保存。MySQL 里名为 `utf8` 的字符集每个字符最多只能存 3 个字节，存不下表情符号，所以要用 `utf8mb4`。
:::

:::deep-dive{title="嵌入式数据库与客户端/服务器数据库"}
SQLite 是一个**嵌入式**数据库：它是一个程序库，被直接嵌入到使用它的程序里（`sqlite3` 命令行工具、Python 的 `sqlite3` 模块、本站浏览器里的 WebAssembly 版本都是如此）。所有数据存放在一个普通文件中，读写就是在操作这个文件，没有需要启动的服务，也没有用户名和密码。复制这个文件就是备份，发给别人就是分享整个数据库。

PostgreSQL 和 MySQL 是**客户端/服务器**数据库：数据库服务器作为一个常驻的进程运行，监听一个网络端口；`psql`、`mysql`、你写的 Python 程序都是客户端，通过网络连接到服务器、发送 SQL、接收结果。这种结构让成百上千个客户端可以同时读写同一份数据，服务器负责处理并发、权限、崩溃恢复和备份，这正是业务系统需要的。

两种结构决定了它们的取舍：SQLite 同一时刻只允许一个写入者（读可以很多），适合单个程序独占的数据；多个服务同时高频写入的场景，就要交给 PostgreSQL 或 MySQL。

本课程选择在三种数据库中都能运行的写法，是因为**SQL 的核心语法是通用的**：`SELECT`、`WHERE`、`GROUP BY`、`JOIN` 在哪里都一样。真正的差异集中在建表的类型细节、日期函数、字符串拼接和分页等少数地方，遇到时会逐一标注；完整的对照表见 [方言差异](/learn/sql/dialect-differences)。
:::

## 在实战中练习

1. 在本机用 `sqlite3`（或图形工具）创建 `shop.db`，加载 `shop.sql`，执行核对行数的查询，确认四张表的行数分别是 5、4、10、13。
2. 用 `.schema order_items` 查看订单明细表的建表语句，找出它的主键由哪两列组成。
3. 另建一个 `orders.db`，加载 `orders.sql`，查询金额最高的一笔订单。

环境准备好之后，下一节 [常用数据类型与 NULL](/learn/sql/data-types) 讲解建表时每一列该选什么类型。学完本阶段，去做阶段综合实战 [社区图书角借阅库](/projects/sql-case-library-schema)。
