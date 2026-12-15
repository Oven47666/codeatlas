## 为什么数据分散在多张表里

从本模块开始，示例换成电商示例库 `shop`。它把数据拆成了四张表，建表与插入语句见 [搭建练习环境并加载示例数据](/learn/sql/practice-env) 一节的 `shop.sql`：

| 表 | 一行代表 | 主键 | 外键 |
| --- | --- | --- | --- |
| `customers` | 一位客户 | `id` | `referrer_id` → `customers.id`（推荐人） |
| `products` | 一种商品 | `id` | 无 |
| `orders` | 一笔订单 | `id` | `customer_id` → `customers.id` |
| `order_items` | 订单中的一种商品 | `(order_id, product_id)` | `order_id` → `orders.id`，`product_id` → `products.id` |

```text
customers 1 ──< orders 1 ──< order_items >── 1 products
```

客户的姓名、城市只在 `customers` 中保存一次，订单里只记一个 `customer_id`。这样客户改名时只需要修改一行，也不会出现同一位客户在不同订单里城市不一致的情况，这就是 [表、主键与外键](/learn/sql/relational-model) 中讲到的规范化。代价是：要在一份结果里同时看到订单金额和客户姓名，就必须把表**连接**（JOIN）起来。

## INNER JOIN 是怎么得到结果的

可以把内连接理解成两步：先把左表的每一行和右表的每一行两两配对，再只保留满足 `ON` 条件的组合。

```sql
SELECT o.id          AS order_id,
       o.customer_id,
       c.id          AS customer_pk,
       c.name
FROM orders AS o
INNER JOIN customers AS c ON c.id = o.customer_id
WHERE o.id <= 103
ORDER BY o.id;
```

| order_id | customer_id | customer_pk | name |
| --- | --- | --- | --- |
| 101 | 1 | 1 | 张三 |
| 102 | 2 | 2 | 李四 |
| 103 | 1 | 1 | 张三 |

每一行结果都满足 `customer_id = customer_pk`。张三出现了两次，因为他有两笔订单：一位客户对应多笔订单，这叫**一对多**关系。连接以“多”的一方（订单）为准，结果的行数等于能匹配上的订单数。

两边都必须匹配上才会出现在结果中，这正是 INNER（内）的含义：没有下过单的客户（示例库中的孙七）不会出现；如果某笔订单的 `customer_id` 在客户表中找不到，这笔订单也不会出现。需要保留没有匹配的行时，使用下一节的 [LEFT JOIN](/learn/sql/left-join)。

## 写法要点

### 别名与列名前缀

`orders` 和 `customers` 都有 `id` 列，只写 `SELECT id` 时数据库无法判断取哪一个，会报列名歧义（ambiguous column）错误。约定俗成的写法：

- 每张表起一个简短的:term[别名]{id=sql-term-alias}：`orders AS o`、`customers AS c`、`order_items AS oi`；
- **所有**列名前都加上别名前缀，即使当前不冲突也加上，以后给表新增同名列时查询不会突然报错；
- `INNER` 可以省略，单写 `JOIN` 就是内连接。

### 四种连接写法

| 写法 | 例子 | 建议 |
| --- | --- | --- |
| `JOIN ... ON` | `JOIN customers AS c ON c.id = o.customer_id` | **推荐**，连接条件一目了然 |
| `JOIN ... USING (列)` | `JOIN order_items USING (order_id)` | 两边的连接列同名时可用；SQL Server 不支持 |
| `NATURAL JOIN` | `orders NATURAL JOIN customers` | **不要用**，它自动按所有同名列连接 |
| 逗号加 `WHERE` | `FROM orders o, customers c WHERE c.id = o.customer_id` | 旧式写法，漏写条件就变成笛卡尔积 |

`USING` 要求两张表的连接列**同名**。示例库里订单表的主键叫 `id`、明细表里叫 `order_id`，名字不同，用不了 `USING`。下面临时建一张发货表 `shipments`，它的连接列也叫 `order_id`，就可以这样写：

```sql
CREATE TABLE shipments (
    order_id INTEGER PRIMARY KEY,
    carrier  VARCHAR(20) NOT NULL
);

INSERT INTO shipments (order_id, carrier) VALUES (101, '顺丰'), (102, '京东');

SELECT order_id, product_id, quantity, carrier
FROM order_items
JOIN shipments USING (order_id)
ORDER BY order_id, product_id;
```

| order_id | product_id | quantity | carrier |
| --- | --- | --- | --- |
| 101 | 1 | 1 | 顺丰 |
| 101 | 2 | 1 | 顺丰 |
| 102 | 3 | 1 | 京东 |

`USING (order_id)` 等价于 `ON shipments.order_id = order_items.order_id`，而且两边的 `order_id` 在结果里合并成一列，所以 `SELECT order_id` 不用加表名前缀。只有 101、102 两笔订单有发货记录，其余订单的明细被内连接过滤掉了。

`JOIN ... ON` 把连接条件和连接紧挨着写，漏写时一眼就能看出来。不过只有 PostgreSQL 会对缺少 `ON` 的 `JOIN` 报语法错误，MySQL 与 SQLite 会把它当作:term[笛卡尔积]{id=sql-term-cartesian}照常执行，所以写完连接后仍然要核对行数。

`NATURAL JOIN` 的问题在示例库中就能看到：`orders` 与 `customers` 唯一的同名列是 `id`，于是它按“订单编号 = 客户编号”连接，结果为空，而且不会有任何报错：

```sql
SELECT COUNT(*) AS row_count
FROM orders NATURAL JOIN customers;
```

| row_count |
| --- |
| 0 |

## 漏写连接条件：笛卡尔积

“代码示例”区的 [统计已支付订单的金额](#snippet-sql-join-missing-on) 对比了两种写法。旧式的逗号连接漏写了 `c.id = o.customer_id`，8 笔已支付订单与 5 位客户两两组合，得到 40 行，金额合计也被放大了 5 倍；而且查询**不会报错**，数字看上去也很“合理”。

| 写法 | 结果行数 | 金额合计 |
| --- | --- | --- |
| 逗号连接，漏写条件 | 8 × 5 = 40 | 15440.00 |
| `JOIN ... ON c.id = o.customer_id` | 8 | 3088.00 |

这类错误最有效的防线是**核对行数**：连接之前先想清楚“结果应该是多少行”。订单连接客户，每笔订单最多匹配一位客户，结果行数应该等于订单数；行数变多，说明连接条件写错了，或者连接关系不是你以为的一对一。

## 多表连接与连接后分组

每多关联一张表，就多写一个 `JOIN ... ON`。订单和商品之间是多对多关系，要经过 `order_items` 这座“桥”：先由订单找到明细行，再由明细行找到商品，写法见“代码示例”区的 [三表连接](#snippet-sql-join-three-tables)。

连接之后可以像单表一样 `GROUP BY`，例如 [各品类销量与销售额](#snippet-sql-join-group)。这时要特别注意**在哪一个粒度上聚合**。下面的查询把订单和订单明细连接起来，再对订单金额求和：

```sql
SELECT COUNT(*)                         AS joined_rows,
       COUNT(DISTINCT o.id)             AS orders,
       SUM(oi.quantity * oi.unit_price) AS items_total,
       SUM(o.amount)                    AS wrong_total
FROM orders AS o
JOIN order_items AS oi ON oi.order_id = o.id;
```

| joined_rows | orders | items_total | wrong_total |
| --- | --- | --- | --- |
| 13 | 10 | 4186.00 | 5870.00 |

10 笔订单的实际总金额是 4186.00。订单 101、105、106 各有两件商品，连接后每笔订单变成两行，`o.amount` 也跟着重复了一次，于是 `wrong_total` 多出了 258 + 328 + 1098 = 1684。

:::warning{title="一对多连接后，不要再对“一”的一方求和"}
连接到明细表之后，订单表的每一行会按明细的数量被复制。此时对订单级的列（`o.amount`）求和会重复计算，`COUNT(*)` 数到的也是明细行数而不是订单数。要么在明细粒度上计算（`oi.quantity * oi.unit_price`），要么先把明细聚合到订单粒度再连接。这类问题的系统讲解见全知识路线的 [连接导致的行数膨胀](/learn/sql/join-fanout)，速查表中也有 [连接前后行数核对](/cheatsheets#cs-sql-cs-fanout-check) 的写法。
:::

:::deep-dive{title="数据库如何执行连接"}
“先两两配对、再筛选”只是理解结果的思路。真正执行时，数据库不会生成完整的笛卡尔积，而是从三种连接算法中选择代价最低的一种：

| 算法 | 做法 | 适合 |
| --- | --- | --- |
| 嵌套循环（Nested Loop） | 遍历外表的每一行，到内表中查找匹配的行；内表的连接列有索引时，每次查找只需一次索引查询 | 外表行数少，且内表的连接列上有索引 |
| 哈希连接（Hash Join） | 先把较小的一张表按连接列建成哈希表，再扫描另一张表，逐行到哈希表中查找 | 两张表都比较大、没有可用索引的等值连接 |
| 归并连接（Merge Join） | 两张表都按连接列排好序，像拉链一样同时向前推进 | 两边已经有序，例如都有连接列上的索引 |

各数据库的支持情况不同：PostgreSQL 三种都支持；MySQL 从 8.0.18 起才加入哈希连接，此前只有嵌套循环；SQLite 只使用嵌套循环，没有合适的索引时会临时建一个“自动索引”来加速内表查找。

**:term[外键]{id=sql-term-foreign-key}列要建索引。** 嵌套循环的效率取决于内表的查找速度，因此外键列（如 `orders.customer_id`）通常都应该有索引。PostgreSQL 只会为主键和唯一约束自动建索引，**不会**为外键列自动建索引，需要自己创建；MySQL 的 InnoDB 要求外键列必须有索引，缺少时会自动创建一个。

**书写顺序不等于执行顺序。** 对于内连接，`A JOIN B` 与 `B JOIN A` 的结果相同，优化器会根据统计信息自行决定先读哪张表、用哪种算法。想知道它实际是怎么做的，就看执行计划，见 [EXPLAIN](/learn/sql/explain)。
:::

## 在实战中练习

实战案例 [客户消费画像](/projects/sql-case-customer-orders) 需要把客户与订单关联起来，统计每位客户的已支付订单数和金额。先用本节的 `INNER JOIN` 写出“有已支付订单的客户”的统计，核对每位客户的订单数，再按下一节的方法改成 `LEFT JOIN`，把没有订单的客户也包含进来。
